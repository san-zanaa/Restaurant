import { resolveUserRole } from "@/lib/role-verification";

export async function requireOwner() {
  const role = await resolveUserRole();
  return role === "owner" || role === "admin"
    ? null
    : Response.json({ error: "Owner access required" }, { status: 401 });
}
