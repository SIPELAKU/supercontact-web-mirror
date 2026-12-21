// The web widget's robot (widget/src/widget.ts: IC_ROBOT), so the assistant
// looks the same. Everything else comes from lucide-react.

export const RobotIcon = ({ className }: { className?: string }) => (
  <svg
    // Shifted: the head, not the box around the head and antenna, is centered.
    viewBox="0 1.6 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden
  >
    <rect x="4" y="8" width="16" height="12" rx="2" />
    <path d="M12 8V5" />
    <path d="M9.5 16.5h5" />
    <g fill="currentColor" stroke="none">
      <circle cx="12" cy="4" r="1" />
      <circle cx="9" cy="13" r="1" />
      <circle cx="15" cy="13" r="1" />
    </g>
  </svg>
);
