import { tx } from "@/lib/server/db";
import { AppError } from "@/lib/server/errors";
import {
  addEvent,
  loadComplaint,
  nowIso,
  requireStatus,
  transitionComplaint,
} from "@/lib/server/helpers";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { getDepartmentForCategory, validateUploadedImages } from "@/lib/server/validation";

export const runtime = "nodejs";

export const POST = authedRoute<{ id: string }>(["CITIZEN"], async (req, user, { id }) => {
  const body = await readJson(req);
  const complaint = await loadComplaint(id);
  if (complaint.citizenId !== user.uid) {
    throw new AppError("permission-denied", "You can only submit your own complaints.");
  }
  requireStatus(complaint, "DRAFT");

  const imagePaths = await validateUploadedImages(
    body.imagePaths,
    `complaints/${complaint.complaintId}/original/${user.uid}/`
  );
  await tx(async () => {
    await transitionComplaint(
      complaint.complaintId,
      ["DRAFT"],
      {
        departmentId: getDepartmentForCategory(complaint.category),
        originalImagePaths: imagePaths,
        status: "SUBMITTED",
        submittedAt: nowIso(),
      },
      { citizenId: user.uid }
    );
    await addEvent(complaint.complaintId, "COMPLAINT_SUBMITTED", user, "Complaint submitted by citizen.");
  });
  return ok({ complaintId: complaint.complaintId, status: "SUBMITTED" });
});
