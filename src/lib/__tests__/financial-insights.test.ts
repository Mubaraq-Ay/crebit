import assert from "node:assert/strict";
import { test } from "node:test";
import { getFinancialInsights } from "../financial-insights.ts";
import { calculateCategoryBreakdown, groupCashFlow } from "../transactions.ts";
import type { Transaction } from "../types.ts";

test("insights use the same spending totals and exclude inactive and transfer-only periods", () => {
  const spend: Transaction = {
    id: "1",
    date: "2025-06-01",
    description: "Groceries",
    category: "Food",
    amount: 75,
    type: "expense",
  };
  const transactions: Transaction[] = [
    spend,
    { ...spend, id: "2", date: "2025-06-03", category: "Travel", amount: 25 },
    { ...spend, id: "3", date: "2025-06-04", category: "Internal Transfer", amount: 500 },
    { ...spend, id: "4", date: "2025-06-03", type: "income", amount: 100 },
  ];
  const insights = getFinancialInsights(
    calculateCategoryBreakdown(transactions),
    groupCashFlow(transactions, "daily"),
    "daily",
    "NGN"
  );
  assert.match(insights[0].description, /Food accounts for 75% of spending/);
  assert.match(insights[1].description, /75\.00 during Jun 1, 2025/);
  assert.match(insights[2].description, /1 of 2 days/);
});

test("insights are empty when there are no categorized expenses or cash activity", () => {
  assert.deepEqual(getFinancialInsights([], [], "monthly", "NGN"), []);
});
