"use client";
import { PlusCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { ComplaintList } from "../../components/complaints/ComplaintList";
import { AppShell } from "../../components/layout/AppShell";
import { useAuth } from "../../hooks/useAuth";
import { subscribeCitizenComplaints } from "../../services/complaint.service";
import type { Complaint } from "../../types/complaint";

export function CitizenDashboardPage() {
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

    const unsubscribe = subscribeCitizenComplaints(
      profile.uid,
      (items) => {
        setComplaints(items);
        setLoading(false);
      },
      (err) => {
        setError(err.message || "Unable to load your complaints.");
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [profile]);

  const counts = useMemo(() => {
    const visible = complaints.filter((c) => c.status !== "DRAFT");
    const total = visible.length;
    const resolved = visible.filter((c) => c.status === "RESOLVED").length;
    const active = visible.filter(
      (c) => c.status !== "RESOLVED" && c.status !== "REJECTED"
    ).length;
    return { total, active, resolved, visible };
  }, [complaints]);

  return (
    <AppShell title="My Complaints">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Welcome, {profile?.fullName}
            </h2>
            <p className="text-sm text-slate-600">
              Track your submitted public complaints and view resolution
              updates.
            </p>
          </div>
          <Link
            to="/citizen/complaints/new"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Report Issue</span>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Total Submitted
            </p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {counts.total}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Currently Active
            </p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {counts.active}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Resolved
            </p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {counts.resolved}
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading your complaints..." />
        ) : error ? (
          <ErrorState title="Could not load complaints" message={error} />
        ) : (
          <ComplaintList
            complaints={counts.visible}
            basePath="/citizen/complaints"
            emptyTitle="No complaints submitted yet"
            emptyDescription="Report a public issue with a location pin and photographs to get started."
            emptyAction={
              <Link
                to="/citizen/complaints/new"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Report Issue</span>
              </Link>
            }
          />
        )}
      </div>
    </AppShell>
  );
}
