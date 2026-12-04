import { describe, expect, it } from "vitest";
import { parseAvailableCount, parsePrice, parseRatingWord } from "../src/parse/fields.ts";

describe("parsePrice", () => {
  it.each([
    ["£51.77", { amount: 51.77, currency: "GBP" }],
    ["  £0.99 ", { amount: 0.99, currency: "GBP" }],
    ["$1,234.50", { amount: 1234.5, currency: "USD" }],
    ["€12", { amount: 12, currency: "EUR" }],
  ])("parses %j", (text, expected) => {
    expect(parsePrice(text)).toEqual(expected);
  });

  it.each(["", "51.77", "£", "£12.3.4", "£1,23", "¥100", "Â£51.77"])(
    "returns null for %j",
    (text) => {
      expect(parsePrice(text)).toBeNull();
    },
  );
});

describe("parseRatingWord", () => {
  it.each([
    ["One", 1],
    ["Two", 2],
    ["Three", 3],
    ["Four", 4],
    ["Five", 5],
    ["five", 5],
  ])("maps %s to %d", (word, expected) => {
    expect(parseRatingWord(word)).toBe(expected);
  });

  it.each(["Zero", "Six", "", "3"])("returns null for %j", (word) => {
    expect(parseRatingWord(word)).toBeNull();
  });
});

describe("parseAvailableCount", () => {
  it("reads the count from the in-stock text, across line breaks", () => {
    expect(parseAvailableCount("\n    In stock (22 available)\n  ")).toBe(22);
  });

  it("treats out of stock as zero", () => {
    expect(parseAvailableCount("Out of stock")).toBe(0);
  });

  it("returns null for text it does not recognise", () => {
    expect(parseAvailableCount("Ships in 3 days")).toBeNull();
  });
});
