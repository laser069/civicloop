"use client";
import { STATUS_LABELS } from "../../lib/constants";
import type { ComplaintStatus } from "../../types/complaint";

interface StatusBadgeProps {
  status: ComplaintStatus;
}

// Quiet badge: neutral text with a single colored dot carrying the meaning.
const DOT_COLORS: Record<ComplaintStatus, string> = {
  DRAFT: "bg-slate-400",
  SUBMITTED: "bg-sky-500",
  ASSIGNED: "bg-indigo-500",
  IN_PROGRESS: "bg-amber-500",
  COMPLETION_SUBMITTED: "bg-violet-500",
  REWORK_REQUIRED: "bg-orange-500",
  RESOLVED: "bg-emerald-500",
  REJECTED: "bg-red-500",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_COLORS[status]}`}
        aria-hidden="true"
      />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}
