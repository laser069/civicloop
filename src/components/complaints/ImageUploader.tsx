"use client";
import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGES_PER_SUBMISSION,
} from "../../lib/constants";
import { validateImageFile } from "../../services/upload.service";
import { formatFileSize } from "../../utils/formatters";

export interface SelectedImageItem {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  uploadedPath: string | null;
  error: string | null;
}

interface ImageUploaderProps {
  items: SelectedImageItem[];
  onChange: (items: SelectedImageItem[]) => void;
  disabled?: boolean;
  label?: string;
}

export function ImageUploader({
  items,
  onChange,
  disabled = false,
  label = "Photographs (1 to 3 images)",
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      return;
    }

    const remainingSlots = MAX_IMAGES_PER_SUBMISSION - items.length;
    const nextItems = [...items];
    const validationErrors: string[] = [];

    for (const file of Array.from(fileList).slice(0, remainingSlots)) {
      const err = validateImageFile(file);
      if (err) {
        validationErrors.push(err);
        continue;
      }
      nextItems.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        uploadedPath: null,
        error: null,
      });
    }

    if (fileList.length > remainingSlots) {
      validationErrors.push(
        `Maximum ${MAX_IMAGES_PER_SUBMISSION} images allowed.`
      );
    }

    onChange(nextItems);
    if (inputRef.current) {
      inputRef.current.value = "";
    }

    if (validationErrors.length > 0) {
      window.alert(validationErrors.join("\n"));
    }
  };

  const handleRemove = (id: string) => {
    const target = items.find((i) => i.id === id);
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChange(items.filter((i) => i.id !== id));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-sm font-medium text-slate-700">
          {label}
        </label>
        <span className="text-xs text-slate-500">
          {items.length}/{MAX_IMAGES_PER_SUBMISSION} selected (JPEG, PNG, WebP,
          max 5 MB)
        </span>
      </div>

      {items.length < MAX_IMAGES_PER_SUBMISSION ? (
        <div>
          <input
            ref={inputRef}
            type="file"
            accept={ALLOWED_IMAGE_MIME_TYPES.join(",")}
            multiple
            disabled={disabled}
            onChange={handleFileSelect}
            className="hidden"
            id="civicloop-image-upload"
          />
          <label
            htmlFor="civicloop-image-upload"
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40 ${
              disabled ? "pointer-events-none opacity-60" : ""
            }`}
          >
            <ImagePlus className="h-7 w-7 text-slate-500" />
            <span className="mt-2 text-sm font-medium text-slate-700">
              Select photographs
            </span>
            <span className="mt-0.5 text-xs text-slate-500">
              Add 1 to 3 photos (JPEG, PNG, or WebP up to 5 MB each)
            </span>
          </label>
        </div>
      ) : null}

      {items.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="relative aspect-4/3 bg-slate-100">
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-full w-full object-cover"
                />
                {!disabled && !item.uploadedPath ? (
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    className="absolute right-2 top-2 rounded-lg bg-slate-900/75 p-1.5 text-white hover:bg-red-600"
                    aria-label={`Remove ${item.file.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <div className="p-2.5 text-xs">
                <p className="truncate font-medium text-slate-800">
                  {item.file.name}
                </p>
                <p className="text-slate-500">
                  {formatFileSize(item.file.size)}
                </p>

                {item.progress > 0 && item.progress < 100 ? (
                  <div className="mt-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full bg-blue-600 transition-all"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <p className="mt-1 text-blue-700">
                      Uploading {item.progress}%
                    </p>
                  </div>
                ) : null}

                {item.uploadedPath ? (
                  <p className="mt-1 font-medium text-emerald-700">Uploaded</p>
                ) : null}

                {item.error ? (
                  <p className="mt-1 font-medium text-red-600">
                    Failed: {item.error}
                  </p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
