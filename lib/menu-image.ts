import fs from "fs";
import path from "path";

export function resolveMenuImage(imagePath: string): string {
  try {
    const remote = new URL(imagePath);
    if (remote.protocol === "http:" || remote.protocol === "https:") return remote.toString();
  } catch {
  }
  if (!imagePath.startsWith("/") || imagePath.includes("..")) return "";
  try {
    const filePath = path.join(process.cwd(), "public", imagePath.split("?")[0]);
    return fs.existsSync(filePath) ? imagePath : "";
  } catch { return ""; }
}
