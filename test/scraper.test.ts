import { describe, expect, it } from "vitest";
import { scrapeCatalog, UnknownCategoryError, type LoadPage } from "../src/scraper.ts";
import { BACHELOR_GIRL_URL, DARK_WOOD_URL, MYSTERY_PAGE_1_URL, readFixture } from "./read-fixture.ts";

const SITE_ROOT_URL = "https://books.toscrape.com/";
const MYSTERY_PAGE_2_URL = "https://books.toscrape.com/catalogue/category/books/mystery_3/page-2.html";

function fakeSite(pages: Readonly<Record<string, string>>): LoadPage {
  return (url) => {
    const html = pages[url];
    return html === undefined ? Promise.reject(new Error(`HTTP 404 for ${url}`)) : Promise.resolve(html);
  };
}

const listingHtml = readFixture("listing-mystery-page-1.html");
const homeHtml = `<html><body><div class="side_categories"><ul><li><a href="catalogue/category/books_1/index.html">Books</a><ul>
  <li><a href="catalogue/category/books/travel_2/index.html">Travel</a></li>
  <li><a href="catalogue/category/books/mystery_3/index.html">Mystery</a></li>
</ul></li></ul></div></body></html>`;

describe("scrapeCatalog", () => {
  it("walks the category, keeps valid books and reports every skipped page with a reason", async () => {
    const result = await scrapeCatalog(
      fakeSite({
        [SITE_ROOT_URL]: homeHtml,
        [MYSTERY_PAGE_1_URL]: listingHtml,
        [DARK_WOOD_URL]: readFixture("book-in-a-dark-dark-wood.html"),
        [BACHELOR_GIRL_URL]: "<html><body><div class='product_main'><h1>Broken</h1></div></body></html>",
      }),
      { siteRootUrl: SITE_ROOT_URL, category: "mystery", concurrency: 2 },
    );

    expect(result.records.map((record) => record.title)).toEqual(["In a Dark, Dark Wood"]);
    expect(result.pagesVisited).toBe(4);
    expect(result.skipped).toHaveLength(20);
    expect(result.skipped[0]).toEqual({
      url: MYSTERY_PAGE_2_URL,
      reason: `listing page not loaded, later pages not visited: HTTP 404 for ${MYSTERY_PAGE_2_URL}`,
    });
    expect(result.skipped.find((skipped) => skipped.url === BACHELOR_GIRL_URL)?.reason).toMatch(
      /^invalid record \(price: /,
    );
  });

  it("stops before loading any book when the category slug is unknown", async () => {
    const loadedUrls: string[] = [];
    const site = fakeSite({ [SITE_ROOT_URL]: homeHtml });
    const recordingSite: LoadPage = (url) => {
      loadedUrls.push(url);
      return site(url);
    };

    await expect(
      scrapeCatalog(recordingSite, { siteRootUrl: SITE_ROOT_URL, category: "cookbooks", concurrency: 2 }),
    ).rejects.toBeInstanceOf(UnknownCategoryError);
    expect(loadedUrls).toEqual([SITE_ROOT_URL]);
  });
});
