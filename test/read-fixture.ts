import { readFileSync } from "node:fs";
import { join } from "node:path";

export const MYSTERY_PAGE_1_URL =
  "https://books.toscrape.com/catalogue/category/books/mystery_3/index.html";
export const DARK_WOOD_URL = "https://books.toscrape.com/catalogue/in-a-dark-dark-wood_963/index.html";
export const BACHELOR_GIRL_URL =
  "https://books.toscrape.com/catalogue/the-bachelor-girls-guide-to-murder-herringford-and-watts-mysteries-1_491/index.html";

export function readFixture(fileName: string): string {
  return readFileSync(join(import.meta.dirname, "fixtures", fileName), "utf8");
}
