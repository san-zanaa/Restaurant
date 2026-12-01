import { resolveRole } from "@/lib/role-verification";

export const isLocalManagerDevelopment = process.env.NODE_ENV === "development";

export async function isManagerRequest() {
  // restaurant-server is the authority for the manager role (admin passes too);
  // it falls back to the local session when the service is unreachable.
  const resolution = await resolveRole();
  if (resolution.status === "rejected") return false;
  if (resolution.status === "anonymous") return isLocalManagerDevelopment;
  return resolution.role === "manager" || resolution.role === "admin";
}

export async function requireManager() {
  if (!(await isManagerRequest())) {
    return Response.json({ error: "Manager access required" }, { status: 401 });
  }
  return null;
}
