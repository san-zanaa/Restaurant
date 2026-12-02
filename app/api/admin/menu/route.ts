import { requireAdmin } from "@/lib/admin-auth";
import { updateMenuOffer } from "@/lib/update-menu-offer";

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid offer" }, { status: 400 });
  return updateMenuOffer(body);
}
