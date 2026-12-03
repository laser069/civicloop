import bcrypt from "bcryptjs";
import { publicUser, signToken } from "@/lib/server/auth";
import { normalizeEmail } from "@/lib/server/email";
import { AppError } from "@/lib/server/errors";
import { ok, readJson, route } from "@/lib/server/http";
import { findOne, UserModel, type ServerUser } from "@/lib/server/db";

export const runtime = "nodejs";

export const POST = route(async (req) => {
  const body = await readJson(req);
  const email = normalizeEmail(body.email);
  const { password } = body;
  const user = await findOne<ServerUser>(UserModel, { email });
  const valid =
    user && typeof password === "string" && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !valid) {
    throw new AppError("unauthenticated", "Invalid email or password.");
  }
  if (!user.isActive) {
    throw new AppError(
      "permission-denied",
      "Your account is inactive and cannot perform this action."
    );
  }
  return ok({ token: signToken(user.uid), profile: publicUser(user) });
});
