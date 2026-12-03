import { loadReadableComplaint } from "@/lib/server/helpers";
import { authedRoute, ok } from "@/lib/server/http";
import { EventModel, findMany, type ComplaintEvent } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute<{ id: string }>([], async (_req, user, { id }) => {
  await loadReadableComplaint(user, id);
  const events = await findMany<ComplaintEvent>(
    EventModel,
    { complaintId: id },
    { createdAt: 1, _id: 1 }
  );
  return ok(events);
});
