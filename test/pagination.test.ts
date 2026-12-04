import { describe, expect, it } from "vitest";
import { parseListingPage } from "../src/parse/pages.ts";
import { MYSTERY_PAGE_1_URL, readFixture } from "./read-fixture.ts";

function pagerHtml(nextHref: string | null): string {
  const next = nextHref === null ? "" : `<li class="next"><a href="${nextHref}">next</a></li>`;
  return `<html><body><ul class="pager"><li class="current">Page 2 of 3</li>${next}</ul></body></html>`;
}

describe("next page URL", () => {
  it("resolves the next link of a category index page against the category folder", () => {
    const { nextPageUrl } = parseListingPage(readFixture("listing-mystery-page-1.html"), MYSTERY_PAGE_1_URL);

    expect(nextPageUrl).toBe("https://books.toscrape.com/catalogue/category/books/mystery_3/page-2.html");
  });

  it("resolves the next link of a numbered page", () => {
    const pageUrl = "https://books.toscrape.com/catalogue/category/books/mystery_3/page-2.html";

    expect(parseListingPage(pagerHtml("page-3.html"), pageUrl).nextPageUrl).toBe(
      "https://books.toscrape.com/catalogue/category/books/mystery_3/page-3.html",
    );
  });

  it("resolves the all-books listing from the site root into the catalogue folder", () => {
    expect(parseListingPage(pagerHtml("catalogue/page-2.html"), "https://books.toscrape.com/").nextPageUrl).toBe(
      "https://books.toscrape.com/catalogue/page-2.html",
    );
  });

  it("returns null on the last page", () => {
    const pageUrl = "https://books.toscrape.com/catalogue/category/books/mystery_3/page-2.html";

    expect(parseListingPage(pagerHtml(null), pageUrl).nextPageUrl).toBeNull();
  });
});
