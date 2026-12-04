import { describe, expect, it } from "vitest";
import type { BookRecord } from "../src/book-record.ts";
import { serializeRecords } from "../src/export/write-records.ts";

const RECORD: BookRecord = {
  title: 'Comma, and "quote"',
  price: 19.63,
  currency: "GBP",
  availableCount: 18,
  rating: 1,
  upc: "19ed25f4641d5efd",
  category: "Mystery",
  productUrl: "https://books.toscrape.com/catalogue/in-a-dark-dark-wood_963/index.html",
  imageUrl: "https://books.toscrape.com/media/cache/95/84/95840dfd67c020067c99d70451147e20.jpg",
};

describe("serializeRecords", () => {
  it("writes CSV with every record field as a column, in schema order", async () => {
    const csv = await serializeRecords([RECORD], "csv");

    expect(csv).toBe(
      "title,price,currency,availableCount,rating,upc,category,productUrl,imageUrl\r\n" +
        `"Comma, and ""quote""",19.63,GBP,18,1,19ed25f4641d5efd,Mystery,${RECORD.productUrl},${RECORD.imageUrl}\r\n`,
    );
  });

  it("writes JSON that parses back to the same records", async () => {
    const json = await serializeRecords([RECORD], "json");

    expect(JSON.parse(String(json))).toEqual([RECORD]);
  });

  it("writes an XLSX workbook, which is a ZIP archive", async () => {
    const xlsx = await serializeRecords([RECORD], "xlsx");

    expect(Buffer.isBuffer(xlsx)).toBe(true);
    expect(Buffer.from(xlsx).subarray(0, 2).toString("latin1")).toBe("PK");
  });
});
