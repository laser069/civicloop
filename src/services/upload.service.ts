"use client";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from "../lib/constants";
import { ApiError, apiAuthHeaders, apiUrl } from "../lib/api";

export function validateImageFile(file: File): string | null {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return `${file.name}: Only JPEG, PNG, and WebP images are allowed.`;
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    return `${file.name}: Image must be 5 MB or smaller.`;
  }
  return null;
}

function getExtensionForMime(mimeType: string): string {
  switch (mimeType) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "jpg";
  }
}

export function generateImageId(file: File): string {
  const uuid =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${uuid}.${getExtensionForMime(file.type)}`;
}

// Uploads via XHR (fetch has no upload progress). Resolves with the stored path.
export function uploadImageWithProgress(
  storagePath: string,
  file: File,
  onProgress: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("path", storagePath);
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", apiUrl("/uploads"));
    Object.entries(apiAuthHeaders()).forEach(([key, value]) =>
      xhr.setRequestHeader(key, value)
    );

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onerror = () =>
      reject(
        new ApiError(
          "network-error",
          "Unable to reach the server. Check that the API is running.",
          0
        )
      );
    xhr.onload = () => {
      let body: { success?: boolean; error?: { code: string; message: string } } =
        {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // fall through to the generic error
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.success) {
        onProgress(100);
        resolve(storagePath);
        return;
      }
      reject(
        new ApiError(
          body.error?.code ?? "upload-failed",
          body.error?.message ?? "Image upload failed.",
          xhr.status
        )
      );
    };
    xhr.send(form);
  });
}

// Images require auth, so they're fetched with the token and shown as blob URLs.
const blobUrlCache = new Map<string, string>();

export function clearImageCache(): void {
  blobUrlCache.forEach((url) => URL.revokeObjectURL(url));
  blobUrlCache.clear();
}

export async function getStorageImageUrl(storagePath: string): Promise<string> {
  const cached = blobUrlCache.get(storagePath);
  if (cached) {
    return cached;
  }
  const response = await fetch(apiUrl(`/uploads/${storagePath}`), {
    headers: apiAuthHeaders(),
  });
  if (!response.ok) {
    throw new ApiError("image-unavailable", "Image could not be loaded.", response.status);
  }
  const url = URL.createObjectURL(await response.blob());
  blobUrlCache.set(storagePath, url);
  return url;
}
