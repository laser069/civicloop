"use client";
import { Loader2 } from "lucide-react";

interface LoadingStateProps {
  message?: string;
  fullScreen?: boolean;
}

export function LoadingState({
  message = "Loading...",
  fullScreen = false,
}: LoadingStateProps) {
  return (
    <div
      className={
        fullScreen
          ? "min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center"
          : "flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-10 text-center"
      }
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      <p className="mt-3 text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}
