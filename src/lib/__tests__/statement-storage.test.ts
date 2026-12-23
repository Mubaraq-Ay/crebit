import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LEGACY_CURRENCY_KEY,
  readSavedStatement,
  removeSavedStatement,
  saveStatement,
  STORAGE_KEY,
} from "../statement-storage.ts";
import type { StatementData } from "../types.ts";

const statement: StatementData = {
  fileName: "fixture.csv",
  detectedCurrency: "NGN",
  currencyValidated: true,
  importedAt: "2025-06-01T00:00:00Z",
  transactions: [],
};

test("loads legacy currency settings and saves statement and currency together", () => {
  const entries = new Map([
    [STORAGE_KEY, JSON.stringify(statement)],
    [LEGACY_CURRENCY_KEY, "USD"],
  ]);
  const storage = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value); },
    removeItem: (key: string) => { entries.delete(key); },
  };
  assert.deepEqual(readSavedStatement(storage), { statement, manualCurrency: "USD" });
  saveStatement(storage, { statement, manualCurrency: null });
  assert.deepEqual(readSavedStatement(storage), { statement, manualCurrency: null });
  removeSavedStatement(storage);
  assert.equal(entries.size, 0);
});

test("leaves the statement available when removing the legacy currency fails", () => {
  const removals: string[] = [];
  assert.throws(() => removeSavedStatement({
    removeItem(key) {
      removals.push(key);
      throw new Error("Storage unavailable");
    },
  }), /Storage unavailable/);
  assert.deepEqual(removals, [LEGACY_CURRENCY_KEY]);
});
