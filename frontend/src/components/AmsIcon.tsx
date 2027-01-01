export function AmsIcon({
  label,
  size = 24,
  stroke = 1.75,
}: {
  label?: string;
  size?: number;
  stroke?: number;
}) {
  return (
    <svg
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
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
      <path d="M3 10a5 5 0 0 1 5 -5h8a5 5 0 0 1 5 5v7a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" />
      <path d="M7.2 10.5v4.5M10.4 10.5v4.5M13.6 10.5v4.5M16.8 10.5v4.5" />
    </svg>
  );
}
