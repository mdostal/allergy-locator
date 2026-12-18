interface Props {
  size?: number;
  className?: string;
}

/** Botanical Map Pin mark (finalized from .pHive/brand/logo-mark.svg). */
export function BrandMark({ size = 32, className }: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#0B120E" />
      <path
        d="M32 10C21.5 10 14 18.2 14 28.4C14 39.8 26.2 49.4 30.8 53.3C31.5 53.9 32.5 53.9 33.2 53.3C37.8 49.4 50 39.8 50 28.4C50 18.2 42.5 10 32 10Z"
        fill="#15803D"
      />
      <path
        d="M32 10C42.5 10 50 18.2 50 28.4C50 39.8 37.8 49.4 33.2 53.3C32.8 53.6 32.4 53.8 32 53.8V10Z"
        fill="#22C55E"
      />
      <path d="M32 15.5V48.5" stroke="#0B120E" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M32 28.5L23.5 22.5M32 34.5L40.5 28.5"
        stroke="#0B120E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="32" cy="26" r="5" fill="#0B120E" />
      <circle cx="32" cy="26" r="2.4" fill="#68C7B8" />
    </svg>
  );
}
