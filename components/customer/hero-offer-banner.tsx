import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

/** Full-width hero banner using `public/assets/banner.png`, with a glass offer overlay. */
export function HeroOfferBanner({ tableId }: { tableId?: string }) {
  const href = tableId ? `/table/${tableId}/menu` : "#";

  return (
    <div className="mx-4 mt-4">
      <Link
        href={href}
        className="group relative block overflow-hidden rounded-[28px] shadow-[0_18px_45px_rgba(0,0,0,0.20)] ring-1 ring-black/5"
      >
        {/* full-width artwork */}
        <div className="relative aspect-[1670/941] w-full overflow-hidden bg-[#7d0a12]">
          <Image
            src="/assets/banner.png"
            alt="Special offer — up to 40% off"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 448px"
            className="ros-kenburns object-cover"
          />
        </div>

        {/* readability scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

        {/* light sweep */}
        <span className="ros-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent" />

        {/* glass offer panel */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3.5 sm:p-4">
          <div className="max-w-[64%] rounded-2xl border border-white/40 bg-white/25 px-3 py-2 shadow-lg backdrop-blur-md">
            <p className="flex items-center gap-1 text-[9px] font-bold tracking-[0.14em] text-white/85 uppercase">
              <Sparkles className="size-3" /> Today only
            </p>
            <p className="mt-0.5 text-xl leading-tight font-extrabold text-white drop-shadow-sm sm:text-2xl">
              Up to <span className="text-[#ffd93d]">40% OFF</span>
            </p>
            <p className="text-[11px] font-medium text-white/85">on signature dishes &amp; combos</p>
          </div>

          <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/50 bg-white/30 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg backdrop-blur-md transition group-hover:bg-white/45">
            Order Now <ArrowRight className="size-3.5" />
          </span>
        </div>
      </Link>
    </div>
  );
}