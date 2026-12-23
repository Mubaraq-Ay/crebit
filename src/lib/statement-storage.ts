import type { CurrencyCode, StatementData } from "./types.ts";

export const STORAGE_KEY = "crebit.statement.v1";
export const LEGACY_CURRENCY_KEY = "crebit.currency.v1";

export interface SavedStatement {
  statement: StatementData | null;
  manualCurrency: CurrencyCode | null;
}

export function readSavedStatement(storage: Pick<Storage, "getItem">): SavedStatement {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return { statement: null, manualCurrency: null };

  const parsed = JSON.parse(raw);
  const isLegacy = Array.isArray(parsed?.transactions);
  const statement = isLegacy ? parsed : parsed?.statement;
  if (!Array.isArray(statement?.transactions)) {
    throw new Error("Invalid saved statement");
  }
  const currency = isLegacy ? storage.getItem(LEGACY_CURRENCY_KEY) : parsed.manualCurrency;
  return {
    statement,
    manualCurrency: typeof currency === "string" && /^[A-Z]{3}$/.test(currency)
      ? currency
      : null,
  };
}

export function saveStatement(storage: Pick<Storage, "setItem">, snapshot: SavedStatement) {
  const { statement, manualCurrency } = snapshot;
  storage.setItem(STORAGE_KEY, JSON.stringify({ statement, manualCurrency }));
}

export function removeSavedStatement(storage: Pick<Storage, "removeItem">) {
  storage.removeItem(LEGACY_CURRENCY_KEY);
  storage.removeItem(STORAGE_KEY);
}
