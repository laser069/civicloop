"use client";
import { useEffect, useMemo, useState } from "react";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { ComplaintList } from "../../components/complaints/ComplaintList";
import { AppShell } from "../../components/layout/AppShell";
import { useAuth } from "../../hooks/useAuth";
import { DEPARTMENT_LABELS } from "../../lib/constants";
import { subscribeDepartmentComplaints } from "../../services/complaint.service";
import type { Complaint, ComplaintStatus } from "../../types/complaint";

type StatusFilter = "ALL" | ComplaintStatus;

const QUEUE_SECTIONS: Array<{
  status: ComplaintStatus;
  label: string;
}> = [
  { status: "SUBMITTED", label: "New" },
  { status: "ASSIGNED", label: "Assigned" },
  { status: "IN_PROGRESS", label: "In progress" },
  { status: "COMPLETION_SUBMITTED", label: "Waiting for review" },
  { status: "REWORK_REQUIRED", label: "Rework" },
  { status: "RESOLVED", label: "Resolved" },
];

export function CoordinatorDashboardPage() {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  useEffect(() => {
    if (!profile?.departmentId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeDepartmentComplaints(
      profile.departmentId,
      (items) => {
        setComplaints(items);
        setLoading(false);
      },
      (err) => {
        setError(err.message || "Unable to load department complaints.");
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [profile?.departmentId]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const section of QUEUE_SECTIONS) {
      map[section.status] = 0;
    }
    for (const c of complaints) {
      if (map[c.status] !== undefined) {
        map[c.status] += 1;
      }
    }
    return map;
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const nonDraft = complaints.filter((c) => c.status !== "DRAFT");
    if (statusFilter === "ALL") {
      return nonDraft;
    }
    return nonDraft.filter((c) => c.status === statusFilter);
  }, [complaints, statusFilter]);

  if (!profile?.departmentId) {
    return (
      <AppShell title="Department Queue">
        <ErrorState
          title="Department missing"
          message="Your coordinator profile is not linked to a department."
        />
      </AppShell>
    );
  }

  return (
    <AppShell title={`${DEPARTMENT_LABELS[profile.departmentId]} Queue`}>
      <div className="space-y-6">
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {QUEUE_SECTIONS.map((section) => {
            const active = statusFilter === section.status;
            return (
              <button
                key={section.status}
                type="button"
                onClick={() =>
                  setStatusFilter(active ? "ALL" : section.status)
                }
                className={`rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? "border-blue-600 bg-blue-50"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <p className="text-xs font-medium text-slate-600">
                  {section.label}
                </p>
                <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                  {counts[section.status] ?? 0}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            Department Complaints
          </h2>
          <div className="flex items-center gap-2">
            <label
              htmlFor="coordinator-status-filter"
              className="text-sm text-slate-600"
            >
              Filter:
            </label>
            <select
              id="coordinator-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="ALL">All statuses</option>
              {QUEUE_SECTIONS.map((section) => (
                <option key={section.status} value={section.status}>
                  {section.label}
                </option>
              ))}
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading department complaints..." />
        ) : error ? (
          <ErrorState title="Could not load complaints" message={error} />
        ) : (
          <ComplaintList
            complaints={filteredComplaints}
            basePath="/coordinator/complaints"
            emptyTitle="No complaints match this filter"
            emptyDescription="New citizen complaints routed to your department will appear here."
          />
        )}
      </div>
    </AppShell>
  );
}
