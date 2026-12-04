import { rename, rm, writeFile } from "node:fs/promises";
import writeXlsxFile, { type SheetData } from "write-excel-file/node";
import { BOOK_RECORD_FIELDS, type BookRecord } from "../book-record.ts";
import { formatCsv } from "./csv.ts";

export const OUTPUT_FORMATS = ["csv", "json", "xlsx"] as const;

export type OutputFormat = (typeof OUTPUT_FORMATS)[number];

export async function writeRecords(
  records: readonly BookRecord[],
  format: OutputFormat,
  filePath: string,
): Promise<void> {
  await writeFileAtomically(filePath, await serializeRecords(records, format));
}

export async function serializeRecords(
  records: readonly BookRecord[],
  format: OutputFormat,
): Promise<string | Buffer> {
  switch (format) {
    case "csv":
      return formatCsv(BOOK_RECORD_FIELDS, records);
    case "json":
      return `${JSON.stringify(records, null, 2)}\n`;
    case "xlsx":
      return writeXlsxFile(toSheetData(records), { sheet: "Books", stickyRowsCount: 1 }).toBuffer();
  }
}

function toSheetData(records: readonly BookRecord[]): SheetData {
  const header = BOOK_RECORD_FIELDS.map((field) => ({ value: field, fontWeight: "bold" as const }));
  const rows = records.map((record) => BOOK_RECORD_FIELDS.map((field) => record[field]));
  return [header, ...rows];
}

async function writeFileAtomically(filePath: string, contents: string | Buffer): Promise<void> {
  const temporaryPath = `${filePath}.${String(process.pid)}.tmp`;
  try {
    await writeFile(temporaryPath, contents);
    await rename(temporaryPath, filePath);
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw error;
  }
}
