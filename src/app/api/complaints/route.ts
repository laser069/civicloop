import { DEFAULT_PAGE_SIZE } from "@/lib/server/constants";
import { newId, nowIso } from "@/lib/server/helpers";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { save, store, type ServerComplaint } from "@/lib/server/store";
import {
  validateCategory,
  validateLocation,
  validateStringLength,
} from "@/lib/server/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Role-scoped list: citizen = own, coordinator = own department, worker = assigned.
export const GET = authedRoute([], (_req, user) => {
  const visible = (c: ServerComplaint) => {
    if (user.role === "CITIZEN") return c.citizenId === user.uid;
    if (user.role === "COORDINATOR") {
      return Boolean(user.departmentId) && c.departmentId === user.departmentId;
    }
    return c.assignedWorkerId === user.uid;
  };
  // Reverse first so ties on createdAt keep newest-inserted first (sort is stable).
  const items = store()
    .complaints.filter(visible)
    .reverse()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, DEFAULT_PAGE_SIZE);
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
  store().complaints.push(complaint);
  save();
  return ok({ complaintId: complaint.complaintId });
});
