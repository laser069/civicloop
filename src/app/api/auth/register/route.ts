import bcrypt from "bcryptjs";
import { publicUser, signToken } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { newId, nowIso } from "@/lib/server/helpers";
import { ok, readJson, route } from "@/lib/server/http";
import { normalizeEmail } from "@/lib/server/email";
import { findOne, insert, UserModel, type ServerUser } from "@/lib/server/db";
import { validateStringLength } from "@/lib/server/validation";

export const runtime = "nodejs";

// Public self-registration always creates an active CITIZEN.
export const POST = route(async (req) => {
  const body = await readJson(req);
  const fullName = validateStringLength(body.fullName, "Full name", 2, 80);
  const email = normalizeEmail(body.email);
  const { password } = body;
  if (typeof password !== "string" || password.length < 8) {
    throw new AppError("invalid-argument", "Password must be at least 8 characters long.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  if (await findOne<ServerUser>(UserModel, { email })) {
    throw new AppError("already-exists", "An account with this email address already exists.");
  }
  const uid = newId();
  const user: ServerUser = {
    uid,
    fullName,
    email,
    passwordHash,
    role: "CITIZEN",
    departmentId: null,
    isActive: true,
    createdAt: nowIso(),
  };
  try {
    await insert(UserModel, user);
  } catch (err) {
    // Unique index on email: a concurrent sign-up with the same address.
    if ((err as { code?: number }).code === 11000) {
      throw new AppError("already-exists", "An account with this email address already exists.");
    }
    throw err;
  }
  console.log(
    `[auth] account created: ${user.email} (${user.fullName}) role=${user.role} uid=${uid}`
  );
  return ok({ token: signToken(uid), profile: publicUser(user) });
});
