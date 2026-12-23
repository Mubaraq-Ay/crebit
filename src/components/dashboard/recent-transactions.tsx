"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Edit02Icon } from "@hugeicons/core-free-icons";
import { formatMoney } from "@/lib/currency";
import { formatDisplayDate } from "@/lib/transactions";
import type { CurrencyCode, Transaction } from "@/lib/types";

interface RecentTransactionsProps {
  transactions: Transaction[];
  totalCount: number;
  currency: CurrencyCode;
  onEdit: (transaction: Transaction) => void;
}

export function RecentTransactions({
  transactions,
  totalCount,
  currency,
  onEdit,
}: RecentTransactionsProps) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
            Recent transactions
          </h2>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            Showing {transactions.length} of {totalCount} in the selected period
          </p>
        </div>

        <Link
          href="/transactions"
          className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
        >
          <span>View all transactions</span>
          <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={1.9} />
        </Link>
      </div>

      {transactions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-surface-subtle/50 px-4 py-10 text-center text-[13.5px] text-ink-muted">
          No transactions match the active date range.
        </div>
      ) : (
        <TransactionRows transactions={transactions} currency={currency} onEdit={onEdit} />
      )}
    </section>
  );
}

export function TransactionRows({
  transactions,
  currency,
  onEdit,
}: Omit<RecentTransactionsProps, "totalCount">) {
  return (
    <>
          {/* Mobile stacked list */}
          <ul className="divide-y divide-border sm:hidden">
            {transactions.map((tx) => {
              const isIncome = tx.type === "income";
              return (
                <li
                  key={`m-${tx.id}`}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-ink">
                      {tx.description}
                    </p>
                    <p className="mt-0.5 text-[12px] text-ink-muted">
                      {formatDisplayDate(tx.date)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-border bg-canvas px-2 py-0.5 text-[11px] text-ink-secondary">
                        {tx.category}
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                          isIncome
                            ? "bg-positive-soft text-positive"
                            : "bg-accent-soft text-accent"
                        }`}
                      >
                        {tx.type}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span
                      className={`text-[13.5px] font-medium tabular-nums ${
                        isIncome ? "text-positive" : "text-ink"
                      }`}
                    >
                      {formatMoney(isIncome ? tx.amount : -tx.amount, currency, {
                        signed: true,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEdit(tx)}
                      aria-label={`Edit ${tx.description}`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                    >
                      <HugeiconsIcon
                        icon={Edit02Icon}
                        size={14}
                        strokeWidth={1.8}
                      />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[600px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-border font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <th className="pb-2.5 pr-4 font-medium">Description</th>
                <th className="pb-2.5 pr-4 font-medium">Date</th>
                <th className="pb-2.5 pr-4 font-medium">Category</th>
                <th className="pb-2.5 pr-4 font-medium">Type</th>
                <th className="pb-2.5 pr-4 text-right font-medium">Amount</th>
                <th className="pb-2.5 text-right font-medium">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {transactions.map((tx) => {
                const isIncome = tx.type === "income";
                return (
                  <tr
                    key={tx.id}
                    className="transition-colors hover:bg-surface-subtle/60"
                  >
                    <td className="py-3 pr-4 font-medium text-ink">
                      <span className="line-clamp-1">{tx.description}</span>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-ink-secondary">
                      {formatDisplayDate(tx.date)}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-ink-secondary">
                      <span className="rounded-md border border-border bg-canvas px-2 py-0.5 text-[12px]">
                        {tx.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11.5px] font-medium capitalize ${
                          isIncome
                            ? "bg-positive-soft text-positive"
                            : "bg-accent-soft text-accent"
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td
                      className={`whitespace-nowrap py-3 pr-4 text-right font-medium tabular-nums ${
                        isIncome ? "text-positive" : "text-ink"
                      }`}
                    >
                      {formatMoney(isIncome ? tx.amount : -tx.amount, currency, {
                        signed: true,
                      })}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onEdit(tx)}
                        aria-label={`Edit ${tx.description}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                      >
                        <HugeiconsIcon
                          icon={Edit02Icon}
                          size={15}
                          strokeWidth={1.8}
                        />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            </table>
          </div>
    </>
  );
}
