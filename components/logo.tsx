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
        className={`grid place-items-center rounded-[8px] bg-wine text-cream shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] ${
          large ? "size-11 rounded-[11px]" : "size-7"
        }`}
      >
        <StarMark className={large ? "size-5" : "size-[15px]"} />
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
