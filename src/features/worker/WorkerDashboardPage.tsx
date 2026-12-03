"use client";
import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { ComplaintList } from "../../components/complaints/ComplaintList";
import { AppShell } from "../../components/layout/AppShell";
import { useAuth } from "../../hooks/useAuth";
import { DEPARTMENT_LABELS } from "../../lib/constants";
import { subscribeWorkerComplaints } from "../../services/worker.service";
import type { Complaint } from "../../types/complaint";

export function WorkerDashboardPage() {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) {
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeWorkerComplaints(
      profile.uid,
      (items) => {
        setComplaints(items);
        setLoading(false);
      },
      (err) => {
        setError(err.message || "Unable to load your assigned tasks.");
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [profile]);

  const groups = useMemo(() => {
    return {
      assigned: complaints.filter((c) => c.status === "ASSIGNED"),
      inProgress: complaints.filter((c) => c.status === "IN_PROGRESS"),
      rework: complaints.filter((c) => c.status === "REWORK_REQUIRED"),
      waitingReview: complaints.filter(
        (c) => c.status === "COMPLETION_SUBMITTED"
      ),
      completed: complaints.filter((c) => c.status === "RESOLVED"),
    };
  }, [complaints]);

  const departmentName = profile?.departmentId
    ? DEPARTMENT_LABELS[profile.departmentId]
    : "Field";

  return (
    <AppShell title={`${departmentName} Assigned Tasks`}>
      <div className="space-y-6">
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-600">Assigned</p>
            <p className="mt-1.5 text-2xl font-semibold text-slate-900">
              {groups.assigned.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-600">In progress</p>
            <p className="mt-1.5 text-2xl font-semibold text-amber-700">
              {groups.inProgress.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-600">
              Rework required
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-orange-700">
              {groups.rework.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-600">
              Waiting for review
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-purple-700">
              {groups.waitingReview.length}
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading your assigned tasks..." />
        ) : error ? (
          <ErrorState title="Could not load tasks" message={error} />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No assigned tasks"
            description="Tasks assigned to you by your department coordinator will appear here."
          />
        ) : (
          <div className="space-y-8">
            {groups.rework.length > 0 ? (
              <section className="space-y-3">
                <h2 className="text-base font-semibold text-orange-900">
                  Rework Required ({groups.rework.length})
                </h2>
                <ComplaintList
                  complaints={groups.rework}
                  basePath="/worker/complaints"
                  emptyTitle=""
                  emptyDescription=""
                />
              </section>
            ) : null}

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">
                In Progress ({groups.inProgress.length})
              </h2>
              <ComplaintList
                complaints={groups.inProgress}
                basePath="/worker/complaints"
                emptyTitle="No tasks currently in progress"
                emptyDescription="Start an assigned task to begin working on it."
              />
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">
                Assigned Tasks ({groups.assigned.length})
              </h2>
              <ComplaintList
                complaints={groups.assigned}
                basePath="/worker/complaints"
                emptyTitle="No new assigned tasks"
                emptyDescription="New tasks assigned to you will appear here."
              />
            </section>

            {groups.waitingReview.length > 0 ? (
              <section className="space-y-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Submitted for Review ({groups.waitingReview.length})
                </h2>
                <ComplaintList
                  complaints={groups.waitingReview}
                  basePath="/worker/complaints"
                  emptyTitle=""
                  emptyDescription=""
                />
              </section>
            ) : null}

            {groups.completed.length > 0 ? (
              <section className="space-y-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Resolved ({groups.completed.length})
                </h2>
                <ComplaintList
                  complaints={groups.completed}
                  basePath="/worker/complaints"
                  emptyTitle=""
                  emptyDescription=""
                />
              </section>
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}
