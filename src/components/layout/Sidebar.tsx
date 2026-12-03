"use client";
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  X,
} from "lucide-react";
import { NavLink } from "@/lib/router";
import type { UserProfile } from "../../types/user";
import { DEPARTMENT_LABELS } from "../../lib/constants";

interface SidebarProps {
  profile: UserProfile;
  open: boolean;
  onClose: () => void;
  onSignOut: () => void;
  signingOut: boolean;
}

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}

function getNavItems(profile: UserProfile): NavItem[] {
  if (profile.role === "CITIZEN") {
    return [
      {
        to: "/citizen/dashboard",
        label: "My Complaints",
        icon: LayoutDashboard,
      },
      {
        to: "/citizen/complaints/new",
        label: "Report Issue",
        icon: PlusCircle,
      },
    ];
  }

  if (profile.role === "COORDINATOR") {
    return [
      {
        to: "/coordinator/dashboard",
        label: "Department Queue",
        icon: ClipboardList,
      },
    ];
  }

  return [
    {
      to: "/worker/dashboard",
      label: "Assigned Tasks",
      icon: ClipboardList,
    },
  ];
}

export function Sidebar({
  profile,
  open,
  onClose,
  onSignOut,
  signingOut,
}: SidebarProps) {
  const navItems = getNavItems(profile);
  const roleLabel =
    profile.role === "CITIZEN"
      ? "Citizen"
      : profile.role === "COORDINATOR"
      ? "Department Coordinator"
      : "Field Worker";

  const departmentLabel = profile.departmentId
    ? DEPARTMENT_LABELS[profile.departmentId]
    : null;

  return (
    <>
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-[11px] font-semibold text-white">
              CL
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-slate-900">
              CivicLoop
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pb-5 pt-2">
          <p className="truncate text-sm font-semibold text-slate-900">
            {profile.fullName}
          </p>
          <p className="text-xs text-slate-500">{roleLabel}</p>
          {departmentLabel ? (
            <p className="text-xs text-slate-400">{departmentLabel}</p>
          ) : null}
        </div>

        <nav className="flex-1 space-y-0.5 px-3 py-2" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                    isActive
                      ? "bg-slate-100 text-slate-900"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            disabled={signingOut}
            onClick={onSignOut}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>{signingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
