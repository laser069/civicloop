"use client";
import { useEffect, useState } from "react";

interface ReasonDialogProps {
  open: boolean;
  title: string;
  description: string;
  label?: string;
  placeholder?: string;
  confirmLabel?: string;
  variant?: "danger" | "warning";
  minLength?: number;
  maxLength?: number;
  loading?: boolean;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export function ReasonDialog({
  open,
  title,
  description,
  label = "Reason",
  placeholder = "Enter a clear reason (10–300 characters)...",
  confirmLabel = "Submit",
  variant = "danger",
  minLength = 10,
  maxLength = 300,
  loading = false,
  onConfirm,
  onCancel,
}: ReasonDialogProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason("");
      setError(null);
    }
  }, [open]);

  if (!open) {
    return null;
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < minLength || trimmed.length > maxLength) {
      setError(
        `Reason must be between ${minLength} and ${maxLength} characters.`
      );
      return;
    }
    setError(null);
    onConfirm(trimmed);
  };

  const confirmClass =
    variant === "warning"
      ? "bg-orange-600 hover:bg-orange-700 text-white"
      : "bg-red-600 hover:bg-red-700 text-white";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reason-dialog-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
      >
        <h3
          id="reason-dialog-title"
          className="text-base font-semibold text-slate-900"
        >
          {title}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600">{description}</p>

        <div className="mt-4">
          <label
            htmlFor="dialog-reason-input"
            className="block text-sm font-medium text-slate-700"
          >
            {label}
          </label>
          <textarea
            id="dialog-reason-input"
            rows={4}
            value={reason}
            disabled={loading}
            onChange={(e) => {
              setReason(e.target.value);
              setError(null);
            }}
            placeholder={placeholder}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className="text-red-600">{error ?? ""}</span>
            <span className="text-slate-500">
              {reason.trim().length}/{maxLength}
            </span>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${confirmClass}`}
          >
            {loading ? "Submitting..." : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
