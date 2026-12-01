import { ManagerMenuManagement } from "@/components/manager/manager-menu-management";

export default function AdminMenuPage() {
  return (
    <div className="xl:[&_.manager-menu-grid]:grid-cols-2">
      <ManagerMenuManagement backHref="/admin" eyebrow="Admin" />
    </div>
  );
}
