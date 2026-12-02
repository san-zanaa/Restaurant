/**
 * Client for the `restaurant-server` role-verification API.
 *
 * restaurant-server (Express, default `http://localhost:5000`) is the
 * authority for admin/manager roles: it reads the shared MongoDB `restaurant`
 * database and validates better-auth session tokens. The Next.js guards ask it
 * first and fall back to their own database check when the service is
 * unreachable, so a down backend never locks staff out of their own pages.
 *
 * Configure with `RESTAURANT_SERVER_URL` (e.g. `http://localhost:5000`).
 */

import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export type VerifiedRole = {
  valid: boolean;
  userId?: string;
  role?: string | null;
  name?: string;
  email?: string;
  reason?: string;
};

export type RoleResolution =
  /** No better-auth session cookie on the request. */
  | { status: "anonymous" }
  /** restaurant-server answered: `role` is authoritative. */
  | { status: "verified"; role: string | null; userId: string; name?: string; email?: string }
  /** restaurant-server could not be reached — role read from the local DB. */
  | { status: "fallback"; role: string | null; userId: string; name?: string; email?: string }
  /** restaurant-server rejected the session token as invalid/expired. */
  | { status: "rejected" };

const SERVICE_URL = (process.env.RESTAURANT_SERVER_URL || "http://localhost:5000").replace(/\/$/, "");
const VERIFY_TIMEOUT_MS = 3000;

/**
 * Asks restaurant-server to validate a better-auth session token and return
 * the account's role. Resolves to `null` when the service is unreachable or
 * times out, `{ valid: false }` when it rejects the token.
 */
export async function verifySessionRole(token: string): Promise<VerifiedRole | null> {
  if (!token) return null;
  try {
    const response = await fetch(`${SERVICE_URL}/api/auth/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ token }),
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) {
      if (response.status === 401) {
        const payload = (await response.json().catch(() => ({}))) as VerifiedRole;
        return { valid: false, reason: payload.reason ?? "rejected" };
      }
      return null;
    }
    return (await response.json()) as VerifiedRole;
  } catch {
    // Service down / timeout / network error -> caller falls back locally.
    return null;
  }
}

/**
 * Resolves the caller's role, preferring restaurant-server and falling back
 * to the local better-auth session when the service cannot be reached.
 */
export async function resolveRole(): Promise<RoleResolution> {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  const token = session?.session?.token;
  if (!session?.user || !token) return { status: "anonymous" };

  const verified = await verifySessionRole(token);
  if (verified) {
    return verified.valid === true && verified.userId === session.user.id
      ? { status: "verified", role: verified.role ?? null, userId: session.user.id, name: verified.name, email: verified.email }
      : { status: "rejected" };
  }

  // The JWT cookie can outlive a revoked session. Recheck the database when
  // the companion service is unavailable before granting any access.
  const current = await auth.api.getSession({
    headers: requestHeaders,
    query: { disableCookieCache: true },
  });
  if (!current?.user || current.user.id !== session.user.id) return { status: "rejected" };
  const user = current.user;
  return {
    status: "fallback",
    userId: user.id,
    role: user.role ?? "customer",
    name: user.name ?? undefined,
    email: user.email ?? undefined,
  };
}

/** Convenience wrapper: the caller's role, or `null` when anonymous. */
export async function resolveUserRole(): Promise<string | null> {
  const resolution = await resolveRole();
  if (resolution.status === "anonymous" || resolution.status === "rejected") return null;
  return resolution.role;
}
