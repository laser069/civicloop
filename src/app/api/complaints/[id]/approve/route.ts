import { authedRoute } from "@/lib/server/http";
import { reviewWork } from "@/lib/server/review";

export const runtime = "nodejs";

export const POST = authedRoute<{ id: string }>(["COORDINATOR"], (_req, user, { id }) =>
  reviewWork(user, id, {}, "APPROVED")
);
