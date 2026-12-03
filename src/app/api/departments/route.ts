import { authedRoute, ok } from "@/lib/server/http";
import { publicDepartment, store } from "@/lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = authedRoute([], () => ok(store().departments.map(publicDepartment)));
