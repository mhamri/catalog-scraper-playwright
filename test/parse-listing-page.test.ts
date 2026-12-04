import { describe, expect, it } from "vitest";
import { categorySlugFromUrl, parseCategoryLinks, parseListingPage } from "../src/parse/pages.ts";
import { DARK_WOOD_URL, MYSTERY_PAGE_1_URL, readFixture } from "./read-fixture.ts";

const listingHtml = readFixture("listing-mystery-page-1.html");

describe("parseListingPage", () => {
  it("returns the 20 book URLs on the page as absolute URLs, in page order", () => {
    const { bookUrls } = parseListingPage(listingHtml, MYSTERY_PAGE_1_URL);

    expect(bookUrls).toHaveLength(20);
    expect(bookUrls[0]).toBe("https://books.toscrape.com/catalogue/sharp-objects_997/index.html");
    expect(bookUrls[1]).toBe(DARK_WOOD_URL);
    expect(new Set(bookUrls).size).toBe(20);
  });
});

describe("parseCategoryLinks", () => {
  it("reads every category from the sidebar with its slug and absolute URL", () => {
    const categories = parseCategoryLinks(listingHtml, MYSTERY_PAGE_1_URL);

    expect(categories).toHaveLength(50);
    expect(categories).toContainEqual({
      slug: "travel",
      name: "Travel",
      url: "https://books.toscrape.com/catalogue/category/books/travel_2/index.html",
    });
    expect(categories).toContainEqual({
      slug: "historical-fiction",
      name: "Historical Fiction",
      url: "https://books.toscrape.com/catalogue/category/books/historical-fiction_4/index.html",
    });
  });
});

describe("categorySlugFromUrl", () => {
  it("strips the numeric id from the category folder", () => {
    expect(
      categorySlugFromUrl("https://books.toscrape.com/catalogue/category/books/sequential-art_5/index.html"),
    ).toBe("sequential-art");
  });

  it("returns null for the all-books category and for non-category URLs", () => {
    expect(categorySlugFromUrl("https://books.toscrape.com/catalogue/category/books_1/index.html")).toBeNull();
    expect(categorySlugFromUrl(DARK_WOOD_URL)).toBeNull();
  });
});
