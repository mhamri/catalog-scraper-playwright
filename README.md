# catalog-scraper-playwright

A command-line tool that scrapes the book catalogue on [books.toscrape.com](https://books.toscrape.com) and exports it to CSV, JSON or XLSX. The site is a public sandbox built for scraping practice.

For each book it records:

| Field | Example | Notes |
| --- | --- | --- |
| `title` | `In a Dark, Dark Wood` | |
| `price` | `19.63` | A number. |
| `currency` | `GBP` | ISO 4217 code, read from the price symbol. |
| `availableCount` | `18` | Parsed from "In stock (18 available)". |
| `rating` | `1` | 1 to 5, parsed from the star rating class. |
| `upc` | `19ed25f4641d5efd` | |
| `category` | `Mystery` | From the breadcrumb on the book page. |
| `productUrl` | `https://books.toscrape.com/catalogue/...` | Absolute URL. |
| `imageUrl` | `https://books.toscrape.com/media/cache/...jpg` | Absolute URL. |

## Requirements

- Node.js 24 or newer (tested on 26). Node runs the TypeScript files directly.
- bun 1.4 or newer, as the package manager.
- Google Chrome installed in the usual place. The tool drives your installed Chrome through `playwright-core`, so it does not download a separate browser.

## Run it

```sh
bun install
bun run scrape -- --category travel --out books.csv --format csv
```

Options:

| Flag | Default | Meaning |
| --- | --- | --- |
| `--category <slug\|all>` | required | A category slug from the site sidebar, such as `travel` or `historical-fiction`. `all` scrapes the whole catalogue (1,000 books). |
| `--format <csv\|json\|xlsx>` | `csv` | Output format. |
| `--out <path>` | `books.<format>` | Output file. |
| `--concurrency <n>` | `2` | Book pages loaded at the same time, 1 to 8. |
| `--delay-ms <n>` | `500` | Minimum gap between any two page loads. |

The tool prints each loaded URL to stderr and a summary to stdout. Exit codes:

- `0`: every book was written.
- `2`: the file was written, but some pages or records were skipped. The summary lists each one with its reason.
- `1`: the run failed, for example because of an unknown category or a missing Chrome.

## Sample output

From a real run on the `travel` category:

```text
Scrape summary
  category:        travel
  pages visited:   13
  records written: 11 (csv) -> /path/to/books.csv
  records skipped: 0
  duration:        8.4 s
```

The first 3 rows of `books.csv`:

```csv
title,price,currency,availableCount,rating,upc,category,productUrl,imageUrl
It's Only the Himalayas,45.17,GBP,19,2,a22124811bfa8350,Travel,https://books.toscrape.com/catalogue/its-only-the-himalayas_981/index.html,https://books.toscrape.com/media/cache/6d/41/6d418a73cc7d4ecfd75ca11d854041db.jpg
Full Moon over Noah’s Ark: An Odyssey to Mount Ararat and Beyond,49.43,GBP,15,4,ce60436f52c5ee68,Travel,https://books.toscrape.com/catalogue/full-moon-over-noahs-ark-an-odyssey-to-mount-ararat-and-beyond_811/index.html,https://books.toscrape.com/media/cache/fe/8a/fe8af6ceec7718986380c0fde9b3b34f.jpg
See America: A Celebration of Our National Parks & Treasured Sites,48.87,GBP,14,3,f9705c362f070608,Travel,https://books.toscrape.com/catalogue/see-america-a-celebration-of-our-national-parks-treasured-sites_732/index.html,https://books.toscrape.com/media/cache/c7/1a/c71a85dbf8c2dbc75cb271026618477c.jpg
```

## Checks

```sh
bun run typecheck
bun run lint
bun run test
```

The tests do not touch the network. Parser tests run against HTML saved from the live site in `test/fixtures/`. To refresh those files, run `bun run save-fixtures`.

## Design choices

- **Parsing is separate from the browser.** `src/parse/pages.ts` takes an HTML string and a page URL and returns plain data. The browser code in `src/chrome-page-loader.ts` only loads pages and returns their HTML. This is why the parsers can be tested without Chrome.
- **One validation gate.** Parsers return `null` for anything they cannot read. Every record then goes through one Zod schema in `src/book-record.ts`. A record that fails is skipped and reported with the names of the failing fields. It is never written.
- **Zod** is the schema library because it is the most widely used TypeScript schema library, it is actively maintained, and the `BookRecord` type is inferred from the schema, so the type and the rules cannot drift apart.
- **Polite by default.** Two book pages load at once at most, page loads start at least 500 ms apart, images, fonts and stylesheets are not downloaded, and the User-Agent names this project.
- **Retries only where they can help.** A failed load is retried up to 3 times, after 1 s, 2 s and 4 s. Timeouts, network errors, HTTP 408, 429 and 5xx are retried. Other 4xx responses fail at once.
- **A failed page does not stop the run.** If a book page fails, it is skipped and listed in the summary. If a later listing page fails, the books found so far are still scraped, and the summary says which listing page was missed.
- **Correct CSV.** Fields with commas, quotes, line breaks or edge spaces are quoted, and inner quotes are doubled, as RFC 4180 describes. Lines end in CRLF.
- **XLSX** files are written with [`write-excel-file`](https://www.npmjs.com/package/write-excel-file), which is actively maintained and has a single small dependency. The header row is bold and frozen.
- **No half-written files.** Output goes to a temporary file first, then is renamed into place.

## Adapting it to another site

1. Change `SITE_ROOT_URL` and `USER_AGENT` in `src/site.ts`.
2. Change the fields in `BookRecordSchema` in `src/book-record.ts` to match the data you need. The CSV and XLSX columns follow the schema.
3. Rewrite the selectors in `src/parse/pages.ts`. `parseListingPage` must return the item URLs and the next page URL. `parseBookPage` must return one candidate record.
4. Save a few real pages as fixtures with `scripts/save-fixtures.ts`, and update the tests in `test/` to match.
5. If the site renders its content with JavaScript, change `waitUntil` in `src/chrome-page-loader.ts`, or wait for a selector before reading the HTML.

Check the site's terms and `robots.txt` before you scrape it, and keep the delay and concurrency low.

## License

MIT. See [LICENSE](LICENSE).
