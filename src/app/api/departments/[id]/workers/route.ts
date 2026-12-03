import { publicUser } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { authedRoute, ok } from "@/lib/server/http";
import { findMany, UserModel, type ServerUser } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Active workers of the coordinator's own department.
export const GET = authedRoute<{ id: string }>(["COORDINATOR"], async (_req, user, { id }) => {
  if (!user.departmentId || id !== user.departmentId) {
    throw new AppError("permission-denied", "You can only list workers in your own department.");
  }
  const workers = (
    await findMany<ServerUser>(
      UserModel,
      { role: "WORKER", departmentId: id, isActive: true },
      { fullName: 1 }
    )
  ).map(publicUser);
  return ok(workers);
});
