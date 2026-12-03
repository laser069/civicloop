import { save, store, tx, type ServerUser } from "./store";
import { AppError } from "./errors";
import {
  addEvent,
  loadComplaint,
  nowIso,
  requireCoordinatorDepartment,
  requireStatus,
  transitionComplaint,
} from "./helpers";
import { ok } from "./http";
import { validateStringLength } from "./validation";

// Shared by approve / rework: coordinator reviews the latest submitted work update.
export function reviewWork(
  user: ServerUser,
  complaintId: string,
  body: Record<string, unknown>,
  decision: "APPROVED" | "REWORK_REQUESTED"
) {
  const reason =
    decision === "REWORK_REQUESTED"
      ? validateStringLength(body.reason, "Reason", 10, 300)
      : null;

  const complaint = loadComplaint(complaintId);
  requireCoordinatorDepartment(user, complaint);
  requireStatus(complaint, "COMPLETION_SUBMITTED");

  const approved = decision === "APPROVED";
  const now = nowIso();
  tx(() => {
    const workUpdate = store().workUpdates.find(
      (w) =>
        w.complaintId === complaint.complaintId &&
        w.workUpdateId === complaint.latestWorkUpdateId
    );
    if (!workUpdate || workUpdate.status !== "SUBMITTED") {
      throw new AppError("failed-precondition", "There is no submitted work update to review.");
    }

    transitionComplaint(complaint.complaintId, ["COMPLETION_SUBMITTED"], {
      status: approved ? "RESOLVED" : "REWORK_REQUIRED",
      ...(approved ? { resolvedAt: now } : {}),
    });
    Object.assign(workUpdate, {
      status: decision,
      reviewedAt: now,
      reviewedBy: user.uid,
      reviewDecision: decision,
      reviewReason: reason ?? workUpdate.reviewReason,
    });
    save();
    addEvent(
      complaint.complaintId,
      approved ? "WORK_APPROVED" : "REWORK_REQUESTED",
      user,
      approved
        ? "Coordinator approved completed work and marked complaint resolved."
        : `Rework requested: ${reason}`
    );
  });
  return ok({
    complaintId: complaint.complaintId,
    status: approved ? "RESOLVED" : "REWORK_REQUIRED",
  });
}
