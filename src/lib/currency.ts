import type { CurrencyCode } from "./types.ts";

export interface CurrencyOption {
  code: CurrencyCode;
  label: string;
  symbol: string;
}

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British Pound", symbol: "£" },
  { code: "NGN", label: "Nigerian Naira", symbol: "₦" },
  { code: "CAD", label: "Canadian Dollar", symbol: "CA$" },
  { code: "AUD", label: "Australian Dollar", symbol: "A$" },
  { code: "JPY", label: "Japanese Yen", symbol: "¥" },
];

export interface FormatMoneyOptions {
  maximumFractionDigits?: number;
  minimumFractionDigits?: number;
  signed?: boolean;
}

/**
 * Centralized currency formatter used across the dashboard and previews.
 * Falls back safely if an unrecognized ISO currency code is supplied.
 */
export function formatMoney(
  amount: number,
  currency: CurrencyCode = "USD",
  options: FormatMoneyOptions = {}
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const code = (currency || "USD").toUpperCase();
  const isZeroDecimal = code === "JPY";
  const maxDigits =
    options.maximumFractionDigits ?? (isZeroDecimal ? 0 : 2);
  const minDigits =
    options.minimumFractionDigits ??
    (isZeroDecimal ? 0 : Math.min(2, maxDigits));

  const absValue = Math.abs(safeAmount);
  let formatted: string;

  try {
    formatted = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: minDigits,
      maximumFractionDigits: maxDigits,
    }).format(absValue);
  } catch {
    formatted = `${code} ${absValue.toFixed(maxDigits)}`;
  }

  if (safeAmount < 0) {
    return `-${formatted}`;
  }
  if (options.signed && safeAmount > 0) {
    return `+${formatted}`;
  }
  return formatted;
}

export function formatCompactMoney(
  amount: number,
  currency: CurrencyCode = "USD"
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const code = (currency || "USD").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(safeAmount);
  } catch {
    return formatMoney(safeAmount, code, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  }
}

export function detectCurrencyFromText(text: string): CurrencyCode | null {
  const sample = text.slice(0, 4000);
  if (/\bNGN\b|₦/i.test(sample)) return "NGN";
  if (/\bGBP\b|£/i.test(sample)) return "GBP";
  if (/\bEUR\b|€/i.test(sample)) return "EUR";
  if (/\bCAD\b|CA\$/i.test(sample)) return "CAD";
  if (/\bAUD\b|A\$/i.test(sample)) return "AUD";
  if (/\bJPY\b|¥/i.test(sample)) return "JPY";
  if (/\bUSD\b|\$/i.test(sample)) return "USD";
  return null;
}
