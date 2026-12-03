import { publicUser } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { authedRoute, ok } from "@/lib/server/http";
import { store } from "@/lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Active workers of the coordinator's own department.
export const GET = authedRoute<{ id: string }>(["COORDINATOR"], (_req, user, { id }) => {
  if (!user.departmentId || id !== user.departmentId) {
    throw new AppError("permission-denied", "You can only list workers in your own department.");
  }
  const workers = store()
    .users.filter((u) => u.role === "WORKER" && u.departmentId === id && u.isActive)
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map(publicUser);
  return ok(workers);
});
