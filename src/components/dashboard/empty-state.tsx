"use client";

import { useRef, useState, type DragEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Upload04Icon,
  AlertCircleIcon,
  File02Icon,
} from "@hugeicons/core-free-icons";

import { ACCEPTED_STATEMENT_EXTENSIONS } from "@/lib/statement-parser";

interface DashboardEmptyStateProps {
  onFileSelected: (file: File) => void;
  isImporting: boolean;
  error: string | null;
}

export function DashboardEmptyState({
  onFileSelected,
  isImporting,
  error,
}: DashboardEmptyStateProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`mx-auto max-w-2xl rounded-2xl border border-dashed p-10 text-center transition-colors sm:p-14 ${
        dragging
          ? "border-accent bg-accent-soft/50"
          : "border-border-strong bg-surface shadow-card"
      }`}
    >
      <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <HugeiconsIcon icon={Upload04Icon} size={22} strokeWidth={1.8} />
      </span>

      <h1 className="mt-5 text-[24px] font-semibold tracking-[-0.03em] text-ink">
        No statement imported yet
      </h1>
      <p className="mx-auto mt-2 max-w-md text-[15px] leading-[1.6] text-ink-secondary">
        Import a CSV, PDF, or Excel bank statement to populate your financial
        overview, cash flow charts, spending breakdown, and recent transactions.
        Your data stays in this browser.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_STATEMENT_EXTENSIONS}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
          e.target.value = "";
        }}
        className="hidden"
      />

      <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          type="button"
          disabled={isImporting}
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-accent px-6 text-[14.5px] font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-wait disabled:opacity-75"
        >
          <HugeiconsIcon icon={File02Icon} size={17} strokeWidth={1.9} />
          <span>
            {isImporting ? "Parsing statement…" : "Import statement"}
          </span>
        </button>
      </div>

      <p className="mt-4 font-mono text-[11.5px] text-ink-muted">
        Supported: CSV, PDF (text-based), XLSX, XLS
      </p>

      {error && (
        <div
          role="alert"
          className="mx-auto mt-5 flex max-w-md items-start gap-2 rounded-xl border border-accent-border bg-accent-soft px-3.5 py-2.5 text-left text-[13px] text-ink"
        >
          <HugeiconsIcon
            icon={AlertCircleIcon}
            size={16}
            strokeWidth={1.9}
            className="mt-0.5 shrink-0 text-accent"
          />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
