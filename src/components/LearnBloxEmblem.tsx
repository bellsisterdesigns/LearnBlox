export function LearnBloxEmblem({ size = 36 }: { size?: number }) {
  return (
    <svg className="logo-emblem" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lb-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#08101c" />
          <stop offset="1" stopColor="#10203a" />
        </linearGradient>
        <linearGradient id="lb-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8fcff" />
          <stop offset="1" stopColor="#b0c4d6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="url(#lb-bg)" />
      <g transform="rotate(-18 32 32)">
        <rect x="13" y="15" width="38" height="38" rx="7" fill="#0077c8" />
        <rect x="12" y="12" width="38" height="38" rx="7" fill="url(#lb-metal)" stroke="#00c4ff" strokeWidth="1.6" />
        <rect x="22" y="22" width="18" height="18" rx="3.5" fill="#0b1526" />
      </g>
      <g fill="#eef6ff">
        <rect x="18.5" y="24" width="5.2" height="16" />
        <rect x="18.5" y="35.2" width="11.2" height="4.8" />
        <rect x="32.2" y="24" width="13.4" height="16" />
        <rect x="36.4" y="27.2" width="6.6" height="3.4" fill="#0b1526" />
        <rect x="36.4" y="33.4" width="6.6" height="3.4" fill="#0b1526" />
      </g>
    </svg>
  )
}
