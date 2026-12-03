import { tx } from "@/lib/server/store";
import {
  addEvent,
  loadComplaint,
  requireCoordinatorDepartment,
  requireStatus,
  transitionComplaint,
} from "@/lib/server/helpers";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { validateStringLength } from "@/lib/server/validation";

export const runtime = "nodejs";

export const POST = authedRoute<{ id: string }>(["COORDINATOR"], async (req, user, { id }) => {
  const body = await readJson(req);
  const reason = validateStringLength(body.reason, "Reason", 10, 300);
  const complaint = loadComplaint(id);
  requireCoordinatorDepartment(user, complaint);
  requireStatus(complaint, "SUBMITTED");

  tx(() => {
    transitionComplaint(complaint.complaintId, ["SUBMITTED"], { status: "REJECTED" });
    addEvent(complaint.complaintId, "COMPLAINT_REJECTED", user, `Complaint rejected: ${reason}`);
  });
  return ok({ complaintId: complaint.complaintId, status: "REJECTED" });
});
