"use client";
import { ArrowRight } from "lucide-react";
import { Link } from "@/lib/router";
import { useAuth } from "../../hooks/useAuth";
import { ROLE_DASHBOARD_PATH } from "../../lib/constants";

const STEPS = [
  {
    title: "Pin & report",
    body: "Submit garbage, road damage, drainage, or water leakage issues with a map pin and 1–3 photographs.",
  },
  {
    title: "Assign & complete",
    body: "Department coordinators assign field workers, who start work and upload completion photographs.",
  },
  {
    title: "Verify & resolve",
    body: "Coordinators approve the work or request rework. Citizens see the full status and history.",
  },
];

export function LandingPage() {
  const { authUser, profile } = useAuth();
  const dashboardPath =
    authUser && profile && profile.isActive
      ? ROLE_DASHBOARD_PATH[profile.role]
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <header>
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-[11px] font-semibold text-white">
              CL
            </div>
            <span className="text-[15px] font-semibold tracking-tight">
              CivicLoop
            </span>
          </div>
          <nav className="flex items-center gap-1">
            {dashboardPath ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-black"
              >
                Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-md px-3 py-1.5 text-[13px] font-medium text-slate-600 hover:text-slate-900"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-slate-900 px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-black"
                >
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 pb-16 pt-20 sm:px-8 lg:pt-32">
          <h1 className="max-w-2xl text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
            Report public issues.
            <br />
            <span className="text-slate-400">Watch them get fixed.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-500">
            CivicLoop connects citizens with municipal departments. Complaints
            are assigned to field workers, verified with completion photographs,
            and tracked from submission to closure.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            {dashboardPath ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-black"
              >
                Open your dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-black"
                >
                  Report an issue
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-md border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-400"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-24 sm:px-8">
          <ol className="grid gap-10 border-t border-slate-200 pt-10 sm:grid-cols-3 sm:gap-8">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="font-mono text-xs text-slate-400">
                  0{index + 1}
                </span>
                <h2 className="mt-3 text-[15px] font-medium text-slate-900">
                  {step.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
