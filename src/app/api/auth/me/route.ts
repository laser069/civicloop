import { publicUser } from "@/lib/server/auth";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { save } from "@/lib/server/store";
import { validateStringLength } from "@/lib/server/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute([], (_req, user) => ok(publicUser(user)));

export const PATCH = authedRoute([], async (req, user) => {
  const body = await readJson(req);
  const fullName = validateStringLength(body.fullName, "Full name", 2, 80);
  user.fullName = fullName;
  save();
  return ok(publicUser(user));
});
