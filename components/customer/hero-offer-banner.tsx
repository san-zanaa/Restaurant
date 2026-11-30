import Image from "next/image";
import Link from "next/link";

/** Hero banner: full-width artwork with the offer copy on the LEFT. */
export function HeroOfferBanner({ tableId, href: explicitHref }: { tableId?: string; href?: string }) {
  const href = explicitHref ?? (tableId ? `/table/${tableId}/menu` : "/");

  return (
    <div className="mx-4 mt-4">
      <Link
        href={href}
        className="group relative block overflow-hidden rounded-[28px] shadow-[0_18px_45px_rgba(0,0,0,0.22)] ring-1 ring-black/5"
      >
        {/* full-width artwork */}
        <div className="relative aspect-[1670/941] w-full overflow-hidden bg-[#1f1410]">
          <Image
            src="/assets/banner.png"
            alt="Flat 40% off on your first order"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 448px"
            className="ros-kenburns object-cover"
          />
        </div>

        {/* left-side scrim so the copy always reads */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent"
          aria-hidden
        />

        {/* light sweep */}
        <span
          className="ros-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
          aria-hidden
        />

        {/* copy — left aligned */}
        <div className="absolute inset-0 flex flex-col justify-center gap-1.5 px-5 sm:px-6">
          <span className="w-fit rounded-full border border-white/40 bg-white/20 px-3 py-1 text-[9px] font-bold tracking-[0.18em] text-white uppercase backdrop-blur-md">
            Special Offer
          </span>

          <h2 className="text-[26px] leading-none font-extrabold text-white drop-shadow-sm sm:text-4xl">
            Flat <span className="text-[#ffd93d]">40% OFF</span>
          </h2>

          <p className="text-[13px] font-medium text-white/90 sm:text-base">On Your First Order</p>

          <span className="mt-1.5 w-fit rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#7d0a12] shadow-lg transition duration-300 group-hover:scale-105 group-hover:shadow-xl sm:text-sm">
            Order Now
          </span>
        </div>
      </Link>
    </div>
  );
}
