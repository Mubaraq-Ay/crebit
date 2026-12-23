import {
  parseCsvStatement,
  parseTabularRows,
  type StatementParseResult,
} from "./csv-parser.ts";
import { parsePdfStatement } from "./pdf-parser.ts";

export const ACCEPTED_STATEMENT_EXTENSIONS = ".csv,.xlsx,.xls,.pdf";

export async function parseStatementFile(
  file: File
): Promise<StatementParseResult> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith(".csv") || file.type === "text/csv") {
    const text = await file.text();
    return parseCsvStatement(text, file.name);
  }

  if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) {
    const XLSX = await import("xlsx");
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return {
        data: null,
        error: "The Excel workbook does not contain any sheets.",
        skippedRows: 0,
      };
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: false,
      defval: "",
    });
    const stringRows = rows.map((row) =>
      Array.isArray(row) ? row.map((cell) => String(cell ?? "")) : []
    );
    return parseTabularRows(stringRows, file.name);
  }

  if (lowerName.endsWith(".pdf") || file.type === "application/pdf") {
    return parsePdfStatement(file);
  }

  return {
    data: null,
    error: "Unsupported file type. Please import a CSV, PDF, or Excel (.xlsx / .xls) statement.",
    skippedRows: 0,
  };
}
