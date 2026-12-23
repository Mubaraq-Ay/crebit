import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatMoney, detectCurrencyFromText } from "../currency.ts";
import { parseCsvStatement, parseTabularRows } from "../csv-parser.ts";
import { parsePdfTextLines } from "../pdf-parser.ts";
import { parseStatementFile } from "../statement-parser.ts";
import * as XLSX from "xlsx";
import {
  calculateCategoryBreakdown,
  calculateOverview,
  filterTransactionsByDateRange,
  getAvailableDateBounds,
  getAvailableGroupings,
  getRecentTransactions,
  groupCashFlow,
} from "../transactions.ts";
import type { Transaction } from "../types.ts";

const SAMPLE_TXS: Transaction[] = [
  {
    id: "1",
    date: "2026-01-05",
    description: "Salary",
    category: "Income",
    amount: 4000,
    type: "income",
  },
  {
    id: "2",
    date: "2026-01-08",
    description: "Apartment Rent",
    category: "Housing",
    amount: 1500,
    type: "expense",
  },
  {
    id: "3",
    date: "2026-01-20",
    description: "Supermarket",
    category: "Groceries",
    amount: 250.5,
    type: "expense",
  },
  {
    id: "4",
    date: "2026-02-05",
    description: "Salary",
    category: "Income",
    amount: 4200,
    type: "income",
  },
  {
    id: "5",
    date: "2026-02-12",
    description: "Corner Market",
    category: "Groceries",
    amount: 149.5,
    type: "expense",
  },
  {
    id: "6",
    date: "2026-02-18",
    description: "Metro Pass",
    category: "Transport",
    amount: 100,
    type: "expense",
  },
];

describe("formatMoney", () => {
  it("formats standard, signed, negative, and zero-decimal currencies", () => {
    assert.equal(formatMoney(1234.5, "USD"), "$1,234.50");
    assert.equal(formatMoney(250, "EUR", { signed: true }), "+€250.00");
    assert.equal(formatMoney(-95.25, "GBP"), "-£95.25");
    assert.equal(formatMoney(5000, "NGN"), "₦5,000.00");
    assert.equal(formatMoney(4500, "JPY"), "¥4,500");
  });

  it("detects currency symbols and codes", () => {
    assert.equal(detectCurrencyFromText("Amount (₦)\n5000"), "NGN");
    assert.equal(detectCurrencyFromText("Total EUR 120.00"), "EUR");
    assert.equal(detectCurrencyFromText("No currency here"), null);
  });
});

describe("financial overview & category breakdown", () => {
  it("calculates totals and net cash flow accurately", () => {
    const overview = calculateOverview(SAMPLE_TXS);
    assert.deepEqual(overview, {
      totalIncome: 8200,
      totalExpenditure: 2000,
      netCashFlow: 6200,
      transactionCount: 6,
    });
  });

  it("returns empty overview for empty transaction list", () => {
    assert.deepEqual(calculateOverview([]), {
      totalIncome: 0,
      totalExpenditure: 0,
      netCashFlow: 0,
      transactionCount: 0,
    });
  });

  it("breaks down expenses by category with amounts, percentages, and transactions", () => {
    const breakdown = calculateCategoryBreakdown(SAMPLE_TXS);
    assert.equal(breakdown.length, 3);
    assert.equal(breakdown[0].category, "Housing");
    assert.equal(breakdown[0].amount, 1500);
    assert.equal(Math.round(breakdown[0].percentage), 75);
    assert.equal(breakdown[0].count, 1);

    assert.equal(breakdown[1].category, "Groceries");
    assert.equal(breakdown[1].amount, 400);
    assert.equal(Math.round(breakdown[1].percentage), 20);
    assert.equal(breakdown[1].transactions.length, 2);

    assert.equal(breakdown[2].category, "Transport");
    assert.equal(breakdown[2].amount, 100);
    assert.equal(Math.round(breakdown[2].percentage), 5);
  });
});

