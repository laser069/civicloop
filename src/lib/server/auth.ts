import jwt from "jsonwebtoken";
import { AppError } from "./errors";
import { findOne, UserModel, type ServerUser } from "./db";

const TOKEN_TTL = "7d";

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set.");
  return secret;
}

export function signToken(uid: string) {
  return jwt.sign({ sub: uid }, jwtSecret(), { expiresIn: TOKEN_TTL });
}

// Strips internal fields before a user leaves the server.
export function publicUser(user: ServerUser) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...rest } = user;
  return rest;
}

// Resolves the bearer token to an active user.
export async function authenticate(req: Request): Promise<ServerUser> {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    throw new AppError("unauthenticated", "Authentication is required for this action.");
  }
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, jwtSecret()) as jwt.JwtPayload;
  } catch {
    throw new AppError("unauthenticated", "Your session is invalid or expired.");
  }
  const user = await findOne<ServerUser>(UserModel, { uid: payload.sub });
  if (!user) {
    throw new AppError("unauthenticated", "Your session is no longer valid.");
  }
  if (!user.isActive) {
    throw new AppError(
      "permission-denied",
      "Your account is inactive and cannot perform this action."
    );
  }
  return user;
}

export function requireRoles(user: ServerUser, roles: string[]) {
  if (roles.length > 0 && !roles.includes(user.role)) {
    throw new AppError("permission-denied", "You do not have permission to perform this action.");
  }
}
