"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CurrencyCode, StatementData, Transaction } from "@/lib/types";
import { DEFAULT_CURRENCY } from "@/lib/currency";

const STORAGE_KEY = "crebit.statement.v1";
const CURRENCY_STORAGE_KEY = "crebit.currency.v1";

interface StoreSnapshot {
  statement: StatementData | null;
  manualCurrency: CurrencyCode | null;
  hydrated: boolean;
}

const SERVER_SNAPSHOT: StoreSnapshot = {
  statement: null,
  manualCurrency: null,
  hydrated: false,
};

let cachedClientSnapshot: StoreSnapshot | null = null;
const listeners = new Set<() => void>();

function readFromStorage(): StoreSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    let statement: StatementData | null = null;
    if (raw) {
      const parsed = JSON.parse(raw) as StatementData;
      if (parsed && Array.isArray(parsed.transactions)) {
        statement = parsed;
      }
    }
    const savedCurrency = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    return {
      statement,
      manualCurrency: savedCurrency ? (savedCurrency as CurrencyCode) : null,
      hydrated: true,
    };
  } catch {
    return {
      statement: null,
      manualCurrency: null,
      hydrated: true,
    };
  }
}

function getClientSnapshot(): StoreSnapshot {
  if (!cachedClientSnapshot) {
    cachedClientSnapshot = readFromStorage();
  }
  return cachedClientSnapshot;
}

function emit(next: StoreSnapshot) {
  cachedClientSnapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === CURRENCY_STORAGE_KEY) {
      emit(readFromStorage());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

interface StatementContextValue {
  statement: StatementData | null;
  currency: CurrencyCode;
  hydrated: boolean;
  importStatement: (data: StatementData) => void;
  updateTransaction: (
    id: string,
    patch: Partial<Omit<Transaction, "id">>
  ) => void;
  setCurrency: (code: CurrencyCode) => void;
  clearStatement: () => void;
}

const StatementContext = createContext<StatementContextValue | null>(null);

export function StatementProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    () => SERVER_SNAPSHOT
  );

  const importStatement = useCallback((data: StatementData) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      window.localStorage.removeItem(CURRENCY_STORAGE_KEY);
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
    emit({
      statement: data,
      manualCurrency: null,
      hydrated: true,
    });
  }, []);

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Omit<Transaction, "id">>) => {
      const current = getClientSnapshot();
      if (!current.statement) return;
      const nextTransactions = current.statement.transactions.map((tx) => {
        if (tx.id !== id) return tx;
        return {
          ...tx,
          ...patch,
          amount:
            patch.amount !== undefined
              ? Math.max(
                  0,
                  Math.round((patch.amount + Number.EPSILON) * 100) / 100
                )
              : tx.amount,
        };
      });
      const nextStatement: StatementData = {
        ...current.statement,
        transactions: nextTransactions,
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStatement));
      } catch {
        // Ignore storage errors.
      }
      emit({
        ...current,
        statement: nextStatement,
        hydrated: true,
      });
    },
    []
  );

  const setCurrency = useCallback((code: CurrencyCode) => {
    const normalized = code.toUpperCase() as CurrencyCode;
    const current = getClientSnapshot();
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors.
    }
    emit({
      ...current,
      manualCurrency: normalized,
      hydrated: true,
    });
  }, []);

  const clearStatement = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(CURRENCY_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    emit({
      statement: null,
      manualCurrency: null,
      hydrated: true,
    });
  }, []);

  const currency: CurrencyCode =
    snapshot.manualCurrency ?? snapshot.statement?.detectedCurrency ?? DEFAULT_CURRENCY;

  return (
    <StatementContext.Provider
      value={{
        statement: snapshot.statement,
        currency,
        hydrated: snapshot.hydrated,
        importStatement,
        updateTransaction,
        setCurrency,
        clearStatement,
      }}
    >
      {children}
    </StatementContext.Provider>
  );
}

export function useStatementStore(): StatementContextValue {
  const ctx = useContext(StatementContext);
  if (!ctx) {
    throw new Error("useStatementStore must be used inside StatementProvider");
  }
  return ctx;
}
