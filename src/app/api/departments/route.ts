import { DepartmentModel, findMany, publicDepartment, type Department } from "@/lib/server/db";
import { authedRoute, ok } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute([], async () =>
  ok((await findMany<Department>(DepartmentModel, {})).map(publicDepartment))
);
