"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CrebitLogo } from "@/components/crebit-logo";
import { DateRangeFilterControl } from "@/components/dashboard/date-range-filter";
import { TransactionRows } from "@/components/dashboard/recent-transactions";
import { TransactionEditModal } from "@/components/dashboard/transaction-edit-modal";
import { useStatementStore } from "@/lib/store";
import {
  filterTransactionsByDateRange,
  getAvailableDateBounds,
  getRecentTransactions,
} from "@/lib/transactions";
import type { DateRangeFilter, TransactionType } from "@/lib/types";

const PAGE_SIZE = 25;
const FILTER_CLASS = "mt-1 block h-9 w-full rounded-lg border border-border bg-canvas px-3 text-sm text-ink";
const BUTTON_CLASS = "rounded-full border border-border px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-50";

export function TransactionExplorer() {
  const { statement, currency, hydrated, storageError, updateTransaction } = useStatementStore();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<TransactionType | "all">("all");
  const [category, setCategory] = useState("");
  const [dateRange, setDateRange] = useState<DateRangeFilter>({ preset: "all" });
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);

  const transactions = useMemo(() => {
    if (!statement?.currencyValidated) return [];
    return getRecentTransactions(statement.transactions, statement.transactions.length);
  }, [statement]);

  const bounds = useMemo(() => getAvailableDateBounds(transactions), [transactions]);
  const categories = useMemo(() => Array.from(new Set(transactions.map((tx) => tx.category)))
    .sort((a, b) => a.localeCompare(b)), [transactions]);
  const selectedCategory = categories.includes(category) ? category : "";
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    return filterTransactionsByDateRange(transactions, dateRange).filter((tx) =>
      (type === "all" || tx.type === type) &&
      (!selectedCategory || tx.category === selectedCategory) &&
      (!term || tx.description.toLowerCase().includes(term) || tx.category.toLowerCase().includes(term))
    );
  }, [transactions, dateRange, query, type, selectedCategory]);

  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const first = (currentPage - 1) * PAGE_SIZE;
  const rows = matches.slice(first, first + PAGE_SIZE);
  const editing = transactions.find((tx) => tx.id === editingId) ?? null;

  function resetFilters() {
    setQuery("");
    setType("all");
    setCategory("");
    setDateRange({ preset: "all" });
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-30 border-b border-border bg-canvas/95 backdrop-blur-sm">
        <nav aria-label="Dashboard navigation" className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 text-sm sm:gap-6 sm:px-8">
          <Link href="/" aria-label="Crebit home"><CrebitLogo /></Link>
          <Link href="/dashboard" className="text-ink-secondary hover:text-ink">Dashboard</Link>
          <span aria-current="page" className="font-semibold text-ink">Transactions</span>
        </nav>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink sm:text-[30px]">Transactions</h1>
        {storageError && (
          <p role="alert" className="mt-4 rounded-xl border border-accent-border bg-accent-soft p-3 text-sm text-ink">{storageError}</p>
        )}
        {!hydrated ? (
          <p role="status" className="mt-4 text-sm text-ink-muted">Loading transactions…</p>
        ) : !statement?.currencyValidated ? (
          <div className="mt-5 rounded-xl border border-border bg-surface p-5 shadow-card">
            <p className="text-sm text-ink-secondary">
              {statement ? "Re-import your statement to verify its currency." : "Import a statement to start exploring transactions."}
            </p>
            <Link href="/dashboard" className="mt-3 inline-block text-sm font-medium text-ink underline">
              Open dashboard
            </Link>
          </div>
        ) : (
          <>
            <p className="mt-1 break-words text-sm text-ink-muted">{statement.fileName} · {currency}</p>
            <section aria-label="Transaction filters" className="mt-5 space-y-4 rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
              <div className="grid gap-3 sm:grid-cols-4">
                <label className="text-sm text-ink-secondary sm:col-span-2">
                  Search description or category
                  <input type="search" value={query} className={FILTER_CLASS} onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }} />
                </label>
                <label className="text-sm text-ink-secondary">
                  Type
                  <select value={type} className={FILTER_CLASS} onChange={(event) => {
                    setType(event.target.value as TransactionType | "all");
                    setPage(1);
                  }}>
                    <option value="all">All types</option>
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </label>
                <label className="min-w-0 text-sm text-ink-secondary">
                  Category
                  <select value={selectedCategory} className={FILTER_CLASS} onChange={(event) => {
                    setCategory(event.target.value);
                    setPage(1);
                  }}>
                    <option value="">All categories</option>
                    {categories.filter(Boolean).map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
              </div>
              <DateRangeFilterControl value={dateRange} minDate={bounds.minDate} maxDate={bounds.maxDate} onChange={(next) => {
                setDateRange(next);
                setPage(1);
              }} />
            </section>

            <section aria-label="Transaction results" className="mt-4 min-w-0 rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p role="status" className="text-sm text-ink-muted">
                  {matches.length ? `Showing ${first + 1}–${first + rows.length} of ${matches.length} transactions` : "No matching transactions"}
                </p>
                <button type="button" onClick={resetFilters} className={BUTTON_CLASS}>Reset filters</button>
              </div>
              {rows.length > 0 && <TransactionRows transactions={rows} currency={currency} onEdit={(tx) => setEditingId(tx.id)} />}
              {pageCount > 1 && (
                <nav aria-label="Transaction pages" className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className={BUTTON_CLASS}>Previous</button>
                  <span className="text-sm text-ink-muted">Page {currentPage} of {pageCount}</span>
                  <button type="button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} className={BUTTON_CLASS}>Next</button>
                </nav>
              )}
            </section>
          </>
        )}
      </main>
      <TransactionEditModal transaction={editing} currency={currency} onClose={() => setEditingId(null)} onSave={updateTransaction} />
    </div>
  );
}
