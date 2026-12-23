import type {
  CashFlowBucket,
  CategoryBreakdownItem,
  DateRangeFilter,
  FinancialOverview,
  TimeGrouping,
  Transaction,
} from "./types.ts";

export const CATEGORY_COLORS = [
  "#181715",
  "#E05A1E",
  "#D99266",
  "#7A736A",
  "#A9A196",
  "#57524B",
  "#C8BFAF",
  "#B5532A",
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function isInternalTransfer(transaction: Transaction): boolean {
  return /^internal\s+transfers?$/i.test(transaction.category.trim()) ||
    /\b(internal\s+transfer|transfer\s+between|own\s+account|self\s+transfer)\b/i.test(transaction.description);
}

function parseIsoDateUtc(isoDate: string): Date | null {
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

function toIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getAvailableDateBounds(
  transactions: Transaction[]
): { minDate: string | null; maxDate: string | null } {
  if (transactions.length === 0) {
    return { minDate: null, maxDate: null };
  }

  let min = transactions[0].date;
  let max = transactions[0].date;

  for (const tx of transactions) {
    if (tx.date < min) min = tx.date;
    if (tx.date > max) max = tx.date;
  }

  return { minDate: min, maxDate: max };
}

export function filterTransactionsByDateRange(
  transactions: Transaction[],
  range: DateRangeFilter
): Transaction[] {
  if (transactions.length === 0 || range.preset === "all") {
    return transactions;
  }

  if (range.preset === "custom") {
    return transactions.filter((tx) => {
      if (range.startDate && tx.date < range.startDate) return false;
      if (range.endDate && tx.date > range.endDate) return false;
      return true;
    });
  }

  const { maxDate } = getAvailableDateBounds(transactions);
  if (!maxDate) return transactions;

  const endUtc = parseIsoDateUtc(maxDate);
  if (!endUtc) return transactions;

  const daysBack = range.preset === "7d" ? 6 : range.preset === "30d" ? 29 : 89;
  const startUtc = new Date(endUtc.getTime() - daysBack * MS_PER_DAY);
  const startIso = toIsoDateUtc(startUtc);

  return transactions.filter((tx) => tx.date >= startIso && tx.date <= maxDate);
}

export function calculateOverview(
  transactions: Transaction[]
): FinancialOverview {
  let totalIncome = 0;
  let totalExpenditure = 0;

  for (const tx of transactions) {
    if (isInternalTransfer(tx)) continue;
    const amount = Number.isFinite(tx.amount) ? Math.abs(tx.amount) : 0;
    if (tx.type === "income") {
      totalIncome += amount;
    } else {
      totalExpenditure += amount;
    }
  }

  return {
    totalIncome: roundCurrency(totalIncome),
    totalExpenditure: roundCurrency(totalExpenditure),
    netCashFlow: roundCurrency(totalIncome - totalExpenditure),
    transactionCount: transactions.length,
  };
}

export function getAvailableGroupings(
  transactions: Transaction[]
): TimeGrouping[] {
  if (transactions.length === 0) return ["daily"];

  const { minDate, maxDate } = getAvailableDateBounds(transactions);
  if (!minDate || !maxDate) return ["daily"];

  const start = parseIsoDateUtc(minDate);
  const end = parseIsoDateUtc(maxDate);
  if (!start || !end) return ["daily"];

  const spanDays = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY) + 1;
  const groupings: TimeGrouping[] = ["daily"];

  if (spanDays >= 7) {
    groupings.push("weekly");
  }
  if (spanDays >= 28 || minDate.slice(0, 7) !== maxDate.slice(0, 7)) {
    groupings.push("monthly");
  }

  return groupings;
}

export function getDefaultGrouping(transactions: Transaction[]): TimeGrouping {
  const available = getAvailableGroupings(transactions);
  if (available.includes("monthly")) return "monthly";
  if (available.includes("weekly")) return "weekly";
  return "daily";
}

function getWeekStartIso(isoDate: string): string {
  const date = parseIsoDateUtc(isoDate);
  if (!date) return isoDate;
  const day = date.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(date.getTime() + diffToMonday * MS_PER_DAY);
  return toIsoDateUtc(monday);
}

function formatShortDateLabel(isoDate: string): string {
  const date = parseIsoDateUtc(isoDate);
  if (!date) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatMonthLabel(yearMonth: string): string {
  const date = parseIsoDateUtc(`${yearMonth}-01`);
  if (!date) return yearMonth;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

function createCashFlowBucket(key: string, grouping: TimeGrouping): CashFlowBucket {
  return {
    key,
    label: grouping === "monthly" ? formatMonthLabel(key) : formatShortDateLabel(key),
    income: 0,
    expenditure: 0,
    net: 0,
    transactionCount: 0,
  };
}

function getNextCashFlowKey(key: string, grouping: TimeGrouping): string | null {
  const date = parseIsoDateUtc(grouping === "monthly" ? key + "-01" : key);
  if (!date) return null;
  if (grouping === "monthly") {
    date.setUTCMonth(date.getUTCMonth() + 1);
    return toIsoDateUtc(date).slice(0, 7);
  }
  date.setUTCDate(date.getUTCDate() + (grouping === "weekly" ? 7 : 1));
  return toIsoDateUtc(date);
}

export function groupCashFlow(
  transactions: Transaction[],
  grouping: TimeGrouping
): CashFlowBucket[] {
  const buckets = new Map<string, CashFlowBucket>();

  for (const tx of transactions) {
    const key =
      grouping === "monthly"
        ? tx.date.slice(0, 7)
        : grouping === "weekly"
          ? getWeekStartIso(tx.date)
          : tx.date;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = createCashFlowBucket(key, grouping);
      buckets.set(key, bucket);
    }

    bucket.transactionCount += 1;
    if (isInternalTransfer(tx)) continue;
    const amount = Number.isFinite(tx.amount) ? Math.abs(tx.amount) : 0;
    if (tx.type === "income") {
      bucket.income += amount;
    } else {
      bucket.expenditure += amount;
    }
  }

  const observed = Array.from(buckets.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((bucket) => ({
      ...bucket,
      income: roundCurrency(bucket.income),
      expenditure: roundCurrency(bucket.expenditure),
      net: roundCurrency(bucket.income - bucket.expenditure),
    }));
  const timeline: CashFlowBucket[] = [];
  for (const bucket of observed) {
    const previous = timeline.at(-1);
    if (previous) {
      for (
        let key = getNextCashFlowKey(previous.key, grouping);
        key && key < bucket.key;
        key = getNextCashFlowKey(key, grouping)
      ) {
        timeline.push(createCashFlowBucket(key, grouping));
      }
    }
    timeline.push(bucket);
  }
  return timeline;
}

export function calculateCategoryBreakdown(
  transactions: Transaction[]
): CategoryBreakdownItem[] {
  const expenses = transactions.filter((tx) => tx.type === "expense" && !isInternalTransfer(tx));
  if (expenses.length === 0) return [];

  const grouped = new Map<string, Transaction[]>();
  let totalExpenditure = 0;

  for (const tx of expenses) {
    const category = tx.category.trim() || "Uncategorized";
    const list = grouped.get(category) ?? [];
    list.push(tx);
    grouped.set(category, list);
    totalExpenditure += Number.isFinite(tx.amount) ? Math.abs(tx.amount) : 0;
  }

  if (totalExpenditure === 0) return [];

  return Array.from(grouped.entries())
    .map(([category, items]) => {
      const amount = items.reduce(
        (sum, tx) => sum + (Number.isFinite(tx.amount) ? Math.abs(tx.amount) : 0),
        0
      );
      return {
        category,
        amount: roundCurrency(amount),
        percentage: (amount / totalExpenditure) * 100,
        count: items.length,
        color: "",
        transactions: [...items].sort((a, b) => b.date.localeCompare(a.date)),
      };
    })
    .sort((a, b) => b.amount - a.amount)
    .map((item, idx) => ({
      ...item,
      color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
    }));
}

export function getRecentTransactions(
  transactions: Transaction[],
  limit = 6
): Transaction[] {
  return [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, limit);
}

export function formatDisplayDate(isoDate: string): string {
  const date = parseIsoDateUtc(isoDate);
  if (!date) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
