"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  ArrowDown01Icon,
  File02Icon,
  UserRemove01Icon,
} from "@hugeicons/core-free-icons";

interface HeroProps {
  onAnalyzeClick: () => void;
}

export function Hero({ onAnalyzeClick }: HeroProps) {
  return (
    <section className="relative pt-14 pb-16 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-8">
            <h1
              className="animate-hero-in text-[clamp(2.75rem,6.4vw,5.25rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-ink"
              style={{ animationDelay: "40ms" }}
            >
              Your money,
              <br />
              made <span className="text-accent">clear.</span>
            </h1>

            <p
              className="animate-hero-in mt-6 max-w-xl text-[17px] leading-[1.6] text-ink-secondary sm:text-[18.5px]"
              style={{ animationDelay: "120ms" }}
            >
              Upload your bank statement and discover where your money goes.
              Understand your spending, track your income and uncover patterns
              in your finances.
            </p>

            <div
              className="animate-hero-in mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
              style={{ animationDelay: "200ms" }}
            >
              <button
                type="button"
                onClick={onAnalyzeClick}
                className="group inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 text-[15px] font-medium text-white transition-all duration-150 hover:bg-accent-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                <span>Analyze your statement</span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={17}
                  strokeWidth={2}
                  className="transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </button>

              <a
                href="#preview"
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-5 text-[14.5px] font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
              >
                <span>Explore sample preview</span>
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  size={16}
                  strokeWidth={1.8}
                  className="text-ink-muted"
                />
              </a>
            </div>

            <div
              className="animate-hero-in mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-ink-muted"
              style={{ animationDelay: "270ms" }}
            >
              <span className="inline-flex items-center gap-1.5">
                <HugeiconsIcon icon={File02Icon} size={15} strokeWidth={1.7} />
                <span>PDF and Excel supported</span>
              </span>
              <span className="hidden text-border-strong sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HugeiconsIcon icon={UserRemove01Icon} size={15} strokeWidth={1.7} />
                <span>No account required</span>
              </span>
            </div>
          </div>

          <div
            className="animate-hero-in lg:col-span-4 lg:pb-2"
            style={{ animationDelay: "240ms" }}
          >
            <div className="border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                Privacy-first by design
              </p>
              <p className="mt-3 text-[15px] leading-[1.6] text-ink-secondary">
                No bank logins, no linked accounts, no noisy feeds. Just the
                statement you already have, turned into clear visual answers.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                    Formats
                  </p>
                  <p className="mt-1 text-[15px] font-medium text-ink">
                    PDF &amp; XLSX
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                    Sign-up
                  </p>
                  <p className="mt-1 text-[15px] font-medium text-ink">
                    Not required
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
