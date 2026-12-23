import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSpendingHeatmapGrid,
  getHeatmapWindows,
  getIntensityLevel,
} from "../heatmap.ts";
import { isInternalTransfer } from "../transactions.ts";
import type { Transaction } from "../types.ts";

describe("heatmap intensity levels", () => {
  it("maps spending ratios cleanly to levels 0..4", () => {
    assert.equal(getIntensityLevel(0, 100), 0);
    assert.equal(getIntensityLevel(20, 100), 1);
    assert.equal(getIntensityLevel(25, 100), 1);
    assert.equal(getIntensityLevel(45, 100), 2);
    assert.equal(getIntensityLevel(70, 100), 3);
    assert.equal(getIntensityLevel(100, 100), 4);
    assert.equal(getIntensityLevel(50, 0), 0);
  });

  it("detects internal transfers by category or description", () => {
    assert.equal(
      isInternalTransfer({
        id: "t1",
        date: "2026-06-01",
        description: "Move to savings",
        category: "Internal Transfer",
        amount: 200,
        type: "expense",
      }),
      true
    );
    assert.equal(
      isInternalTransfer({
        id: "t2",
        date: "2026-06-01",
        description: "Transfer between checking and vault",
        category: "Other",
        amount: 100,
        type: "expense",
      }),
      true
    );
    assert.equal(
      isInternalTransfer({
        id: "t3",
        date: "2026-06-01",
        description: "Grocery Store",
        category: "Groceries",
        amount: 55,
        type: "expense",
      }),
      false
    );
  });
});

describe("buildSpendingHeatmapGrid", () => {
  const txs: Transaction[] = [
    {
      id: "1",
      date: "2026-03-02", // Monday
      description: "Salary",
      category: "Income",
      amount: 3000,
      type: "income",
    },
    {
      id: "2",
      date: "2026-03-03", // Tuesday
      description: "Internal Transfer to Savings",
      category: "Transfer",
      amount: 500,
      type: "expense",
    },
    {
      id: "3",
      date: "2026-03-04", // Wednesday
      description: "Coffee",
      category: "Dining",
      amount: 25,
      type: "expense",
    },
    {
      id: "4",
      date: "2026-03-04", // Wednesday (same day aggregation)
      description: "Lunch",
      category: "Dining",
      amount: 75,
      type: "expense",
    },
    {
      id: "5",
      date: "2026-03-06", // Friday
      description: "Rent",
      category: "Housing",
      amount: 1000,
      type: "expense",
    },
  ];

  it("aggregates daily expenditure, excludes income & transfers, and marks no-spend days", () => {
    const grid = buildSpendingHeatmapGrid(txs, "USD");
    const days = grid.weeks.flat().filter((d): d is NonNullable<typeof d> => d !== null);

    const byDate = new Map(days.map((d) => [d.date, d]));

    // Monday: income only -> no-spend state
    assert.equal(byDate.get("2026-03-02")?.state, "no-spend");
    assert.equal(byDate.get("2026-03-02")?.expenditure, 0);
    assert.equal(byDate.get("2026-03-02")?.transactionCount, 1);

    // Tuesday: internal transfer only -> no-spend state
    assert.equal(byDate.get("2026-03-03")?.state, "no-spend");
    assert.equal(byDate.get("2026-03-03")?.expenditure, 0);
    assert.equal(byDate.get("2026-03-03")?.transactionCount, 1);

    // Wednesday: 25 + 75 = 100 out of max 1000 (10%) -> level 1
    assert.equal(byDate.get("2026-03-04")?.state, "spend");
    assert.equal(byDate.get("2026-03-04")?.expenditure, 100);
    assert.equal(byDate.get("2026-03-04")?.transactionCount, 2);
    assert.equal(byDate.get("2026-03-04")?.level, 1);

    // Thursday: missing day -> empty state
    assert.equal(byDate.get("2026-03-05")?.state, "empty");
    assert.equal(byDate.get("2026-03-05")?.transactionCount, 0);

    // Friday: max expenditure -> level 4
    assert.equal(byDate.get("2026-03-06")?.expenditure, 1000);
    assert.equal(byDate.get("2026-03-06")?.level, 4);

    assert.equal(grid.totalExpenditure, 1100);
    assert.equal(grid.maxExpenditure, 1000);
    assert.equal(grid.activeSpendDays, 2);
    assert.equal(grid.noSpendDays, 2);
  });

  it("handles empty statements gracefully", () => {
    const grid = buildSpendingHeatmapGrid([], "USD");
    assert.equal(grid.weeks.length, 0);
    assert.equal(grid.totalExpenditure, 0);
    assert.equal(grid.activeSpendDays, 0);
  });

  it("never combines amounts from different currencies when items specify currency", () => {
    const mixed = [
      { ...txs[2], currency: "USD" },
      { ...txs[3], currency: "EUR" },
    ] as unknown as Transaction[];

    const usdGrid = buildSpendingHeatmapGrid(mixed, "USD");
    assert.equal(usdGrid.totalExpenditure, 25);

    const eurGrid = buildSpendingHeatmapGrid(mixed, "EUR");
    assert.equal(eurGrid.totalExpenditure, 75);
  });

  it("splits multi-year transactions into navigable year windows", () => {
    const multiYear: Transaction[] = [
      { ...txs[2], date: "2025-11-10" },
      { ...txs[3], date: "2026-02-14" },
    ];
    const windows = getHeatmapWindows(multiYear);
    assert.equal(windows.length, 2);
    assert.equal(windows[0].label, "2025");
    assert.equal(windows[0].startDate, "2025-11-10");
    assert.equal(windows[0].endDate, "2025-12-31");
    assert.equal(windows[1].label, "2026");
    assert.equal(windows[1].startDate, "2026-01-01");
    assert.equal(windows[1].endDate, "2026-02-14");
  });
});
