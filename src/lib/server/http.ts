import { NextResponse } from "next/server";
import { authenticate, requireRoles } from "./auth";
import { ensureReady } from "./boot";
import type { ServerUser } from "./db";
import { AppError } from "./errors";

export const ok = (data: unknown) => NextResponse.json({ success: true, data });

function errorResponse(err: unknown) {
  let status = 500;
  let code = "internal";
  let message = "Something went wrong on the server.";
  if (err instanceof AppError) {
    ({ status, code, message } = err);
  } else {
    console.error(err);
  }
  return NextResponse.json({ success: false, error: { code, message } }, { status });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (body && typeof body === "object") return body as Record<string, unknown>;
  } catch {
    /* fall through */
  }
  throw new AppError("invalid-argument", "Malformed JSON body.");
}

type Ctx<P> = { params: Promise<P> };

// Boots the DB and maps thrown AppErrors to the API envelope.
export function route<P = Record<string, never>>(
  fn: (req: Request, params: P) => Promise<Response> | Response
) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      await ensureReady();
      return await fn(req, await ctx.params);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

// Authenticated route, optionally limited to the given roles.
export function authedRoute<P = Record<string, never>>(
  roles: string[],
  fn: (req: Request, user: ServerUser, params: P) => Promise<Response> | Response
) {
  return route<P>(async (req, params) => {
    const user = await authenticate(req);
    requireRoles(user, roles);
    return fn(req, user, params);
  });
}
