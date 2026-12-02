import Link from "next/link";
import { authTab, authTabs } from "./auth-card";

export function AuthNavigation({ creating, signInHref = "/signin?choice=staff" }: { creating: boolean; signInHref?: string }) {
  return (
    <nav aria-label="Account" className={authTabs}>
      <Link href={signInHref} className={authTab} aria-current={creating ? undefined : "page"}>Sign in</Link>
      <Link href="/staff-onboard" className={authTab} aria-current={creating ? "page" : undefined}>Create account</Link>
    </nav>
  );
}
