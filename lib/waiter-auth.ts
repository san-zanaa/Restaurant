import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { resolveRole } from "@/lib/role-verification";

export const isLocalWaiterDevelopment = process.env.NODE_ENV === "development";

export async function isWaiterRequest() {
  const resolution = await resolveRole();
  if (resolution.status === "rejected") return false;
  if (resolution.status === "anonymous") return isLocalWaiterDevelopment;
  // Admins inherit waiter capability without needing a staff profile.
  if (resolution.role === "admin") return true;
  if (resolution.role !== "waiter") return false;
  // Verify the staff profile is still active.
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return isLocalWaiterDevelopment;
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
