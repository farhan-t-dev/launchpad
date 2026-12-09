export const PROJECT_STATUSES = ["planned", "in_progress", "shipped"] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export type Project = {
  id: string;
  user_id: string;
  name: string;
  status: ProjectStatus;
  progress: number;
  due_date: string | null;
  created_at: string;
};

export type ProjectDraft = {
  name: string;
  status: ProjectStatus;
  progress: number;
  due_date: string;
};

export const STATUS_META: Record<
  ProjectStatus,
  { label: string; dot: string; pill: string; bar: string }
> = {
  planned: {
    label: "Planned",
    dot: "bg-[#a08c78]",
    pill: "border-[#dccbba] bg-[#f1e7dc] text-[#6c5848]",
    bar: "bg-[#a08c78]",
  },
  in_progress: {
    label: "In progress",
    dot: "bg-wine",
    pill: "border-[#e8c9ce] bg-[#f5e3e5] text-wine",
    bar: "bg-wine",
  },
  shipped: {
    label: "Shipped",
    dot: "bg-sage",
    pill: "border-[#d2decc] bg-sage-soft text-sage",
    bar: "bg-sage",
  },
};

export function sortProjects(projects: Project[]) {
  const order: Record<ProjectStatus, number> = {
    in_progress: 0,
    planned: 1,
    shipped: 2,
  };

  return [...projects].sort((a, b) => {
    const byStatus = order[a.status] - order[b.status];
    if (byStatus !== 0) return byStatus;
    const aDue = a.due_date ?? "9999-12-31";
    const bDue = b.due_date ?? "9999-12-31";
    return aDue.localeCompare(bDue);
  });
}
