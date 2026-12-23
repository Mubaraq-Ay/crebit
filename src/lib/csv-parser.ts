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

function normalizeDate(raw: string): string | null {
  const cleaned = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    return cleaned;
  }

  const slashMatch = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(cleaned);
  if (slashMatch) {
    const a = Number(slashMatch[1]);
    const b = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    // Assume MM/DD/YYYY when second value > 12, else DD/MM/YYYY when first > 12
    const month = a > 12 ? b : a;
    const day = a > 12 ? a : b;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getUTCFullYear();
    const m = String(parsed.getUTCMonth() + 1).padStart(2, "0");
    const d = String(parsed.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  return null;
}

function parseAmount(raw: string): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const isParenNegative = /^\(.*\)$/.test(trimmed);
  const numeric = trimmed.replace(/[^0-9.\-]/g, "");
  if (!numeric) return null;
  const value = Number(numeric);
  if (!Number.isFinite(value)) return null;
  return isParenNegative ? -Math.abs(value) : value;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  return headers.findIndex((h) =>
    candidates.some((c) => h === c || h.includes(c))
  );
}

export interface CsvParseResult {
  data: StatementData | null;
  error: string | null;
  skippedRows: number;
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
      error: "The CSV file must include a header row and at least one transaction.",
      skippedRows: 0,
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = findColumnIndex(headers, ["date", "posted", "value date"]);
  const descIdx = findColumnIndex(headers, [
    "description",
    "narration",
    "merchant",
    "memo",
    "details",
    "payee",
  ]);
  const categoryIdx = findColumnIndex(headers, ["category", "group", "tag"]);
  const amountIdx = findColumnIndex(headers, ["amount", "value"]);
  const debitIdx = findColumnIndex(headers, ["debit", "withdrawal", "outflow"]);
  const creditIdx = findColumnIndex(headers, ["credit", "deposit", "inflow"]);
  const typeIdx = findColumnIndex(headers, ["type", "direction"]);
  const currencyIdx = findColumnIndex(headers, ["currency", "ccy"]);

  if (dateIdx === -1) {
    return {
      data: null,
      error: "Could not find a date column in the CSV header.",
      skippedRows: 0,
    };
  }

  if (amountIdx === -1 && debitIdx === -1 && creditIdx === -1) {
    return {
      data: null,
      error:
        "Could not find an amount column (expected Amount, or Debit/Credit columns).",
      skippedRows: 0,
    };
  }

  let detectedCurrency: CurrencyCode =
    detectCurrencyFromText(csvText) ?? "USD";
  const transactions: Transaction[] = [];
  let skippedRows = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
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
