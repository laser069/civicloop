"use client";
import type { ReactNode } from "react";
import { Navigate } from "@/lib/router";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { useAuth } from "../../hooks/useAuth";
import { ROLE_DASHBOARD_PATH } from "../../lib/constants";
import type { UserRole } from "../../types/user";

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const {
    authUser,
    profile,
    loading,
    profilePending,
    profileError,
    retryProfileLoad,
    signOut,
  } = useAuth();

  if (loading || profilePending) {
    return (
      <LoadingState
        fullScreen
        message={
          profilePending
            ? "Setting up your account profile..."
            : "Checking your session..."
        }
      />
    );
  }

  if (!authUser) {
    return <Navigate to="/login" replace />;
  }

  if (profileError || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full space-y-4">
          <ErrorState
            title="Account profile unavailable"
            message={
              profileError ??
              "Your account profile could not be found yet. Please retry or sign out."
            }
            onRetry={() => void retryProfileLoad()}
            retryLabel="Retry profile check"
          />
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (!profile.isActive) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full space-y-4">
          <ErrorState
            title="Account inactive"
            message="Your account has been deactivated and cannot access CivicLoop dashboards."
          />
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to={ROLE_DASHBOARD_PATH[profile.role]} replace />;
  }

  return <>{children}</>;
}
