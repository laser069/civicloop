"use client";
import {
  createContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ApiError, getToken, onSessionChange } from "../../lib/api";
import { getCurrentProfile, signOutUser } from "../../services/auth.service";
import type { UserProfile } from "../../types/user";

// Present while a session token exists; the profile loads separately.
export interface AuthSession {
  token: string;
}

export interface AuthContextValue {
  authUser: AuthSession | null;
  profile: UserProfile | null;
  loading: boolean;
  profilePending: boolean;
  profileError: string | null;
  retryProfileLoad: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const PROFILE_REFRESH_MS = 30_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(() => getToken() !== null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(
    () =>
      onSessionChange(() => {
        const next = getToken();
        setTokenState(next);
        if (next) {
          setProfileLoading(true);
        } else {
          setProfile(null);
          setProfileError(null);
          setProfileLoading(false);
        }
      }),
    []
  );

  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;

    const load = async (initial: boolean) => {
      try {
        const fetched = await getCurrentProfile();
        if (!cancelled) {
          setProfile(fetched);
          setProfileError(null);
        }
      } catch (err) {
        if (cancelled) return;
        // A 401/403 means the session is no longer usable; api.ts already
        // cleared an invalid token, which resets state through the listener.
        if (initial || err instanceof ApiError) {
          setProfile(null);
          setProfileError(
            err instanceof Error ? err.message : "Unable to load your account profile."
          );
        }
      } finally {
        if (!cancelled && initial) {
          setProfileLoading(false);
        }
      }
    };

    void load(true);
    // Periodic refresh picks up role/activation changes made by admins.
    const timer = setInterval(() => void load(false), PROFILE_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [token]);

  const retryProfileLoad = useCallback(async () => {
    if (!getToken()) {
      return;
    }
    setProfileLoading(true);
    setProfileError(null);
    try {
      setProfile(await getCurrentProfile());
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Unable to load user profile."
      );
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
  }, []);

  const authUser: AuthSession | null = token ? { token } : null;
  const loading = Boolean(token) && profileLoading;

  return (
    <AuthContext.Provider
      value={{
        authUser,
        profile,
        loading,
        // Profiles are created together with the account, so nothing to wait for.
        profilePending: false,
        profileError,
        retryProfileLoad,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
