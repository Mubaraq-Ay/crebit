import { DEFAULT_CURRENCY, detectCurrenciesFromText, MIXED_CURRENCY_ERROR } from "./currency.ts";
import {
  normalizeDate,
  parseAmount,
  type StatementParseResult,
} from "./csv-parser.ts";
import type { Transaction } from "./types.ts";

const DATE_PREFIX_RE =
  /^(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4})\s+(.+)$/;

const AMOUNT_TOKEN_RE =
  /(?<![\w.,])[+-]?\(?(?:(?:CAD|AUD|USD|NGN|GBP|EUR|JPY)\s+)?(?:(?:CA\$|A\$|[$\u20AC\u00A3\u20A6\u00A5])\s*)?(?:\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+\.\d{2}|\d+(?=\s*(?:CR|DR)\b))\)?(?:\s?(?:CR|DR))?(?![\w.,])/gi;

const INCOME_KEYWORDS_RE =
  /\b(salary|payroll|deposit|credit|refund|reimbursement|dividend|interest|transfer\s+in|received|cr)\b/i;

/**
 * Pure PDF line parser that extracts transactions from reconstructed visual lines.
 * Kept separate from PDF.js so it can be unit tested directly in Node.
 */
export function parsePdfTextLines(
  lines: string[],
  fileName: string
): StatementParseResult {
  const joined = lines.join("\n");
  const currencies = detectCurrenciesFromText(joined);
  if (currencies.length > 1) {
    return { data: null, error: MIXED_CURRENCY_ERROR, skippedRows: 0 };
  }
  const detectedCurrency = currencies[0] ?? DEFAULT_CURRENCY;
  const transactions: Transaction[] = [];
  let skippedRows = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/\s+/g, " ").trim();
    if (!line) continue;

    const dateMatch = DATE_PREFIX_RE.exec(line);
    if (!dateMatch) continue;

    const date = normalizeDate(dateMatch[1]);
    if (!date) {
      skippedRows += 1;
      continue;
    }

    const remainder = dateMatch[2].trim();
    const amountMatches = Array.from(remainder.matchAll(AMOUNT_TOKEN_RE));
    if (amountMatches.length === 0) {
      skippedRows += 1;
      continue;
    }

    // If a row contains multiple amounts (e.g., amount + running balance),
    // prefer the second-to-last token as the transaction amount.
    const chosen =
      amountMatches.length >= 2
        ? amountMatches[amountMatches.length - 2]
        : amountMatches[0];
    const rawAmount = chosen[0].trim();
    const parsedAmount = parseAmount(rawAmount);

    if (parsedAmount === null || parsedAmount === 0) {
      skippedRows += 1;
      continue;
    }

    const firstAmountIndex = amountMatches[0].index ?? remainder.length;
    const description =
      remainder
        .slice(0, firstAmountIndex)
        .replace(/[\s|•–—-]+$/, "")
        .trim() || "Transaction";

    let type: "income" | "expense";
    if (/\bDR\b/i.test(rawAmount) || parsedAmount < 0) {
      type = "expense";
    } else if (/\bCR\b/i.test(rawAmount) || /^\+/.test(rawAmount)) {
      type = "income";
    } else if (INCOME_KEYWORDS_RE.test(description)) {
      type = "income";
    } else {
      type = "expense";
    }

    transactions.push({
      id: `pdf-${i}-${date}`,
      date,
      description,
      category: type === "income" ? "Income" : "Uncategorized",
      amount: Math.round((Math.abs(parsedAmount) + Number.EPSILON) * 100) / 100,
      type,
    });
  }

  if (transactions.length === 0) {
    return {
      data: null,
      error:
        "No transactions could be extracted from this PDF. Make sure it contains selectable text (not a scanned image).",
      skippedRows,
    };
  }

  return {
    data: {
      fileName,
      detectedCurrency,
      currencyValidated: true,
      importedAt: new Date().toISOString(),
      transactions,
    },
    error: null,
    skippedRows,
  };
}

interface PositionedTextItem {
  str: string;
  x: number;
  y: number;
}

/**
 * Dynamically loads pdfjs-dist in the browser so the landing page bundle stays small.
 */
export async function parsePdfStatement(
  file: File
): Promise<StatementParseResult> {
  const pdfjs = await import("pdfjs-dist");
  if (typeof window !== "undefined" && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString();
  }

  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  const allLines: string[] = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();
    const items: PositionedTextItem[] = [];

    for (const item of content.items) {
      if ("str" in item && item.str.trim()) {
        items.push({
          str: item.str,
          x: item.transform[4] ?? 0,
          y: item.transform[5] ?? 0,
        });
      }
    }

    // Group text items onto visual rows by Y coordinate tolerance.
    const rowBuckets: { y: number; items: PositionedTextItem[] }[] = [];
    for (const item of items) {
      const bucket = rowBuckets.find((b) => Math.abs(b.y - item.y) <= 3);
      if (bucket) {
        bucket.items.push(item);
      } else {
        rowBuckets.push({ y: item.y, items: [item] });
      }
    }

    rowBuckets.sort((a, b) => b.y - a.y);
    for (const bucket of rowBuckets) {
      bucket.items.sort((a, b) => a.x - b.x);
      allLines.push(bucket.items.map((it) => it.str).join(" "));
    }
  }

  if (allLines.length === 0) {
    return {
      data: null,
      error:
        "This PDF appears to have no selectable text. Export a text-based PDF, CSV, or Excel statement instead.",
      skippedRows: 0,
    };
  }

  return parsePdfTextLines(allLines, file.name);
}
