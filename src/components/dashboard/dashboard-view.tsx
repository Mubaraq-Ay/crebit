"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Upload04Icon,
  Delete02Icon,
  AlertCircleIcon,
} from "@hugeicons/core-free-icons";
import { CrebitLogo } from "@/components/crebit-logo";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import {
  createFinancialReportPdf,
  createTransactionsCsv,
  downloadReport,
} from "@/lib/report-export";
import {
  ACCEPTED_STATEMENT_EXTENSIONS,
  parseStatementFile,
} from "@/lib/statement-parser";
import { useStatementStore } from "@/lib/store";
import {
  calculateCategoryBreakdown,
  calculateOverview,
  filterTransactionsByDateRange,
  getAvailableDateBounds,
  getAvailableGroupings,
  getDefaultGrouping,
  getRecentTransactions,
  groupCashFlow,
} from "@/lib/transactions";
import type {
  CurrencyCode,
  DateRangeFilter,
  TimeGrouping,
  Transaction,
} from "@/lib/types";
import { CashFlowTrendsChart } from "@/components/dashboard/cash-flow-trends-chart";
import { DateRangeFilterControl } from "@/components/dashboard/date-range-filter";
import { DashboardEmptyState } from "@/components/dashboard/empty-state";
import { FinancialOverviewSection } from "@/components/dashboard/financial-overview";
import { FinancialInsights } from "@/components/dashboard/financial-insights";
import { IncomeVsExpenditureChart } from "@/components/dashboard/income-vs-expenditure-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { SpendingBreakdown } from "@/components/dashboard/spending-breakdown";
import { SpendingHeatmap } from "@/components/dashboard/spending-heatmap";
import { TransactionEditModal } from "@/components/dashboard/transaction-edit-modal";

