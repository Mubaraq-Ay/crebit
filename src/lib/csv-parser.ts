import { detectCurrencyFromText } from "./currency.ts";
import type { CurrencyCode, StatementData, Transaction } from "./types.ts";

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function normalizeDate(raw: string): string | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    return cleaned;
  }

  // Handle Excel serial dates if passed as a 5-digit integer string
  if (/^\d{5}(\.\d+)?$/.test(cleaned)) {
    const serial = Math.floor(Number(cleaned));
    if (serial > 20000 && serial < 80000) {
      const excelEpoch = Date.UTC(1899, 11, 30);
      const date = new Date(excelEpoch + serial * 86400000);
      const y = date.getUTCFullYear();
      const m = String(date.getUTCMonth() + 1).padStart(2, "0");
      const d = String(date.getUTCDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  }

  const slashMatch = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/.exec(cleaned);
  if (slashMatch) {
    const a = Number(slashMatch[1]);
    const b = Number(slashMatch[2]);
    let year = Number(slashMatch[3]);
    if (year < 100) year += year >= 70 ? 1900 : 2000;
    const month = a > 12 ? b : a;
    const day = a > 12 ? a : b;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2}|\bUTC\b|\bGMT\b)$/i.test(cleaned);
  const parsed = new Date(hasTimezone ? cleaned : `${cleaned} UTC`);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getUTCFullYear();
    const m = String(parsed.getUTCMonth() + 1).padStart(2, "0");
    const d = String(parsed.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  return null;
}

export function parseAmount(raw: string): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const isParenNegative = /^\(.*\)$/.test(trimmed);
  const isTrailingDr = /\bDR\b$/i.test(trimmed);
  const isTrailingCr = /\bCR\b$/i.test(trimmed);
  const numeric = trimmed.replace(/[^0-9.\-]/g, "");
  if (!numeric) return null;
  const value = Number(numeric);
  if (!Number.isFinite(value)) return null;
  if (isParenNegative || isTrailingDr) return -Math.abs(value);
  if (isTrailingCr) return Math.abs(value);
  return value;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  return headers.findIndex((h) =>
    candidates.some((c) => h === c || h.includes(c))
  );
}

export interface StatementParseResult {
  data: StatementData | null;
  error: string | null;
  skippedRows: number;
}

export type CsvParseResult = StatementParseResult;

/**
 * Shared tabular parser used for both CSV and Excel (.xlsx / .xls) statements.
 * Automatically detects the header row within the first 15 rows to tolerate
 * bank metadata preambles above the transaction table.
 */
