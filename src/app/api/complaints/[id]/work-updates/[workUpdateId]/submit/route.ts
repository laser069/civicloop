import { AppError } from "@/lib/server/errors";
import {
  addEvent,
  loadComplaint,
  nowIso,
  requireAssignedWorker,
  requireStatus,
  transitionComplaint,
} from "@/lib/server/helpers";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { findOne, tx, updateOne, WorkUpdateModel, type WorkUpdate } from "@/lib/server/db";
import { validateUploadedImages } from "@/lib/server/validation";

export const runtime = "nodejs";

export const POST = authedRoute<{ id: string; workUpdateId: string }>(
  ["WORKER"],
  async (req, user, { id, workUpdateId }) => {
    const body = await readJson(req);
    const complaint = await loadComplaint(id);
    requireAssignedWorker(user, complaint);
    requireStatus(complaint, "IN_PROGRESS");

    const workUpdate = await findOne<WorkUpdate>(WorkUpdateModel, {
      complaintId: id,
      workUpdateId,
    });
    if (!workUpdate) throw new AppError("not-found", "Work update not found.");
    if (workUpdate.workerId !== user.uid) {
      throw new AppError("permission-denied", "You can only submit your own work updates.");
    }
    if (workUpdate.status !== "DRAFT") {
      throw new AppError("failed-precondition", "Only draft work updates can be submitted.");
    }

    const imagePaths = await validateUploadedImages(
      body.imagePaths,
      `complaints/${id}/workUpdates/${workUpdateId}/${user.uid}/`
    );

    // One transaction: if any step fails, nothing is left half-submitted.
    await tx(async () => {
      // Atomic claim: only a still-DRAFT update can be submitted.
      const claimed = await updateOne(
        WorkUpdateModel,
        { complaintId: id, workUpdateId, status: "DRAFT" },
        { status: "SUBMITTED", imagePaths, submittedAt: nowIso() }
      );
      if (claimed.matchedCount === 0) {
        throw new AppError("failed-precondition", "Only draft work updates can be submitted.");
      }
      await transitionComplaint(
        id,
        ["IN_PROGRESS"],
        { latestWorkUpdateId: workUpdateId, status: "COMPLETION_SUBMITTED" },
        { assignedWorkerId: user.uid }
      );
      await addEvent(
        id,
        "WORK_UPDATE_SUBMITTED",
        user,
        "Field worker submitted completion evidence for review."
      );
    });
    return ok({ complaintId: id, workUpdateId, status: "COMPLETION_SUBMITTED" });
  }
);
