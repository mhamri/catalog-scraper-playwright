import { chromium, type Browser, type BrowserContext, type Route } from "playwright-core";

export class PageLoadError extends Error {
  readonly retryable: boolean;

  constructor(message: string, retryable: boolean) {
    super(message);
    this.name = "PageLoadError";
    this.retryable = retryable;
  }
}

export interface ChromePageLoaderOptions {
  userAgent: string;
  navigationTimeoutMs: number;
  beforeEachLoad: () => Promise<void>;
}

const SKIPPED_RESOURCE_TYPES = new Set(["image", "media", "font", "stylesheet"]);

export class ChromePageLoader {
  readonly #browser: Browser;
  readonly #context: BrowserContext;
  readonly #options: ChromePageLoaderOptions;

  private constructor(browser: Browser, context: BrowserContext, options: ChromePageLoaderOptions) {
    this.#browser = browser;
    this.#context = context;
    this.#options = options;
  }

  static async launch(options: ChromePageLoaderOptions): Promise<ChromePageLoader> {
    const browser = await chromium.launch({ channel: "chrome", headless: true });
    try {
      const context = await browser.newContext({ userAgent: options.userAgent });
      context.setDefaultNavigationTimeout(options.navigationTimeoutMs);
      await context.route("**/*", skipHeavyResources);
      return new ChromePageLoader(browser, context, options);
    } catch (error) {
      await browser.close();
      throw error;
    }
  }

  async loadHtml(url: string): Promise<string> {
    await this.#options.beforeEachLoad();
    const page = await this.#context.newPage();
    try {
      const response = await page.goto(url, { waitUntil: "domcontentloaded" });
      if (!response) {
        throw new PageLoadError(`no response for ${url}`, true);
      }
      const status = response.status();
      if (status >= 400) {
        throw new PageLoadError(`HTTP ${String(status)} for ${url}`, isRetryableStatus(status));
      }
      return await page.content();
    } catch (error) {
      if (error instanceof PageLoadError) {
        throw error;
      }
      throw new PageLoadError(error instanceof Error ? error.message : String(error), true);
    } finally {
      await page.close();
    }
  }

  async close(): Promise<void> {
    await this.#context.close();
    await this.#browser.close();
  }
}

export function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

export function isRetryablePageLoadError(error: unknown): boolean {
  return error instanceof PageLoadError && error.retryable;
}

async function skipHeavyResources(route: Route): Promise<void> {
  if (SKIPPED_RESOURCE_TYPES.has(route.request().resourceType())) {
    await route.abort();
    return;
  }
  await route.continue();
}
