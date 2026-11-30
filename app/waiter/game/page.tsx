import { Gamepad2 } from "lucide-react";

export default function WaiterGamePage() {
  return <section className="rounded-3xl border bg-card p-8 text-center shadow-sm">
    <Gamepad2 className="mx-auto size-10 text-muted-foreground" />
    <h1 className="mt-3 text-lg font-bold">Games coming soon</h1>
    <p className="mt-1 text-sm text-muted-foreground">The existing restaurant game feature is not implemented yet.</p>
  </section>;
}
