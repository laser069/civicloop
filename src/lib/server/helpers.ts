import crypto from "node:crypto";
import { AppError } from "./errors";
import { save, store, type ServerComplaint, type ServerUser } from "./store";

export const newId = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();

export function loadComplaint(complaintId: string): ServerComplaint {
  const complaint = store().complaints.find((c) => c.complaintId === complaintId);
  if (!complaint) throw new AppError("not-found", "Complaint not found.");
  return complaint;
}

// Who may read a complaint: its citizen, the coordinator of its department,
// or the worker assigned to it.
export function canReadComplaint(user: ServerUser, complaint: ServerComplaint) {
  switch (user.role) {
    case "CITIZEN":
      return complaint.citizenId === user.uid;
    case "COORDINATOR":
      return Boolean(user.departmentId) && complaint.departmentId === user.departmentId;
    case "WORKER":
      return complaint.assignedWorkerId === user.uid;
    default:
      return false;
  }
}

export function loadReadableComplaint(user: ServerUser, complaintId: string) {
  const complaint = loadComplaint(complaintId);
  if (!canReadComplaint(user, complaint)) {
    throw new AppError(
      "permission-denied",
      "You do not have permission to view this complaint."
    );
  }
  return complaint;
}

export function requireCoordinatorDepartment(user: ServerUser, complaint: ServerComplaint) {
  if (!user.departmentId || complaint.departmentId !== user.departmentId) {
    throw new AppError("permission-denied", "This complaint belongs to a different department.");
  }
}

export function requireAssignedWorker(user: ServerUser, complaint: ServerComplaint) {
  if (complaint.assignedWorkerId !== user.uid) {
    throw new AppError("permission-denied", "You are not assigned to this complaint.");
  }
}

export function requireStatus(complaint: ServerComplaint, ...statuses: string[]) {
  if (!statuses.includes(complaint.status)) {
    throw new AppError(
      "failed-precondition",
      `This action is not allowed while the complaint is ${complaint.status}.`
    );
  }
}

// Appends to the activity timeline (call inside tx() with the related writes).
export function addEvent(complaintId: string, type: string, user: ServerUser, message: string) {
  store().events.push({
    eventId: newId(),
    complaintId,
    type,
    actorId: user.uid,
    actorRole: user.role,
    message,
    createdAt: nowIso(),
  });
  save();
}

type ComplaintChanges = Partial<
  Pick<
    ServerComplaint,
    | "status"
    | "departmentId"
    | "originalImagePaths"
    | "submittedAt"
    | "assignedWorkerId"
    | "assignedBy"
    | "assignedAt"
    | "workerInstructions"
    | "latestWorkUpdateId"
    | "resolvedAt"
  >
>;

// Guarded status transition: only applies if the complaint is currently in one
// of `fromStatuses` and matches every `expect` field, so a stale request fails
// instead of overwriting. Call inside tx() together with related writes.
export function transitionComplaint(
  complaintId: string,
  fromStatuses: string[],
  set: ComplaintChanges,
  expect: Partial<Pick<ServerComplaint, "citizenId" | "assignedWorkerId">> = {}
) {
  const complaint = store().complaints.find((c) => c.complaintId === complaintId);
  const matches =
    complaint &&
    fromStatuses.includes(complaint.status) &&
    Object.entries(expect).every(
      ([key, value]) => complaint[key as keyof ServerComplaint] === value
    );
  if (!complaint || !matches) {
    throw new AppError(
      "failed-precondition",
      "The complaint was changed by someone else. Please refresh and try again."
    );
  }
  Object.assign(complaint, set, { updatedAt: nowIso() });
  save();
}
