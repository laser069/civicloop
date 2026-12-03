"use client";
import { Calendar, MapPin } from "lucide-react";
import { Link } from "@/lib/router";
import { CATEGORY_LABELS, DEPARTMENT_LABELS } from "../../lib/constants";
import type { Complaint } from "../../types/complaint";
import { formatTimestamp } from "../../utils/formatters";
import { StatusBadge } from "./StatusBadge";

interface ComplaintCardProps {
  complaint: Complaint;
  to: string;
}

export function ComplaintCard({ complaint, to }: ComplaintCardProps) {
  const departmentLabel = complaint.departmentId
    ? DEPARTMENT_LABELS[complaint.departmentId]
    : "Pending routing";

  return (
    <Link
      to={to}
      className="block rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-400"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] text-slate-400">
            ID: {complaint.complaintId}
          </p>
          <h3 className="mt-1 truncate text-[15px] font-medium text-slate-900">
            {complaint.title}
          </h3>
        </div>
        <StatusBadge status={complaint.status} />
      </div>

      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">
        {complaint.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
        <span className="text-slate-700">
          {CATEGORY_LABELS[complaint.category]}
        </span>
        <span>Department: {departmentLabel}</span>
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" />
          <span className="truncate max-w-[220px]">
            {complaint.location.addressDescription}
          </span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" />
          <span>{formatTimestamp(complaint.createdAt)}</span>
        </span>
      </div>
    </Link>
  );
}
