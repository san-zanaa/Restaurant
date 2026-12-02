import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { resolveRole } from "@/lib/role-verification";
import { isActiveWaiterUser } from "@/lib/waiter-auth";
import { SignInForm } from "./sign-in-form";

export default async function SignInPage({ searchParams }: {
  searchParams: Promise<{ choice?: string }>;
}) {
  const { choice } = await searchParams;
  const resolution = await resolveRole();
  let message = "";
  if (resolution.status === "verified" || resolution.status === "fallback") {
    if (resolution.role === "admin") redirect("/admin");
    if (resolution.role === "manager") redirect("/manager");
    if (resolution.role === "waiter") {
      const session = await auth.api.getSession({ headers: await headers() });
      if (session?.user && await isActiveWaiterUser(session.user.id)) redirect("/waiter");
      message = "Your staff profile is inactive. Contact your manager to restore access.";
    } else {
      message = "This account does not have admin or staff access.";
    }
  } else if (resolution.status === "rejected") {
    message = "Your session has expired. Please sign in again.";
  }
  return <SignInForm key={choice} choice={choice === "admin" || choice === "staff" ? choice : undefined} message={message} />;
}
