import { getDb } from "@/lib/mongodb";
import { defaultOffer } from "@/lib/dish-price";
import type { MenuItem } from "@/lib/types";
import { DEFAULT_WIFI_SETTINGS } from "@/lib/restaurant-config";

const IMG = (id: string) => `https://images.unsplash.com/${id}?w=800&q=80&auto=format&fit=crop`;

const sampleMenu: Omit<MenuItem, "_id">[] = [
  { id: "food-001", name: "Classic Beef Burger", slug: "classic-beef-burger", categoryId: "cat-001", categoryName: "Burgers", categorySlug: "burgers", description: "Juicy beef patty with lettuce, tomato and signature sauce.", price: 320, image: IMG("photo-1568901346375-23c9450c58cd"), isAvailable: true, isPopular: true, featured: true, preparationTime: 15 },
  { id: "food-002", name: "Crispy Chicken Burger", slug: "crispy-chicken-burger", categoryId: "cat-001", categoryName: "Burgers", categorySlug: "burgers", description: "Crispy chicken fillet with fresh vegetables and mayo.", price: 280, image: IMG("photo-1550547660-d9450f859349"), isAvailable: true, isPopular: false, preparationTime: 15 },
  { id: "food-003", name: "The Margherita", slug: "the-margherita", categoryId: "cat-002", categoryName: "Pizza", categorySlug: "pizza", description: "Wood-fired pizza with tomato, mozzarella and basil.", price: 550, image: IMG("photo-1513104890138-7c749659a591"), isAvailable: true, isPopular: true, featured: true, preparationTime: 18 },
  { id: "food-004", name: "Hot Honey Pepperoni", slug: "hot-honey-pepperoni", categoryId: "cat-002", categoryName: "Pizza", categorySlug: "pizza", description: "Pepperoni with a hot honey drizzle.", price: 750, image: IMG("photo-1628840042765-356cda07504e"), isAvailable: true, isPopular: true, preparationTime: 18 },
  { id: "food-005", name: "Creamy Alfredo Pasta", slug: "creamy-alfredo-pasta", categoryId: "cat-003", categoryName: "Pasta", categorySlug: "pasta", description: "Penne tossed in a rich creamy alfredo sauce.", price: 420, image: IMG("photo-1645112411341-6b0c5f0e4a7a"), isAvailable: true, isPopular: false, preparationTime: 16 },
  { id: "food-006", name: "Iced Latte", slug: "iced-latte", categoryId: "cat-004", categoryName: "Drinks", categorySlug: "drinks", description: "Chilled espresso with silky milk.", price: 180, image: IMG("photo-1517701604599-bb29b565090c"), isAvailable: true, isPopular: true, preparationTime: 5 },
  { id: "food-007", name: "Molten Chocolate Cake", slug: "molten-chocolate-cake", categoryId: "cat-005", categoryName: "Desserts", categorySlug: "desserts", description: "Warm chocolate cake with a molten center.", price: 350, image: IMG("photo-1578985545062-69928b1d9587"), isAvailable: true, isPopular: true, featured: true, preparationTime: 12 },
  { id: "food-008", name: "Crispy Fries", slug: "crispy-fries", categoryId: "cat-006", categoryName: "Sides", categorySlug: "sides", description: "Golden fries with sea salt.", price: 150, image: IMG("photo-1573080496219-bb080dd4f877"), isAvailable: true, isPopular: true, preparationTime: 8 },
];

let offerDefaultsReady: Promise<unknown> | undefined;

export async function ensureSeed() {
  const db = await getDb();

  const menuCol = db.collection("menuItems");
  if ((await menuCol.countDocuments()) === 0) {
    await menuCol.insertMany(sampleMenu.map((m) => ({ ...m, ...defaultOffer })));
  }

  // Fill missing fields on legacy dishes without replacing a saved offer.
  offerDefaultsReady ??= menuCol.updateMany(
    { $or: [{ offerActive: { $exists: false } }, { offerPercent: { $exists: false } }] },
    [{ $set: {
      offerActive: { $ifNull: ["$offerActive", defaultOffer.offerActive] },
      offerPercent: { $ifNull: ["$offerPercent", defaultOffer.offerPercent] },
    } }],
  ).catch(error => {
    offerDefaultsReady = undefined;
    throw error;
  });
  await offerDefaultsReady;

  const tablesCol = db.collection("tables");
  if ((await tablesCol.countDocuments()) === 0) {
    await tablesCol.insertMany(
      ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8"].map((n) => ({
        number: n,
        name: `Table ${n.replace("T", "")}`,
        active: true,
      }))
    );
  }

  const settingsCol = db.collection("settings");
  if ((await settingsCol.countDocuments({ key: "wifi" })) === 0) {
    await settingsCol.insertOne({
      key: "wifi",
      ...DEFAULT_WIFI_SETTINGS,
    });
  }
  if ((await settingsCol.countDocuments({ key: "charges" })) === 0) {
    await settingsCol.insertOne({
      key: "charges",
      taxRate: 0.08,
      serviceChargeRate: 0.05,
      discountRate: 0,
    });
  }
}
