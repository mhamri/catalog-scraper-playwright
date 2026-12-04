import { resolve } from "node:path";
import { ChromePageLoader, isRetryablePageLoadError } from "./chrome-page-loader.ts";
import { parseCliOptions, USAGE, type CliOptions } from "./cli-options.ts";
import { createThrottle } from "./concurrency.ts";
import { writeRecords } from "./export/write-records.ts";
import { withRetry, type RetryPolicy } from "./retry.ts";
import { scrapeCatalog, type ScrapeResult } from "./scraper.ts";
import { SITE_ROOT_URL, USER_AGENT } from "./site.ts";

const RETRY_POLICY: RetryPolicy = { maxRetries: 3, baseDelayMs: 1_000 };
const NAVIGATION_TIMEOUT_MS = 30_000;

const EXIT_OK = 0;
const EXIT_FAILED = 1;
const EXIT_SOME_RECORDS_SKIPPED = 2;

async function main(argv: readonly string[]): Promise<number> {
  const parsed = parseCliOptions(argv);
  switch (parsed.kind) {
    case "help":
      console.log(USAGE);
      return EXIT_OK;
    case "error":
      console.error(`${parsed.message}\n\n${USAGE}`);
      return EXIT_FAILED;
    case "run":
      return run(parsed.options);
  }
}

async function run(options: CliOptions): Promise<number> {
  const startedAt = performance.now();
  const loader = await ChromePageLoader.launch({
    userAgent: USER_AGENT,
    navigationTimeoutMs: NAVIGATION_TIMEOUT_MS,
    beforeEachLoad: createThrottle(options.delayMs),
  });
  let result: ScrapeResult;
  try {
    result = await scrapeCatalog(
      async (url) => {
        const html = await withRetry(() => loader.loadHtml(url), RETRY_POLICY, isRetryablePageLoadError);
        console.error(`loaded ${url}`);
        return html;
      },
      { siteRootUrl: SITE_ROOT_URL, category: options.category, concurrency: options.concurrency },
    );
  } finally {
    await loader.close();
  }

  const outPath = resolve(options.outPath);
  await writeRecords(result.records, options.format, outPath);
  printSummary(options, outPath, result, performance.now() - startedAt);
  return result.skipped.length === 0 ? EXIT_OK : EXIT_SOME_RECORDS_SKIPPED;
}

function printSummary(
  options: CliOptions,
  outPath: string,
  result: ScrapeResult,
  elapsedMs: number,
): void {
  const lines = [
    "Scrape summary",
    `  category:        ${options.category}`,
    `  pages visited:   ${String(result.pagesVisited)}`,
    `  records written: ${String(result.records.length)} (${options.format}) -> ${outPath}`,
    `  records skipped: ${String(result.skipped.length)}`,
    ...result.skipped.map((skipped) => `    - ${skipped.url}: ${skipped.reason}`),
    `  duration:        ${(elapsedMs / 1_000).toFixed(1)} s`,
  ];
  console.log(lines.join("\n"));
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  console.error(`Scrape failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = EXIT_FAILED;
}
