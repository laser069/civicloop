import {
  findOne,
  tx,
  updateOne,
  WorkUpdateModel,
  type ServerUser,
  type WorkUpdate,
} from "./db";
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
export async function reviewWork(
  user: ServerUser,
  complaintId: string,
  body: Record<string, unknown>,
  decision: "APPROVED" | "REWORK_REQUESTED"
) {
  const reason =
    decision === "REWORK_REQUESTED"
      ? validateStringLength(body.reason, "Reason", 10, 300)
      : null;

  const complaint = await loadComplaint(complaintId);
  requireCoordinatorDepartment(user, complaint);
  requireStatus(complaint, "COMPLETION_SUBMITTED");

  const approved = decision === "APPROVED";
  const now = nowIso();
  await tx(async () => {
    const workUpdate = complaint.latestWorkUpdateId
      ? await findOne<WorkUpdate>(WorkUpdateModel, {
          complaintId: complaint.complaintId,
          workUpdateId: complaint.latestWorkUpdateId,
        })
      : null;
    if (!workUpdate || workUpdate.status !== "SUBMITTED") {
      throw new AppError("failed-precondition", "There is no submitted work update to review.");
    }

    await transitionComplaint(complaint.complaintId, ["COMPLETION_SUBMITTED"], {
      status: approved ? "RESOLVED" : "REWORK_REQUIRED",
      ...(approved ? { resolvedAt: now } : {}),
    });
    await updateOne(
      WorkUpdateModel,
      { complaintId: complaint.complaintId, workUpdateId: workUpdate.workUpdateId },
      {
        status: decision,
        reviewedAt: now,
        reviewedBy: user.uid,
        reviewDecision: decision,
        reviewReason: reason ?? workUpdate.reviewReason,
      }
    );
    await addEvent(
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
