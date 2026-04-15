interface Props {
  size?: number;
  className?: string;
}

export function WireAgentLogo({ size = 28, className = "" }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient
          id="wa-bg"
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#7c5cfc" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
        <linearGradient
          id="wa-bolt"
          x1="28"
          y1="8"
          x2="36"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#e4e4ed" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#wa-bg)" />
      {/* W formed by two wire-like paths */}
      <path
        d="M16 18L22 46L32 30L42 46L48 18"
        stroke="url(#wa-bolt)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Small lightning accent at the centre peak */}
      <circle cx="32" cy="30" r="2.5" fill="white" opacity="0.9" />
    </svg>
  );
}
