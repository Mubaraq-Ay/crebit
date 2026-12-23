export type CurrencyCode =
  | "USD"
  | "EUR"
  | "GBP"
  | "NGN"
  | "CAD"
  | "AUD"
  | "JPY"
  | (string & {});

export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  /** ISO date string formatted as YYYY-MM-DD */
  date: string;
  description: string;
  category: string;
  /** Always stored as a non-negative number; direction is defined by `type`. */
  amount: number;
  type: TransactionType;
}

export interface StatementData {
  fileName: string;
  detectedCurrency: CurrencyCode;
  /** Older imports did not check whether the statement contained mixed currencies. */
  currencyValidated?: true;
  importedAt: string;
  transactions: Transaction[];
}

export type DateRangePreset = "all" | "7d" | "30d" | "90d" | "custom";

export interface DateRangeFilter {
  preset: DateRangePreset;
  startDate?: string;
  endDate?: string;
}

export type TimeGrouping = "daily" | "weekly" | "monthly";

export interface FinancialOverview {
  totalIncome: number;
  totalExpenditure: number;
  netCashFlow: number;
  transactionCount: number;
}

export interface CashFlowBucket {
  key: string;
  label: string;
  income: number;
  expenditure: number;
  net: number;
  transactionCount: number;
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percentage: number;
  count: number;
  color: string;
  transactions: Transaction[];
}
