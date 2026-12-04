import { validateBookCandidate, type BookRecord } from "./book-record.ts";
import { mapWithConcurrency } from "./concurrency.ts";
import { parseBookPage, parseCategoryLinks, parseListingPage } from "./parse/pages.ts";
import { firstLineOf } from "./retry.ts";

export const ALL_CATEGORIES = "all";

export type LoadPage = (url: string) => Promise<string>;

export interface ScrapeOptions {
  siteRootUrl: string;
  category: string;
  concurrency: number;
}

export interface SkippedPage {
  url: string;
  reason: string;
}

export interface ScrapeResult {
  records: BookRecord[];
  skipped: SkippedPage[];
  pagesVisited: number;
}

export class UnknownCategoryError extends Error {
  constructor(category: string, knownSlugs: readonly string[]) {
    super(`unknown category "${category}". Known categories: ${knownSlugs.join(", ")}`);
    this.name = "UnknownCategoryError";
  }
}

type BookOutcome = { ok: true; record: BookRecord } | { ok: false; skipped: SkippedPage };

export async function scrapeCatalog(loadPage: LoadPage, options: ScrapeOptions): Promise<ScrapeResult> {
  let pagesVisited = 0;
  const countedLoad: LoadPage = async (url) => {
    const html = await loadPage(url);
    pagesVisited++;
    return html;
  };

  const homeHtml = await countedLoad(options.siteRootUrl);
  const startUrl = resolveListingStartUrl(homeHtml, options);
  const firstListingHtml = startUrl === options.siteRootUrl ? homeHtml : await countedLoad(startUrl);
  const listing = await collectBookUrls(countedLoad, startUrl, firstListingHtml);

  const outcomes = await mapWithConcurrency(listing.bookUrls, options.concurrency, (url) =>
    scrapeBook(countedLoad, url),
  );

  const records: BookRecord[] = [];
  const skipped: SkippedPage[] = [...listing.skipped];
  for (const outcome of outcomes) {
    if (outcome.ok) {
      records.push(outcome.record);
    } else {
      skipped.push(outcome.skipped);
    }
  }
  return { records, skipped, pagesVisited };
}

function resolveListingStartUrl(homeHtml: string, options: ScrapeOptions): string {
  if (options.category === ALL_CATEGORIES) {
    return options.siteRootUrl;
  }
  const categories = parseCategoryLinks(homeHtml, options.siteRootUrl);
  const match = categories.find((category) => category.slug === options.category);
  if (!match) {
    throw new UnknownCategoryError(
      options.category,
      categories.map((category) => category.slug),
    );
  }
  return match.url;
}

async function collectBookUrls(
  loadPage: LoadPage,
  startUrl: string,
  startHtml: string,
): Promise<{ bookUrls: string[]; skipped: SkippedPage[] }> {
  const bookUrls = new Set<string>();
  const visitedListingUrls = new Set<string>([startUrl]);
  let page = parseListingPage(startHtml, startUrl);

  for (;;) {
    for (const url of page.bookUrls) {
      bookUrls.add(url);
    }
    const nextUrl = page.nextPageUrl;
    if (nextUrl === null || visitedListingUrls.has(nextUrl)) {
      return { bookUrls: [...bookUrls], skipped: [] };
    }
    visitedListingUrls.add(nextUrl);
    try {
      page = parseListingPage(await loadPage(nextUrl), nextUrl);
    } catch (error) {
      const reason = `listing page not loaded, later pages not visited: ${firstLineOf(error)}`;
      return { bookUrls: [...bookUrls], skipped: [{ url: nextUrl, reason }] };
    }
  }
}

async function scrapeBook(loadPage: LoadPage, url: string): Promise<BookOutcome> {
  let html: string;
  try {
    html = await loadPage(url);
  } catch (error) {
    return { ok: false, skipped: { url, reason: `page not loaded: ${firstLineOf(error)}` } };
  }
  const validation = validateBookCandidate(parseBookPage(html, url));
  return validation.ok
    ? { ok: true, record: validation.record }
    : { ok: false, skipped: { url, reason: validation.reason } };
}
