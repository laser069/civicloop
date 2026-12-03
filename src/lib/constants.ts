import type { ComplaintCategory, ComplaintStatus } from "../types/complaint";
import type { DepartmentId, UserRole } from "../types/user";

export const CATEGORY_TO_DEPARTMENT: Record<ComplaintCategory, DepartmentId> = {
  GARBAGE: "SANITATION",
  ROAD_DAMAGE: "ROAD_INFRASTRUCTURE",
  DRAINAGE: "DRAINAGE",
  WATER_LEAKAGE: "WATER_MANAGEMENT",
} as const;

export const CATEGORY_LABELS: Record<ComplaintCategory, string> = {
  GARBAGE: "Garbage and waste",
  ROAD_DAMAGE: "Road damage and potholes",
  DRAINAGE: "Drainage blockage",
  WATER_LEAKAGE: "Water leakage",
};

export const DEPARTMENT_LABELS: Record<DepartmentId, string> = {
  SANITATION: "Sanitation",
  ROAD_INFRASTRUCTURE: "Road Infrastructure",
  DRAINAGE: "Drainage",
  WATER_MANAGEMENT: "Water Management",
};

export const STATUS_LABELS: Record<ComplaintStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In progress",
  COMPLETION_SUBMITTED: "Waiting for coordinator review",
  REWORK_REQUIRED: "Rework required",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
};

export const ROLE_DASHBOARD_PATH: Record<UserRole, string> = {
  CITIZEN: "/citizen/dashboard",
  COORDINATOR: "/coordinator/dashboard",
  WORKER: "/worker/dashboard",
};

export const MAX_IMAGES_PER_SUBMISSION = 3;
export const MIN_IMAGES_PER_SUBMISSION = 1;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const DEFAULT_PAGE_SIZE = 25;
