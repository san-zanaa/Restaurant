import { ManagerOrdersPage } from "@/components/manager/manager-orders-page";

export default function AdminOrdersPage() {
  // The manager orders board is reused as-is; the extra selectors widen its
  // single-column layout for the admin dashboard's large screens.
  return (
    <div className="[&_.manager-summary]:grid-cols-2 xl:[&_.manager-summary]:grid-cols-4 [&_.manager-orders-list]:grid-cols-2 xl:[&_.manager-orders-list]:grid-cols-3">
      <ManagerOrdersPage />
    </div>
  );
}
