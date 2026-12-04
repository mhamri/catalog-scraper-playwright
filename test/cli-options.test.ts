import { describe, expect, it } from "vitest";
import { parseCliOptions } from "../src/cli-options.ts";

describe("parseCliOptions", () => {
  it("applies defaults and derives the output path from the format", () => {
    expect(parseCliOptions(["--category", "travel", "--format", "xlsx"])).toEqual({
      kind: "run",
      options: { category: "travel", format: "xlsx", outPath: "books.xlsx", concurrency: 2, delayMs: 500 },
    });
  });

  it("reads every flag", () => {
    expect(
      parseCliOptions([
        "--category=all",
        "--out",
        "out/all.json",
        "--format=json",
        "--concurrency",
        "4",
        "--delay-ms",
        "250",
      ]),
    ).toEqual({
      kind: "run",
      options: { category: "all", format: "json", outPath: "out/all.json", concurrency: 4, delayMs: 250 },
    });
  });

  it.each([
    [[], "--category: is required"],
    [["--category", "Travel Books"], "--category: expected a lowercase slug"],
    [["--category", "travel", "--format", "pdf"], "--format: "],
    [["--category", "travel", "--concurrency", "0"], "--concurrency: "],
    [["--category", "travel", "--delay-ms", "fast"], "--delay-ms: "],
    [["--category", "travel", "--verbose"], "Unknown option '--verbose'"],
  ])("rejects %j", (argv, expectedMessage) => {
    const result = parseCliOptions(argv);

    expect(result.kind).toBe("error");
    expect(result.kind === "error" ? result.message : "").toContain(expectedMessage);
  });

  it("recognises --help", () => {
    expect(parseCliOptions(["--help"])).toEqual({ kind: "help" });
  });
});
