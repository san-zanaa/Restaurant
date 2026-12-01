import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { hasAdminAccess } from "@/lib/roles";

export { hasAdminAccess };

export const isLocalAdminDevelopment = process.env.NODE_ENV === "development";

export type AdminSessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role?: string | null;
};

export async function getAdminSessionUser(): Promise<AdminSessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;
  return session.user as AdminSessionUser;
}

export async function isAdminRequest() {
  if (isLocalAdminDevelopment) return true;
  const user = await getAdminSessionUser();
  return hasAdminAccess(user?.role);
}

export async function requireAdmin() {
  if (!(await isAdminRequest())) {
    return Response.json({ error: "Admin access required" }, { status: 401 });
  }
  return null;
}
