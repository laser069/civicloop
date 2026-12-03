"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "@/lib/router";
import { z } from "zod";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { ReasonDialog } from "../../components/common/ReasonDialog";
import { ComplaintTimeline } from "../../components/complaints/ComplaintTimeline";
import { ImageGallery } from "../../components/complaints/ImageGallery";
import { StatusBadge } from "../../components/complaints/StatusBadge";
import { AppShell } from "../../components/layout/AppShell";
import { LocationMap } from "../../components/maps/LocationMap";
import { useAuth } from "../../hooks/useAuth";
import { CATEGORY_LABELS, DEPARTMENT_LABELS } from "../../lib/constants";
import {
  approveWork,
  assignComplaint,
  formatFunctionError,
  rejectComplaint,
  requestRework,
  subscribeComplaint,
  subscribeComplaintEvents,
  subscribeDepartmentWorkers,
  subscribeWorkUpdates,
} from "../../services/complaint.service";
import type { Complaint, ComplaintEvent } from "../../types/complaint";
import type { UserProfile } from "../../types/user";
import type { WorkUpdate } from "../../types/work-update";
import { formatTimestamp } from "../../utils/formatters";

const assignSchema = z.object({
  workerId: z.string().min(1, "Please select a field worker."),
  workerInstructions: z
    .string()
    .trim()
    .max(300, "Work instructions must be at most 300 characters.")
    .optional(),
});

type AssignFormValues = z.infer<typeof assignSchema>;

