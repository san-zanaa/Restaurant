import { Calculator } from "lucide-react";

export default function ManagerCalculatorPage() {
  return <section className="px-4 pt-4 text-center">
    <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted"><Calculator className="size-7 text-muted-foreground" /></div>
    <h1 className="mt-3 text-lg font-bold">Calculator</h1>
    <p className="mt-1 text-sm text-muted-foreground">The calculator feature is planned for a later phase.</p>
  </section>;
}
