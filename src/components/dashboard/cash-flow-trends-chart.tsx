"use client";

import { useSyncExternalStore } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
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

function TrendTooltip({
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

interface CashFlowTrendsChartProps {
  buckets: CashFlowBucket[];
  currency: CurrencyCode;
  grouping: TimeGrouping;
}

export function CashFlowTrendsChart({
  buckets,
  currency,
  grouping,
}: CashFlowTrendsChartProps) {
  const isClient = useIsClient();

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
            Cash flow trends
          </h2>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            Period-by-period income and expenditure ({grouping}) — excludes
            cumulative balance
          </p>
        </div>

        <div className="flex items-center gap-4 text-[12px] text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-ink" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-accent" />
            Expenditure
          </span>
        </div>
      </div>

      {buckets.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-subtle/50 px-4 text-center text-[13.5px] text-ink-muted">
          No cash flow data in the selected period.
        </div>
      ) : (
        <div className="h-[230px] w-full">
          {isClient ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={buckets}
                margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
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
                <Tooltip content={<TrendTooltip currency={currency} />} />
                <Line
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#181715"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#181715", strokeWidth: 2, stroke: "#ffffff" }}
                  activeDot={{ r: 5, fill: "#181715", strokeWidth: 2, stroke: "#ffffff" }}
                  animationDuration={300}
                />
                <Line
                  type="monotone"
                  dataKey="expenditure"
                  name="Expenditure"
                  stroke="#E05A1E"
                  strokeWidth={2.2}
                  dot={{ r: 3, fill: "#E05A1E", strokeWidth: 2, stroke: "#ffffff" }}
                  activeDot={{ r: 5, fill: "#E05A1E", strokeWidth: 2, stroke: "#ffffff" }}
                  animationDuration={300}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full rounded-lg bg-surface-subtle" />
          )}
        </div>
      )}
    </section>
  );
}
