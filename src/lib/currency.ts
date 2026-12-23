import type { CurrencyCode } from "./types.ts";

export const DEFAULT_CURRENCY = "NGN";
export const MIXED_CURRENCY_ERROR =
  "This statement contains multiple currencies. Import a separate statement for each currency.";
const ISO_CURRENCIES = new Set(Intl.supportedValuesOf("currency"));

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
  currency: CurrencyCode = DEFAULT_CURRENCY,
  options: FormatMoneyOptions = {}
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const code = (currency || DEFAULT_CURRENCY).toUpperCase();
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
  currency: CurrencyCode = DEFAULT_CURRENCY
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const code = (currency || DEFAULT_CURRENCY).toUpperCase();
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
  const currencies = detectCurrenciesFromText(text);
  return currencies.length === 1 ? currencies[0] : null;
}

export function detectCurrenciesFromText(text: string): CurrencyCode[] {
  const currencies = new Set<CurrencyCode>();
  const symbols: Record<string, CurrencyCode> = {
    "₦": "NGN", "£": "GBP", "€": "EUR", "CA$": "CAD",
    "A$": "AUD", "¥": "JPY", "$": "USD",
  };
  const tokens = /\b(?:CAD|AUD|USD)\s*\$|\b(?:NGN|GBP|EUR|CAD|AUD|JPY|USD)\b|CA\$|A\$|[₦£€¥$]/gi;
  for (const [token] of text.matchAll(tokens)) {
    const upper = token.toUpperCase();
    currencies.add(symbols[upper] ?? upper.slice(0, 3));
  }
  const labeledAmounts = /\b([A-Z]{3})\s*(?=[+-]?\d)|\d\s*([A-Z]{3})\b|\b(?:account\s+|statement\s+)?currency\s*[:=]\s*([A-Z]{3})\b/gi;
  for (const [, prefix, suffix, label] of text.matchAll(labeledAmounts)) {
    const code = (prefix ?? suffix ?? label).toUpperCase();
    if (ISO_CURRENCIES.has(code)) currencies.add(code);
  }
  return [...currencies];
}
