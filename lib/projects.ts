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
    dot: "bg-[#d4c600]",
    pill: "border-[#e8d900] bg-[#fff9bc] text-[#574f00]",
    bar: "bg-[#e1d000]",
  },
  in_progress: {
    label: "In progress",
    dot: "bg-[#68b943]",
    pill: "border-[#b2db9a] bg-[#e5f5dc] text-[#245a36]",
    bar: "bg-[#68b943]",
  },
  shipped: {
    label: "Shipped",
    dot: "bg-[#2b8ddd]",
    pill: "border-[#aad7fb] bg-[#e1f2ff] text-[#145688]",
    bar: "bg-[#2b8ddd]",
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
