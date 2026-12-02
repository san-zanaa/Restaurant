import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, enabledSocialProviders } from "@/lib/auth";
import { describeOAuthError } from "@/lib/oauth-errors";
import { isActiveWaiterUser } from "@/lib/waiter-auth";
import { StaffOnboardForm } from "./staff-onboard-form";

export default async function StaffOnboardPage({ searchParams }: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const session = await auth.api.getSession({ query: { disableCookieCache: true }, headers: await headers() });
  const user = session?.user ?? null;
  const role = user ? (user as typeof user & { role?: string | null }).role ?? "" : "";

  // Already a linked, active waiter — there is nothing left to onboard.
  if (user && role === "waiter" && (await isActiveWaiterUser(user.id))) redirect("/waiter");

  // Step 1 is authentication (password or social, per Better Auth); step 2 is
  // the invitation code. Starting on step 2 means an OAuth round-trip that
  // lands here simply carries on with the code.
  return (
    <StaffOnboardForm
      authenticated={Boolean(user)}
      email={user?.email ?? ""}
      social={enabledSocialProviders}
      message={describeOAuthError(error)}
    />
  );
}
