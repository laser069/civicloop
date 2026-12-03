import { store, tx } from "@/lib/server/store";
import { AppError } from "@/lib/server/errors";
import {
  addEvent,
  loadComplaint,
  nowIso,
  requireCoordinatorDepartment,
  requireStatus,
  transitionComplaint,
} from "@/lib/server/helpers";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { validateStringLength } from "@/lib/server/validation";

export const runtime = "nodejs";

export const POST = authedRoute<{ id: string }>(["COORDINATOR"], async (req, user, { id }) => {
  const body = await readJson(req);
  const workerId = validateStringLength(body.workerId, "Worker ID", 1, 128);
  let workerInstructions: string | null = null;
  const raw = body.workerInstructions;
  if (typeof raw === "string" && raw.trim().length > 0) {
    workerInstructions = validateStringLength(raw, "Work instructions", 1, 300);
  } else if (raw !== undefined && raw !== null && typeof raw !== "string") {
    throw new AppError("invalid-argument", "Work instructions must be a string.");
  }

  const complaint = loadComplaint(id);
  requireCoordinatorDepartment(user, complaint);
  requireStatus(complaint, "SUBMITTED");

  const worker = store().users.find((u) => u.uid === workerId);
  if (
    !worker ||
    worker.role !== "WORKER" ||
    !worker.isActive ||
    worker.departmentId !== complaint.departmentId
  ) {
    throw new AppError(
      "failed-precondition",
      "Selected worker must be an active field worker in the same department."
    );
  }

  tx(() => {
    transitionComplaint(complaint.complaintId, ["SUBMITTED"], {
      assignedWorkerId: worker.uid,
      assignedBy: user.uid,
      assignedAt: nowIso(),
      workerInstructions,
      status: "ASSIGNED",
    });
    addEvent(
      complaint.complaintId,
      "WORKER_ASSIGNED",
      user,
      `Assigned to field worker ${worker.fullName}.`
    );
  });
  return ok({ complaintId: complaint.complaintId, status: "ASSIGNED" });
});
