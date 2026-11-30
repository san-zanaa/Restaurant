import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export const isLocalManagerDevelopment = process.env.NODE_ENV === "development";

export async function isManagerRequest() {
  if (isLocalManagerDevelopment) return true;
  const session = await auth.api.getSession({ headers: await headers() });
  return Boolean(session?.user && (session.user as typeof session.user & { role?: string }).role === "manager");
}

export async function requireManager() {
  if (!(await isManagerRequest())) {
    return Response.json({ error: "Manager access required" }, { status: 401 });
  }
  return null;
}
