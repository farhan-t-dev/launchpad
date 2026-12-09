"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  PROJECT_STATUSES,
  STATUS_META,
  type ProjectDraft,
  type ProjectStatus,
} from "@/lib/projects";

type ProjectFormProps = {
  onClose: () => void;
  onCreate: (draft: ProjectDraft) => Promise<{ error?: string }>;
};

function defaultDueDate() {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function ProjectForm({ onClose, onCreate }: ProjectFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("planned");
  const [progress, setProgress] = useState(0);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setError("Give the project a name.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const result = await onCreate({
      name: name.trim(),
      status,
      progress,
      due_date: dueDate,
    });

    if (result.error) {
      setError(result.error);
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    onClose();
  }

  return (
    <dialog
      aria-labelledby="new-project-title"
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-[460px] overflow-y-auto border-0 border-l border-line bg-paper p-0 text-ink shadow-[-28px_0_70px_-36px_rgb(42_32_27/0.4)]"
      onClose={onClose}
      ref={dialogRef}
    >
      <form className="flex min-h-dvh flex-col" onSubmit={handleSubmit}>
        <header className="flex items-start justify-between gap-5 border-b border-line/80 px-6 py-6 sm:px-8">
          <div>
            <h2
              className="text-[22px] font-semibold tracking-[-0.03em] text-ink"
              id="new-project-title"
            >
              New project
            </h2>
            <p className="mt-1.5 max-w-[280px] text-[12.5px] leading-5 text-muted">
              Add an engagement to the studio ledger. You can change the details
              later.
            </p>
          </div>
          <button
            aria-label="Close"
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-cream-deep/60 hover:text-ink focus-visible:ring-2 focus-visible:ring-wine/25"
            onClick={onClose}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              viewBox="0 0 24 24"
            >
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="flex-1 space-y-6 px-6 py-7 sm:px-8">
          <div>
            <label
              className="mb-1.5 block text-[12.5px] font-medium text-ink-soft"
              htmlFor="project-name"
            >
              Project name
            </label>
            <input
              autoFocus
              className="h-11 w-full rounded-[10px] border border-line bg-[#fffcf7] px-3.5 text-[13.5px] text-ink shadow-[inset_0_1px_1px_rgb(42_32_27/0.03)] outline-none transition placeholder:text-[#68776a] focus:border-wine/40 focus:ring-4 focus:ring-wine/[0.07]"
              id="project-name"
              maxLength={100}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Harbor & Finch — Website redesign"
              required
              value={name}
            />
          </div>

          <div>
            <span className="mb-2 block text-[12.5px] font-medium text-ink-soft">
              Status
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PROJECT_STATUSES.map((value) => {
                const meta = STATUS_META[value];
                const checked = status === value;

                return (
                  <label className="relative cursor-pointer" key={value}>
                    <input
                      checked={checked}
                      className="peer sr-only"
                      name="status"
                      onChange={() => setStatus(value)}
                      type="radio"
                      value={value}
                    />
                    <span
                      className={`flex h-10 items-center justify-center gap-1.5 rounded-[9px] border text-[12px] font-medium transition peer-checked:border-wine/35 peer-checked:bg-wine/[0.06] peer-checked:text-wine peer-focus-visible:ring-2 peer-focus-visible:ring-wine/25 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-paper ${
                        checked
                          ? ""
                          : "border-line bg-[#fffcf7] text-ink-soft hover:border-line-strong"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${meta.dot}`}
                        aria-hidden="true"
                      />
                      {meta.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label
                className="text-[12.5px] font-medium text-ink-soft"
                htmlFor="project-progress"
              >
                Progress
              </label>
              <span className="text-[12px] font-medium tabular-nums text-wine">
                {progress}%
              </span>
            </div>
            <input
              className="range mt-3.5"
              id="project-progress"
              max={100}
              min={0}
              onChange={(event) => setProgress(Number(event.target.value))}
              step={5}
              style={
                { "--range-progress": `${progress}%` } as CSSProperties
              }
              type="range"
              value={progress}
            />
            <div className="mt-2 flex justify-between text-[11px] text-muted">
              <span>Not started</span>
              <span>Complete</span>
            </div>
          </div>

          <div>
            <label
              className="mb-1.5 block text-[12.5px] font-medium text-ink-soft"
              htmlFor="project-due"
            >
              Due date <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              className="h-11 w-full rounded-[10px] border border-line bg-[#fffcf7] px-3.5 text-[13.5px] text-ink shadow-[inset_0_1px_1px_rgb(42_32_27/0.03)] outline-none transition focus:border-wine/40 focus:ring-4 focus:ring-wine/[0.07]"
              id="project-due"
              onChange={(event) => setDueDate(event.target.value)}
              type="date"
              value={dueDate}
            />
          </div>

          {error ? (
            <p
              className="rounded-[9px] border border-danger/25 bg-[#f9ece9] px-3 py-2.5 text-[12.5px] leading-5 text-[#8c322d]"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </div>

        <footer className="flex gap-3 border-t border-line/80 px-6 py-5 sm:px-8">
          <button
            className="h-10 flex-1 rounded-[9px] border border-line bg-transparent text-[12.5px] font-medium text-ink-soft transition hover:bg-cream-deep/40 focus-visible:ring-2 focus-visible:ring-wine/25"
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <button
            className="flex h-10 flex-[1.4] items-center justify-center gap-2 rounded-[9px] bg-wine text-[12.5px] font-medium text-cream shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] transition hover:bg-wine-deep active:translate-y-px disabled:pointer-events-none disabled:opacity-70"
            disabled={submitting}
            type="submit"
          >
            {submitting ? "Adding…" : "Create project"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
