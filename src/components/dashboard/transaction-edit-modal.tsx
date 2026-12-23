"use client";

import { useEffect, useState, type FormEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import type { CurrencyCode, Transaction, TransactionType } from "@/lib/types";

interface TransactionEditModalProps {
  transaction: Transaction | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (id: string, patch: Partial<Omit<Transaction, "id">>) => void;
}

function TransactionEditForm({
  transaction,
  currency,
  onClose,
  onSave,
}: {
  transaction: Transaction;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (id: string, patch: Partial<Omit<Transaction, "id">>) => void;
}) {
  const [description, setDescription] = useState(transaction.description);
  const [date, setDate] = useState(transaction.date);
  const [category, setCategory] = useState(transaction.category);
  const [amount, setAmount] = useState(String(transaction.amount));
  const [type, setType] = useState<TransactionType>(transaction.type);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 0) return;

    onSave(transaction.id, {
      description: description.trim() || "Transaction",
      date: date || transaction.date,
      category:
        category.trim() || (type === "income" ? "Income" : "Uncategorized"),
      amount: numericAmount,
      type,
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <label className="block">
        <span className="text-[12.5px] font-medium text-ink-secondary">
          Description
        </span>
        <input
          type="text"
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 h-10 w-full rounded-lg border border-border bg-canvas px-3 text-[14px] text-ink focus:border-accent focus:outline-none"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[12.5px] font-medium text-ink-secondary">
            Date
          </span>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-border bg-canvas px-3 text-[14px] text-ink focus:border-accent focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-[12.5px] font-medium text-ink-secondary">
            Amount ({currency})
          </span>
          <input
            type="number"
            required
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-border bg-canvas px-3 text-[14px] tabular-nums text-ink focus:border-accent focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[12.5px] font-medium text-ink-secondary">
            Category
          </span>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-border bg-canvas px-3 text-[14px] text-ink focus:border-accent focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-[12.5px] font-medium text-ink-secondary">
            Type
          </span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TransactionType)}
            className="mt-1 h-10 w-full rounded-lg border border-border bg-canvas px-3 text-[14px] text-ink focus:border-accent focus:outline-none"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>
      </div>

      <div className="flex justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-10 cursor-pointer items-center rounded-full border border-border bg-surface px-4 text-[13.5px] font-medium text-ink transition-colors hover:bg-surface-subtle"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="inline-flex h-10 cursor-pointer items-center rounded-full bg-ink px-5 text-[13.5px] font-medium text-canvas transition-colors hover:bg-accent"
        >
          Save changes
        </button>
      </div>
    </form>
  );
}

export function TransactionEditModal({
  transaction,
  currency,
  onClose,
  onSave,
}: TransactionEditModalProps) {
  useEffect(() => {
    if (!transaction) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [transaction, onClose]);

  if (!transaction) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-tx-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated"
      >
        <div className="flex items-center justify-between">
          <h3
            id="edit-tx-title"
            className="text-[17px] font-semibold tracking-[-0.02em] text-ink"
          >
            Edit transaction
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.75} />
          </button>
        </div>

        <TransactionEditForm
          key={transaction.id}
          transaction={transaction}
          currency={currency}
          onClose={onClose}
          onSave={onSave}
        />
      </div>
    </div>
  );
}
