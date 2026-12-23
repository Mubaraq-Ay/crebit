import type { CurrencyCode, Transaction } from "./types.ts";
import { DEFAULT_CURRENCY } from "./currency.ts";

export type HeatmapIntensityLevel = 0 | 1 | 2 | 3 | 4;
export type HeatmapDayState = "empty" | "no-spend" | "spend";

export interface HeatmapDay {
  date: string;
  expenditure: number;
  transactionCount: number;
  expenseCount: number;
  state: HeatmapDayState;
  level: HeatmapIntensityLevel;
  inRange: boolean;
}

export interface HeatmapMonthLabel {
  weekIndex: number;
  label: string;
}

export interface HeatmapWindow {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
}

export interface HeatmapGridData {
  weeks: (HeatmapDay | null)[][];
  monthLabels: HeatmapMonthLabel[];
  maxExpenditure: number;
  totalExpenditure: number;
  activeSpendDays: number;
  noSpendDays: number;
  startDate: string | null;
  endDate: string | null;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const TRANSFER_CATEGORY_RE = /^(internal\s+)?transfers?$/i;
const TRANSFER_DESC_RE =
  /\b(internal\s+transfer|transfer\s+between|own\s+account|self\s+transfer)\b/i;

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseIsoUtc(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

function toIsoUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isInternalTransfer(tx: Transaction): boolean {
  const category = tx.category.trim();
  if (TRANSFER_CATEGORY_RE.test(category)) return true;
  if (TRANSFER_DESC_RE.test(tx.description)) return true;
  return false;
}

export function getIntensityLevel(
  expenditure: number,
  maxExpenditure: number
): HeatmapIntensityLevel {
  if (expenditure <= 0 || maxExpenditure <= 0) return 0;
  const ratio = expenditure / maxExpenditure;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

export function formatHeatmapFullDate(isoDate: string): string {
  const date = parseIsoUtc(isoDate);
  if (!date) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Returns navigable year windows when transactions span multiple calendar years,
 * or a single window covering the active date range otherwise.
 */
export function getHeatmapWindows(transactions: Transaction[]): HeatmapWindow[] {
  if (transactions.length === 0) return [];

  let minDate = transactions[0].date;
  let maxDate = transactions[0].date;
  for (const tx of transactions) {
    if (tx.date < minDate) minDate = tx.date;
    if (tx.date > maxDate) maxDate = tx.date;
  }

  const startYear = Number(minDate.slice(0, 4));
  const endYear = Number(maxDate.slice(0, 4));

  if (
    !Number.isFinite(startYear) ||
    !Number.isFinite(endYear) ||
    startYear === endYear
  ) {
    return [
      {
        id: `${minDate}_${maxDate}`,
        label: startYear === endYear ? String(startYear) : `${minDate} – ${maxDate}`,
        startDate: minDate,
        endDate: maxDate,
      },
    ];
  }

  const windows: HeatmapWindow[] = [];
  for (let year = startYear; year <= endYear; year++) {
    windows.push({
      id: String(year),
      label: String(year),
      startDate: year === startYear ? minDate : `${year}-01-01`,
      endDate: year === endYear ? maxDate : `${year}-12-31`,
    });
  }
  return windows;
}

/**
 * Aggregates expenditure by calendar day for the given window.
 * Excludes income and internal transfers from expenditure while still counting
 * transactions so days with only income/transfers render a distinct no-spend state.
 * Never combines amounts from different currencies if an item specifies one.
 */
export function buildSpendingHeatmapGrid(
  transactions: Transaction[],
  activeCurrency: CurrencyCode,
  windowStart?: string,
  windowEnd?: string
): HeatmapGridData {
  const normalizedCurrency = (activeCurrency || DEFAULT_CURRENCY).toUpperCase();

  const matchingCurrencyTx = transactions.filter((tx) => {
    const itemCurrency = (tx as Transaction & { currency?: string }).currency;
    if (!itemCurrency) return true;
    return itemCurrency.toUpperCase() === normalizedCurrency;
  });

  if (matchingCurrencyTx.length === 0 && (!windowStart || !windowEnd)) {
    return {
      weeks: [],
      monthLabels: [],
      maxExpenditure: 0,
      totalExpenditure: 0,
      activeSpendDays: 0,
      noSpendDays: 0,
      startDate: null,
      endDate: null,
    };
  }

  let rangeStart = windowStart ?? "";
  let rangeEnd = windowEnd ?? "";

  if (!rangeStart || !rangeEnd) {
    rangeStart = matchingCurrencyTx[0].date;
    rangeEnd = matchingCurrencyTx[0].date;
    for (const tx of matchingCurrencyTx) {
      if (tx.date < rangeStart) rangeStart = tx.date;
      if (tx.date > rangeEnd) rangeEnd = tx.date;
    }
  }

  const startDateObj = parseIsoUtc(rangeStart);
  const endDateObj = parseIsoUtc(rangeEnd);
  if (!startDateObj || !endDateObj || startDateObj > endDateObj) {
    return {
      weeks: [],
      monthLabels: [],
      maxExpenditure: 0,
      totalExpenditure: 0,
      activeSpendDays: 0,
      noSpendDays: 0,
      startDate: null,
      endDate: null,
    };
  }

  const dailyTotals = new Map<
    string,
    { expenditure: number; transactionCount: number; expenseCount: number }
  >();

  for (const tx of matchingCurrencyTx) {
    if (tx.date < rangeStart || tx.date > rangeEnd) continue;
    const entry = dailyTotals.get(tx.date) ?? {
      expenditure: 0,
      transactionCount: 0,
      expenseCount: 0,
    };
    entry.transactionCount += 1;

    if (tx.type === "expense" && !isInternalTransfer(tx)) {
      const amount = Number.isFinite(tx.amount) ? Math.abs(tx.amount) : 0;
      if (amount > 0) {
        entry.expenditure += amount;
        entry.expenseCount += 1;
      }
    }
    dailyTotals.set(tx.date, entry);
  }

  let maxExpenditure = 0;
  let totalExpenditure = 0;
  let activeSpendDays = 0;
  let noSpendDays = 0;

  for (const entry of dailyTotals.values()) {
    const rounded = roundCurrency(entry.expenditure);
    totalExpenditure += rounded;
    if (rounded > maxExpenditure) maxExpenditure = rounded;
    if (rounded > 0) activeSpendDays += 1;
    else if (entry.transactionCount > 0) noSpendDays += 1;
  }

  // Pad grid to start on Monday (index 0) and end on Sunday (index 6).
  const startDayOfWeek = (startDateObj.getUTCDay() + 6) % 7;
  const endDayOfWeek = (endDateObj.getUTCDay() + 6) % 7;
  const gridStart = new Date(startDateObj.getTime() - startDayOfWeek * MS_PER_DAY);
  const gridEnd = new Date(endDateObj.getTime() + (6 - endDayOfWeek) * MS_PER_DAY);

  const weeks: (HeatmapDay | null)[][] = [];
  const monthLabels: HeatmapMonthLabel[] = [];
  let currentWeek: (HeatmapDay | null)[] = [];
  let lastMonthKey = "";

  const monthFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "UTC",
  });

  for (
    let time = gridStart.getTime();
    time <= gridEnd.getTime();
    time += MS_PER_DAY
  ) {
    const dateObj = new Date(time);
    const iso = toIsoUtc(dateObj);
    const inRange = iso >= rangeStart && iso <= rangeEnd;

    if (inRange) {
      const monthKey = iso.slice(0, 7);
      if (monthKey !== lastMonthKey) {
        const weekIndex = weeks.length;
        const alreadyPlaced = monthLabels.some((m) => m.weekIndex === weekIndex);
        if (!alreadyPlaced) {
          monthLabels.push({
            weekIndex,
            label: monthFormatter.format(dateObj),
          });
        }
        lastMonthKey = monthKey;
      }

      const entry = dailyTotals.get(iso);
      const expenditure = roundCurrency(entry?.expenditure ?? 0);
      const transactionCount = entry?.transactionCount ?? 0;
      const expenseCount = entry?.expenseCount ?? 0;
      const state: HeatmapDayState =
        transactionCount === 0
          ? "empty"
          : expenditure === 0
            ? "no-spend"
            : "spend";

      currentWeek.push({
        date: iso,
        expenditure,
        transactionCount,
        expenseCount,
        state,
        level: getIntensityLevel(expenditure, maxExpenditure),
        inRange: true,
      });
    } else {
      currentWeek.push(null);
    }

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  return {
    weeks,
    monthLabels,
    maxExpenditure: roundCurrency(maxExpenditure),
    totalExpenditure: roundCurrency(totalExpenditure),
    activeSpendDays,
    noSpendDays,
    startDate: rangeStart,
    endDate: rangeEnd,
  };
}
