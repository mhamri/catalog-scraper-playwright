import { describe, expect, it } from "vitest";
import { validateBookCandidate } from "../src/book-record.ts";
import { parseBookPage } from "../src/parse/pages.ts";
import { BACHELOR_GIRL_URL, DARK_WOOD_URL, readFixture } from "./read-fixture.ts";

describe("parseBookPage", () => {
  it("extracts every field from a book page whose title contains a comma", () => {
    const candidate = parseBookPage(readFixture("book-in-a-dark-dark-wood.html"), DARK_WOOD_URL);

    expect(candidate).toEqual({
      title: "In a Dark, Dark Wood",
      price: 19.63,
      currency: "GBP",
      availableCount: 18,
      rating: 1,
      upc: "19ed25f4641d5efd",
      category: "Mystery",
      productUrl: DARK_WOOD_URL,
      imageUrl:
        "https://books.toscrape.com/media/cache/95/84/95840dfd67c020067c99d70451147e20.jpg",
    });
  });

  it("reads the main product, not the recommended books further down the page", () => {
    const candidate = parseBookPage(
      readFixture("book-the-bachelor-girls-guide-to-murder.html"),
      BACHELOR_GIRL_URL,
    );

    expect(candidate).toEqual({
      title: "The Bachelor Girl's Guide to Murder (Herringford and Watts Mysteries #1)",
      price: 52.3,
      currency: "GBP",
      availableCount: 7,
      rating: 5,
      upc: "20789fb17b423c4c",
      category: "Mystery",
      productUrl: BACHELOR_GIRL_URL,
      imageUrl:
        "https://books.toscrape.com/media/cache/38/a4/38a44ac4f642f4717d865c81ec594529.jpg",
    });
  });

  it("produces records that pass schema validation", () => {
    const candidate = parseBookPage(readFixture("book-in-a-dark-dark-wood.html"), DARK_WOOD_URL);

    expect(validateBookCandidate(candidate).ok).toBe(true);
  });

  it("returns nulls for missing fields so validation can name each one", () => {
    const candidate = parseBookPage("<html><body><h1>Not a book</h1></body></html>", DARK_WOOD_URL);
    const validation = validateBookCandidate(candidate);

    expect(candidate.title).toBeNull();
    expect(validation.ok).toBe(false);
    expect(validation.ok ? "" : validation.reason).toMatch(
      /title: .*price: .*currency: .*availableCount: .*rating: .*upc: .*category: .*imageUrl: /,
    );
  });
});
