export type CsvValue = string | number;

const CSV_LINE_BREAK = "\r\n";

export function formatCsvField(value: CsvValue): string {
  const text = String(value);
  if (/[",\r\n]/.test(text) || text !== text.trim()) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function formatCsv<Column extends string>(
  columns: readonly Column[],
  rows: readonly Readonly<Record<Column, CsvValue>>[],
): string {
  const lines = [
    columns.map(formatCsvField).join(","),
    ...rows.map((row) => columns.map((column) => formatCsvField(row[column])).join(",")),
  ];
  return lines.join(CSV_LINE_BREAK) + CSV_LINE_BREAK;
}
