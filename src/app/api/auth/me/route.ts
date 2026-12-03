import { publicUser } from "@/lib/server/auth";
import { authedRoute, ok, readJson } from "@/lib/server/http";
import { updateOne, UserModel } from "@/lib/server/db";
import { validateStringLength } from "@/lib/server/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute([], (_req, user) => ok(publicUser(user)));

export const PATCH = authedRoute([], async (req, user) => {
  const body = await readJson(req);
  const fullName = validateStringLength(body.fullName, "Full name", 2, 80);
  await updateOne(UserModel, { uid: user.uid }, { fullName });
  return ok(publicUser({ ...user, fullName }));
});
