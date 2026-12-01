import Link from "next/link";
import { ArrowRight, ChefHat, Settings, Table2, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const sections = [
  { href: "/manager/manage/tables", label: "Tables", icon: Table2 },
  { href: "/manager/manage/staff", label: "Waiters", icon: Users },
  { href: "/manager/manage/menu", label: "Menu edits", icon: ChefHat },
  { href: "/manager/settings", label: "Settings", icon: Settings },
];

export default function ManagerManagePage() {
  return <div className="space-y-4">
    <div><p className="text-xs font-bold tracking-widest text-ros-accent uppercase">Manager</p><h1 className="mt-1 text-xl font-extrabold">Management</h1></div>
    <Card className="border-border/70 shadow-sm">
      <CardHeader>
        <CardTitle><h2 className="text-base font-bold">Quick actions</h2></CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {sections.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background p-3 text-sm font-medium transition hover:border-ros-accent/50 hover:bg-ros-accent/5">
            <span className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-ros-accent/10 text-ros-accent">
                <Icon className="size-4" />
              </span>
              {label}
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-ros-accent" />
          </Link>
        ))}
      </CardContent>
    </Card>
  </div>;
}
