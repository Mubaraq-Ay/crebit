"use client";

import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  File02Icon,
  ArrowDown01Icon,
} from "@hugeicons/core-free-icons";

interface AnalyzeModalProps {
  open: boolean;
  onClose: () => void;
}

export function AnalyzeModal({ open, onClose }: AnalyzeModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analyze-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-in w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <HugeiconsIcon icon={File02Icon} size={20} strokeWidth={1.8} />
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.75} />
          </button>
        </div>

        <h3
          id="analyze-modal-title"
          className="mt-4 text-[19px] font-semibold tracking-[-0.02em] text-ink"
        >
          Statement upload is coming soon
        </h3>
        <p className="mt-2 text-[14.5px] leading-[1.6] text-ink-secondary">
          This preview includes only Crebit&apos;s landing page and interactive
          sample dashboard. PDF and Excel statement parsing isn&apos;t connected
          yet.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <a
            href="#preview"
            onClick={onClose}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-[14px] font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <span>Explore sample dashboard</span>
            <HugeiconsIcon icon={ArrowDown01Icon} size={15} strokeWidth={2} />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-border bg-surface px-4 text-[14px] font-medium text-ink transition-colors hover:bg-surface-subtle"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
