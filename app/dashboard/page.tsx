"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo, StarMark } from "@/components/logo";
import { getSupabase } from "@/lib/supabase";
import {
  PROJECT_STATUSES,
  STATUS_META,
  sortProjects,
  type Project,
  type ProjectDraft,
  type ProjectStatus,
} from "@/lib/projects";
import { ProjectForm } from "./project-form";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatDate(value: string | null) {
  if (!value) return "No date yet";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "No date yet"
    : dateFormatter.format(date);
}

function dueMeta(project: Project) {
  if (project.status === "shipped") {
    return { text: "Delivered", tone: "text-sage" };
  }
  if (!project.due_date) {
    return { text: "No date yet", tone: "text-muted" };
  }

  const due = new Date(`${project.due_date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((due.getTime() - today.getTime()) / 86_400_000);

  if (days < 0) {
    const count = Math.abs(days);
    return {
      text: `${count} ${count === 1 ? "day" : "days"} overdue`,
      tone: "text-danger",
    };
  }
  if (days === 0) return { text: "Due today", tone: "text-wine" };
  if (days === 1) return { text: "Due tomorrow", tone: "text-ink-soft" };
  return { text: `In ${days} days`, tone: "text-muted" };
}

export default function DashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ProjectStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [deleted, setDeleted] = useState<Project | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const supabase = getSupabase();
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        setEmail(user.email ?? "");
        setUserId(user.id);

        const { data, error: projectsError } = await supabase
          .from("projects")
          .select("*")
          .order("due_date", { ascending: true, nullsFirst: false });

        if (!active) return;

        if (projectsError) {
          setLoadFailed(true);
          setProjects([]);
          return;
        }

        setProjects(sortProjects((data ?? []) as Project[]));
      } catch {
        if (!active) return;
        setLoadFailed(true);
        setProjects([]);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [loadAttempt, router]);

  useEffect(() => {
    return () => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
    };
  }, []);

  async function createProject(draft: ProjectDraft) {
    try {
      const { data, error: insertError } = await getSupabase()
        .from("projects")
        .insert({
          user_id: userId,
          name: draft.name,
          status: draft.status,
          progress: draft.progress,
          due_date: draft.due_date || null,
        })
        .select("*")
        .single();

      if (insertError) {
        return { error: "The project could not be created. Try again." };
      }

      setProjects((current) =>
        sortProjects([...(current ?? []), data as Project]),
      );
      setError(null);
      return {};
    } catch {
      return { error: "The project could not be created. Try again." };
    }
  }

  async function updateStatus(project: Project, status: ProjectStatus) {
    if (project.status === status) return;
    const previous = project.status;

    setProjects((current) =>
      current?.map((item) =>
        item.id === project.id ? { ...item, status } : item,
      ) ?? current,
    );

    try {
      const { error: updateError } = await getSupabase()
        .from("projects")
        .update({ status })
        .eq("id", project.id);

      if (updateError) throw updateError;
      setError(null);
    } catch {
      setProjects((current) =>
        current?.map((item) =>
          item.id === project.id ? { ...item, status: previous } : item,
        ) ?? current,
      );
      setError("That status change did not save. Try again.");
    }
  }

  async function deleteProject(project: Project) {
    const snapshot = projects;
    setProjects((current) =>
      current?.filter((item) => item.id !== project.id) ?? current,
    );
    setDeleted(project);

    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setDeleted(null), 6000);

    try {
      const { error: deleteError } = await getSupabase()
        .from("projects")
        .delete()
        .eq("id", project.id);

      if (deleteError) throw deleteError;
      setError(null);
    } catch {
      setProjects(snapshot);
      setDeleted(null);
      setError("That project could not be deleted. Try again.");
    }
  }

  async function undoDelete() {
    if (!deleted) return;
    const project = deleted;

    if (undoTimer.current) clearTimeout(undoTimer.current);
    setDeleted(null);

    try {
      const { data, error: restoreError } = await getSupabase()
        .from("projects")
        .insert({
          user_id: userId,
          name: project.name,
          status: project.status,
          progress: project.progress,
          due_date: project.due_date,
        })
        .select("*")
        .single();

      if (restoreError) throw restoreError;

      setProjects((current) =>
        sortProjects([...(current ?? []), data as Project]),
      );
    } catch {
      setError("That project could not be restored. Add it again instead.");
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await getSupabase().auth.signOut();
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const loading = projects === null;
  const list = projects ?? [];
  const inProgress = list.filter(
    (project) => project.status === "in_progress",
  ).length;
  const planned = list.filter((project) => project.status === "planned").length;
  const shipped = list.filter((project) => project.status === "shipped").length;
  const average = list.length
    ? Math.round(
        list.reduce((total, project) => total + project.progress, 0) /
          list.length,
      )
    : 0;
  const initial = email ? email.charAt(0).toUpperCase() : "";
  const visibleProjects = list.filter((project) => {
    const matchesStatus =
      activeFilter === "all" || project.status === activeFilter;
    const matchesSearch = project.name
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase());
    return matchesStatus && matchesSearch;
  });

  function retryLoad() {
    setError(null);
    setLoadFailed(false);
    setProjects(null);
    setLoadAttempt((attempt) => attempt + 1);
  }

  return (
    <div className="workspace-shell min-h-dvh">
      <aside className="workspace-rail">
        <div className="rail-brand"><Logo /></div>
        <span className="rail-caption">YOUR STUDIO</span>
        <a aria-current="page" className="rail-link rail-link-active" href="/dashboard">
          <BoardIcon /> Projects <span className="rail-count">{loading ? "—" : list.length}</span>
        </a>
        <div className="rail-note">
          <span className="rail-note-mark"><StarMark className="size-3.5" /></span>
          <span>Good work<br />takes shape here.</span>
        </div>
        <div className="rail-account">
          <span className="account-avatar">{initial || "L"}</span>
          <span className="account-email" title={email}>{email || "Loading account…"}</span>
          <button aria-label="Sign out" className="signout-icon" disabled={signingOut} onClick={handleSignOut} type="button">
            <SignOutIcon />
          </button>
        </div>
      </aside>

      <main className="workspace-main">
        <header className="mobile-topbar"><Logo /><button className="mobile-signout" disabled={signingOut} onClick={handleSignOut} type="button">{signingOut ? "Signing out…" : "Sign out"}</button></header>
        <div className="dashboard-content">
        <div className="dashboard-heading">
          <div>
            <h1>Client projects<span className="heading-count">{loading ? "—" : String(list.length).padStart(2, "0")}</span></h1>
            <p>Every engagement, from first sketch to final handoff.</p>
          </div>
          <button className="primary-action" onClick={() => setFormOpen(true)} type="button"><PlusIcon /> New project</button>
        </div>

        <section aria-label="Project status overview" className="status-landscape">
          <div className="landscape-heading">
            <span>THE STUDIO, AT A GLANCE</span>
            <span>{loading ? "Updating…" : `${list.length} ${list.length === 1 ? "engagement" : "engagements"}`}</span>
          </div>
          <div className="coastline" aria-hidden="true">
            <svg viewBox="0 0 1000 120" preserveAspectRatio="none">
              <path className="coast-planned" d="M0 75 C80 40 105 48 175 58 S290 94 365 66 470 36 540 53 655 91 720 62 840 32 910 51 970 76 1000 58 V120 H0Z" />
              <path className="coast-active" d="M0 75 C80 40 105 48 175 58 S290 94 365 66 470 36 540 53 655 91 720 62 840 32 910 51 970 76 1000 58 L1000 120 H0Z" />
              <path className="coast-line" d="M0 75 C80 40 105 48 175 58 S290 94 365 66 470 36 540 53 655 91 720 62 840 32 910 51 970 76 1000 58" />
              <circle cx="178" cy="58" r="5" /><circle cx="540" cy="53" r="5" /><circle cx="910" cy="51" r="5" />
            </svg>
          </div>
          <div className="landscape-stats">
            <button className={`land-stat stat-active ${activeFilter === "in_progress" ? "stat-selected" : ""}`} onClick={() => setActiveFilter(activeFilter === "in_progress" ? "all" : "in_progress")} type="button"><span className="stat-dot" /><span className="stat-value">{loading ? "—" : inProgress}</span><span className="stat-label">In progress</span></button>
            <button className={`land-stat stat-planned ${activeFilter === "planned" ? "stat-selected" : ""}`} onClick={() => setActiveFilter(activeFilter === "planned" ? "all" : "planned")} type="button"><span className="stat-dot" /><span className="stat-value">{loading ? "—" : planned}</span><span className="stat-label">Planned</span></button>
            <button className={`land-stat stat-shipped ${activeFilter === "shipped" ? "stat-selected" : ""}`} onClick={() => setActiveFilter(activeFilter === "shipped" ? "all" : "shipped")} type="button"><span className="stat-dot" /><span className="stat-value">{loading ? "—" : shipped}</span><span className="stat-label">Shipped</span></button>
            {list.length > 0 ? <div className="average-progress"><span>Studio average</span><strong>{average}%</strong></div> : null}
          </div>
        </section>

        {error && !loadFailed ? (
          <div
            className="mt-6 flex items-start justify-between gap-4 rounded-[10px] border border-danger/20 bg-[#f9ece9] px-4 py-3 text-[12.5px] leading-5 text-[#8c322d]"
            role="alert"
          >
            <span>{error}</span>
            <button
              aria-label="Dismiss"
              className="shrink-0 rounded text-[#8c322d]/70 transition hover:text-[#8c322d] focus-visible:ring-2 focus-visible:ring-danger/30"
              onClick={() => setError(null)}
              type="button"
            >
              <XIcon />
            </button>
          </div>
        ) : null}

        <section aria-label="Projects" className="projects-section">
          <div className="projects-toolbar">
            <h2>{activeFilter === "all" ? "All projects" : `${STATUS_META[activeFilter].label} projects`} <span>{loading ? "" : visibleProjects.length}</span></h2>
            <label className="search-box"><SearchIcon /><input aria-label="Search projects" onChange={(event) => setSearch(event.target.value)} placeholder="Find a project" type="search" value={search} /></label>
          </div>
          {loading ? (
            <TableSkeleton />
          ) : loadFailed ? (
            <div
              className="mt-2 flex flex-col items-center rounded-[14px] border border-dashed border-line-strong/70 bg-paper/35 px-6 py-16 text-center"
              role="alert"
            >
              <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">
                Projects didn’t load
              </h2>
              <p className="mt-2 max-w-[330px] text-[13px] leading-6 text-muted">
                Your workspace could not be reached. Check your connection and
                try again.
              </p>
              <button
                className="mt-6 inline-flex min-h-11 items-center rounded-[8px] bg-wine px-4 text-[12.5px] font-medium text-cream transition hover:bg-wine-deep focus-visible:ring-2 focus-visible:ring-wine/30 focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
                onClick={retryLoad}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : list.length === 0 ? (
            <EmptyState onCreate={() => setFormOpen(true)} />
          ) : visibleProjects.length === 0 ? (
            <div className="no-results"><p>No projects match this view.</p><button onClick={() => { setActiveFilter("all"); setSearch(""); }} type="button">Clear filters</button></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="project-table w-full table-fixed border-collapse">
                <thead>
                  <tr className="border-b border-line-strong/70">
                    <th className="pb-3.5 text-left text-[12px] font-medium text-muted">
                      Project
                    </th>
                    <th className="w-[128px] pb-3.5 text-left text-[12px] font-medium text-muted sm:w-[150px]">
                      Status
                    </th>
                    <th className="hidden w-[210px] pb-3.5 text-left text-[12px] font-medium text-muted lg:table-cell">
                      Progress
                    </th>
                    <th className="hidden w-[150px] pb-3.5 text-left text-[12px] font-medium text-muted lg:table-cell">
                      Due
                    </th>
                    <th className="w-[44px] pb-3.5">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProjects.map((project) => {
                    const meta = STATUS_META[project.status];
                    const due = dueMeta(project);

                    return (
                      <tr
                        className="project-row group border-b border-line/80 transition-colors last:border-0 hover:bg-paper/55"
                        key={project.id}
                      >
                        <td className="py-[19px] pr-3 align-middle sm:pr-5">
                          <span className="block break-words text-[14.5px] font-medium tracking-[-0.01em] text-ink">
                            {project.name}
                          </span>
                          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-muted lg:hidden">
                            <span className="whitespace-nowrap">
                              {formatDate(project.due_date)}
                            </span>
                            <span className="h-2.5 w-px bg-line" />
                            <span className="flex items-center gap-1.5 whitespace-nowrap">
                              <span className="h-[3px] w-9 overflow-hidden rounded-full bg-cream-deep">
                                <span
                                  className={`block h-full rounded-full ${meta.bar}`}
                                  style={{ width: `${project.progress}%` }}
                                />
                              </span>
                              {project.progress}%
                            </span>
                          </div>
                        </td>

                        <td className="py-[19px] pr-2 align-middle sm:pr-4">
                          <StatusSelect
                            onChange={updateStatus}
                            project={project}
                          />
                        </td>

                        <td className="hidden py-[19px] pr-5 align-middle lg:table-cell">
                          <div className="flex items-center gap-3">
                              <span className="progress-track h-[5px] w-[124px] overflow-hidden rounded-full bg-cream-deep">
                              <span
                                className={`block h-full rounded-full ${meta.bar}`}
                                style={{ width: `${project.progress}%` }}
                              />
                            </span>
                            <span className="w-8 text-[12px] tabular-nums text-muted">
                              {project.progress}%
                            </span>
                          </div>
                        </td>

                        <td className="hidden py-[19px] pr-5 align-middle lg:table-cell">
                          <span className="block text-[13px] text-ink-soft">
                            {formatDate(project.due_date)}
                          </span>
                          <span
                            className={`mt-0.5 block text-[11.5px] ${due.tone}`}
                          >
                            {due.text}
                          </span>
                        </td>

                        <td className="py-[19px] text-right align-middle">
                          <button
                            aria-label={`Delete ${project.name}`}
                            className="grid size-11 place-items-center rounded-full text-muted/70 transition hover:bg-wine/[0.06] hover:text-wine focus-visible:ring-2 focus-visible:ring-wine/25"
                            onClick={() => deleteProject(project)}
                            type="button"
                          >
                            <TrashIcon />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {!loading && list.length > 0 ? (
          <div className="mt-5 flex items-center justify-between text-[11px] text-muted/80">
            <span>
              {list.length} {list.length === 1 ? "project" : "projects"} in this
              workspace
            </span>
            <span className="hidden sm:inline">Statuses save automatically</span>
          </div>
        ) : null}
        </div>
      </main>

      {formOpen ? (
        <ProjectForm
          onClose={() => setFormOpen(false)}
          onCreate={createProject}
        />
      ) : null}

      {deleted ? (
        <div
          className="animate-toast-in fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-[10px] border border-white/10 bg-ink px-4 py-3 text-cream shadow-[0_18px_40px_-18px_rgb(42_32_27/0.7)] sm:left-auto sm:right-6 sm:translate-x-0"
          role="status"
        >
          <span className="flex items-center gap-2 text-[12.5px]">
            <StarMark className="size-3 text-[#e9b4bd]" />
            Project deleted
          </span>
          <button
            className="rounded text-[12.5px] font-medium text-[#f0c2ca] underline decoration-[#f0c2ca]/40 underline-offset-4 transition hover:text-white focus-visible:ring-2 focus-visible:ring-cream/40"
            onClick={undoDelete}
            type="button"
          >
            Undo
          </button>
        </div>
      ) : null}
    </div>
  );
}

function StatusSelect({
  project,
  onChange,
}: {
  project: Project;
  onChange: (project: Project, status: ProjectStatus) => void;
}) {
  const meta = STATUS_META[project.status];

  return (
    <div className="relative inline-flex items-center">
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2.5 size-1.5 rounded-full ${meta.dot}`}
      />
      <select
        aria-label={`Status for ${project.name}`}
        className={`h-11 cursor-pointer appearance-none rounded-full border py-0 pl-6 pr-7 text-[11.5px] font-medium leading-none outline-none transition hover:brightness-[0.985] focus-visible:ring-2 focus-visible:ring-wine/25 focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${meta.pill}`}
        onChange={(event) =>
          onChange(project, event.target.value as ProjectStatus)
        }
        value={project.status}
      >
        {PROJECT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_META[status].label}
          </option>
        ))}
      </select>
      <ChevronIcon />
    </div>
  );
}

