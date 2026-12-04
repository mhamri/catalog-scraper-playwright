import { describe, expect, it } from "vitest";
import { validateBookCandidate, type BookCandidate } from "../src/book-record.ts";

const VALID_CANDIDATE: BookCandidate = {
  title: "Sharp Objects",
  price: 47.82,
  currency: "GBP",
  availableCount: 20,
  rating: 4,
  upc: "e00eb4fd7b871a48",
  category: "Mystery",
  productUrl: "https://books.toscrape.com/catalogue/sharp-objects_997/index.html",
  imageUrl: "https://books.toscrape.com/media/cache/32/51/3251cf3a3412f53f339e42cac2134093.jpg",
};

describe("validateBookCandidate", () => {
  it("accepts a complete record", () => {
    expect(validateBookCandidate(VALID_CANDIDATE)).toEqual({ ok: true, record: VALID_CANDIDATE });
  });

  it.each([
    ["rating", { rating: 6 }],
    ["price", { price: 0 }],
    ["availableCount", { availableCount: -1 }],
    ["upc", { upc: "not-a-upc" }],
    ["currency", { currency: "£" }],
    ["imageUrl", { imageUrl: "javascript:alert(1)" }],
    ["title", { title: "   " }],
  ])("rejects an invalid %s and names the field", (field, override) => {
    const validation = validateBookCandidate({ ...VALID_CANDIDATE, ...override });

    expect(validation.ok).toBe(false);
    expect(validation.ok ? "" : validation.reason).toContain(`${field}: `);
  });
});
