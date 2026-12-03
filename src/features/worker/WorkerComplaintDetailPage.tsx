"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, ArrowLeft, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "@/lib/router";
import { z } from "zod";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { ComplaintTimeline } from "../../components/complaints/ComplaintTimeline";
import { ImageGallery } from "../../components/complaints/ImageGallery";
import {
  ImageUploader,
  type SelectedImageItem,
} from "../../components/complaints/ImageUploader";
import { StatusBadge } from "../../components/complaints/StatusBadge";
import { AppShell } from "../../components/layout/AppShell";
import { LocationMap } from "../../components/maps/LocationMap";
import { useAuth } from "../../hooks/useAuth";
import {
  CATEGORY_LABELS,
  MAX_IMAGES_PER_SUBMISSION,
  MIN_IMAGES_PER_SUBMISSION,
} from "../../lib/constants";
import {
  formatFunctionError,
  subscribeComplaint,
  subscribeComplaintEvents,
  subscribeWorkUpdates,
} from "../../services/complaint.service";
import {
  generateImageId,
  uploadImageWithProgress,
} from "../../services/upload.service";
import {
  createWorkUpdateDraft,
  startWork,
  submitWorkUpdate,
} from "../../services/worker.service";
import type { Complaint, ComplaintEvent } from "../../types/complaint";
import type { WorkUpdate } from "../../types/work-update";
import { formatTimestamp } from "../../utils/formatters";

const completionSchema = z.object({
  description: z
    .string()
    .trim()
    .min(20, "Completion description must be at least 20 characters.")
    .max(500, "Completion description must be at most 500 characters."),
});

type CompletionFormValues = z.infer<typeof completionSchema>;

