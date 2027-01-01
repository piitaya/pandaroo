export function SpoolIcon({
  size = 24,
  stroke = 1.75,
}: {
  size?: number;
  stroke?: number;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <rect x="3.5" y="4" width="3" height="16" rx="1" />
      <rect x="17.5" y="4" width="3" height="16" rx="1" />
      <path d="M6.5 7h11M6.5 17h11M10.2 7v10M13.8 7v10" />
    </svg>
  );
}