export function CoordinatorComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [events, setEvents] = useState<ComplaintEvent[]>([]);
  const [workUpdates, setWorkUpdates] = useState<WorkUpdate[]>([]);
  const [workers, setWorkers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [approving, setApproving] = useState(false);
  const [reworkOpen, setReworkOpen] = useState(false);
  const [requestingRework, setRequestingRework] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AssignFormValues>({
    resolver: zodResolver(assignSchema),
  });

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
        setError(err.message || "Unable to load complaint.");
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

  useEffect(() => {
    if (!profile?.departmentId) {
      return;
    }
    const unsubWorkers = subscribeDepartmentWorkers(
      profile.departmentId,
      (list) => setWorkers(list),
      () => {}
    );
    return unsubWorkers;
  }, [profile?.departmentId]);

  const assignedWorkerName = useMemo(() => {
    if (!complaint?.assignedWorkerId) {
      return null;
    }
    const found = workers.find((w) => w.uid === complaint.assignedWorkerId);
    return found ? found.fullName : complaint.assignedWorkerId;
  }, [complaint?.assignedWorkerId, workers]);

  const onAssign = async (values: AssignFormValues) => {
    if (!id) return;
    setActionError(null);
    setActionSuccess(null);
    try {
      await assignComplaint({
        complaintId: id,
        workerId: values.workerId,
        workerInstructions: values.workerInstructions,
      });
      setActionSuccess("Field worker assigned successfully.");
    } catch (err) {
      setActionError(formatFunctionError(err));
    }
  };

  const latestWorkUpdate = useMemo(() => {
    if (!complaint?.latestWorkUpdateId) {
      return workUpdates[0] ?? null;
    }
    return (
      workUpdates.find(
        (u) => u.workUpdateId === complaint.latestWorkUpdateId
      ) ??
      workUpdates[0] ??
      null
    );
  }, [complaint?.latestWorkUpdateId, workUpdates]);

  const handleRejectConfirm = async (reason: string) => {
    if (!id) return;
    setRejecting(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await rejectComplaint({ complaintId: id, reason });
      setRejectOpen(false);
      setActionSuccess("Complaint marked as rejected.");
    } catch (err) {
      setActionError(formatFunctionError(err));
    } finally {
      setRejecting(false);
    }
  };

  const handleApproveConfirm = async () => {
    if (!id) return;
    setApproving(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await approveWork(id);
      setApproveOpen(false);
      setActionSuccess("Work approved and complaint marked as resolved.");
    } catch (err) {
      setActionError(formatFunctionError(err));
    } finally {
      setApproving(false);
    }
  };

  const handleReworkConfirm = async (reason: string) => {
    if (!id) return;
    setRequestingRework(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await requestRework({ complaintId: id, reason });
      setReworkOpen(false);
      setActionSuccess(
        "Rework requested. The assigned worker has been notified on their task view."
      );
    } catch (err) {
      setActionError(formatFunctionError(err));
    } finally {
      setRequestingRework(false);
    }
  };

  return (
    <AppShell title="Complaint Review & Assignment">
      <div className="space-y-6">
        <Link
          to="/coordinator/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Department Queue</span>
        </Link>

        {loading ? (
          <LoadingState message="Loading complaint..." />
        ) : error ? (
          <ErrorState title="Could not load complaint" message={error} />
        ) : !complaint ? (
          <ErrorState
            title="Complaint not found"
            message="This complaint does not exist or belongs to another department."
          />
        ) : (
          <div className="space-y-6">
            {actionError ? (
              <div
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                role="alert"
              >
                {actionError}
              </div>
            ) : null}

            {actionSuccess ? (
              <div
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                role="status"
              >
                {actionSuccess}
              </div>
            ) : null}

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

              {assignedWorkerName ? (
                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                  <p className="font-medium text-slate-900">
                    Assigned Worker: {assignedWorkerName}
                  </p>
                  {complaint.workerInstructions ? (
                    <p className="mt-1 text-slate-600">
                      Instructions: {complaint.workerInstructions}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {complaint.status === "SUBMITTED" ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                <h3 className="text-base font-semibold text-slate-900">
                  Assign Field Worker or Reject
                </h3>

                <form
                  onSubmit={handleSubmit(onAssign)}
                  className="space-y-4"
                  noValidate
                >
                  <div>
                    <label
                      htmlFor="workerId"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Field worker
                    </label>
                    <select
                      id="workerId"
                      disabled={isSubmitting || rejecting}
                      defaultValue=""
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      {...register("workerId")}
                    >
                      <option value="" disabled>
                        {workers.length > 0
                          ? "Select an active department worker"
                          : "No active workers available in this department"}
                      </option>
                      {workers.map((worker) => (
                        <option key={worker.uid} value={worker.uid}>
                          {worker.fullName} ({worker.email})
                        </option>
                      ))}
                    </select>
                    {errors.workerId ? (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.workerId.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="workerInstructions"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Work instructions (optional)
                    </label>
                    <textarea
                      id="workerInstructions"
                      rows={3}
                      disabled={isSubmitting || rejecting}
                      placeholder="Optional guidance for the assigned worker (max 300 characters)..."
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      {...register("workerInstructions")}
                    />
                    {errors.workerInstructions ? (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.workerInstructions.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isSubmitting || rejecting}
                      onClick={() => setRejectOpen(true)}
                      className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      Reject complaint
                    </button>
                    <button
                      type="submit"
                      disabled={
                        isSubmitting || rejecting || workers.length === 0
                      }
                      className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSubmitting ? "Assigning..." : "Assign worker"}
                    </button>
                  </div>
                </form>
              </div>
            ) : null}

            {complaint.status === "COMPLETION_SUBMITTED" &&
            latestWorkUpdate ? (
              <div className="rounded-xl border border-purple-200 bg-white p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Review Submitted Completion
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Submitted by{" "}
                      <span className="font-medium text-slate-800">
                        {assignedWorkerName ?? latestWorkUpdate.workerId}
                      </span>{" "}
                      on {formatTimestamp(latestWorkUpdate.submittedAt)}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase text-slate-500">
                    Worker completion description
                  </p>
                  <p className="mt-1 text-sm text-slate-800 whitespace-pre-line">
                    {latestWorkUpdate.description}
                  </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-800">
                      Original Complaint Photographs
                    </h4>
                    <ImageGallery paths={complaint.originalImagePaths} />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-800">
                      Worker Completion Photographs
                    </h4>
                    <ImageGallery paths={latestWorkUpdate.imagePaths} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    disabled={approving || requestingRework}
                    onClick={() => setReworkOpen(true)}
                    className="rounded-lg border border-orange-300 bg-white px-4 py-2 text-sm font-semibold text-orange-800 hover:bg-orange-50 disabled:opacity-50"
                  >
                    Request rework
                  </button>
                  <button
                    type="button"
                    disabled={approving || requestingRework}
                    onClick={() => setApproveOpen(true)}
                    className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Approve and mark resolved
                  </button>
                </div>
              </div>
            ) : null}

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Original Photographs
              </h3>
              <ImageGallery paths={complaint.originalImagePaths} />
            </div>

            {workUpdates.length > 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                <h3 className="text-base font-semibold text-slate-900">
                  Work Submission History
                </h3>
                <div className="space-y-4">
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
                      {update.reviewReason ? (
                        <p className="text-xs font-medium text-orange-800">
                          Rework reason: {update.reviewReason}
                        </p>
                      ) : null}
                      <ImageGallery paths={update.imagePaths} />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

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

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Activity Timeline
              </h3>
              <ComplaintTimeline events={events} />
            </div>
          </div>
        )}
      </div>

      <ReasonDialog
        open={rejectOpen}
        title="Reject Complaint"
        description="Provide a clear reason for rejecting this submitted complaint. Rejected complaints cannot be reopened in this version."
        label="Rejection reason"
        confirmLabel="Confirm rejection"
        variant="danger"
        loading={rejecting}
        onConfirm={handleRejectConfirm}
        onCancel={() => setRejectOpen(false)}
      />

      <ConfirmDialog
        open={approveOpen}
        title="Approve and Mark Resolved"
        description="Confirm that the submitted completion work and photographs are satisfactory. Once resolved, this complaint becomes read-only."
        confirmLabel="Approve and mark resolved"
        variant="primary"
        loading={approving}
        onConfirm={handleApproveConfirm}
        onCancel={() => setApproveOpen(false)}
      />

      <ReasonDialog
        open={reworkOpen}
        title="Request Rework"
        description="Explain what needs to be corrected or completed. The assigned worker will see this feedback and submit a new work update."
        label="Rework instructions"
        confirmLabel="Request rework"
        variant="warning"
        loading={requestingRework}
        onConfirm={handleReworkConfirm}
        onCancel={() => setReworkOpen(false)}
      />
    </AppShell>
  );
}
