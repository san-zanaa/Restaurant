import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { AdminUsers } from "@/components/admin/admin-users";

export default async function AdminUsersPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  return <AdminUsers currentUserId={session?.user?.id} />;
}
