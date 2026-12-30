export function GameThumb({ id }: { id: string }) {
  if (id === 'history-quest') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <rect width="320" height="180" fill="#ffb300" />
        <rect y="118" width="320" height="62" fill="#f0c14b" />
        <polygon points="40,118 90,48 140,118" fill="#ffd54f" />
        <polygon points="150,118 210,36 270,118" fill="#ffe082" />
        <rect x="250" y="70" width="18" height="48" fill="#6d4c41" />
        <circle cx="259" cy="62" r="16" fill="#66bb6a" />
        <rect x="132" y="78" width="56" height="40" fill="#7c4dff" />
      </svg>
    )
  }
  if (id === 'rocket-sim') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <rect width="320" height="180" fill="#0d1333" />
        <circle cx="260" cy="36" r="18" fill="#ff7043" />
        <circle cx="48" cy="42" r="10" fill="#29b6f6" />
        <rect y="140" width="320" height="40" fill="#546e7a" />
        <rect x="146" y="48" width="28" height="92" fill="#90caf9" />
        <polygon points="146,48 160,22 174,48" fill="#eceff1" />
        <rect x="154" y="140" width="12" height="18" fill="#ff7043" />
      </svg>
    )
  }
  if (id === 'math-rivals') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <rect width="320" height="180" fill="#12081f" />
        <rect y="120" width="320" height="60" fill="#1a237e" />
        <path d="M0 120 H320 M0 140 H320 M40 120 V180 M120 120 V180 M200 120 V180 M280 120 V180" stroke="#00e5ff" />
        <rect x="70" y="78" width="36" height="42" fill="#7c4dff" />
        <rect x="214" y="70" width="36" height="50" fill="#ff4fd8" />
        <text x="160" y="48" textAnchor="middle" fill="#fff" fontSize="28" fontFamily="Inter, sans-serif">DUELS</text>
      </svg>
    )
  }
  if (id === 'science-battlegrounds') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <rect width="320" height="180" fill="#311b92" />
        <rect y="124" width="320" height="56" fill="#5d4037" />
        <rect x="48" y="54" width="18" height="70" fill="#40c4ff" />
        <rect x="254" y="54" width="18" height="70" fill="#76ff03" />
        <rect x="132" y="78" width="56" height="46" fill="#ff7043" />
        <circle cx="160" cy="66" r="16" fill="#ffe0b2" />
      </svg>
    )
  }
  if (id === 'reading-dungeon') {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <rect width="320" height="180" fill="#263238" />
        <rect x="90" y="40" width="140" height="100" fill="#455a64" />
        <rect x="118" y="78" width="84" height="62" fill="#212121" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
      <rect width="320" height="180" fill="#29b6f6" />
      <rect y="118" width="320" height="62" fill="#43a047" />
      <ellipse cx="160" cy="128" rx="70" ry="18" fill="#e53935" />
      <rect x="40" y="70" width="28" height="48" fill="#1e88e5" />
      <rect x="252" y="70" width="28" height="48" fill="#1e88e5" />
      <rect x="138" y="78" width="44" height="40" fill="#66bb6a" />
      <circle cx="160" cy="68" r="14" fill="#ffe0b2" />
    </svg>
  )
}