describe("date range filtering and grouping", () => {
  it("computes min/max date bounds", () => {
    assert.deepEqual(getAvailableDateBounds(SAMPLE_TXS), {
      minDate: "2026-01-05",
      maxDate: "2026-02-18",
    });
    assert.deepEqual(getAvailableDateBounds([]), {
      minDate: null,
      maxDate: null,
    });
  });

  it("filters presets relative to the latest transaction date", () => {
    const last7 = filterTransactionsByDateRange(SAMPLE_TXS, { preset: "7d" });
    assert.deepEqual(
      last7.map((tx) => tx.id),
      ["5", "6"]
    );

    const last30 = filterTransactionsByDateRange(SAMPLE_TXS, { preset: "30d" });
    assert.deepEqual(
      last30.map((tx) => tx.id),
      ["3", "4", "5", "6"]
    );

    const custom = filterTransactionsByDateRange(SAMPLE_TXS, {
      preset: "custom",
      startDate: "2026-01-08",
      endDate: "2026-02-05",
    });
    assert.deepEqual(
      custom.map((tx) => tx.id),
      ["2", "3", "4"]
    );
  });

  it("determines available groupings from date span", () => {
    assert.deepEqual(getAvailableGroupings(SAMPLE_TXS), [
      "daily",
      "weekly",
      "monthly",
    ]);
    assert.deepEqual(getAvailableGroupings([SAMPLE_TXS[0]]), ["daily"]);
  });

  it("groups cash flow monthly and daily in chronological order", () => {
    const monthly = groupCashFlow(SAMPLE_TXS, "monthly");
    assert.equal(monthly.length, 2);
    assert.equal(monthly[0].key, "2026-01");
    assert.equal(monthly[0].income, 4000);
    assert.equal(monthly[0].expenditure, 1750.5);
    assert.equal(monthly[0].net, 2249.5);
    assert.equal(monthly[1].key, "2026-02");
    assert.equal(monthly[1].income, 4200);
    assert.equal(monthly[1].expenditure, 249.5);
    assert.equal(monthly[1].net, 3950.5);

    const daily = groupCashFlow(SAMPLE_TXS.slice(0, 2), "daily");
    assert.equal(daily.length, 4);
    assert.equal(daily[0].key, "2026-01-05");
    assert.equal(daily[1].key, "2026-01-06");
    assert.equal(daily[1].net, 0);
    assert.equal(daily[1].transactionCount, 0);
  });

  it("excludes internal transfers from monetary totals but counts their rows", () => {
    const expense: Transaction = {
      id: "external",
      date: "2026-01-05",
      description: "Payment to vendor",
      category: "Transfer",
      amount: 50,
      type: "expense",
    };
    const transactions: Transaction[] = [
      expense,
      { ...expense, id: "out", description: "Internal transfer to savings", amount: 100 },
      { ...expense, id: "in", category: "Internal Transfer", amount: 100, type: "income" },
    ];
    const overview = calculateOverview(transactions);
    const [bucket] = groupCashFlow(transactions, "daily");
    assert.equal(overview.totalIncome, 0);
    assert.equal(overview.totalExpenditure, 50);
    assert.equal(overview.transactionCount, 3);
    assert.equal(bucket.net, -50);
    assert.equal(bucket.transactionCount, 3);
    assert.equal(calculateCategoryBreakdown(transactions)[0].amount, 50);
  });

  it("fills empty weeks and months across a year boundary", () => {
    const transactions = [
      { ...SAMPLE_TXS[0], date: "2025-12-29" },
      { ...SAMPLE_TXS[1], date: "2026-02-02" },
    ];
    const weekly = groupCashFlow(transactions, "weekly");
    const monthly = groupCashFlow(transactions, "monthly");
    assert.equal(weekly.length, 6);
    assert.equal(weekly[1].key, "2026-01-05");
    assert.equal(weekly[1].transactionCount, 0);
    assert.deepEqual(monthly.map(({ key }) => key), ["2025-12", "2026-01", "2026-02"]);
    assert.equal(monthly[1].net, 0);
  });

  it("returns recent transactions sorted newest first", () => {
    const recent = getRecentTransactions(SAMPLE_TXS, 3);
    assert.deepEqual(
      recent.map((tx) => tx.id),
      ["6", "5", "4"]
    );
  });
});

