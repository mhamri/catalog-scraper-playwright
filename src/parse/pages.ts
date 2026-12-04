import { load, type CheerioAPI } from "cheerio";
import type { BookCandidate } from "../book-record.ts";
import { parseAvailableCount, parsePrice, parseRatingWord } from "./fields.ts";

export interface ListingPage {
  bookUrls: string[];
  nextPageUrl: string | null;
}

export interface CategoryLink {
  slug: string;
  name: string;
  url: string;
}

export function toAbsoluteUrl(href: string | undefined, baseUrl: string): string | null {
  if (!href) {
    return null;
  }
  return URL.parse(href, baseUrl)?.href ?? null;
}

export function parseListingPage(html: string, pageUrl: string): ListingPage {
  const $ = load(html);
  const bookUrls = $("article.product_pod h3 a")
    .toArray()
    .map((anchor) => toAbsoluteUrl($(anchor).attr("href"), pageUrl))
    .filter((url) => url !== null);
  const nextPageUrl = toAbsoluteUrl($("ul.pager li.next a").attr("href"), pageUrl);
  return { bookUrls, nextPageUrl };
}

export function categorySlugFromUrl(url: string): string | null {
  return /\/category\/books\/([a-z0-9-]+)_\d+\/index\.html$/.exec(url)?.[1] ?? null;
}

export function parseCategoryLinks(html: string, pageUrl: string): CategoryLink[] {
  const $ = load(html);
  return $(".side_categories ul ul a")
    .toArray()
    .flatMap((anchor) => {
      const url = toAbsoluteUrl($(anchor).attr("href"), pageUrl);
      const slug = url ? categorySlugFromUrl(url) : null;
      if (!url || !slug) {
        return [];
      }
      return [{ slug, name: $(anchor).text().trim(), url }];
    });
}

export function parseBookPage(html: string, pageUrl: string): BookCandidate {
  const $ = load(html);
  const main = $(".product_main");
  const price = parsePrice(main.find(".price_color").first().text());
  return {
    title: nonEmpty(main.find("h1").first().text()),
    price: price?.amount ?? null,
    currency: price?.currency ?? null,
    availableCount: parseAvailableCount(main.find(".availability").first().text()),
    rating: readRating($),
    upc: nonEmpty(readProductInfo($, "UPC")),
    category: nonEmpty($("ul.breadcrumb li").eq(2).text()),
    productUrl: pageUrl,
    imageUrl: toAbsoluteUrl($("#product_gallery img").first().attr("src"), pageUrl),
  };
}

function readRating($: CheerioAPI): number | null {
  const classNames = $(".product_main .star-rating").first().attr("class")?.split(/\s+/) ?? [];
  const ratingWord = classNames.find((className) => className !== "star-rating");
  return ratingWord ? parseRatingWord(ratingWord) : null;
}

function readProductInfo($: CheerioAPI, label: string): string {
  return $("table.table-striped tr")
    .filter((_, row) => $(row).find("th").text().trim() === label)
    .find("td")
    .first()
    .text();
}

function nonEmpty(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === "" ? null : trimmed;
}
