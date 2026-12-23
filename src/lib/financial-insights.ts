import { formatMoney } from "./currency.ts";
import { formatDisplayDate } from "./transactions.ts";
import type { CashFlowBucket, CategoryBreakdownItem, CurrencyCode, TimeGrouping } from "./types.ts";

export function getFinancialInsights(
  categories: CategoryBreakdownItem[],
  buckets: CashFlowBucket[],
  grouping: TimeGrouping,
  currency: CurrencyCode
): { heading: string; description: string }[] {
  const insights: { heading: string; description: string }[] = [];
  const largestCategory = categories[0];
  if (largestCategory) {
    const share = largestCategory.percentage.toFixed(1).replace(/\.0$/, "") + "%";
    insights.push({
      heading: largestCategory.category === "Uncategorized"
        ? "Uncategorized spending"
        : "Largest spending category",
      description: largestCategory.category + " accounts for " + share + " of spending (" +
        formatMoney(largestCategory.amount, currency) + ").",
    });
  }

  const active = buckets.filter(({ income, expenditure }) => income > 0 || expenditure > 0);
  const spending = active.filter(({ expenditure }) => expenditure > 0);
  if (spending.length > 1) {
    const peak = spending.reduce((largest, bucket) =>
      bucket.expenditure > largest.expenditure ? bucket : largest
    );
    const date = grouping === "monthly" ? peak.label : formatDisplayDate(peak.key);
    const period = grouping === "weekly" ? "the week starting " + date : date;
    insights.push({
      heading: "Highest spending period",
      description: "Spending peaked at " + formatMoney(peak.expenditure, currency) +
        " during " + period + ".",
    });
  }

  const deficits = active.filter(({ net }) => net < 0).length;
  if (active.length > 0) {
    const unit = { daily: "day", weekly: "week", monthly: "month" }[grouping];
    insights.push({
      heading: "Periods with spending above income",
      description: "Spending exceeded income in " + deficits + " of " + active.length +
        " " + unit + (active.length === 1 ? "" : "s") + " with recorded income or expenditure.",
    });
  }

  return insights;
}
