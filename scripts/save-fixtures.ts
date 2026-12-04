import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ChromePageLoader } from "../src/chrome-page-loader.ts";
import { createThrottle } from "../src/concurrency.ts";
import { SITE_ROOT_URL, USER_AGENT } from "../src/site.ts";

const FIXTURES_DIRECTORY = join(import.meta.dirname, "..", "test", "fixtures");

const FIXTURE_PAGES = [
  { file: "listing-mystery-page-1.html", path: "catalogue/category/books/mystery_3/index.html" },
  { file: "book-in-a-dark-dark-wood.html", path: "catalogue/in-a-dark-dark-wood_963/index.html" },
  {
    file: "book-the-bachelor-girls-guide-to-murder.html",
    path: "catalogue/the-bachelor-girls-guide-to-murder-herringford-and-watts-mysteries-1_491/index.html",
  },
];

const loader = await ChromePageLoader.launch({
  userAgent: USER_AGENT,
  navigationTimeoutMs: 30_000,
  beforeEachLoad: createThrottle(1_000),
});
try {
  await mkdir(FIXTURES_DIRECTORY, { recursive: true });
  for (const fixture of FIXTURE_PAGES) {
    const url = new URL(fixture.path, SITE_ROOT_URL).href;
    await writeFile(join(FIXTURES_DIRECTORY, fixture.file), await loader.loadHtml(url));
    console.log(`saved ${fixture.file} from ${url}`);
  }
} finally {
  await loader.close();
}
