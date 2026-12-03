import {
  loadComplaint,
  loadReadableComplaint,
  newId,
  nowIso,
  requireAssignedWorker,
  requireStatus,
} from "@/lib/server/helpers";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { save, store } from "@/lib/server/store";
import { validateStringLength } from "@/lib/server/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute<{ id: string }>([], (_req, user, { id }) => {
  loadReadableComplaint(user, id);
  // Reverse first so ties on createdAt keep newest-inserted first (sort is stable).
  const updates = store()
    .workUpdates.filter((w) => w.complaintId === id)
    .reverse()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok(updates);
});

export const POST = authedRoute<{ id: string }>(["WORKER"], async (req, user, { id }) => {
  const body = await readJson(req);
  const description = validateStringLength(body.description, "Completion description", 20, 500);
  const complaint = loadComplaint(id);
  requireAssignedWorker(user, complaint);
  requireStatus(complaint, "IN_PROGRESS");

  const workUpdateId = newId();
  store().workUpdates.push({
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
  save();
  return ok({ workUpdateId });
});