export function DashboardView() {
  const {
    statement,
    currency,
    hydrated,
    storageError,
    importStatement,
    updateTransaction,
    setCurrency,
    clearStatement,
  } = useStatementStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInProgress = useRef(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRangeFilter>({ preset: "all" });
  const [groupingOverride, setGroupingOverride] = useState<TimeGrouping | null>(
    null
  );
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const allTransactions = useMemo(
    () => statement?.currencyValidated ? statement.transactions : [],
    [statement]
  );

  const bounds = useMemo(
    () => getAvailableDateBounds(allTransactions),
    [allTransactions]
  );

  const filteredTransactions = useMemo(
    () => filterTransactionsByDateRange(allTransactions, dateRange),
    [allTransactions, dateRange]
  );

  const overview = useMemo(
    () => calculateOverview(filteredTransactions),
    [filteredTransactions]
  );

  const availableGroupings = useMemo(
    () => getAvailableGroupings(filteredTransactions),
    [filteredTransactions]
  );

  const activeGrouping: TimeGrouping =
    groupingOverride && availableGroupings.includes(groupingOverride)
      ? groupingOverride
      : getDefaultGrouping(filteredTransactions);

  const buckets = useMemo(
    () => groupCashFlow(filteredTransactions, activeGrouping),
    [filteredTransactions, activeGrouping]
  );

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(filteredTransactions),
    [filteredTransactions]
  );

  const recentTransactions = useMemo(
    () => getRecentTransactions(filteredTransactions, 6),
    [filteredTransactions]
  );

  const handleExport = (format: "csv" | "pdf") => {
    if (!filteredTransactions.length || importInProgress.current) return;
    setExportError(null);

    try {
      const { minDate, maxDate } = getAvailableDateBounds(filteredTransactions);
      const dateSuffix = minDate === maxDate ? minDate : minDate + "_to_" + maxDate;
      if (format === "csv") {
        downloadReport(
          createTransactionsCsv(filteredTransactions, currency),
          "text/csv;charset=utf-8",
          "crebit-transactions-" + dateSuffix + ".csv"
        );
        return;
      }
      downloadReport(
        createFinancialReportPdf({
          currency,
          period: minDate === maxDate ? String(minDate) : minDate + " to " + maxDate,
          overview,
          categories: categoryBreakdown,
          buckets,
          grouping: activeGrouping,
        }),
        "application/pdf",
        "crebit-report-" + dateSuffix + ".pdf"
      );
    } catch {
      setExportError("Could not create the report. Please try again.");
    }
  };

  const handleFile = async (file: File) => {
    if (importInProgress.current) return;
    importInProgress.current = true;
    setImportError(null);
    setImportNotice(null);
    setExportError(null);
    setIsImporting(true);
    try {
      const result = await parseStatementFile(file);
      if (result.error || !result.data) {
        setImportError(result.error ?? "Could not import statement.");
        return;
      }
      importStatement(result.data);
      setDateRange({ preset: "all" });
      setGroupingOverride(null);
      if (result.skippedRows > 0) {
        setImportNotice(
          `Imported ${result.data.transactions.length} transactions (${result.skippedRows} skipped rows).`
        );
      } else {
        setImportNotice(
          `Imported ${result.data.transactions.length} transactions from ${file.name}.`
        );
      }
    } catch {
      setImportError(
        "Failed to read the selected file. Please try another CSV, PDF, or Excel statement."
      );
    } finally {
      importInProgress.current = false;
      setIsImporting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-30 border-b border-border bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:gap-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <Link href="/" aria-label="Crebit home" className="shrink-0">
              <CrebitLogo />
            </Link>
            <nav
              aria-label="Dashboard navigation"
              className="hidden items-center gap-5 text-[14px] sm:flex"
            >
              <span className="font-semibold text-ink">Dashboard</span>
              <Link
                href="/transactions"
                className="font-medium text-ink-secondary transition-colors hover:text-ink"
              >
                Transactions
              </Link>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <label className="sr-only" htmlFor="currency-select">
              Currency
            </label>
            <select
              id="currency-select"
              disabled={!statement?.currencyValidated || isImporting}
              title="Correct the statement currency without converting transaction amounts"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="h-8 max-w-[82px] rounded-full border border-border bg-surface px-2.5 text-[12px] font-medium text-ink shadow-card focus:border-accent focus:outline-none sm:h-9 sm:max-w-none sm:px-3 sm:text-[13px]"
            >
              {SUPPORTED_CURRENCIES.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.code}
                </option>
              ))}
              {!SUPPORTED_CURRENCIES.some((opt) => opt.code === currency) && (
                <option value={currency}>{currency}</option>
              )}
            </select>

            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_STATEMENT_EXTENSIONS}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = "";
              }}
              className="hidden"
            />
            <button
              type="button"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
              aria-label={statement ? "Replace statement file" : "Import statement file"}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-2.5 text-[12.5px] font-medium text-canvas transition-colors hover:bg-accent disabled:cursor-wait disabled:opacity-75 sm:h-9 sm:px-3.5 sm:text-[13px]"
            >
              <HugeiconsIcon icon={Upload04Icon} size={15} strokeWidth={1.9} />
              <span className="hidden sm:inline">
                {isImporting
                  ? "Parsing…"
                  : statement
                    ? "Replace file"
                    : "Import file"}
              </span>
            </button>

            {statement && (
              <button
                type="button"
                disabled={isImporting}
                onClick={() => {
                  if (!clearStatement()) return;
                  setImportNotice(null);
                  setImportError(null);
                  setDateRange({ preset: "all" });
                  setGroupingOverride(null);
                }}
                aria-label="Clear imported statement"
                title="Clear imported statement"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-ink-muted transition-colors hover:border-border-strong hover:text-ink sm:h-9 sm:w-9"
              >
                <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>

        {/* Compact mobile sub-nav */}
        <nav
          aria-label="Mobile dashboard navigation"
          className="flex items-center gap-5 border-t border-border/80 px-4 py-2 text-[13px] sm:hidden"
        >
          <span className="font-semibold text-ink">Dashboard</span>
          <Link
            href="/transactions"
            className="font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            Transactions
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-10">
        {storageError && (
          <p role="alert" className="mb-4 rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-sm text-ink">
            {storageError}
          </p>
        )}
        {!hydrated ? (
          <div className="space-y-4">
            <div className="h-8 w-52 rounded-lg bg-surface-muted" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 rounded-xl border border-border bg-surface"
                />
              ))}
            </div>
          </div>
        ) : !statement?.currencyValidated ? (
          <div className="py-10">
            <DashboardEmptyState
              onFileSelected={(file) => void handleFile(file)}
              isImporting={isImporting}
              error={importError ?? (statement
                ? "Re-import your statement so Crebit can verify its currency before showing totals."
                : null)}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 border-b border-border pb-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink sm:text-[30px]">
                    Dashboard
                  </h1>
                  <p className="mt-1 font-mono text-[12px] text-ink-muted">
                    {statement.fileName} · {statement.transactions.length}{" "}
                    transactions · Detected {statement.detectedCurrency}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Download reports">
                  {(["csv", "pdf"] as const).map((format) => (
                    <button
                      key={format}
                      type="button"
                      disabled={isImporting || filteredTransactions.length === 0}
                      onClick={() => handleExport(format)}
                      className="inline-flex h-8 items-center rounded-full border border-border bg-surface px-3 text-[13px] font-medium text-ink shadow-card transition-colors hover:border-border-strong disabled:opacity-50"
                    >
                      Download {format.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <DateRangeFilterControl
                value={dateRange}
                minDate={bounds.minDate}
                maxDate={bounds.maxDate}
                onChange={(next) => {
                  setDateRange(next);
                  setGroupingOverride(null);
                  setExportError(null);
                }}
              />

              {exportError && <p role="alert" className="text-[13px] text-accent">{exportError}</p>}

              {importError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-accent-border bg-accent-soft px-3.5 py-2.5 text-[13px] text-ink"
                >
                  <HugeiconsIcon
                    icon={AlertCircleIcon}
                    size={16}
                    strokeWidth={1.9}
                    className="mt-0.5 shrink-0 text-accent"
                  />
                  <span>{importError}</span>
                </div>
              )}

              {importNotice && (
                <p className="text-[12.5px] font-medium text-positive">
                  {importNotice}
                </p>
              )}
            </div>

            {/* 1. Financial overview */}
            <FinancialOverviewSection overview={overview} currency={currency} />
            <FinancialInsights
              categories={categoryBreakdown}
              buckets={buckets}
              grouping={activeGrouping}
              currency={currency}
            />

            {/* 2 & 3. Income vs expenditure + Spending breakdown */}
            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-7">
                <IncomeVsExpenditureChart
                  buckets={buckets}
                  currency={currency}
                  grouping={activeGrouping}
                  availableGroupings={availableGroupings}
                  onGroupingChange={setGroupingOverride}
                />
              </div>
              <div className="min-w-0 lg:col-span-5">
                <SpendingBreakdown
                  items={categoryBreakdown}
                  currency={currency}
                  onEditTransaction={setEditingTx}
                />
              </div>
            </div>

            {/* 4. Cash flow trends */}
            <CashFlowTrendsChart
              buckets={buckets}
              currency={currency}
              grouping={activeGrouping}
            />

            {/* Spending activity heatmap */}
            <SpendingHeatmap
              transactions={filteredTransactions}
              currency={currency}
            />

            {/* 5. Recent transactions */}
            <RecentTransactions
              transactions={recentTransactions}
              totalCount={filteredTransactions.length}
              currency={currency}
              onEdit={setEditingTx}
            />
          </div>
        )}
      </main>

      <TransactionEditModal
        transaction={editingTx}
        currency={currency}
        onClose={() => setEditingTx(null)}
        onSave={updateTransaction}
      />
    </div>
  );
}
