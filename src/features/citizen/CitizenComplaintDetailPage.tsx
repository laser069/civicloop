"use client";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "@/lib/router";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { ComplaintTimeline } from "../../components/complaints/ComplaintTimeline";
import { ImageGallery } from "../../components/complaints/ImageGallery";
import { StatusBadge } from "../../components/complaints/StatusBadge";
import { AppShell } from "../../components/layout/AppShell";
import { LocationMap } from "../../components/maps/LocationMap";
import { CATEGORY_LABELS, DEPARTMENT_LABELS } from "../../lib/constants";
import {
  subscribeComplaint,
  subscribeComplaintEvents,
  subscribeWorkUpdates,
} from "../../services/complaint.service";
import type { Complaint, ComplaintEvent } from "../../types/complaint";
import type { WorkUpdate } from "../../types/work-update";
import { formatTimestamp } from "../../utils/formatters";

export function CitizenComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [events, setEvents] = useState<ComplaintEvent[]>([]);
  const [workUpdates, setWorkUpdates] = useState<WorkUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError("Invalid complaint ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubComplaint = subscribeComplaint(
      id,
      (data) => {
        setComplaint(data);
        setLoading(false);
      },
      (err) => {
        setError(err.message || "Unable to load complaint details.");
        setLoading(false);
      }
    );

    const unsubEvents = subscribeComplaintEvents(
      id,
      (items) => setEvents(items),
      () => {}
    );

    const unsubWork = subscribeWorkUpdates(
      id,
      (items) => setWorkUpdates(items.filter((u) => u.status !== "DRAFT")),
      () => {}
    );

    return () => {
      unsubComplaint();
      unsubEvents();
      unsubWork();
    };
  }, [id]);

  return (
    <AppShell title="Complaint Details">
      <div className="space-y-6">
        <Link
          to="/citizen/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Complaints</span>
        </Link>

        {loading ? (
          <LoadingState message="Loading complaint details..." />
        ) : error ? (
          <ErrorState title="Could not load complaint" message={error} />
        ) : !complaint ? (
          <ErrorState
            title="Complaint not found"
            message="This complaint does not exist or you do not have permission to view it."
          />
        ) : (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-slate-500">
                    Complaint ID: {complaint.complaintId}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold text-slate-900">
                    {complaint.title}
                  </h2>
                </div>
                <StatusBadge status={complaint.status} />
              </div>

              <p className="mt-4 text-sm text-slate-700 whitespace-pre-line">
                {complaint.description}
              </p>

              <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium uppercase text-slate-500">
                    Category
                  </dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {CATEGORY_LABELS[complaint.category]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase text-slate-500">
                    Department
                  </dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {complaint.departmentId
                      ? DEPARTMENT_LABELS[complaint.departmentId]
                      : "Pending"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase text-slate-500">
                    Submitted
                  </dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {formatTimestamp(complaint.submittedAt)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Original Photographs
              </h3>
              <ImageGallery paths={complaint.originalImagePaths} />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Location
              </h3>
              <LocationMap
                latitude={complaint.location.latitude}
                longitude={complaint.location.longitude}
                addressDescription={complaint.location.addressDescription}
              />
            </div>

            {workUpdates.length > 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                <h3 className="text-base font-semibold text-slate-900">
                  Completion Updates
                </h3>
                <div className="space-y-6">
                  {workUpdates.map((update) => (
                    <div
                      key={update.workUpdateId}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">
                          Status: {update.status}
                        </span>
                        <span>
                          Submitted: {formatTimestamp(update.submittedAt)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">
                        {update.description}
                      </p>
                      <ImageGallery paths={update.imagePaths} />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Activity Timeline
              </h3>
              <ComplaintTimeline events={events} />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
