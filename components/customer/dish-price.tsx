import { dishPrice, hasOffer, type DishPrice as Price } from "@/lib/dish-price";
import { formatPrice } from "@/lib/format";

export function DishPrice({ dish }: { dish: Price }) {
  if (!hasOffer(dish)) return <>{formatPrice(dish.price)}</>;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
      <del className="text-xs font-normal opacity-70">{formatPrice(dish.price)}</del>
      <strong>{formatPrice(dishPrice(dish))}</strong>
      <span className="rounded-full bg-ros-accent/10 px-1.5 text-[10px] font-bold text-ros-accent">Offer</span>
    </span>
  );
}
