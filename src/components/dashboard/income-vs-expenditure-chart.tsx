"use client";

import { useSyncExternalStore } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatCompactMoney, formatMoney } from "@/lib/currency";
import type { CashFlowBucket, CurrencyCode, TimeGrouping } from "@/lib/types";

const emptySubscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

interface TooltipEntry {
  name?: string;
  value?: number;
  color?: string;
}

function BarTooltip({
  active,
  payload,
  label,
  currency,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
  currency: CurrencyCode;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-elevated">
      {label && (
        <p className="mb-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${entry.name ?? idx}`}
            className="flex items-center justify-between gap-5 text-[13px]"
          >
            <span className="inline-flex items-center gap-2 text-ink-secondary">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? "#181715" }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-medium tabular-nums text-ink">
              {formatMoney(Number(entry.value ?? 0), currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface IncomeVsExpenditureChartProps {
  buckets: CashFlowBucket[];
  currency: CurrencyCode;
  grouping: TimeGrouping;
  availableGroupings: TimeGrouping[];
  onGroupingChange: (grouping: TimeGrouping) => void;
}

export function IncomeVsExpenditureChart({
  buckets,
  currency,
  grouping,
  availableGroupings,
  onGroupingChange,
}: IncomeVsExpenditureChartProps) {
  const isClient = useIsClient();

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div>
          <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
            Income vs expenditure
          </h2>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            Grouped {grouping} across the selected period
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-[12px] text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-ink" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-accent" />
              Expenditure
            </span>
          </div>

          <div
            role="group"
            aria-label="Chart grouping"
            className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5"
          >
            {(["daily", "weekly", "monthly"] as TimeGrouping[]).map((option) => {
              const supported = availableGroupings.includes(option);
              const active = grouping === option;
              return (
                <button
                  key={option}
                  type="button"
                  disabled={!supported}
                  onClick={() => onGroupingChange(option)}
                  title={
                    supported
                      ? `Group by ${option}`
                      : `Not enough date span for ${option} grouping`
                  }
                  className={`rounded-md px-2.5 py-1 text-[12px] font-medium capitalize transition-colors ${
                    active
                      ? "bg-surface text-ink shadow-card"
                      : supported
                        ? "cursor-pointer text-ink-secondary hover:text-ink"
                        : "cursor-not-allowed text-ink-muted/50"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {buckets.length === 0 ? (
        <div className="flex h-[250px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-subtle/50 px-4 text-center text-[13.5px] text-ink-muted">
          No transactions found in the selected date range.
        </div>
      ) : (
        <div className="h-[260px] w-full">
          {isClient ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={buckets}
                margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                barGap={5}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--chart-grid)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#7a736a", fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  width={52}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#7a736a", fontSize: 11.5 }}
                  tickFormatter={(v: number) => formatCompactMoney(v, currency)}
                />
                <Tooltip
                  cursor={{ fill: "#f6f3ee" }}
                  content={<BarTooltip currency={currency} />}
                />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#181715"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  animationDuration={300}
                />
                <Bar
                  dataKey="expenditure"
                  name="Expenditure"
                  fill="#E05A1E"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  animationDuration={300}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full rounded-lg bg-surface-subtle" />
          )}
        </div>
      )}
    </section>
  );
}
