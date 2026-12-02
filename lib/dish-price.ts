export type DishPrice = { price: number; offerActive?: boolean; offerPercent?: number };

export const defaultOffer = { offerActive: false, offerPercent: 10 };

export function validOfferPercent(percent: unknown): percent is number {
  return typeof percent === "number" && Number.isFinite(percent) && percent >= 1 && percent <= 90;
}

export function hasOffer(dish: DishPrice): dish is DishPrice & { offerPercent: number } {
  return dish.offerActive === true && validOfferPercent(dish.offerPercent);
}

export function dishPrice(dish: DishPrice) {
  return hasOffer(dish) ? Math.round(dish.price * (100 - dish.offerPercent) / 100) : dish.price;
}
