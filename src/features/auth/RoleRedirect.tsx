"use client";
import { Navigate } from "@/lib/router";
import { LoadingState } from "../../components/common/LoadingState";
import { useAuth } from "../../hooks/useAuth";
import { ROLE_DASHBOARD_PATH } from "../../lib/constants";

export function RoleRedirect() {
  const { authUser, profile, loading, profilePending } = useAuth();

  if (loading || profilePending) {
    return <LoadingState fullScreen message="Loading your workspace..." />;
  }

  if (!authUser) {
    return <Navigate to="/login" replace />;
  }

  if (!profile || !profile.isActive) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={ROLE_DASHBOARD_PATH[profile.role]} replace />;
}
