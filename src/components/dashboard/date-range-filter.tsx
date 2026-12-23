"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";
import type { DateRangeFilter, DateRangePreset } from "@/lib/types";

interface DateRangeFilterProps {
  value: DateRangeFilter;
  minDate: string | null;
  maxDate: string | null;
  onChange: (next: DateRangeFilter) => void;
}

const PRESETS: { key: DateRangePreset; label: string }[] = [
  { key: "all", label: "All dates" },
  { key: "90d", label: "90 days" },
  { key: "30d", label: "30 days" },
  { key: "7d", label: "7 days" },
  { key: "custom", label: "Custom" },
];

export function DateRangeFilterControl({
  value,
  minDate,
  maxDate,
  onChange,
}: DateRangeFilterProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-2">
        <span className="hidden shrink-0 items-center gap-1.5 pr-1 text-[12.5px] font-medium text-ink-muted sm:inline-flex">
          <HugeiconsIcon icon={Calendar03Icon} size={14} strokeWidth={1.8} />
          <span>Period</span>
        </span>
        <div
          role="tablist"
          aria-label="Date range filter"
          className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-border bg-surface p-0.5 shadow-card"
        >
          {PRESETS.map((preset) => {
            const active = value.preset === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  onChange({
                    preset: preset.key,
                    startDate:
                      preset.key === "custom"
                        ? (value.startDate ?? minDate ?? undefined)
                        : undefined,
                    endDate:
                      preset.key === "custom"
                        ? (value.endDate ?? maxDate ?? undefined)
                        : undefined,
                  })
                }
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                  active
                    ? "bg-ink text-canvas"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {value.preset === "custom" ? (
        <div className="grid grid-cols-2 gap-2 text-[12.5px] sm:flex sm:flex-wrap sm:items-center">
          <label className="flex min-w-0 flex-col gap-1 text-ink-muted sm:flex-row sm:items-center sm:gap-1.5">
            <span>From</span>
            <input
              type="date"
              value={value.startDate ?? ""}
              min={minDate ?? undefined}
              max={value.endDate ?? maxDate ?? undefined}
              onChange={(e) =>
                onChange({ ...value, startDate: e.target.value || undefined })
              }
              className="h-9 w-full min-w-0 rounded-lg border border-border bg-surface px-2.5 text-[12.5px] text-ink focus:border-accent focus:outline-none sm:h-8 sm:w-auto"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-ink-muted sm:flex-row sm:items-center sm:gap-1.5">
            <span>To</span>
            <input
              type="date"
              value={value.endDate ?? ""}
              min={value.startDate ?? minDate ?? undefined}
              max={maxDate ?? undefined}
              onChange={(e) =>
                onChange({ ...value, endDate: e.target.value || undefined })
              }
              className="h-9 w-full min-w-0 rounded-lg border border-border bg-surface px-2.5 text-[12.5px] text-ink focus:border-accent focus:outline-none sm:h-8 sm:w-auto"
            />
          </label>
        </div>
      ) : (
        minDate &&
        maxDate && (
          <p className="font-mono text-[11.5px] text-ink-muted">
            Statement range: {minDate} – {maxDate}
          </p>
        )
      )}
    </div>
  );
}
