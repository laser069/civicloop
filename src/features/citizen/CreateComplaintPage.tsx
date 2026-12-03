"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "@/lib/router";
import { z } from "zod";
import {
  ImageUploader,
  type SelectedImageItem,
} from "../../components/complaints/ImageUploader";
import { AppShell } from "../../components/layout/AppShell";
import { LocationPicker } from "../../components/maps/LocationPicker";
import { useAuth } from "../../hooks/useAuth";
import {
  CATEGORY_LABELS,
  MAX_IMAGES_PER_SUBMISSION,
  MIN_IMAGES_PER_SUBMISSION,
} from "../../lib/constants";
import {
  createComplaintDraft,
  formatFunctionError,
  submitComplaint,
} from "../../services/complaint.service";
import {
  generateImageId,
  uploadImageWithProgress,
} from "../../services/upload.service";
import type { ComplaintCategory } from "../../types/complaint";

const complaintSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters.")
    .max(100, "Title must be at most 100 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters.")
    .max(500, "Description must be at most 500 characters."),
  category: z.enum(["GARBAGE", "ROAD_DAMAGE", "DRAINAGE", "WATER_LEAKAGE"], {
    required_error: "Please select a category.",
  }),
  addressDescription: z
    .string()
    .trim()
    .min(3, "Landmark or address description must be at least 3 characters.")
    .max(150, "Landmark or address description must be at most 150 characters."),
});

type ComplaintFormValues = z.infer<typeof complaintSchema>;

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS) as Array<
  [ComplaintCategory, string]
>;

export function CreateComplaintPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [coordsError, setCoordsError] = useState<string | null>(null);
  const [images, setImages] = useState<SelectedImageItem[]>([]);
  const [imagesError, setImagesError] = useState<string | null>(null);
  const [draftComplaintId, setDraftComplaintId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ComplaintFormValues>({
    resolver: zodResolver(complaintSchema),
  });

  const handleCoordsChange = (next: {
    latitude: number;
    longitude: number;
  }) => {
    setCoords(next);
    setCoordsError(null);
  };

  const handleImagesChange = (next: SelectedImageItem[]) => {
    setImages(next);
    setImagesError(null);
  };

  const onSubmit = async (values: ComplaintFormValues) => {
    if (!profile || submitting) {
      return;
    }

    let hasClientError = false;
    if (!coords) {
      setCoordsError("Please select a location on the map or use GPS.");
      hasClientError = true;
    }
    if (
      images.length < MIN_IMAGES_PER_SUBMISSION ||
      images.length > MAX_IMAGES_PER_SUBMISSION
    ) {
      setImagesError(
        `Please attach between ${MIN_IMAGES_PER_SUBMISSION} and ${MAX_IMAGES_PER_SUBMISSION} photographs.`
      );
      hasClientError = true;
    }
    if (hasClientError || !coords) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      let complaintId = draftComplaintId;
      if (!complaintId) {
        const draft = await createComplaintDraft({
          title: values.title,
          description: values.description,
          category: values.category,
          location: {
            latitude: coords.latitude,
            longitude: coords.longitude,
            addressDescription: values.addressDescription,
          },
        });
        complaintId = draft.complaintId;
        setDraftComplaintId(complaintId);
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

        const storagePath = `complaints/${complaintId}/original/${profile.uid}/${generateImageId(item.file)}`;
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
        setSubmitError(
          "One or more photographs failed to upload. Your draft is saved — click Submit again to retry."
        );
        return;
      }

      await submitComplaint({
        complaintId,
        imagePaths: uploadedPaths,
      });

      navigate(`/citizen/complaints/${complaintId}`, { replace: true });
    } catch (err) {
      setSubmitError(formatFunctionError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title="Report Public Issue">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          to="/citizen/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Complaints</span>
        </Link>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          noValidate
        >
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              New Complaint Details
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Provide accurate issue details, pin the location, and attach 1–3
              photographs. The responsible department is assigned automatically.
            </p>
          </div>

          {submitError ? (
            <div
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {submitError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="category"
              className="block text-sm font-medium text-slate-700"
            >
              Category
            </label>
            <select
              id="category"
              disabled={submitting || Boolean(draftComplaintId)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
              defaultValue=""
              {...register("category")}
            >
              <option value="" disabled>
                Select an issue category
              </option>
              {CATEGORY_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {errors.category ? (
              <p className="mt-1 text-xs text-red-600">
                {errors.category.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="title"
              className="block text-sm font-medium text-slate-700"
            >
              Title
            </label>
            <input
              id="title"
              type="text"
              placeholder="e.g., Large pothole near the main bus stop"
              disabled={submitting || Boolean(draftComplaintId)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
              {...register("title")}
            />
            {errors.title ? (
              <p className="mt-1 text-xs text-red-600">
                {errors.title.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="description"
              rows={4}
              placeholder="Describe the issue clearly (20–500 characters)..."
              disabled={submitting || Boolean(draftComplaintId)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
              {...register("description")}
            />
            {errors.description ? (
              <p className="mt-1 text-xs text-red-600">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">
              Location
            </label>
            <LocationPicker
              value={coords}
              onChange={handleCoordsChange}
              disabled={submitting || Boolean(draftComplaintId)}
            />
            {coordsError ? (
              <p className="text-xs text-red-600">{coordsError}</p>
            ) : null}

            <div>
              <label
                htmlFor="addressDescription"
                className="block text-sm font-medium text-slate-700"
              >
                Landmark / address description
              </label>
              <input
                id="addressDescription"
                type="text"
                placeholder="e.g., Opposite Gandhi Park main gate"
                disabled={submitting || Boolean(draftComplaintId)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
                {...register("addressDescription")}
              />
              {errors.addressDescription ? (
                <p className="mt-1 text-xs text-red-600">
                  {errors.addressDescription.message}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <ImageUploader
              items={images}
              onChange={handleImagesChange}
              disabled={submitting}
            />
            {imagesError ? (
              <p className="mt-1 text-xs text-red-600">{imagesError}</p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
            <Link
              to="/citizen/dashboard"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Submitting..."
                : draftComplaintId
                ? "Retry upload & submit"
                : "Submit complaint"}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
