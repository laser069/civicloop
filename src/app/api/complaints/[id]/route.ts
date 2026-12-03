import { loadReadableComplaint } from "@/lib/server/helpers";
import { authedRoute, ok } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute<{ id: string }>([], (_req, user, { id }) =>
  ok(loadReadableComplaint(user, id))
);
