import fs from "node:fs/promises";
import {
  ALLOWED_CATEGORIES,
  CATEGORY_TO_DEPARTMENT,
  MAX_IMAGES_PER_SUBMISSION,
  MIN_IMAGES_PER_SUBMISSION,
} from "./constants";
import { AppError } from "./errors";
import { resolveUploadPath } from "./storage";

export function validateStringLength(value: unknown, fieldName: string, min: number, max: number) {
  if (typeof value !== "string") {
    throw new AppError("invalid-argument", `${fieldName} must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new AppError(
      "invalid-argument",
      `${fieldName} must be between ${min} and ${max} characters.`
    );
  }
  return trimmed;
}

export function validateCategory(value: unknown): string {
  if (typeof value !== "string" || !ALLOWED_CATEGORIES.includes(value)) {
    throw new AppError("invalid-argument", "Invalid complaint category.");
  }
  return value;
}

export function getDepartmentForCategory(category: string): string {
  const departmentId = CATEGORY_TO_DEPARTMENT[category];
  if (!departmentId) {
    throw new AppError("invalid-argument", "Unsupported complaint category.");
  }
  return departmentId;
}

export function validateLocation(value: unknown) {
  if (!value || typeof value !== "object") {
    throw new AppError("invalid-argument", "Location is required.");
  }
  const v = value as Record<string, unknown>;
  const { latitude, longitude } = v;
  if (typeof latitude !== "number" || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new AppError("invalid-argument", "Latitude must be a valid number between -90 and 90.");
  }
  if (typeof longitude !== "number" || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new AppError("invalid-argument", "Longitude must be a valid number between -180 and 180.");
  }
  const addressDescription = validateStringLength(
    v.addressDescription,
    "Landmark/address description",
    3,
    150
  );
  return { latitude, longitude, addressDescription };
}

// Checks shape/prefix of submitted image paths, then that each file was uploaded.
// Type and size are enforced at upload time (api/uploads).
export async function validateUploadedImages(rawPaths: unknown, expectedPrefix: string) {
  if (!Array.isArray(rawPaths)) {
    throw new AppError("invalid-argument", "Image paths must be provided as an array.");
  }
  if (rawPaths.length < MIN_IMAGES_PER_SUBMISSION || rawPaths.length > MAX_IMAGES_PER_SUBMISSION) {
    throw new AppError(
      "invalid-argument",
      `Between ${MIN_IMAGES_PER_SUBMISSION} and ${MAX_IMAGES_PER_SUBMISSION} images are required.`
    );
  }

  const paths: string[] = [];
  const seen = new Set<string>();
  for (const rawPath of rawPaths) {
    if (typeof rawPath !== "string") {
      throw new AppError("invalid-argument", "Invalid image path.");
    }
    const p = rawPath.trim();
    if (
      !p.startsWith(expectedPrefix) ||
      p.length <= expectedPrefix.length ||
      p.includes("..") ||
      p.endsWith("/")
    ) {
      throw new AppError("invalid-argument", "Image path does not match the required upload folder.");
    }
    if (seen.has(p)) {
      throw new AppError("invalid-argument", "Duplicate image paths found.");
    }
    seen.add(p);
    paths.push(p);
  }

  for (const p of paths) {
    try {
      const stat = await fs.stat(resolveUploadPath(p));
      if (!stat.isFile()) throw new Error("not a file");
    } catch {
      throw new AppError(
        "failed-precondition",
        "One or more uploaded images could not be found in storage."
      );
    }
  }
  return paths;
}
