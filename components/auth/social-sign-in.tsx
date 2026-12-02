"use client";

import type { SocialProviderId } from "@/lib/auth";
import { Button } from "@/components/ui/button";

/** Social providers the app knows how to offer. */
export const SOCIAL_PROVIDERS: { id: SocialProviderId; label: string; hint: string }[] = [
  { id: "google", label: "Google", hint: "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to turn it on." },
  { id: "apple", label: "Apple", hint: "Set APPLE_CLIENT_ID and APPLE_CLIENT_SECRET to turn it on." },
];

/**
 * One button per provider, shared by every sign-in surface.
 *
 * A provider whose credentials are missing renders as a disabled button with a
 * short explanation, so a half-configured deployment degrades instead of
 * breaking the page. The parent decides what a click does — always through
 * Better Auth's own `signIn.social`, never a hand-rolled OAuth call.
 */
export function SocialButtons({
  social,
  busy = false,
  onSelect,
  appearance,
}: {
  social: Record<SocialProviderId, boolean>;
  busy?: boolean;
  appearance?: "auth-card";
  onSelect: (provider: SocialProviderId) => void;
}) {
  if (appearance === "auth-card" && !SOCIAL_PROVIDERS.some(({ id }) => social[id])) return null;

  return (
    <div className="grid gap-3">
      {SOCIAL_PROVIDERS.map(({ id, label, hint }) => {
        const enabled = social[id];
        if (appearance === "auth-card" && !enabled) return null;
        return (
          <div key={id} className="space-y-1" title={enabled ? undefined : hint}>
            <Button
              type="button"
              variant="outline"
              className={appearance === "auth-card" ? "h-11 w-full rounded-xl border-white/20 bg-white/5 text-stone-100 hover:bg-white/10 hover:text-white" : "w-full"}
              disabled={!enabled || busy}
              onClick={() => onSelect(id)}
            >
              <SocialGlyph provider={id} />Continue with {label}
            </Button>
            {!enabled && <p className="text-xs text-muted-foreground">{label} sign-in is not configured yet.</p>}
          </div>
        );
      })}
    </div>
  );
}

/** Brand marks. lucide has no Google/Apple logos, so they are drawn inline. */
function SocialGlyph({ provider }: { provider: SocialProviderId }) {
  if (provider === "google") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
        <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.46 8.23 0 10.06 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}
