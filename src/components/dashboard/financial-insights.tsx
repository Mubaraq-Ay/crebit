import { getFinancialInsights } from "@/lib/financial-insights";
import type { CashFlowBucket, CategoryBreakdownItem, CurrencyCode, TimeGrouping } from "@/lib/types";

export function FinancialInsights({
  categories,
  buckets,
  grouping,
  currency,
}: {
  categories: CategoryBreakdownItem[];
  buckets: CashFlowBucket[];
  grouping: TimeGrouping;
  currency: CurrencyCode;
}) {
  const insights = getFinancialInsights(categories, buckets, grouping, currency);

  return (
    <section aria-labelledby="financial-insights-heading" className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <h2 id="financial-insights-heading" className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
        Financial insights
      </h2>
      {insights.length ? (
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          {insights.map(({ heading, description }) => (
            <li key={heading} className="min-w-0 rounded-lg border border-accent bg-canvas p-3.5">
              <h3 className="text-sm font-medium text-ink">{heading}</h3>
              <p className="mt-1 break-words text-sm text-ink-secondary">{description}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ink-muted">No income or expenditure to summarize in this period.</p>
      )}
    </section>
  );
}
