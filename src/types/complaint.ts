import type { DepartmentId, UserRole } from "./user";

export type ComplaintCategory =
  | "GARBAGE"
  | "ROAD_DAMAGE"
  | "DRAINAGE"
  | "WATER_LEAKAGE";

export type ComplaintStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "COMPLETION_SUBMITTED"
  | "REWORK_REQUIRED"
  | "RESOLVED"
  | "REJECTED";

export interface ComplaintLocation {
  latitude: number;
  longitude: number;
  addressDescription: string;
}

export interface Complaint {
  complaintId: string;
  citizenId: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  departmentId: DepartmentId | null;
  status: ComplaintStatus;
  location: ComplaintLocation;
  originalImagePaths: string[];
  assignedWorkerId: string | null;
  assignedBy: string | null;
  assignedAt: string | null;
  workerInstructions: string | null;
  latestWorkUpdateId: string | null;
  createdAt: string | null;
  submittedAt: string | null;
  updatedAt: string | null;
  resolvedAt: string | null;
}

export type ComplaintEventType =
  | "COMPLAINT_SUBMITTED"
  | "COMPLAINT_REJECTED"
  | "WORKER_ASSIGNED"
  | "WORK_STARTED"
  | "WORK_UPDATE_SUBMITTED"
  | "WORK_APPROVED"
  | "REWORK_REQUESTED"
  | "REWORK_STARTED";

export interface ComplaintEvent {
  eventId: string;
  type: ComplaintEventType;
  actorId: string;
  actorRole: UserRole;
  message: string;
  createdAt: string | null;
}
