import Link from "next/link";
import { ChefHat, Settings, Users, Utensils } from "lucide-react";

const sections = [
  { href: "/manager/manage/tables", label: "Tables", description: "Add or remove restaurant tables.", icon: Utensils },
  { href: "/manager/manage/staff", label: "Staff", description: "Manage waiters and onboarding codes.", icon: Users },
  { href: "/manager/manage/menu", label: "Menu", description: "Manage dishes and availability.", icon: ChefHat },
  { href: "/manager/settings", label: "Settings", description: "Restaurant info, Wi-Fi, print and account.", icon: Settings },
];

export default function ManagerManagePage() {
  return <div className="space-y-4">
    <div><p className="text-xs font-bold tracking-widest text-ros-accent uppercase">Manager</p><h1 className="mt-1 text-xl font-extrabold">Management</h1></div>
    <div className="grid gap-3 sm:grid-cols-2">
      {sections.map(({ href, label, description, icon: Icon }) => <Link key={href} href={href} className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition active:scale-[0.99]">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ros-accent/10 text-ros-accent"><Icon className="size-5" /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{label}</span><span className="mt-0.5 block text-xs text-muted-foreground">{description}</span></span>
        <span className="text-lg text-muted-foreground">›</span>
      </Link>)}
    </div>
  </div>;
}
