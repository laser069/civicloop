import { loadReadableComplaint } from "@/lib/server/helpers";
import { authedRoute, ok } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute<{ id: string }>([], async (_req, user, { id }) =>
  ok(await loadReadableComplaint(user, id))
);
