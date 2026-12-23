"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowUpRight01Icon,
  ArrowDownRight01Icon,
  Wallet01Icon,
  TransactionHistoryIcon,
} from "@hugeicons/core-free-icons";
import { formatMoney } from "@/lib/currency";
import type { CurrencyCode, FinancialOverview } from "@/lib/types";

interface FinancialOverviewProps {
  overview: FinancialOverview;
  currency: CurrencyCode;
}

export function FinancialOverviewSection({
  overview,
  currency,
}: FinancialOverviewProps) {
  const netPositive = overview.netCashFlow >= 0;

  return (
    <section aria-label="Financial overview">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:border-border-strong">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-ink-secondary">
              Total income
            </p>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-positive-soft text-positive">
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} strokeWidth={2} />
            </span>
          </div>
          <p className="mt-3 text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-ink sm:text-[26px]">
            {formatMoney(overview.totalIncome, currency)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            Inflows excluding internal transfers
          </p>
        </article>

        <article className="rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:border-border-strong">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-ink-secondary">
              Total expenditure
            </p>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <HugeiconsIcon icon={ArrowDownRight01Icon} size={16} strokeWidth={2} />
            </span>
          </div>
          <p className="mt-3 text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-ink sm:text-[26px]">
            {formatMoney(overview.totalExpenditure, currency)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            Outflows excluding internal transfers
          </p>
        </article>

        <article className="rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:border-border-strong">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-ink-secondary">
              Net cash flow
            </p>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface-muted text-ink">
              <HugeiconsIcon icon={Wallet01Icon} size={16} strokeWidth={1.8} />
            </span>
          </div>
          <p
            className={`mt-3 text-[24px] font-semibold tracking-[-0.03em] tabular-nums sm:text-[26px] ${
              overview.netCashFlow === 0
                ? "text-ink"
                : netPositive
                  ? "text-positive"
                  : "text-accent"
            }`}
          >
            {formatMoney(overview.netCashFlow, currency, { signed: true })}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            Income minus expenditure
          </p>
        </article>

        <article className="rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:border-border-strong">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-ink-secondary">
              Transactions
            </p>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface-muted text-ink">
              <HugeiconsIcon
                icon={TransactionHistoryIcon}
                size={16}
                strokeWidth={1.8}
              />
            </span>
          </div>
          <p className="mt-3 text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-ink sm:text-[26px]">
            {overview.transactionCount.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            Entries in selected period
          </p>
        </article>
      </div>
    </section>
  );
}
