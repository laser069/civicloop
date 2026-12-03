"use client";
import { Clock } from "lucide-react";
import type { ComplaintEvent } from "../../types/complaint";
import { formatTimestamp } from "../../utils/formatters";
import { EmptyState } from "../common/EmptyState";

interface ComplaintTimelineProps {
  events: ComplaintEvent[];
}

const EVENT_TYPE_LABELS: Record<ComplaintEvent["type"], string> = {
  COMPLAINT_SUBMITTED: "Complaint submitted",
  COMPLAINT_REJECTED: "Complaint rejected",
  WORKER_ASSIGNED: "Worker assigned",
  WORK_STARTED: "Work started",
  WORK_UPDATE_SUBMITTED: "Completion submitted",
  WORK_APPROVED: "Work approved",
  REWORK_REQUESTED: "Rework requested",
  REWORK_STARTED: "Rework started",
};

const ROLE_LABELS: Record<ComplaintEvent["actorRole"], string> = {
  CITIZEN: "Citizen",
  COORDINATOR: "Coordinator",
  WORKER: "Field Worker",
};

export function ComplaintTimeline({ events }: ComplaintTimelineProps) {
  if (events.length === 0) {
    return (
      <EmptyState
        title="No activity recorded yet"
        description="Status changes and actions will appear here."
      />
    );
  }

  return (
    <ol className="relative space-y-5 border-l border-slate-200 pl-5">
      {events.map((event) => (
        <li key={event.eventId} className="relative">
          <span
            className="absolute -left-[25px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-blue-600 bg-white"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">
              {EVENT_TYPE_LABELS[event.type] ?? event.type}
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              {formatTimestamp(event.createdAt)}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-700">{event.message}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            By {ROLE_LABELS[event.actorRole] ?? event.actorRole}
          </p>
        </li>
      ))}
    </ol>
  );
}
