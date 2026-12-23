import { HugeiconsIcon } from "@hugeicons/react";
import { GithubIcon } from "@hugeicons/core-free-icons";
import { CrebitLogo } from "@/components/crebit-logo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-canvas">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex flex-col gap-1.5">
          <a href="#" className="w-fit" aria-label="Crebit home">
            <CrebitLogo />
          </a>
          <p className="text-[13px] text-ink-muted">
            Your money, made clear.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-[13.5px] text-ink-secondary">
          <a href="#privacy" className="transition-colors hover:text-ink">
            Privacy
          </a>
          <a
            href="https://github.com/mubaraq-ay/crebit"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-ink"
          >
            <HugeiconsIcon icon={GithubIcon} size={15} strokeWidth={1.75} />
            <span>GitHub</span>
          </a>
          <span className="text-ink-muted">© 2026 Crebit</span>
        </div>
      </div>
    </footer>
  );
}
