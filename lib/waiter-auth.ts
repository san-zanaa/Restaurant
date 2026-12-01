import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";

export const isLocalWaiterDevelopment = process.env.NODE_ENV === "development";

export async function isWaiterRequest() {
  if (isLocalWaiterDevelopment) return true;
  const session = await auth.api.getSession({ headers: await headers() });
  const role = session?.user && (session.user as typeof session.user & { role?: string }).role;
  // Admins inherit every waiter capability without needing a staff profile.
  if (role === "admin") return true;
  if (!session?.user || role !== "waiter") return false;
  return isActiveWaiterUser(session.user.id);
}

export async function isActiveWaiterUser(userId: string) {
  const staff = await (await getDb()).collection("staff").findOne(
    { userId, status: "active" },
    { projection: { _id: 1 } },
  );
  return Boolean(staff);
}

export async function requireWaiter() {
  if (!(await isWaiterRequest())) {
    return Response.json({ error: "Waiter access required" }, { status: 401 });
  }
  return null;
}
