import { tx } from "@/lib/server/db";
import {
  addEvent,
  loadComplaint,
  requireAssignedWorker,
  requireStatus,
  transitionComplaint,
} from "@/lib/server/helpers";
import { authedRoute, ok } from "@/lib/server/http";

export const runtime = "nodejs";

export const POST = authedRoute<{ id: string }>(["WORKER"], async (_req, user, { id }) => {
  const complaint = await loadComplaint(id);
  requireAssignedWorker(user, complaint);
  requireStatus(complaint, "ASSIGNED", "REWORK_REQUIRED");

  const isRework = complaint.status === "REWORK_REQUIRED";
  await tx(async () => {
    await transitionComplaint(
      complaint.complaintId,
      ["ASSIGNED", "REWORK_REQUIRED"],
      { status: "IN_PROGRESS" },
      { assignedWorkerId: user.uid }
    );
    await addEvent(
      complaint.complaintId,
      isRework ? "REWORK_STARTED" : "WORK_STARTED",
      user,
      isRework ? "Field worker started rework." : "Field worker started work."
    );
  });
  return ok({ complaintId: complaint.complaintId, status: "IN_PROGRESS" });
});
