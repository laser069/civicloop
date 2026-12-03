"use client";
import { ApiError, apiRequest, setToken } from "../lib/api";
import type { UserProfile } from "../types/user";
import { clearImageCache } from "./upload.service";

export interface RegisterCitizenInput {
  fullName: string;
  email: string;
  password: string;
}

interface SessionResponse {
  token: string;
  profile: UserProfile;
}

export async function getCurrentProfile(): Promise<UserProfile> {
  return apiRequest<UserProfile>("GET", "/auth/me");
}

export async function registerCitizen({
  fullName,
  email,
  password,
}: RegisterCitizenInput): Promise<UserProfile> {
  const session = await apiRequest<SessionResponse>("POST", "/auth/register", {
    fullName: fullName.trim(),
    email: email.trim(),
    password,
  });
  setToken(session.token);
  return session.profile;
}

export async function loginWithEmail(
  email: string,
  password: string
): Promise<UserProfile> {
  const session = await apiRequest<SessionResponse>("POST", "/auth/login", {
    email: email.trim(),
    password,
  });
  setToken(session.token);
  return session.profile;
}

export async function signOutUser(): Promise<void> {
  clearImageCache();
  setToken(null);
}

export function formatAuthError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "already-exists":
        return "An account with this email address already exists.";
      case "unauthenticated":
        return "Invalid email or password.";
      case "network-error":
        return "Network error. Check your connection and that the API server is running.";
      default:
        return error.message;
    }
  }
  return error instanceof Error
    ? error.message
    : "Authentication failed. Please try again.";
}
