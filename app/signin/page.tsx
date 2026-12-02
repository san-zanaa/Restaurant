import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, enabledSocialProviders } from "@/lib/auth";
import { describeOAuthError } from "@/lib/oauth-errors";
import { getDb } from "@/lib/mongodb";
import { resolveRole } from "@/lib/role-verification";
import { isActiveWaiterUser } from "@/lib/waiter-auth";
import { SignInForm } from "./sign-in-form";

/** True when this account has a staff profile, whatever its status. */
async function hasStaffProfile(userId: string) {
  const db = await getDb();
  const staff = await db.collection("staff").findOne({ userId }, { projection: { _id: 1 } });
  return Boolean(staff);
}

/** True when the account is linked to Google or Apple rather than a password. */
async function usedSocialProvider(userId: string) {
  const db = await getDb();
  const account = await db.collection("account").findOne(
    { userId, providerId: { $in: ["google", "apple"] } },
    { projection: { _id: 1 } },
  );
  return Boolean(account);
}

export default async function SignInPage({ searchParams }: {
  searchParams: Promise<{ choice?: string; error?: string }>;
}) {
  const { choice, error } = await searchParams;
  const resolution = await resolveRole();
  // Anything but "anonymous" means a Better Auth session cookie is present —
  // including "rejected", where signing out is exactly what the user needs.
  const authenticated = resolution.status !== "anonymous";
  let message = describeOAuthError(error);
  let needsOnboarding = false;

  if (resolution.status === "verified" || resolution.status === "fallback") {
    if (resolution.role === "admin") redirect("/admin");
    if (resolution.role === "manager") redirect("/manager");

    const session = await auth.api.getSession({ query: { disableCookieCache: true }, headers: await headers() });
    if (resolution.role === "waiter") {
      if (session?.user && await isActiveWaiterUser(session.user.id)) redirect("/waiter");
      message = message || "Your staff profile is inactive. Contact your manager to restore access.";
    } else {
      // Signed in, but not on staff. Nobody gets a staff area from a role alone
      // — the profile must exist and be active, which is checked in /waiter.
      const userId = session?.user?.id;
      if (userId) {
        const [linked, social] = await Promise.all([hasStaffProfile(userId), usedSocialProvider(userId)]);
        needsOnboarding = !linked;
        if (!message) {
          message = social && !linked
            ? "Your account is not linked to a restaurant. Enter an onboarding code to continue."
            : "This account does not have admin or staff access.";
        }
      } else {
        message = message || "This account does not have admin or staff access.";
      }
    }
  } else if (resolution.status === "rejected") {
    message = message || "Your session has expired. Please sign in again.";
  }

  return (
    <SignInForm
      key={choice}
      choice={choice === "admin" || choice === "staff" ? choice : undefined}
      social={enabledSocialProviders}
      needsOnboarding={needsOnboarding}
      authenticated={authenticated}
      message={message}
    />
  );
}
