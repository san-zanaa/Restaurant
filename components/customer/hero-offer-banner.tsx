import Image from "next/image";
import Link from "next/link";

export function HeroOfferBanner({ tableId }: { tableId?: string }) {
  const href = tableId ? `/table/${tableId}/menu` : "#";

  return (
    <div className="mx-4 mt-4">
      <Link
        href={href}
        className="group relative block overflow-hidden rounded-3xl shadow-[0_12px_30px_rgba(0,0,0,0.15)]"
      >
        <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_0%_0%,#e0242c_0%,#b3121b_45%,#7d0a12_100%)] dark:bg-[radial-gradient(120%_120%_at_0%_0%,#4a3126_0%,#33221a_50%,#1f1410_100%)]" />
        <div className="absolute -right-8 -top-10 size-36 rounded-full border-[12px] border-white/10" />
        <div className="absolute bottom-1 left-[45%] size-16 rounded-full border-[8px] border-white/10" />

        <div className="relative flex items-stretch">
          <div className="flex-1 p-4 sm:p-5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ffd93d] px-2.5 py-1 text-[11px] font-bold text-[#7d0a12] shadow-sm dark:text-[#3b2314]">
              <span aria-hidden>★</span> Weekend Special
            </span>
            <p className="mt-3 text-sm font-semibold text-white/95">Up to</p>
            <p className="text-4xl font-extrabold leading-none text-[#ffd93d] drop-shadow-sm sm:text-5xl">
              40% OFF
            </p>
            <p className="mt-2 text-xs font-medium text-white/85 sm:text-sm">
              Fresh picks, bigger savings — daily till 6 PM.
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#b3121b] shadow-md transition group-hover:bg-white/90 dark:bg-white dark:text-[#33221a]">
              Order Now <span aria-hidden>→</span>
            </span>
          </div>

          <div className="relative w-[40%] shrink-0">
            <Image
              src="/assets/banner.png"
              alt="40% off on featured dishes"
              fill
              sizes="(max-width: 768px) 40vw, 180px"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#b3121b] via-[#b3121b]/30 to-transparent dark:from-[#33221a] dark:via-[#33221a]/40" />
          </div>
        </div>
      </Link>
    </div>
  );
}