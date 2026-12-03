import {
  loadComplaint,
  loadReadableComplaint,
  newId,
  nowIso,
  requireAssignedWorker,
  requireStatus,
} from "@/lib/server/helpers";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { findMany, insert, WorkUpdateModel, type WorkUpdate } from "@/lib/server/db";
import { validateStringLength } from "@/lib/server/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute<{ id: string }>([], async (_req, user, { id }) => {
  await loadReadableComplaint(user, id);
  const updates = await findMany<WorkUpdate>(
    WorkUpdateModel,
    { complaintId: id },
    { createdAt: -1, _id: -1 }
  );
  return ok(updates);
});

export const POST = authedRoute<{ id: string }>(["WORKER"], async (req, user, { id }) => {
  const body = await readJson(req);
  const description = validateStringLength(body.description, "Completion description", 20, 500);
  const complaint = await loadComplaint(id);
  requireAssignedWorker(user, complaint);
  requireStatus(complaint, "IN_PROGRESS");

  const workUpdateId = newId();
  await insert(WorkUpdateModel, {
    workUpdateId,
    complaintId: complaint.complaintId,
    workerId: user.uid,
    description,
    status: "DRAFT",
    imagePaths: [],
    createdAt: nowIso(),
    submittedAt: null,
    reviewedAt: null,
    reviewedBy: null,
    reviewDecision: null,
    reviewReason: null,
  });
  return ok({ workUpdateId });
});
