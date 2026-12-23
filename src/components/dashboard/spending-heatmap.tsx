"use client";

import { useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { formatMoney } from "@/lib/currency";
import {
  buildSpendingHeatmapGrid,
  formatHeatmapFullDate,
  getHeatmapWindows,
  type HeatmapDay,
} from "@/lib/heatmap";
import type { CurrencyCode, Transaction } from "@/lib/types";

interface SpendingHeatmapProps {
  transactions: Transaction[];
  currency: CurrencyCode;
}

const WEEKDAY_LABELS: { row: number; label: string }[] = [
  { row: 0, label: "Mon" },
  { row: 2, label: "Wed" },
  { row: 4, label: "Fri" },
];

function getCellClass(day: HeatmapDay): string {
  if (day.state === "empty") {
    return "bg-[#efece6] border border-[#e6e1d8]";
  }
  if (day.state === "no-spend") {
    return "bg-[#d9d2c7] border border-[#b8afa2]";
  }
  switch (day.level) {
    case 1:
      return "bg-[#fae1d2] border border-[#f2ccb6]";
    case 2:
      return "bg-[#f3b693] border border-[#ea9e73]";
    case 3:
      return "bg-[#e9824e] border border-[#db6d37]";
    case 4:
      return "bg-[#c94e16] border border-[#ad4010]";
    default:
      return "bg-[#efece6] border border-[#e6e1d8]";
  }
}

export function SpendingHeatmap({
  transactions,
  currency,
}: SpendingHeatmapProps) {
  const windows = useMemo(
    () => getHeatmapWindows(transactions),
    [transactions]
  );

  const [selectedWindowId, setSelectedWindowId] = useState<string | null>(null);
  const [activeDay, setActiveDay] = useState<HeatmapDay | null>(null);

  const activeWindowIndex = useMemo(() => {
    if (windows.length === 0) return -1;
    if (selectedWindowId) {
      const idx = windows.findIndex((w) => w.id === selectedWindowId);
      if (idx !== -1) return idx;
    }
    return windows.length - 1;
  }, [windows, selectedWindowId]);

  const activeWindow =
    activeWindowIndex >= 0 ? windows[activeWindowIndex] : null;

  const grid = useMemo(
    () =>
      buildSpendingHeatmapGrid(
        transactions,
        currency,
        activeWindow?.startDate,
        activeWindow?.endDate
      ),
    [transactions, currency, activeWindow]
  );

  const monthByWeek = useMemo(() => {
    const map = new Map<number, string>();
    for (const label of grid.monthLabels) {
      map.set(label.weekIndex, label.label);
    }
    return map;
  }, [grid.monthLabels]);

  const canGoPrev = activeWindowIndex > 0;
  const canGoNext =
    activeWindowIndex >= 0 && activeWindowIndex < windows.length - 1;

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
            Spending activity
          </h2>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            Daily expenditure excluding income and internal transfers
            {grid.activeSpendDays > 0
              ? ` · ${grid.activeSpendDays} spending ${
                  grid.activeSpendDays === 1 ? "day" : "days"
                }`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {windows.length > 1 && activeWindow && (
            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle p-0.5">
              <button
                type="button"
                disabled={!canGoPrev}
                onClick={() => {
                  if (canGoPrev) {
                    setSelectedWindowId(windows[activeWindowIndex - 1].id);
                    setActiveDay(null);
                  }
                }}
                aria-label="Previous date range"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <HugeiconsIcon
                  icon={ArrowLeft01Icon}
                  size={14}
                  strokeWidth={1.9}
                />
              </button>
              <span className="px-2 font-mono text-[11.5px] font-medium text-ink">
                {activeWindow.label}
              </span>
              <button
                type="button"
                disabled={!canGoNext}
                onClick={() => {
                  if (canGoNext) {
                    setSelectedWindowId(windows[activeWindowIndex + 1].id);
                    setActiveDay(null);
                  }
                }}
                aria-label="Next date range"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={14}
                  strokeWidth={1.9}
                />
              </button>
            </div>
          )}

          {grid.startDate && grid.endDate && (
            <span className="font-mono text-[11.5px] text-ink-muted">
              {formatMoney(grid.totalExpenditure, currency)}
            </span>
          )}
        </div>
      </div>

      {grid.weeks.length === 0 ? (
        <div className="flex h-[156px] items-center justify-center rounded-lg border border-dashed border-border bg-surface-subtle/50 px-4 text-center text-[13.5px] text-ink-muted">
          No daily spending activity in the selected date range.
        </div>
      ) : (
        <>
          <div className="max-w-full overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch]">
            <div className="inline-flex flex-col gap-1.5 min-w-max">
              {/* Month labels */}
              <div className="flex items-end gap-[3px] pl-9">
                {grid.weeks.map((_, weekIdx) => (
                  <div
                    key={`m-${weekIdx}`}
                    className="relative h-4 w-[13px] text-[10.5px] text-ink-muted"
                  >
                    {monthByWeek.has(weekIdx) && (
                      <span className="absolute left-0 top-0 whitespace-nowrap font-mono">
                        {monthByWeek.get(weekIdx)}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Weekday labels + grid */}
              <div className="flex items-start gap-2">
                <div
                  className="grid w-7 shrink-0 grid-rows-7 gap-[3px] text-right font-mono text-[10px] leading-[13px] text-ink-muted"
                  aria-hidden="true"
                >
                  {Array.from({ length: 7 }).map((_, rowIdx) => {
                    const entry = WEEKDAY_LABELS.find((w) => w.row === rowIdx);
                    return (
                      <span key={`wd-${rowIdx}`} className="h-[13px]">
                        {entry?.label ?? ""}
                      </span>
                    );
                  })}
                </div>

                <div
                  role="grid"
                  aria-label="Daily spending activity heatmap"
                  className="flex gap-[3px]"
                >
                  {grid.weeks.map((week, weekIdx) => (
                    <div
                      key={`w-${weekIdx}`}
                      role="row"
                      className="grid grid-rows-7 gap-[3px]"
                    >
                      {week.map((day, dayIdx) => {
                        if (!day) {
                          return (
                            <span
                              key={`empty-${weekIdx}-${dayIdx}`}
                              className="h-[13px] w-[13px]"
                              aria-hidden="true"
                            />
                          );
                        }

                        const isActive = activeDay?.date === day.date;
                        const label = `${formatHeatmapFullDate(day.date)}: ${formatMoney(
                          day.expenditure,
                          currency
                        )} (${currency}), ${day.transactionCount} ${
                          day.transactionCount === 1
                            ? "transaction"
                            : "transactions"
                        }`;

                        return (
                          <button
                            key={day.date}
                            type="button"
                            role="gridcell"
                            aria-label={label}
                            title={label}
                            onMouseEnter={() => setActiveDay(day)}
                            onFocus={() => setActiveDay(day)}
                            onClick={() =>
                              setActiveDay((prev) =>
                                prev?.date === day.date ? null : day
                              )
                            }
                            className={`h-[13px] w-[13px] cursor-pointer rounded-[3px] transition-transform duration-100 focus:outline-none ${getCellClass(
                              day
                            )} ${
                              isActive
                                ? "relative z-10 scale-110 ring-2 ring-ink/60 ring-offset-1 ring-offset-surface"
                                : "hover:scale-110"
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Detail bar (tooltip readout for hover & tap) + legend */}
          <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="status"
              aria-live="polite"
              className="min-h-[22px] text-[12.5px] text-ink-secondary"
            >
              {activeDay ? (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <span className="font-medium text-ink">
                    {formatHeatmapFullDate(activeDay.date)}
                  </span>
                  <span className="text-border-strong" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium tabular-nums text-ink">
                    {formatMoney(activeDay.expenditure, currency)}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    {currency}
                  </span>
                  <span className="text-border-strong" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-ink-muted">
                    {activeDay.transactionCount}{" "}
                    {activeDay.transactionCount === 1
                      ? "transaction"
                      : "transactions"}
                    {activeDay.state === "no-spend"
                      ? " (no expenditure)"
                      : ""}
                  </span>
                </div>
              ) : (
                <span className="text-ink-muted">
                  Hover or tap any day to inspect daily expenditure.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[11px] w-[11px] rounded-[2px] border border-[#e6e1d8] bg-[#efece6]" />
                No activity
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[11px] w-[11px] rounded-[2px] border border-[#b8afa2] bg-[#d9d2c7]" />
                No spend
              </span>
              <span className="inline-flex items-center gap-1">
                <span>Less</span>
                <span className="h-[11px] w-[11px] rounded-[2px] border border-[#f2ccb6] bg-[#fae1d2]" />
                <span className="h-[11px] w-[11px] rounded-[2px] border border-[#ea9e73] bg-[#f3b693]" />
                <span className="h-[11px] w-[11px] rounded-[2px] border border-[#db6d37] bg-[#e9824e]" />
                <span className="h-[11px] w-[11px] rounded-[2px] border border-[#ad4010] bg-[#c94e16]" />
                <span>More</span>
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
