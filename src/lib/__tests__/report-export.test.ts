import assert from "node:assert/strict";
import { test } from "node:test";
import { createFinancialReportPdf, createTransactionsCsv } from "../report-export.ts";

test("CSV preserves Unicode and quoted fields while escaping spreadsheet formulas", () => {
  const csv = createTransactionsCsv([{
    id: "1",
    date: "2025-06-01",
    description: '=SUM(1,2)\n"Caf\u00e9"',
    category: "Food",
    type: "expense",
    amount: 12.5,
  }], "NGN");
  assert.equal(
    csv,
    '\uFEFFDate,Description,Category,Type,Amount,Currency\r\n' +
      '2025-06-01,"\'=SUM(1,2)\n""Caf\u00e9""","Food",expense,12.50,"NGN"\r\n'
  );
});

test("PDF paginates, includes report totals, and writes accurate cross-reference offsets", () => {
  const pdf = createFinancialReportPdf({
    currency: "NGN",
    period: "2025-06-01",
    overview: {
      totalIncome: 100,
      totalExpenditure: 25,
      netCashFlow: 75,
      transactionCount: 2,
    },
    categories: [{
      category: "Caf\u00e9 (food)",
      amount: 25,
      percentage: 100,
      count: 1,
      color: "",
      transactions: [],
    }],
    buckets: Array.from({ length: 48 }, (_, index) => ({
      key: "period-" + index,
      label: "Period " + index,
      income: 0,
      expenditure: 0,
      net: 0,
      transactionCount: 0,
    })),
    grouping: "daily",
  });
  assert.match(pdf, /\/Count 2\b/);
  assert.ok(pdf.includes("Net cash flow: NGN 75.00"));
  assert.ok(pdf.includes("Caf\\351 \\(food\\)"));
  assert.ok(pdf.includes("period-47"));
  assert.equal(Buffer.byteLength(pdf), pdf.length);
  const startXref = Number(/startxref\n(\d+)/.exec(pdf)?.[1]);
  const [xref, , , ...entries] = pdf.slice(startXref).split("\n");
  assert.equal(xref, "xref");
  for (const [index, entry] of entries.entries()) {
    if (entry === "trailer") break;
    const offset = Number(entry.slice(0, 10));
    assert.ok(pdf.slice(offset).startsWith((index + 1) + " 0 obj"));
  }
});
