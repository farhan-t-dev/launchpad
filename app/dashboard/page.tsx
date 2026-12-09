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
  if (!value) return "No date";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "No date" : dateFormatter.format(date);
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
  const [formOpen, setFormOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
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
          setError("Projects could not be loaded. Refresh to try again.");
          setProjects([]);
          return;
        }

        setProjects(sortProjects((data ?? []) as Project[]));
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Something went wrong while loading your workspace.",
        );
        setProjects([]);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [router]);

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

  return (
    <div className="min-h-dvh bg-cream">
      <header className="border-b border-line/70">
        <div className="mx-auto flex h-[76px] max-w-[1180px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <Logo />
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2.5 sm:flex">
              <span className="grid size-7 place-items-center rounded-full border border-line bg-cream-deep/50 text-[10.5px] font-semibold text-wine">
                {initial || "L"}
              </span>
              <span className="hidden max-w-[190px] truncate text-[12.5px] text-muted md:block">
                {email || "Loading…"}
              </span>
            </div>
            <span className="hidden h-4 w-px bg-line sm:block" />
            <button
              className="rounded-md text-[12.5px] font-medium text-ink-soft transition hover:text-wine focus-visible:ring-2 focus-visible:ring-wine/25 disabled:opacity-60"
              disabled={signingOut}
              onClick={handleSignOut}
              type="button"
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1180px] px-5 pb-16 pt-11 sm:px-8 lg:px-10 lg:pt-14">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="flex items-baseline gap-3 text-[40px] font-medium leading-none tracking-[-0.045em] text-ink sm:text-[46px]">
              Client projects
              <span className="text-[12.5px] font-normal tabular-nums tracking-normal text-muted">
                {loading ? "—" : String(list.length).padStart(2, "0")}
              </span>
            </h1>
            <p className="mt-4 max-w-[520px] text-[14px] leading-6 text-ink-soft/80">
              Every engagement in the studio, from first sketch to final
              handoff.
            </p>
          </div>

          <button
            className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-[9px] bg-wine px-4 text-[12.5px] font-medium text-cream shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_12px_26px_-18px_rgb(127_1_31/0.9)] transition hover:bg-wine-deep active:translate-y-px focus-visible:ring-2 focus-visible:ring-wine/30 focus-visible:ring-offset-2 focus-visible:ring-offset-cream sm:self-auto"
            onClick={() => setFormOpen(true)}
            type="button"
          >
            <PlusIcon />
            New project
          </button>
        </div>

        {loading ? (
          <div className="mt-6 h-4 w-64 animate-pulse rounded-full bg-cream-deep/70" />
        ) : (
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-wine" />
              {inProgress} in progress
            </span>
            <span className="h-3 w-px bg-line" />
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-[#a08c78]" />
              {planned} planned
            </span>
            <span className="h-3 w-px bg-line" />
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-sage" />
              {shipped} shipped
            </span>
            {list.length > 0 ? (
              <span className="ml-auto hidden items-center gap-2 lg:inline-flex">
                Average progress
                <span className="font-medium text-ink-soft">{average}%</span>
              </span>
            ) : null}
          </div>
        )}

        {error ? (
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

        <section aria-label="Projects" className="mt-8">
          {loading ? (
            <TableSkeleton />
          ) : list.length === 0 ? (
            <EmptyState onCreate={() => setFormOpen(true)} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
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
                    <th className="w-[36px] pb-3.5 sm:w-[44px]">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((project) => {
                    const meta = STATUS_META[project.status];
                    const due = dueMeta(project);

                    return (
                      <tr
                        className="group border-b border-line/80 transition-colors last:border-0 hover:bg-paper/55"
                        key={project.id}
                      >
                        <td className="py-[19px] pr-3 align-middle sm:pr-5">
                          <span className="text-[14.5px] font-medium tracking-[-0.01em] text-ink">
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
                            <span className="h-[5px] w-[124px] overflow-hidden rounded-full bg-cream-deep">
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
                            className="grid size-8 place-items-center rounded-full text-muted/70 transition hover:bg-wine/[0.06] hover:text-wine focus-visible:ring-2 focus-visible:ring-wine/25 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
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
        className={`h-8 cursor-pointer appearance-none rounded-full border py-0 pl-6 pr-7 text-[11.5px] font-medium leading-none outline-none transition hover:brightness-[0.985] focus-visible:ring-2 focus-visible:ring-wine/25 focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${meta.pill}`}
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
        className="mt-6 inline-flex h-9 items-center gap-2 rounded-[8px] bg-wine px-3.5 text-[12px] font-medium text-cream transition hover:bg-wine-deep focus-visible:ring-2 focus-visible:ring-wine/30 focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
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
