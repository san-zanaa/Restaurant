import { getDb } from "@/lib/mongodb";
import { resolveRole } from "@/lib/role-verification";

export async function getWaiterAccess() {
  const resolution = await resolveRole();
  if (resolution.status === "anonymous" || resolution.status === "rejected") return null;
  if (resolution.role === "admin") return resolution;
  if (resolution.role === "waiter" && await isActiveWaiterUser(resolution.userId)) return resolution;
  return null;
}

export async function isWaiterRequest() {
  return Boolean(await getWaiterAccess());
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
    return Response.json({ error: "Staff access required" }, { status: 401 });
  }
  return null;
}
