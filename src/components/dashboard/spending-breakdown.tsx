"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Edit02Icon } from "@hugeicons/core-free-icons";
import { formatMoney } from "@/lib/currency";
import { formatDisplayDate } from "@/lib/transactions";
import type {
  CategoryBreakdownItem,
  CurrencyCode,
  Transaction,
} from "@/lib/types";

const emptySubscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

interface SpendingBreakdownProps {
  items: CategoryBreakdownItem[];
  currency: CurrencyCode;
  onEditTransaction: (transaction: Transaction) => void;
}

export function SpendingBreakdown({
  items,
  currency,
  onEditTransaction,
}: SpendingBreakdownProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const isClient = useIsClient();

  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const activeKey = hoveredCategory ?? selectedCategory;
  const inspected = selectedCategory
    ? items.find((item) => item.category === selectedCategory) ?? null
    : null;

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
            Spending breakdown
          </h2>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            Select a category to inspect its transactions
          </p>
        </div>
        {inspected && (
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[12px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2} />
            <span>Clear</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface-subtle/50 px-4 text-center">
          <p className="text-[14px] font-medium text-ink">No expenses to break down</p>
          <p className="mt-1 max-w-xs text-[12.5px] text-ink-muted">
            Import a statement with outgoing transactions or adjust the active
            date range.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div className="relative mx-auto h-[180px] w-[180px] max-w-full sm:h-[200px] sm:w-[200px]">
              {isClient ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={items}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={2}
                      stroke="none"
                      animationDuration={300}
                      onMouseEnter={(_, idx) =>
                        setHoveredCategory(items[idx]?.category ?? null)
                      }
                      onMouseLeave={() => setHoveredCategory(null)}
                      onClick={(entry) => {
                        const cat = (entry as { category?: string })?.category;
                        if (!cat) return;
                        setSelectedCategory((prev) => (prev === cat ? null : cat));
                      }}
                      className="cursor-pointer outline-none"
                    >
                      {items.map((item) => (
                        <Cell
                          key={item.category}
                          fill={item.color}
                          opacity={activeKey && activeKey !== item.category ? 0.4 : 1}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatMoney(Number(value ?? 0), currency)}
                      contentStyle={{
                        backgroundColor: "#ffffff",
                        borderColor: "#e5dfd6",
                        borderRadius: "12px",
                        fontSize: "12.5px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full rounded-full border-[22px] border-surface-subtle" />
              )}

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                <span className="truncate max-w-full font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted">
                  {activeKey ?? "Total spent"}
                </span>
                <span className="mt-0.5 text-[16px] font-semibold tabular-nums tracking-[-0.02em] text-ink">
                  {formatMoney(
                    activeKey
                      ? (items.find((i) => i.category === activeKey)?.amount ?? total)
                      : total,
                    currency
                  )}
                </span>
              </div>
            </div>

            <ul className="space-y-1.5">
              {items.map((item) => {
                const isSelected = selectedCategory === item.category;
                return (
                  <li key={item.category}>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCategory((prev) =>
                          prev === item.category ? null : item.category
                        )
                      }
                      onMouseEnter={() => setHoveredCategory(item.category)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-[12.5px] transition-colors ${
                        isSelected
                          ? "border-accent-border bg-accent-soft/70"
                          : "border-transparent hover:bg-surface-subtle"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-ink">
                            {item.category}
                          </span>
                          <span className="block text-[11px] text-ink-muted">
                            {item.count} {item.count === 1 ? "entry" : "entries"}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-right tabular-nums">
                        <span className="block font-medium text-ink">
                          {formatMoney(item.amount, currency)}
                        </span>
                        <span className="block text-[11px] text-ink-muted">
                          {item.percentage.toFixed(1)}%
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {inspected && (
            <div className="animate-panel-swap mt-5 border-t border-border pt-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-ink">
                  {inspected.category} transactions ({inspected.count})
                </p>
                <span className="font-mono text-[12px] tabular-nums text-ink-secondary">
                  {formatMoney(inspected.amount, currency)}
                </span>
              </div>
              <ul className="max-h-56 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-canvas/70">
                {inspected.transactions.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">
                        {tx.description}
                      </p>
                      <p className="text-[11.5px] text-ink-muted">
                        {formatDisplayDate(tx.date)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-medium tabular-nums text-ink">
                        {formatMoney(tx.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        aria-label={`Edit ${tx.description}`}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                      >
                        <HugeiconsIcon
                          icon={Edit02Icon}
                          size={14}
                          strokeWidth={1.8}
                        />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
