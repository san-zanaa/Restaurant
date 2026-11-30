import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export async function requireOwner() {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = session?.user && (session.user as typeof session.user & { role?: string }).role;
  return role === "owner" ? null : Response.json({ error: "Owner access required" }, { status: 401 });
}
