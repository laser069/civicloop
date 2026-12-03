import { authedRoute, readJson } from "@/lib/server/http";
import { reviewWork } from "@/lib/server/review";

export const runtime = "nodejs";

export const POST = authedRoute<{ id: string }>(["COORDINATOR"], async (req, user, { id }) =>
  reviewWork(user, id, await readJson(req), "REWORK_REQUESTED")
);
