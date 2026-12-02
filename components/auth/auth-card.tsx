"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";

export const authTabs = "grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-black/30 p-1";
export const authTab = "flex min-h-10 items-center justify-center gap-2 rounded-full px-3 text-center text-sm font-semibold text-stone-300 transition hover:bg-white/10 aria-current:bg-[#bd3e32] aria-current:text-white";
export const authAction = "flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-r from-[#a92e26] to-[#a94313] px-4 text-sm font-bold text-white shadow-lg shadow-orange-950/40 transition hover:brightness-125 disabled:cursor-default disabled:opacity-60";
export const authLink = "font-semibold text-amber-300 underline-offset-4 hover:underline";

export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-[#fff9f4] bg-[radial-gradient(ellipse_at_top_left,#ffdfd9,transparent_52%),radial-gradient(ellipse_at_bottom_right,#ffe6c3,transparent_48%)] px-4 py-10 dark:bg-[#181412] dark:bg-[radial-gradient(ellipse_at_top_left,#44241f,transparent_52%),radial-gradient(ellipse_at_bottom_right,#392718,transparent_48%)]">
      <section aria-labelledby="auth-heading" className="w-full max-w-[520px] rounded-[28px] bg-gradient-to-br from-[#ab5848] via-[#48332d] to-[#9a6536] p-px shadow-[0_32px_80px_-32px_#301a15a0]">
        <div className="space-y-5 rounded-[27px] bg-[#1a1615] bg-[radial-gradient(ellipse_at_top_left,#492822,transparent_56%),radial-gradient(ellipse_at_bottom_right,#38261b,transparent_60%)] p-5 text-stone-100 sm:p-8">
          {children}
        </div>
      </section>
    </main>
  );
}

export function AuthHeading({ title, accent, detail }: { title: string; accent: string; detail: string }) {
  return (
    <div>
      <h1 id="auth-heading" className="text-3xl font-extrabold tracking-tight">
        {title} <span className="bg-gradient-to-r from-amber-300 to-[#ff957b] bg-clip-text text-transparent">{accent}</span>
      </h1>
      <p className="mt-1.5 text-sm leading-relaxed text-stone-300">{detail}</p>
    </div>
  );
}

export function AuthField({ label, icon: Icon, type, ...props }: Omit<ComponentProps<"input">, "id"> & {
  label: string;
  icon: LucideIcon;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-stone-200">{label}</label>
      <div className="relative">
        <Icon aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
        <input {...props} id={id} type={isPassword && visible ? "text" : type}
          className={`h-12 w-full rounded-xl border border-white/15 bg-white/5 pl-10 text-sm text-white outline-none placeholder:text-stone-400 focus:border-amber-300 focus:ring-2 focus:ring-amber-300/25 ${isPassword ? "pr-12" : "pr-4"}`} />
        {isPassword && (
          <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}
            className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-stone-300 hover:bg-white/10">
            {visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