function TableSkeleton() {
  const widths = ["w-[46%]", "w-[62%]", "w-[38%]", "w-[54%]", "w-[42%]"];

  return (
    <div aria-busy="true" aria-label="Loading projects" className="mt-1">
      <div className="flex items-center border-b border-line-strong/70 pb-3.5">
        <span className="text-[12px] font-medium text-muted">Project</span>
        <span className="ml-auto text-[12px] font-medium text-muted">Status</span>
        <span className="ml-16 hidden w-[180px] text-[12px] font-medium text-muted lg:block">
          Progress
        </span>
        <span className="ml-8 hidden w-[130px] text-[12px] font-medium text-muted lg:block">
          Due
        </span>
      </div>
      <div className="animate-pulse">
        {widths.map((width, index) => (
          <div
            className="flex items-center border-b border-line/80 py-[22px] last:border-0"
            key={index}
          >
            <span className={`h-3.5 rounded-full bg-cream-deep ${width}`} />
            <span className="ml-auto h-6 w-[92px] rounded-full bg-cream-deep/80" />
            <span className="ml-16 hidden h-2 w-[124px] rounded-full bg-cream-deep/80 lg:block" />
            <span className="ml-8 hidden h-3.5 w-[90px] rounded-full bg-cream-deep/80 lg:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="mt-2 flex flex-col items-center rounded-[14px] border border-dashed border-line-strong/70 bg-paper/35 px-6 py-20 text-center">
      <span className="grid size-11 place-items-center rounded-full border border-line bg-paper text-wine">
        <StarMark className="size-5" />
      </span>
      <h2 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-ink">
        Nothing on the board yet
      </h2>
      <p className="mt-2 max-w-[330px] text-[13px] leading-6 text-muted">
        Add your first client project and it will show up here, ready to track.
      </p>
      <button
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-[8px] bg-wine px-3.5 text-[12px] font-medium text-cream transition hover:bg-wine-deep focus-visible:ring-2 focus-visible:ring-wine/30 focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
        onClick={onCreate}
        type="button"
      >
        <PlusIcon />
        New project
      </button>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  );
}

function BoardIcon() {
  return (
    <svg aria-hidden="true" className="size-[17px]" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
      <rect height="15" rx="2.5" width="18" x="3" y="4.5" />
      <path d="M8 4.5v15M12 8h5M12 12h5" strokeLinecap="round" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg aria-hidden="true" className="size-[16px]" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
      <path d="M10 5H5.5A1.5 1.5 0 0 0 4 6.5v11A1.5 1.5 0 0 0 5.5 19H10M14 8l4 4-4 4M18 12H9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" className="size-[15px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24">
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.5 15.5 4.2 4.2" strokeLinecap="round" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute right-2 size-3 opacity-55"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="m7 10 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-[15px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
    >
      <path
        d="M4.5 7h15M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7M7 7l.8 11.1A1.9 1.9 0 0 0 9.7 20h4.6a1.9 1.9 0 0 0 1.9-1.9L17 7M10 10.5v5.5M14 10.5v5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function XIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}