describe("parseCsvStatement", () => {
  it("rejects mixed row currencies and defaults unmarked statements to NGN", () => {
    const mixed = parseCsvStatement(
      "Date,Amount,Currency\n2025-01-01,100,NGN\n2025-01-02,20,USD",
      "mixed.csv"
    );
    assert.equal(mixed.data, null);
    assert.match(mixed.error ?? "", /multiple currencies/);
    const mixedAmounts = parseCsvStatement(
      "Date,Amount\n2025-01-01,ZAR 100\n2025-01-02,CHF 20",
      "mixed-amounts.csv"
    );
    assert.match(mixedAmounts.error ?? "", /multiple currencies/);
    const unmarked = parseCsvStatement("Date,Amount\n2025-01-01,100", "local.csv");
    assert.equal(unmarked.data?.detectedCurrency, "NGN");
    assert.equal(unmarked.data?.currencyValidated, true);
  });

  it("handles value dates, debit direction, multiline fields, and invalid dates", () => {
    const result = parseCsvStatement(
      'Date,Value Date,Description,Amount,Type\n05/06/2025,06/06/2025,"Shop\nLagos","1.234,56",DR\n2025-02-31,2025-03-01,Invalid,10,CR',
      "statement.csv"
    );
    assert.equal(result.skippedRows, 1);
    assert.deepEqual(result.data?.transactions[0], {
      id: "tx-1-2025-06-05",
      date: "2025-06-05",
      description: "Shop\nLagos",
      category: "Uncategorized",
      amount: 1234.56,
      type: "expense",
    });
  });

  it("reconciles Excel imports with value dates and debit and credit columns", async () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
      ["Date", "Value Date", "Debit", "Credit", "Currency"],
      ["2025-01-01", "2025-01-02", "", 100, "NGN"],
      [new Date(2025, 5, 5), "2025-06-06", 20, "", "NGN"],
    ]), "Statement");
    for (const bookType of ["xlsx", "xls"] as const) {
      const bytes = XLSX.write(workbook, { type: "array", bookType });
      const result = await parseStatementFile(new File([bytes], "statement." + bookType));
      assert.ok(result.data, result.error ?? undefined);
      assert.equal(result.data.detectedCurrency, "NGN");
      assert.equal(result.data.transactions[1].date, "2025-06-05");
      assert.equal(calculateOverview(result.data.transactions).netCashFlow, 80);
    }
  });

  it("parses signed amount CSV statements and detects currency", () => {
    const csv = [
      "Date,Description,Category,Amount",
      '2026-03-01,"Employer Payroll",Salary,€3500.00',
      '2026-03-03,"City Market, Central",Groceries,-€84.50',
    ].join("\n");

    const result = parseCsvStatement(csv, "march.csv");
    assert.equal(result.error, null);
    assert.equal(result.skippedRows, 0);
    assert.equal(result.data?.detectedCurrency, "EUR");
    assert.equal(result.data?.transactions.length, 2);
    assert.equal(result.data?.transactions[0].type, "income");
    assert.equal(result.data?.transactions[1].description, "City Market, Central");
    assert.equal(result.data?.transactions[1].amount, 84.5);
    assert.equal(result.data?.transactions[1].type, "expense");
  });

  it("parses separate debit/credit columns", () => {
    const csv = [
      "Date,Narration,Debit,Credit,Currency",
      "2026-04-01,Freelance Payment,,1200,GBP",
      "2026-04-02,Electric Bill,95.40,,GBP",
    ].join("\n");

    const result = parseCsvStatement(csv, "april.csv");
    assert.equal(result.error, null);
    assert.equal(result.data?.detectedCurrency, "GBP");
    assert.equal(result.data?.transactions[0].type, "income");
    assert.equal(result.data?.transactions[1].type, "expense");
    assert.equal(result.data?.transactions[1].amount, 95.4);
  });

  it("parses Excel-style rows with a metadata preamble above the header", () => {
    const rows = [
      ["Account Statement"],
      ["Account Currency:", "EUR"],
      [""],
      ["Txn Date", "Particulars", "Money Out", "Money In"],
      ["2026-05-01", "Monthly Salary", "", "3800.00"],
      ["2026-05-04", "Apartment Rent", "1250.00", ""],
    ];

    const result = parseTabularRows(rows, "statement.xlsx");
    assert.equal(result.error, null);
    assert.equal(result.data?.detectedCurrency, "EUR");
    assert.equal(result.data?.transactions.length, 2);
    assert.equal(result.data?.transactions[0].type, "income");
    assert.equal(result.data?.transactions[0].amount, 3800);
    assert.equal(result.data?.transactions[1].type, "expense");
    assert.equal(result.data?.transactions[1].amount, 1250);
  });
});

describe("parsePdfTextLines", () => {
  it("rejects mixed currencies across PDF lines", () => {
    const result = parsePdfTextLines([
      "2025-01-01 Salary NGN 100.00 CR",
      "2025-01-02 Payment USD 20.00 DR",
    ], "mixed.pdf");
    assert.equal(result.data, null);
    assert.match(result.error ?? "", /multiple currencies/);
  });

  it("does not split an ungrouped amount or take a reference number as money", () => {
    const result = parsePdfTextLines([
      "2025-01-01 Purchase REF 81273 1250.00 DR",
    ], "statement.pdf");
    assert.equal(result.data?.transactions[0].amount, 1250);
    assert.equal(result.data?.transactions[0].description, "Purchase REF 81273");
  });

  it("extracts transactions with written dates, running balances, and CR/DR markers", () => {
    const lines = [
      "Statement Currency: GBP",
      "01 Jun 2026 Employer Payroll £3,200.00 CR £5,400.00",
      "03 Jun 2026 Corner Supermarket £62.45 DR £5,337.55",
      "05 Jun 2026 Coffee Shop -£4.80 £5,332.75",
    ];

    const result = parsePdfTextLines(lines, "june.pdf");
    assert.equal(result.error, null);
    assert.equal(result.data?.detectedCurrency, "GBP");
    assert.equal(result.data?.transactions.length, 3);
    assert.equal(result.data?.transactions[0].date, "2026-06-01");
    assert.equal(result.data?.transactions[0].type, "income");
    assert.equal(result.data?.transactions[0].amount, 3200);
    assert.equal(result.data?.transactions[1].type, "expense");
    assert.equal(result.data?.transactions[1].amount, 62.45);
    assert.equal(result.data?.transactions[2].type, "expense");
    assert.equal(result.data?.transactions[2].amount, 4.8);
  });

  it("returns an error when no transactions are found", () => {
    const result = parsePdfTextLines(["Scanned page"], "scan.pdf");
    assert.equal(result.data, null);
    assert.ok(result.error);
  });
});
