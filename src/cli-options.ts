import { parseArgs, type ParseArgsOptionsConfig } from "node:util";
import { z } from "zod";
import { OUTPUT_FORMATS, type OutputFormat } from "./export/write-records.ts";

export const USAGE = `Usage: bun run scrape -- --category <slug|all> [options]

Options:
  --category <slug|all>     Category slug from the site sidebar, for example "travel", or "all"
  --format <csv|json|xlsx>  Output format (default: csv)
  --out <path>              Output file (default: books.<format>)
  --concurrency <n>         Book pages loaded at the same time, 1 to 8 (default: 2)
  --delay-ms <n>            Minimum gap between page loads in milliseconds (default: 500)
  --help                    Show this message`;

const FLAGS = {
  category: { type: "string" },
  format: { type: "string" },
  out: { type: "string" },
  concurrency: { type: "string" },
  "delay-ms": { type: "string" },
  help: { type: "boolean" },
} satisfies ParseArgsOptionsConfig;

const requiredFlag = (issue: { input: unknown }) =>
  issue.input === undefined ? "is required" : undefined;

const CliFlagsSchema = z.object({
  category: z
    .string({ error: requiredFlag })
    .regex(/^[a-z0-9-]+$/, "expected a lowercase slug such as travel, or all"),
  format: z.enum(OUTPUT_FORMATS).default("csv"),
  out: z.string().min(1).optional(),
  concurrency: z.coerce.number().int().min(1).max(8).default(2),
  "delay-ms": z.coerce.number().int().min(0).max(60_000).default(500),
});

export interface CliOptions {
  category: string;
  format: OutputFormat;
  outPath: string;
  concurrency: number;
  delayMs: number;
}

export type CliParseResult =
  | { kind: "run"; options: CliOptions }
  | { kind: "help" }
  | { kind: "error"; message: string };

export function parseCliOptions(argv: readonly string[]): CliParseResult {
  const flags = readFlags(argv);
  if (flags.kind === "error") {
    return flags;
  }
  if (flags.values.help) {
    return { kind: "help" };
  }

  const result = CliFlagsSchema.safeParse(flags.values);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `--${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    return { kind: "error", message };
  }
  const { category, format, out, concurrency } = result.data;
  return {
    kind: "run",
    options: {
      category,
      format,
      outPath: out ?? `books.${format}`,
      concurrency,
      delayMs: result.data["delay-ms"],
    },
  };
}

function readFlags(argv: readonly string[]) {
  try {
    const { values } = parseArgs({ args: [...argv], options: FLAGS, strict: true });
    return { kind: "flags" as const, values };
  } catch (error) {
    return {
      kind: "error" as const,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}
