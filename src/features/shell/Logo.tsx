/** The Team Planner mark: two task lines and a dot on the brand colour. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      role="img"
      aria-label="Team Planner"
      width="28"
      height="28"
      viewBox="0 0 28 28"
      className={className}
    >
      <rect width="28" height="28" rx="7" fill="#3B4FE0" />
      <path d="M7.5 10.5h9" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M12 17.5h8.5"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.72"
      />
      <circle cx="21" cy="10.5" r="1.6" fill="#FFFFFF" />
    </svg>
  );
}
