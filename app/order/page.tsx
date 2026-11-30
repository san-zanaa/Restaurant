import { CustomerShell } from "@/components/customer/customer-shell";
import OrderPage from "@/app/table/[tableId]/order/page";

export default function RestaurantOrderPage() {
  return (
    <CustomerShell table={null}>
      <OrderPage />
    </CustomerShell>
  );
}
