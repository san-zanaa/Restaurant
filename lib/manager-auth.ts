import { resolveUserRole } from "@/lib/role-verification";

export async function isManagerRequest() {
  const role = await resolveUserRole();
  return role === "manager" || role === "admin";
}

export async function requireManager() {
  if (!(await isManagerRequest())) {
    return Response.json({ error: "Manager access required" }, { status: 401 });
  }
  return null;
}
