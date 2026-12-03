import { DEFAULT_PAGE_SIZE } from "@/lib/server/constants";
import { newId, nowIso } from "@/lib/server/helpers";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { ComplaintModel, findMany, insert, type ServerComplaint } from "@/lib/server/db";
import {
  validateCategory,
  validateLocation,
  validateStringLength,
} from "@/lib/server/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Role-scoped list: citizen = own, coordinator = own department, worker = assigned.
export const GET = authedRoute([], async (_req, user) => {
  let filter: Record<string, unknown>;
  if (user.role === "CITIZEN") filter = { citizenId: user.uid };
  else if (user.role === "COORDINATOR") {
    if (!user.departmentId) return ok([]);
    filter = { departmentId: user.departmentId };
  } else filter = { assignedWorkerId: user.uid };

  // _id breaks ties between complaints created in the same millisecond.
  const items = await findMany<ServerComplaint>(
    ComplaintModel,
    filter,
    { createdAt: -1, _id: -1 },
    DEFAULT_PAGE_SIZE
  );
  return ok(items);
});

export const POST = authedRoute(["CITIZEN"], async (req, user) => {
  const body = await readJson(req);
  const title = validateStringLength(body.title, "Title", 5, 100);
  const description = validateStringLength(body.description, "Description", 20, 500);
  const category = validateCategory(body.category);
  const location = validateLocation(body.location);

  const now = nowIso();
  const complaint: ServerComplaint = {
    complaintId: newId(),
    citizenId: user.uid,
    title,
    description,
    category,
    departmentId: null,
    status: "DRAFT",
    location,
    originalImagePaths: [],
    assignedWorkerId: null,
    assignedBy: null,
    assignedAt: null,
    workerInstructions: null,
    latestWorkUpdateId: null,
    createdAt: now,
    submittedAt: null,
    updatedAt: now,
    resolvedAt: null,
  };
  await insert(ComplaintModel, complaint);
  return ok({ complaintId: complaint.complaintId });
});
