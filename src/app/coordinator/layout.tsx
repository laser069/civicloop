"use client";

import type { ReactNode } from "react";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

export default function Layout({ children }: { children: ReactNode }) {
  return <ProtectedRoute allowedRoles={["COORDINATOR"]}>{children}</ProtectedRoute>;
}
