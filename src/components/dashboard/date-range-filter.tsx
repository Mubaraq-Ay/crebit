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
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 pr-1 text-[12.5px] font-medium text-ink-muted">
          <HugeiconsIcon icon={Calendar03Icon} size={14} strokeWidth={1.8} />
          <span>Period</span>
        </span>
        <div
          role="tablist"
          aria-label="Date range filter"
          className="inline-flex flex-wrap items-center rounded-full border border-border bg-surface p-0.5 shadow-card"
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
                className={`cursor-pointer rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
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
        <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
          <label className="inline-flex items-center gap-1.5 text-ink-muted">
            <span>From</span>
            <input
              type="date"
              value={value.startDate ?? ""}
              min={minDate ?? undefined}
              max={value.endDate ?? maxDate ?? undefined}
              onChange={(e) =>
                onChange({ ...value, startDate: e.target.value || undefined })
              }
              className="h-8 rounded-lg border border-border bg-surface px-2.5 text-[12.5px] text-ink focus:border-accent focus:outline-none"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-ink-muted">
            <span>To</span>
            <input
              type="date"
              value={value.endDate ?? ""}
              min={value.startDate ?? minDate ?? undefined}
              max={maxDate ?? undefined}
              onChange={(e) =>
                onChange({ ...value, endDate: e.target.value || undefined })
              }
              className="h-8 rounded-lg border border-border bg-surface px-2.5 text-[12.5px] text-ink focus:border-accent focus:outline-none"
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
