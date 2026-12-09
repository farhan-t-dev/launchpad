export function StarMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="M12 0c.7 6.2 5.8 11.3 12 12-6.2.7-11.3 5.8-12 12-.7-6.2-5.8-11.3-12-12C6.2 11.3 11.3 6.2 12 0Z" />
    </svg>
  );
}

export function Logo({ large = false }: { large?: boolean }) {
  return (
    <span className="inline-flex select-none items-center gap-2.5">
      <span
        className={`grid place-items-center rounded-[8px] bg-[#203d2b] shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] ${
          large ? "size-11 rounded-[11px]" : "size-7"
        }`}
      >
        <svg
          aria-hidden="true"
          className={large ? "size-6" : "size-[18px]"}
          fill="none"
          viewBox="0 0 32 32"
        >
          <path
            d="M3 20.5c3-4.2 5.2-7.1 8.2-6.2 2.4.7 2.2 3.3 5.3 2.1 3.1-1.3 3.7-5.6 6.8-6.5 2.3-.7 3.8.4 5.7-1v15.6H3Z"
            fill="#8ed462"
          />
          <path
            d="M4 20c4.5-5.6 5.4.2 10.6-3.5 3.5-2.5 4.5-7.2 8.4-5.2 2.5 1.3 4.1-.1 6-2.1"
            stroke="#f4f6ed"
            strokeLinecap="round"
            strokeWidth="1.8"
          />
          <circle cx="4" cy="20" r="1.8" fill="#f5e211" />
          <circle cx="15" cy="16.5" r="1.7" fill="#2ba0ff" />
          <circle cx="29" cy="9.2" r="1.8" fill="#f5e211" />
        </svg>
      </span>
      <span
        className={`font-semibold tracking-[-0.025em] text-ink ${
          large ? "text-[19px]" : "text-[15px]"
        }`}
      >
        Launchpad
      </span>
    </span>
  );
}
