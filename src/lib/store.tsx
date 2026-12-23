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
import {
  LEGACY_CURRENCY_KEY,
  readSavedStatement,
  removeSavedStatement,
  saveStatement,
  STORAGE_KEY,
  type SavedStatement,
} from "@/lib/statement-storage";

interface StoreSnapshot extends SavedStatement {
  hydrated: boolean;
  storageError: string | null;
}

const SERVER_SNAPSHOT: StoreSnapshot = {
  statement: null,
  manualCurrency: null,
  hydrated: false,
  storageError: null,
};

let cachedClientSnapshot: StoreSnapshot | null = null;
const listeners = new Set<() => void>();

function readFromStorage(): StoreSnapshot {
  try {
    return {
      ...readSavedStatement(window.localStorage),
      hydrated: true,
      storageError: null,
    };
  } catch {
    return {
      ...(cachedClientSnapshot ?? SERVER_SNAPSHOT),
      hydrated: true,
      storageError: "Crebit could not read browser storage. Import a statement to continue.",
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

function saveAndPublish(snapshot: SavedStatement) {
  let storageError = null;
  try {
    saveStatement(window.localStorage, snapshot);
  } catch {
    storageError = "Crebit could not save these changes in this browser. Reloading may restore an older version or an empty dashboard.";
  }
  emit({ ...snapshot, hydrated: true, storageError });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY || event.key === LEGACY_CURRENCY_KEY) {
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
  storageError: string | null;
  importStatement: (data: StatementData) => void;
  updateTransaction: (
    id: string,
    patch: Partial<Omit<Transaction, "id">>
  ) => void;
  setCurrency: (code: CurrencyCode) => void;
  clearStatement: () => boolean;
}

const StatementContext = createContext<StatementContextValue | null>(null);

export function StatementProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    () => SERVER_SNAPSHOT
  );

  const importStatement = useCallback((data: StatementData) => {
    saveAndPublish({
      statement: data,
      manualCurrency: null,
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
      saveAndPublish({
        statement: nextStatement,
        manualCurrency: current.manualCurrency,
      });
    },
    []
  );

  const setCurrency = useCallback((code: CurrencyCode) => {
    const normalized = code.toUpperCase() as CurrencyCode;
    const current = getClientSnapshot();
    if (!current.statement) return;
    saveAndPublish({
      statement: current.statement,
      manualCurrency: normalized,
    });
  }, []);

  const clearStatement = useCallback(() => {
    try {
      removeSavedStatement(window.localStorage);
    } catch {
      emit({
        ...getClientSnapshot(),
        storageError: "Crebit could not clear saved data. The statement remains open. Try clearing it again.",
      });
      return false;
    }
    emit({
      statement: null,
      manualCurrency: null,
      hydrated: true,
      storageError: null,
    });
    return true;
  }, []);

  const currency: CurrencyCode =
    snapshot.manualCurrency ?? snapshot.statement?.detectedCurrency ?? DEFAULT_CURRENCY;

  return (
    <StatementContext.Provider
      value={{
        statement: snapshot.statement,
        currency,
        hydrated: snapshot.hydrated,
        storageError: snapshot.storageError,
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
