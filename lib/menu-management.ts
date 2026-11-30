export type MenuDishValues = {
  name: string;
  price: number;
  category: string;
  description: string;
  image: string;
};

export function validateMenuDish(value: unknown): MenuDishValues | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const dish = value as Record<string, unknown>;
  if (typeof dish.name !== "string" || !dish.name.trim() || dish.name.trim().length > 100) return null;
  if (typeof dish.price !== "number" || !Number.isFinite(dish.price) || dish.price < 0 || dish.price > 1_000_000) return null;
  if (typeof dish.category !== "string" || !dish.category.trim() || dish.category.trim().length > 60) return null;
  if (typeof dish.description !== "string" || dish.description.length > 1000) return null;
  if (typeof dish.image !== "string" || dish.image.length > 1000 || !isAllowedMenuImage(dish.image.trim())) return null;
  return {
    name: dish.name.trim(),
    price: dish.price,
    category: dish.category.trim(),
    description: dish.description.trim(),
    image: dish.image.trim(),
  };
}

function isAllowedMenuImage(value: string) {
  if ((value.startsWith("/assets/") || value.startsWith("/images/menu/")) && !value.includes("..") && !value.includes("\\")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && ["images.unsplash.com", "source.unsplash.com", "images.pexels.com"].includes(url.hostname);
  } catch { return false; }
}

export function slugifyMenuValue(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "dish";
}
