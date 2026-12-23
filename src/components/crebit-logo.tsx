export function CrebitLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`group inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <rect width="24" height="24" rx="7" fill="#181715" />
        <path
          d="M15.6 8.8A4.8 4.8 0 1 0 15.6 15.2"
          stroke="#FAF8F5"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle
          cx="16.2"
          cy="12"
          r="1.9"
          fill="#E05A1E"
          className="transition-transform duration-200 group-hover:translate-x-[0.8px]"
        />
      </svg>
      <span className="text-[17px] font-semibold tracking-[-0.03em] text-ink">
        crebit
      </span>
    </span>
  );
}