export function parseTabularRows(
  rows: string[][],
  fileName: string,
  rawTextForCurrency = ""
): StatementParseResult {
  const nonEmptyRows = rows
    .map((row) => row.map((cell) => String(cell ?? "").trim()))
    .filter((row) => row.some((cell) => cell.length > 0));

  if (nonEmptyRows.length < 2) {
    return {
      data: null,
      error:
        "The statement must include a header row and at least one transaction row.",
      skippedRows: 0,
    };
  }

  let headerRowIdx = -1;
  let dateIdx = -1;
  let amountIdx = -1;
  let debitIdx = -1;
  let creditIdx = -1;
  let headers: string[] = [];

  const scanLimit = Math.min(15, nonEmptyRows.length);
  for (let r = 0; r < scanLimit; r++) {
    const candidate = nonEmptyRows[r].map((h) => h.toLowerCase());
    const dIdx = findColumnIndex(candidate, [
      "date",
      "posted",
      "value date",
      "txn date",
    ]);
    const aIdx = findColumnIndex(candidate, ["amount", "value"]);
    const dbIdx = findColumnIndex(candidate, [
      "debit",
      "withdrawal",
      "outflow",
      "money out",
    ]);
    const crIdx = findColumnIndex(candidate, [
      "credit",
      "deposit",
      "inflow",
      "money in",
    ]);

    if (dIdx !== -1 && (aIdx !== -1 || dbIdx !== -1 || crIdx !== -1)) {
      headerRowIdx = r;
      headers = candidate;
      dateIdx = dIdx;
      amountIdx = aIdx;
      debitIdx = dbIdx;
      creditIdx = crIdx;
      break;
    }
  }

  if (headerRowIdx === -1) {
    return {
      data: null,
      error:
        "Could not detect a transaction table header (expected Date and Amount, or Debit/Credit columns).",
      skippedRows: 0,
    };
  }

  const descIdx = findColumnIndex(headers, [
    "description",
    "narration",
    "merchant",
    "memo",
    "details",
    "payee",
    "particulars",
  ]);
  const categoryIdx = findColumnIndex(headers, ["category", "group", "tag"]);
  const typeIdx = findColumnIndex(headers, ["type", "direction"]);
  const currencyIdx = findColumnIndex(headers, ["currency", "ccy"]);

  const currencySource =
    rawTextForCurrency || nonEmptyRows.slice(0, 40).map((r) => r.join(" ")).join("\n");
  let detectedCurrency: CurrencyCode =
    detectCurrencyFromText(currencySource) ?? "USD";

  const transactions: Transaction[] = [];
  let skippedRows = 0;

  for (let i = headerRowIdx + 1; i < nonEmptyRows.length; i++) {
    const cols = nonEmptyRows[i];
    const date = normalizeDate(cols[dateIdx] ?? "");
    if (!date) {
      skippedRows += 1;
      continue;
    }

    let amount = 0;
    let type: "income" | "expense" = "expense";

    if (amountIdx !== -1) {
      const parsed = parseAmount(cols[amountIdx] ?? "");
      if (parsed === null || parsed === 0) {
        skippedRows += 1;
        continue;
      }
      const rawType = typeIdx !== -1 ? (cols[typeIdx] ?? "").toLowerCase() : "";
      if (rawType.includes("income") || rawType.includes("credit")) {
        type = "income";
      } else if (rawType.includes("expense") || rawType.includes("debit")) {
        type = "expense";
      } else {
        type = parsed > 0 ? "income" : "expense";
      }
      amount = Math.abs(parsed);
    } else {
      const credit = creditIdx !== -1 ? parseAmount(cols[creditIdx] ?? "") : null;
      const debit = debitIdx !== -1 ? parseAmount(cols[debitIdx] ?? "") : null;
      if (credit && Math.abs(credit) > 0) {
        type = "income";
        amount = Math.abs(credit);
      } else if (debit && Math.abs(debit) > 0) {
        type = "expense";
        amount = Math.abs(debit);
      } else {
        skippedRows += 1;
        continue;
      }
    }

    if (currencyIdx !== -1 && cols[currencyIdx]) {
      const code = cols[currencyIdx].trim().toUpperCase();
      if (/^[A-Z]{3}$/.test(code)) {
        detectedCurrency = code;
      }
    }

    const description =
      (descIdx !== -1 ? cols[descIdx] : "")?.trim() || "Transaction";
    const category =
      (categoryIdx !== -1 ? cols[categoryIdx] : "")?.trim() ||
      (type === "income" ? "Income" : "Uncategorized");

    transactions.push({
      id: `tx-${i}-${date}`,
      date,
      description,
      category,
      amount: Math.round((amount + Number.EPSILON) * 100) / 100,
      type,
    });
  }

  if (transactions.length === 0) {
    return {
      data: null,
      error: "No valid transactions could be parsed from this file.",
      skippedRows,
    };
  }

  return {
    data: {
      fileName,
      detectedCurrency,
      importedAt: new Date().toISOString(),
      transactions,
    },
    error: null,
    skippedRows,
  };
}

export function parseCsvStatement(
  csvText: string,
  fileName: string
): CsvParseResult {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      data: null,
      error:
        "The CSV file must include a header row and at least one transaction.",
      skippedRows: 0,
    };
  }

  const rows = lines.map((line) => parseCsvLine(line));
  return parseTabularRows(rows, fileName, csvText);
}
