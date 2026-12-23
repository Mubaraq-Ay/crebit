"use client";

import { useState, useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  GithubIcon,
  Menu01Icon,
  Cancel01Icon,
  ArrowUpRight01Icon,
} from "@hugeicons/core-free-icons";
import { CrebitLogo } from "@/components/crebit-logo";

interface NavbarProps {
  onAnalyzeClick: () => void;
}

export function Navbar({ onAnalyzeClick }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        scrolled || mobileOpen
          ? "bg-canvas/95 backdrop-blur-sm border-b border-border"
          : "bg-canvas border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <a
          href="#"
          className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          aria-label="Crebit home"
        >
          <CrebitLogo />
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-[14px] font-medium text-ink-secondary"
        >
          <a
            href="#preview"
            className="transition-colors hover:text-ink"
          >
            Preview
          </a>
          <a
            href="#privacy"
            className="transition-colors hover:text-ink"
          >
            Privacy
          </a>
          <a
            href="https://github.com/mubaraq-ay/crebit"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-ink"
          >
            <HugeiconsIcon icon={GithubIcon} size={16} strokeWidth={1.75} />
            <span>GitHub</span>
          </a>
          <button
            type="button"
            onClick={onAnalyzeClick}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-medium text-canvas transition-all duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <span>Analyze statement</span>
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} strokeWidth={1.9} />
          </button>
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-ink md:hidden transition-colors hover:bg-surface-muted"
        >
          <HugeiconsIcon
            icon={mobileOpen ? Cancel01Icon : Menu01Icon}
            size={18}
            strokeWidth={1.75}
          />
        </button>
      </div>

      {mobileOpen && (
        <div className="animate-drawer-in border-t border-border bg-canvas px-5 pb-5 pt-3 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            <a
              href="#preview"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-[15px] font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
            >
              Preview
            </a>
            <a
              href="#privacy"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-[15px] font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
            >
              Privacy
            </a>
            <a
              href="https://github.com/mubaraq-ay/crebit"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-[15px] font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <HugeiconsIcon icon={GithubIcon} size={17} strokeWidth={1.75} />
              <span>GitHub</span>
            </a>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onAnalyzeClick();
                }}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[14.5px] font-medium text-canvas transition-colors hover:bg-accent"
              >
                <span>Analyze statement</span>
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} strokeWidth={1.9} />
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
