import { AppError } from "./errors";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: unknown): string {
  if (typeof value !== "string" || !EMAIL_RE.test(value.trim())) {
    throw new AppError("invalid-argument", "Please enter a valid email address.");
  }
  return value.trim().toLowerCase();
}
