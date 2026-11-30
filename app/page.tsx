import { CustomerShell } from "@/components/customer/customer-shell";
import MenuPage from "@/components/customer/menu-page";

export default function Home() {
  return (
    <CustomerShell table={null}>
      <MenuPage />
    </CustomerShell>
  );
}
