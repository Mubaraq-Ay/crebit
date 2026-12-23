export type TimeframeKey = "6m" | "3m" | "1m";

export interface MonthlyCashFlow {
  period: string;
  income: number;
  expenses: number;
  transactions: number;
}

export interface SpendingCategory {
  name: string;
  amount: number;
  color: string;
}

export interface SpendingTrendPoint {
  label: string;
  spending: number;
  baseline: number;
}

export interface TimeframeDataset {
  label: string;
  rangeLabel: string;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  transactions: number;
  savingsRate: string;
  incomeNote: string;
  expensesNote: string;
  netNote: string;
  transactionsNote: string;
  cashFlow: MonthlyCashFlow[];
  categories: SpendingCategory[];
  trends: SpendingTrendPoint[];
  insight: {
    title: string;
    detail: string;
  };
}

export const SAMPLE_TIMEFRAMES: Record<TimeframeKey, TimeframeDataset> = {
  "6m": {
    label: "6 months",
    rangeLabel: "Jul – Dec 2026",
    totalIncome: 33980,
    totalExpenses: 23690,
    netCashFlow: 10290,
    transactions: 402,
    savingsRate: "30.3%",
    incomeNote: "Avg $5,663 / month",
    expensesNote: "Avg $3,948 / month",
    netNote: "30.3% of total income",
    transactionsNote: "Avg 67 / month",
    cashFlow: [
      { period: "Jul", income: 5420, expenses: 3780, transactions: 64 },
      { period: "Aug", income: 5420, expenses: 4120, transactions: 71 },
      { period: "Sep", income: 5890, expenses: 3640, transactions: 59 },
      { period: "Oct", income: 5420, expenses: 3890, transactions: 66 },
      { period: "Nov", income: 5650, expenses: 4210, transactions: 74 },
      { period: "Dec", income: 6180, expenses: 4050, transactions: 68 },
    ],
    categories: [
      { name: "Housing", amount: 8700, color: "#181715" },
      { name: "Groceries & Dining", amount: 4680, color: "#E05A1E" },
      { name: "Shopping & Other", amount: 3540, color: "#D99266" },
      { name: "Transport", amount: 2640, color: "#7A736A" },
      { name: "Utilities & Subs", amount: 2210, color: "#A9A196" },
      { name: "Health & Wellness", amount: 1920, color: "#D5CEC4" },
    ],
    trends: [
      { label: "Jul", spending: 3780, baseline: 3950 },
      { label: "Aug", spending: 4120, baseline: 3950 },
      { label: "Sep", spending: 3640, baseline: 3950 },
      { label: "Oct", spending: 3890, baseline: 3950 },
      { label: "Nov", spending: 4210, baseline: 3950 },
      { label: "Dec", spending: 4050, baseline: 3950 },
    ],
    insight: {
      title: "Consistent surplus with a mild November spike",
      detail:
        "You stayed cash-flow positive in all 6 sample months. Housing and groceries account for 56.5% of spending, while November edged $260 above the 6-month average.",
    },
  },
  "3m": {
    label: "3 months",
    rangeLabel: "Oct – Dec 2026",
    totalIncome: 17250,
    totalExpenses: 12150,
    netCashFlow: 5100,
    transactions: 208,
    savingsRate: "29.6%",
    incomeNote: "Avg $5,750 / month",
    expensesNote: "Avg $4,050 / month",
    netNote: "29.6% of total income",
    transactionsNote: "Avg 69 / month",
    cashFlow: [
      { period: "Oct", income: 5420, expenses: 3890, transactions: 66 },
      { period: "Nov", income: 5650, expenses: 4210, transactions: 74 },
      { period: "Dec", income: 6180, expenses: 4050, transactions: 68 },
    ],
    categories: [
      { name: "Housing", amount: 4350, color: "#181715" },
      { name: "Groceries & Dining", amount: 2420, color: "#E05A1E" },
      { name: "Shopping & Other", amount: 2020, color: "#D99266" },
      { name: "Transport", amount: 1310, color: "#7A736A" },
      { name: "Utilities & Subs", amount: 1110, color: "#A9A196" },
      { name: "Health & Wellness", amount: 940, color: "#D5CEC4" },
    ],
    trends: [
      { label: "Oct 1", spending: 1240, baseline: 1350 },
      { label: "Oct 15", spending: 1390, baseline: 1350 },
      { label: "Nov 1", spending: 1460, baseline: 1350 },
      { label: "Nov 15", spending: 1410, baseline: 1350 },
      { label: "Dec 1", spending: 1380, baseline: 1350 },
      { label: "Dec 15", spending: 1290, baseline: 1350 },
    ],
    insight: {
      title: "Stronger December income lifted your net cash flow",
      detail:
        "Even with seasonal shopping pushing Q4 expenses up slightly, December brought $2,130 in net cash flow—the highest monthly surplus of the quarter.",
    },
  },
  "1m": {
    label: "Last month",
    rangeLabel: "December 2026",
    totalIncome: 6180,
    totalExpenses: 4050,
    netCashFlow: 2130,
    transactions: 68,
    savingsRate: "34.5%",
    incomeNote: "2 deposits recorded",
    expensesNote: "Across 6 categories",
    netNote: "34.5% of total income",
    transactionsNote: "2.2 transactions / day",
    cashFlow: [
      { period: "Wk 1", income: 3090, expenses: 1580, transactions: 18 },
      { period: "Wk 2", income: 0, expenses: 840, transactions: 16 },
      { period: "Wk 3", income: 3090, expenses: 920, transactions: 19 },
      { period: "Wk 4", income: 0, expenses: 710, transactions: 15 },
    ],
    categories: [
      { name: "Housing", amount: 1450, color: "#181715" },
      { name: "Groceries & Dining", amount: 810, color: "#E05A1E" },
      { name: "Shopping & Other", amount: 710, color: "#D99266" },
      { name: "Transport", amount: 420, color: "#7A736A" },
      { name: "Utilities & Subs", amount: 370, color: "#A9A196" },
      { name: "Health & Wellness", amount: 290, color: "#D5CEC4" },
    ],
    trends: [
      { label: "Dec 1", spending: 1180, baseline: 675 },
      { label: "Dec 7", spending: 540, baseline: 675 },
      { label: "Dec 13", spending: 690, baseline: 675 },
      { label: "Dec 19", spending: 620, baseline: 675 },
      { label: "Dec 24", spending: 580, baseline: 675 },
      { label: "Dec 30", spending: 440, baseline: 675 },
    ],
    insight: {
      title: "Front-loaded month with steady late-December control",
      detail:
        "Roughly 39% of December spending occurred in Week 1 due to fixed housing costs. After mid-month, weekly spending slowed steadily through year-end.",
    },
  },
};

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCompactCurrency(value: number): string {
  if (Math.abs(value) >= 1000) {
    const k = value / 1000;
    return `$${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `$${value}`;
}
