import { loadReadableComplaint } from "@/lib/server/helpers";
import { authedRoute, ok } from "@/lib/server/http";
import { store } from "@/lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute<{ id: string }>([], (_req, user, { id }) => {
  loadReadableComplaint(user, id);
  const events = store()
    .events.filter((e) => e.complaintId === id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return ok(events);
});
