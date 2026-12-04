import { describe, expect, it } from "vitest";
import { formatCsv, formatCsvField } from "../src/export/csv.ts";

describe("formatCsvField", () => {
  it.each([
    ["plain title", "plain title"],
    ["In a Dark, Dark Wood", '"In a Dark, Dark Wood"'],
    ['The "Best" Book', '"The ""Best"" Book"'],
    ['Comma, and "quote"', '"Comma, and ""quote"""'],
    ["line\nbreak", '"line\nbreak"'],
    [" padded ", '" padded "'],
    [52.3, "52.3"],
  ])("formats %j as %j", (value, expected) => {
    expect(formatCsvField(value)).toBe(expected);
  });
});

describe("formatCsv", () => {
  it("writes a header row and one CRLF-terminated line per record", () => {
    const csv = formatCsv(
      ["title", "price"],
      [
        { title: "In a Dark, Dark Wood", price: 19.63 },
        { title: 'She Said "Yes"', price: 10 },
      ],
    );

    expect(csv).toBe(
      'title,price\r\n"In a Dark, Dark Wood",19.63\r\n"She Said ""Yes""",10\r\n',
    );
  });
});
