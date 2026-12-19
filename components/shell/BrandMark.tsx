export function BrandMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`group-hover:[&_.node-a]:translate-y-[-1px] group-hover:[&_.node-b]:translate-y-[1px] ${className}`}
    >
      <path
        d="M5.5 5.5V18.5M18.5 5.5V18.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <path
        d="M5.5 8L18.5 16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <circle
        className="node-a transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        cx="5.5"
        cy="8"
        r="1.75"
        fill="var(--accent-live)"
      />
      <circle
        className="transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        cx="12"
        cy="12"
        r="1.35"
        fill="currentColor"
      />
      <circle
        className="node-b transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        cx="18.5"
        cy="16"
        r="1.75"
        fill="currentColor"
      />
    </svg>
  );
}
