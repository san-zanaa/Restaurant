import { ManagerMenuManagement } from "@/components/manager/manager-menu-management";

export default function AdminMenuPage() {
  return <ManagerMenuManagement backHref="/admin" eyebrow="Admin" offerEndpoint="/api/admin/menu" directDelete />;
}
