import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export const isLocalOwnerDevelopment = process.env.NODE_ENV === "development";

export async function requireOwner() {
  if (isLocalOwnerDevelopment) return null;
  const session = await auth.api.getSession({ headers: await headers() });
  const role = session?.user && (session.user as typeof session.user & { role?: string }).role;
  return role === "owner" || role === "admin"
    ? null
    : Response.json({ error: "Owner access required" }, { status: 401 });
}
