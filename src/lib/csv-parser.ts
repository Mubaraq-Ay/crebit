import { DEFAULT_CURRENCY, detectCurrenciesFromText, MIXED_CURRENCY_ERROR } from "./currency.ts";
import type { CurrencyCode, StatementData, Transaction } from "./types.ts";

function parseCsvRows(text: string): string[][] | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      row.push(current);
      current = "";
    } else if (ch === "\n" && !inQuotes) {
      rows.push([...row, current]);
      row = [];
      current = "";
    } else {
      current += ch;
    }
  }
  if (inQuotes) return null;
  rows.push([...row, current]);
  return rows;
}

export function normalizeDate(raw: string): string | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  const validIsoDate = (value: string) => {
    const date = new Date(value + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
      ? value
      : null;
  };
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return validIsoDate(cleaned);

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
    // Prefer day-first dates for Nigerian statements, allowing unambiguous US dates.
    const month = b > 12 ? a : b;
    const day = b > 12 ? b : a;
    return validIsoDate(`${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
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
  const numeric = trimmed
    .replace(/(?:\b[A-Z]{3}\b|CA\$|A\$|[₦£€¥$]|\b(?:CR|DR)\b|[()\s])/gi, "");
  let normalized = numeric;
  if (/^[+-]?\d{1,3}(?:\.\d{3})+,\d+$/.test(numeric) ||
      /^[+-]?\d+,\d{1,2}$/.test(numeric)) {
    normalized = numeric.replaceAll(".", "").replace(",", ".");
  } else if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(numeric)) {
    normalized = numeric.replaceAll(",", "");
  }
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) return null;
  const value = Number(normalized);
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
    const aIdx = candidate.findIndex((header) =>
      header === "value" || (/\bamount\b/.test(header) && !/\b(?:debit|credit|balance|withdrawal|deposit)\b/.test(header))
    );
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

  const currencies = new Set<CurrencyCode>(
    detectCurrenciesFromText(nonEmptyRows.slice(0, headerRowIdx + 1).flat().join(" "))
  );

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

    if (amountIdx !== -1 && debitIdx === -1 && creditIdx === -1) {
      const parsed = parseAmount(cols[amountIdx] ?? "");
      if (parsed === null || parsed === 0) {
        skippedRows += 1;
        continue;
      }
      const rawType = typeIdx !== -1 ? (cols[typeIdx] ?? "").toLowerCase() : "";
      if (/\b(?:income|credit|cr)\b/.test(rawType)) {
        type = "income";
      } else if (/\b(?:expense|debit|dr)\b/.test(rawType)) {
        type = "expense";
      } else {
        type = parsed > 0 ? "income" : "expense";
      }
      amount = Math.abs(parsed);
    } else {
      const credit = creditIdx !== -1 ? parseAmount(cols[creditIdx] ?? "") : null;
      const debit = debitIdx !== -1 ? parseAmount(cols[debitIdx] ?? "") : null;
      if (credit && debit) {
        skippedRows += 1;
        continue;
      }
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

    const code = (cols[currencyIdx] ?? "").toUpperCase();
    const amountText = [amountIdx, debitIdx, creditIdx].map((index) => cols[index] ?? "").join(" ");
    const rowCurrencies = detectCurrenciesFromText(`${code} ${amountText}`);
    if (/^[A-Z]{3}$/.test(code)) rowCurrencies.push(code);
    for (const currency of rowCurrencies) currencies.add(currency);
    if (currencies.size > 1) {
      return { data: null, error: MIXED_CURRENCY_ERROR, skippedRows };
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
      detectedCurrency: [...currencies][0] ?? DEFAULT_CURRENCY,
      currencyValidated: true,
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
  const rows = parseCsvRows(csvText.replace(/\r\n?/g, "\n"));
  if (!rows) {
    return {
      data: null,
      error: "The CSV contains an unclosed quoted field.",
      skippedRows: 0,
    };
  }

  return parseTabularRows(rows, fileName);
}
