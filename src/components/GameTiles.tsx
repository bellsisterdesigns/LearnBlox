export function GameThumb({ id }: { id: string }) {
  if (id === 'history-quest') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <defs>
          <linearGradient id="egyptSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff8f00" />
            <stop offset="1" stopColor="#ffe082" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="url(#egyptSky)" />
        <circle cx="268" cy="34" r="18" fill="#fff59d" />
        <rect y="124" width="320" height="56" fill="#f0c14b" />
        <polygon points="28,124 78,78 128,124" fill="#ffca28" />
        <polygon points="48,124 78,96 108,124" fill="#ffe082" />
        <polygon points="118,124 188,42 258,124" fill="#ffd54f" />
        <polygon points="148,124 188,78 228,124" fill="#ffe082" />
        <rect x="276" y="78" width="10" height="46" fill="#6d4c41" />
        <ellipse cx="281" cy="72" rx="16" ry="8" fill="#43a047" />
        <rect x="18" y="18" width="92" height="22" rx="6" fill="#111216" />
        <text x="64" y="34" textAnchor="middle" fill="#fff" fontSize="12" fontFamily="Inter, sans-serif">TIME QUEST</text>
      </svg>
    )
  }
  if (id === 'rocket-sim') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <defs>
          <linearGradient id="spaceSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#050816" />
            <stop offset="1" stopColor="#1a237e" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="url(#spaceSky)" />
        <circle cx="42" cy="36" r="16" fill="#fff176" />
        <circle cx="278" cy="48" r="14" fill="#ef5350" />
        <ellipse cx="250" cy="78" rx="22" ry="6" fill="none" stroke="#ffe082" strokeWidth="3" />
        <circle cx="250" cy="78" r="12" fill="#ffe082" />
        <rect y="142" width="320" height="38" fill="#37474f" />
        <polygon points="148,28 172,28 160,8" fill="#e53935" />
        <rect x="146" y="28" width="28" height="96" fill="#f5f5f5" />
        <rect x="146" y="52" width="28" height="18" fill="#e53935" />
        <circle cx="160" cy="78" r="6" fill="#00e5ff" />
        <polygon points="146,108 132,132 146,124" fill="#e53935" />
        <polygon points="174,108 188,132 174,124" fill="#e53935" />
        <polygon points="152,124 160,158 168,124" fill="#ff6d00" />
        <rect x="16" y="16" width="78" height="22" rx="6" fill="#111216" />
        <text x="55" y="32" textAnchor="middle" fill="#fff" fontSize="12" fontFamily="Inter, sans-serif">ROCKET</text>
      </svg>
    )
  }
  if (id === 'math-rivals') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <rect width="320" height="180" fill="#0b0618" />
        <rect y="118" width="320" height="62" fill="#1a237e" />
        <path d="M0 118 H320 M0 140 H320 M40 118 V180 M120 118 V180 M200 118 V180 M280 118 V180" stroke="#00e5ff" />
        <rect x="54" y="70" width="42" height="48" fill="#7c4dff" />
        <rect x="62" y="54" width="26" height="20" fill="#ffe0b2" />
        <rect x="224" y="64" width="42" height="54" fill="#ff4fd8" />
        <rect x="232" y="48" width="26" height="20" fill="#ffe0b2" />
        <path d="M110 92 L210 78" stroke="#00e5ff" strokeWidth="4" />
        <rect x="108" y="16" width="104" height="24" rx="6" fill="#111216" />
        <text x="160" y="33" textAnchor="middle" fill="#fff" fontSize="13" fontFamily="Inter, sans-serif">DUELS</text>
      </svg>
    )
  }
  if (id === 'science-battlegrounds') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <defs>
          <linearGradient id="sciSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4a148c" />
            <stop offset="1" stopColor="#12081f" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="url(#sciSky)" />
        <rect y="126" width="320" height="54" fill="#4e342e" />
        <rect x="36" y="48" width="16" height="78" fill="#40c4ff" />
        <rect x="268" y="48" width="16" height="78" fill="#76ff03" />
        <circle cx="160" cy="96" r="34" fill="none" stroke="#ea80fc" strokeWidth="6" />
        <rect x="138" y="78" width="44" height="48" fill="#ff7043" />
        <rect x="146" y="58" width="28" height="22" fill="#ffe0b2" />
        <rect x="18" y="16" width="96" height="22" rx="6" fill="#111216" />
        <text x="66" y="32" textAnchor="middle" fill="#fff" fontSize="12" fontFamily="Inter, sans-serif">BATTLE</text>
      </svg>
    )
  }
  if (id === 'reading-dungeon') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <rect width="320" height="180" fill="#1b2428" />
        <rect x="78" y="36" width="164" height="112" fill="#455a64" />
        <rect x="112" y="78" width="96" height="70" fill="#212121" />
        <rect x="96" y="48" width="28" height="18" fill="#ffd54f" />
        <rect x="196" y="48" width="28" height="18" fill="#ffd54f" />
        <rect x="18" y="16" width="110" height="22" rx="6" fill="#111216" />
        <text x="73" y="32" textAnchor="middle" fill="#fff" fontSize="12" fontFamily="Inter, sans-serif">COMING SOON</text>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
      <defs>
        <linearGradient id="arenaSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1565c0" />
          <stop offset="1" stopColor="#4fc3f7" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#arenaSky)" />
      <rect y="118" width="320" height="62" fill="#43a047" />
      <ellipse cx="160" cy="128" rx="78" ry="20" fill="#e53935" />
      <rect x="28" y="62" width="34" height="56" fill="#1e88e5" />
      <rect x="258" y="62" width="34" height="56" fill="#e53935" />
      <rect x="132" y="74" width="56" height="44" fill="#66bb6a" />
      <rect x="142" y="54" width="36" height="24" fill="#ffe0b2" />
      <rect x="18" y="16" width="118" height="22" rx="6" fill="#111216" />
      <text x="77" y="32" textAnchor="middle" fill="#fff" fontSize="12" fontFamily="Inter, sans-serif">MATH BRAWL</text>
    </svg>
  )
}