export function WorkerComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [events, setEvents] = useState<ComplaintEvent[]>([]);
  const [workUpdates, setWorkUpdates] = useState<WorkUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const [images, setImages] = useState<SelectedImageItem[]>([]);
  const [imagesError, setImagesError] = useState<string | null>(null);
  const [draftWorkUpdateId, setDraftWorkUpdateId] = useState<string | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CompletionFormValues>({
    resolver: zodResolver(completionSchema),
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
        setError(err.message || "Unable to load task.");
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

  const latestReworkReason = useMemo(() => {
    const reworkUpdate = workUpdates.find(
      (u) => u.reviewDecision === "REWORK_REQUESTED" && u.reviewReason
    );
    return reworkUpdate?.reviewReason ?? null;
  }, [workUpdates]);

  const handleStartWork = async () => {
    if (!id || starting) return;
    setStarting(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await startWork(id);
      setActionSuccess("Task started. You can now upload completion evidence.");
    } catch (err) {
      setActionError(formatFunctionError(err));
    } finally {
      setStarting(false);
    }
  };

  const handleCompletionSubmit = async (values: CompletionFormValues) => {
    if (!id || !profile || submitting) return;

    if (
      images.length < MIN_IMAGES_PER_SUBMISSION ||
      images.length > MAX_IMAGES_PER_SUBMISSION
    ) {
      setImagesError(
        `Please attach between ${MIN_IMAGES_PER_SUBMISSION} and ${MAX_IMAGES_PER_SUBMISSION} completion photographs.`
      );
      return;
    }

    setSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      let workUpdateId = draftWorkUpdateId;
      if (!workUpdateId) {
        const draft = await createWorkUpdateDraft({
          complaintId: id,
          description: values.description,
        });
        workUpdateId = draft.workUpdateId;
        setDraftWorkUpdateId(workUpdateId);
      }

      const currentItems = [...images];
      const uploadedPaths: string[] = [];
      let uploadFailed = false;

      for (let i = 0; i < currentItems.length; i += 1) {
        const item = currentItems[i];
        if (item.uploadedPath) {
          uploadedPaths.push(item.uploadedPath);
          continue;
        }

        const storagePath = `complaints/${id}/workUpdates/${workUpdateId}/${profile.uid}/${generateImageId(item.file)}`;
        currentItems[i] = { ...item, error: null };
        setImages([...currentItems]);

        try {
          const savedPath = await uploadImageWithProgress(
            storagePath,
            item.file,
            (percent) => {
              currentItems[i] = { ...currentItems[i], progress: percent };
              setImages([...currentItems]);
            }
          );
          currentItems[i] = {
            ...currentItems[i],
            progress: 100,
            uploadedPath: savedPath,
            error: null,
          };
          setImages([...currentItems]);
          uploadedPaths.push(savedPath);
        } catch (err) {
          uploadFailed = true;
          currentItems[i] = {
            ...currentItems[i],
            error:
              err instanceof Error ? err.message : "Image upload failed.",
          };
          setImages([...currentItems]);
        }
      }

      if (uploadFailed || uploadedPaths.length !== currentItems.length) {
        setActionError(
          "One or more completion photographs failed to upload. Click Submit for review again to retry."
        );
        return;
      }

      await submitWorkUpdate({
        complaintId: id,
        workUpdateId,
        imagePaths: uploadedPaths,
      });

      setDraftWorkUpdateId(null);
      setImages([]);
      reset();
      setActionSuccess(
        "Completion submitted. Waiting for coordinator review."
      );
    } catch (err) {
      setActionError(formatFunctionError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title="Task Details">
      <div className="space-y-6">
        <Link
          to="/worker/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Assigned Tasks</span>
        </Link>

        {loading ? (
          <LoadingState message="Loading task details..." />
        ) : error ? (
          <ErrorState title="Could not load task" message={error} />
        ) : !complaint ? (
          <ErrorState
            title="Task not found"
            message="This complaint does not exist or is not assigned to you."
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

            {latestReworkReason &&
            (complaint.status === "REWORK_REQUIRED" ||
              complaint.status === "IN_PROGRESS") ? (
              <div
                className="rounded-xl border border-orange-300 bg-orange-50 p-5"
                role="alert"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-orange-700 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-orange-950">
                      Rework requested by coordinator
                    </h3>
                    <p className="mt-1 text-sm text-orange-900">
                      {latestReworkReason}
                    </p>
                  </div>
                </div>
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

              <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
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
                    Assigned At
                  </dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {formatTimestamp(complaint.assignedAt)}
                  </dd>
                </div>
              </dl>

              {complaint.workerInstructions ? (
                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/70 p-4 text-sm">
                  <p className="font-semibold text-blue-950">
                    Coordinator Instructions
                  </p>
                  <p className="mt-1 text-blue-900">
                    {complaint.workerInstructions}
                  </p>
                </div>
              ) : null}

              {complaint.status === "ASSIGNED" ||
              complaint.status === "REWORK_REQUIRED" ? (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    disabled={starting}
                    onClick={handleStartWork}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Play className="h-4 w-4" />
                    <span>
                      {starting
                        ? "Starting..."
                        : complaint.status === "REWORK_REQUIRED"
                        ? "Start rework"
                        : "Start work"}
                    </span>
                  </button>
                </div>
              ) : null}
            </div>

            {complaint.status === "IN_PROGRESS" ? (
              <form
                onSubmit={handleSubmit(handleCompletionSubmit)}
                className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
                noValidate
              >
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Submit Completed Work
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Describe the work performed and upload 1–3 completion
                    photographs for coordinator review.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="completion-description"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Completion description
                  </label>
                  <textarea
                    id="completion-description"
                    rows={4}
                    disabled={submitting || Boolean(draftWorkUpdateId)}
                    placeholder="Describe the repair or cleanup completed (20–500 characters)..."
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
                    {...register("description")}
                  />
                  {errors.description ? (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.description.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <ImageUploader
                    items={images}
                    onChange={(next) => {
                      setImages(next);
                      setImagesError(null);
                    }}
                    disabled={submitting}
                    label="Completion photographs (1 to 3 images)"
                  />
                  {imagesError ? (
                    <p className="mt-1 text-xs text-red-600">{imagesError}</p>
                  ) : null}
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting
                      ? "Submitting..."
                      : draftWorkUpdateId
                      ? "Retry upload & submit"
                      : "Submit for review"}
                  </button>
                </div>
              </form>
            ) : null}

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Original Complaint Photographs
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
                  Submitted Work Updates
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
                          Coordinator feedback: {update.reviewReason}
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
