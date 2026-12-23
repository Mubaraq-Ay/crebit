"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowUpRight01Icon,
  ArrowDownRight01Icon,
  Wallet01Icon,
  TransactionHistoryIcon,
  Idea01Icon,
} from "@hugeicons/core-free-icons";
import {
  SAMPLE_TIMEFRAMES,
  type TimeframeKey,
  formatCurrency,
  formatCompactCurrency,
} from "@/lib/sample-data";
import { Reveal } from "@/components/reveal";

const TIMEFRAME_ORDER: TimeframeKey[] = ["6m", "3m", "1m"];

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

interface TooltipPayloadEntry {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
  valuePrefix = "",
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
  valuePrefix?: string;
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-elevated">
      {label && (
        <p className="mb-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${entry.dataKey ?? entry.name ?? idx}`}
            className="flex items-center justify-between gap-5 text-[13px]"
          >
            <span className="inline-flex items-center gap-2 text-ink-secondary">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? "#181715" }}
              />
              <span className="capitalize">{entry.name}</span>
            </span>
            <span className="font-medium tabular-nums text-ink">
              {valuePrefix}
              {formatCurrency(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductPreview() {
  const [timeframe, setTimeframe] = useState<TimeframeKey>("6m");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const isClient = useIsClient();

  const data = SAMPLE_TIMEFRAMES[timeframe];
  const categoryTotal = data.categories.reduce((sum, item) => sum + item.amount, 0);

  return (
    <section
      id="preview"
      className="scroll-mt-24 border-t border-border bg-surface-subtle/60 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-[12px] font-medium text-accent">
              <span
                className="animate-soft-pulse h-1.5 w-1.5 rounded-full bg-accent"
                aria-hidden="true"
              />
              <span>Illustrative sample data</span>
            </div>
            <h2 className="mt-4 text-[clamp(1.75rem,3.2vw,2.35rem)] font-semibold tracking-[-0.03em] text-ink">
              See the whole picture at a glance.
            </h2>
            <p className="mt-2 max-w-lg text-[15.5px] leading-[1.6] text-ink-secondary">
              Interactive sample dashboard built with placeholder figures to
              show how Crebit organizes income, spending, and trends.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Sample data timeframe"
            className="inline-flex w-fit items-center rounded-full border border-border bg-surface p-1 shadow-card"
          >
            {TIMEFRAME_ORDER.map((key) => {
              const isSelected = timeframe === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setTimeframe(key);
                    setActiveCategory(null);
                  }}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-150 ${
                    isSelected
                      ? "bg-ink text-canvas shadow-sm"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {SAMPLE_TIMEFRAMES[key].label}
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Dashboard frame */}
        <Reveal delay={90}>
        <div className="rounded-2xl border border-border bg-canvas p-4 shadow-elevated sm:p-6">
          {/* Top chrome */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
              </div>
              <span className="h-4 w-px bg-border" aria-hidden="true" />
              <span className="font-mono text-[12px] text-ink-secondary">
                sample-statement.pdf
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-ink-muted">
                {data.rangeLabel}
              </span>
              <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
                SAMPLE DATA
              </span>
            </div>
          </div>

          {/* KPI row */}
          <div
            key={`kpis-${timeframe}`}
            className="animate-panel-swap grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <article className="rounded-xl border border-border bg-surface p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-ink-secondary">
                  Total income
                </p>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-positive-soft text-positive">
                  <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} strokeWidth={2} />
                </span>
              </div>
              <p className="mt-3 text-[26px] font-semibold tracking-[-0.03em] tabular-nums text-ink">
                {formatCurrency(data.totalIncome)}
              </p>
              <p className="mt-1 text-[12.5px] text-ink-muted">
                {data.incomeNote}
              </p>
            </article>

            <article className="rounded-xl border border-border bg-surface p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-ink-secondary">
                  Total expenses
                </p>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <HugeiconsIcon icon={ArrowDownRight01Icon} size={16} strokeWidth={2} />
                </span>
              </div>
              <p className="mt-3 text-[26px] font-semibold tracking-[-0.03em] tabular-nums text-ink">
                {formatCurrency(data.totalExpenses)}
              </p>
              <p className="mt-1 text-[12.5px] text-ink-muted">
                {data.expensesNote}
              </p>
            </article>

            <article className="rounded-xl border border-border bg-surface p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-ink-secondary">
                  Net cash flow
                </p>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface-muted text-ink">
                  <HugeiconsIcon icon={Wallet01Icon} size={16} strokeWidth={1.8} />
                </span>
              </div>
              <p className="mt-3 text-[26px] font-semibold tracking-[-0.03em] tabular-nums text-positive">
                +{formatCurrency(data.netCashFlow)}
              </p>
              <p className="mt-1 text-[12.5px] text-ink-muted">
                {data.netNote}
              </p>
            </article>

            <article className="rounded-xl border border-border bg-surface p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong">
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
              <p className="mt-3 text-[26px] font-semibold tracking-[-0.03em] tabular-nums text-ink">
                {data.transactions}
              </p>
              <p className="mt-1 text-[12.5px] text-ink-muted">
                {data.transactionsNote}
              </p>
            </article>
          </div>

          {/* Primary charts row */}
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Income vs Expenses Bar Chart */}
            <div className="rounded-xl border border-border bg-surface p-5 shadow-card lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
                    Income vs expenses
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-ink-muted">
                    Comparison across {data.label}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[12px] text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-ink" />
                    Income
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-accent" />
                    Expenses
                  </span>
                </div>
              </div>

              <div className="h-[250px] w-full">
                {isClient ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.cashFlow}
                      margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
                      barGap={6}
                    >
                      <CartesianGrid
                        vertical={false}
                        stroke="var(--chart-grid)"
                        strokeDasharray="3 3"
                      />
                      <XAxis
                        dataKey="period"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#7a736a", fontSize: 12 }}
                        dy={8}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#7a736a", fontSize: 12 }}
                        tickFormatter={formatCompactCurrency}
                      />
                      <Tooltip
                        cursor={{ fill: "#f6f3ee" }}
                        content={<ChartTooltip />}
                      />
                      <Bar
                        dataKey="income"
                        name="Income"
                        fill="#181715"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={28}
                        animationDuration={320}
                        animationEasing="ease-out"
                      />
                      <Bar
                        dataKey="expenses"
                        name="Expenses"
                        fill="#E05A1E"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={28}
                        animationDuration={320}
                        animationEasing="ease-out"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full w-full rounded-lg bg-surface-subtle" />
                )}
              </div>
            </div>

            {/* Spending Breakdown Donut Chart */}
            <div className="rounded-xl border border-border bg-surface p-5 shadow-card lg:col-span-5">
              <div className="mb-3">
                <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
                  Spending breakdown
                </h3>
                <p className="mt-0.5 text-[12.5px] text-ink-muted">
                  Share of expenses by category
                </p>
              </div>

              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div className="relative mx-auto h-[200px] w-[200px]">
                  {isClient ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.categories}
                          dataKey="amount"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={88}
                          paddingAngle={2}
                          stroke="none"
                          animationDuration={320}
                          animationEasing="ease-out"
                          onMouseEnter={(_, index) =>
                            setActiveCategory(data.categories[index]?.name ?? null)
                          }
                          onMouseLeave={() => setActiveCategory(null)}
                        >
                          {data.categories.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={entry.color}
                              opacity={
                                activeCategory && activeCategory !== entry.name
                                  ? 0.45
                                  : 1
                              }
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full w-full rounded-full border-[22px] border-surface-subtle" />
                  )}

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
                      {activeCategory ? "Category" : "Total"}
                    </span>
                    <span className="mt-0.5 text-[18px] font-semibold tabular-nums tracking-[-0.02em] text-ink">
                      {formatCurrency(
                        activeCategory
                          ? (data.categories.find((c) => c.name === activeCategory)
                              ?.amount ?? categoryTotal)
                          : categoryTotal
                      )}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2">
                  {data.categories.map((item) => {
                    const pct = Math.round((item.amount / categoryTotal) * 100);
                    const isActive = activeCategory === item.name;
                    return (
                      <li
                        key={item.name}
                        onMouseEnter={() => setActiveCategory(item.name)}
                        onMouseLeave={() => setActiveCategory(null)}
                        className={`flex cursor-default items-center justify-between gap-2 rounded-lg px-2 py-1 text-[12.5px] transition-colors ${
                          isActive ? "bg-surface-subtle" : ""
                        }`}
                      >
                        <span className="inline-flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="truncate text-ink-secondary">
                            {item.name}
                          </span>
                        </span>
                        <span className="shrink-0 font-medium tabular-nums text-ink">
                          {pct}%
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>

          {/* Spending Trends Line Chart */}
          <div className="mt-4 rounded-xl border border-border bg-surface p-5 shadow-card">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
                  Spending trends
                </h3>
                <p className="mt-0.5 text-[12.5px] text-ink-muted">
                  Outflows compared against the period average
                </p>
              </div>
              <div className="flex items-center gap-4 text-[12px] text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded-full bg-accent" />
                  Spending
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t border-dashed border-ink-muted" />
                  Average
                </span>
              </div>
            </div>

            <div className="h-[220px] w-full">
              {isClient ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={data.trends}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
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
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#7a736a", fontSize: 12 }}
                      tickFormatter={formatCompactCurrency}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="baseline"
                      name="Average"
                      stroke="#a9a196"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={false}
                      activeDot={{ r: 3, fill: "#7a736a" }}
                      animationDuration={320}
                    />
                    <Line
                      type="monotone"
                      dataKey="spending"
                      name="Spending"
                      stroke="#E05A1E"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: "#E05A1E", strokeWidth: 2, stroke: "#ffffff" }}
                      activeDot={{ r: 5.5, fill: "#E05A1E", strokeWidth: 2, stroke: "#ffffff" }}
                      animationDuration={320}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full rounded-lg bg-surface-subtle" />
              )}
            </div>
          </div>

          {/* Short Financial Insight */}
          <div
            key={`insight-${timeframe}`}
            className="animate-panel-swap mt-4 flex flex-col gap-3 rounded-xl border border-accent-border bg-accent-soft/75 p-4 sm:flex-row sm:items-start sm:gap-3.5"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-accent shadow-card">
              <HugeiconsIcon icon={Idea01Icon} size={17} strokeWidth={1.85} />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-accent">
                Sample insight
              </p>
              <p className="mt-1 text-[14.5px] font-medium text-ink">
                {data.insight.title}
              </p>
              <p className="mt-1 text-[13.5px] leading-[1.55] text-ink-secondary">
                {data.insight.detail}
              </p>
            </div>
          </div>
        </div>
        </Reveal>

        <Reveal delay={140}>
          <p className="mt-4 text-center text-[12.5px] text-ink-muted">
            All numbers, charts, and insights shown above are illustrative sample
            data for preview purposes only.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
