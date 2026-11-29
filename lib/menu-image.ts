import fs from "fs";
import path from "path";

const U = (id: string) => `https://images.unsplash.com/${id}?w=800&q=80&auto=format&fit=crop`;


const FALLBACK: Record<string, string> = {
  burgers: U("photo-1568901346375-23c9450c58cd"),
  pizza: U("photo-1513104890138-7c749659a591"),
  pasta: U("photo-1621996346565-e3dbc646d9a9"),
  appetizers: U("photo-1547573854-74d2a71d0826"),
  "sandwiches-wraps": U("photo-1553909489-cd47e0907980"),
  "rice-bowls": U("photo-1546069901-ba9599a7e63c"),
  drinks: U("photo-1544145945-f90425340c7e"),
  breakfast: U("photo-1533089860892-a7c6f0a88666"),
  sides: U("photo-1573080496219-bb080dd4f877"),
  desserts: U("photo-1578985545062-69928b1d9587"),
  default: U("photo-1504674900247-0877df9cc836"),
};

export function resolveMenuImage(imagePath: string, categorySlug: string): string {
  try {
    if (imagePath && imagePath.startsWith("/")) {
      const filePath = path.join(process.cwd(), "public", imagePath.split("?")[0]);
      if (fs.existsSync(filePath)) return imagePath;
    }
  } catch {
  }
  return FALLBACK[categorySlug] || FALLBACK.default;
}