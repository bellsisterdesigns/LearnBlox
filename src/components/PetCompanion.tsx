interface PetCompanionProps {
  stage: number
  size?: number
  cheer?: boolean
  title?: string
}

export function PetCompanion({ stage, size = 72, cheer = false, title }: PetCompanionProps) {
  const label = title ?? `Pet stage ${stage}`
  return (
    <svg
      className={`pet-companion ${cheer ? 'cheer' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 80 80"
      role="img"
      aria-label={label}
      data-testid="pet-companion"
      data-stage={stage}
    >
      <rect x="22" y="72" width="36" height="4" fill="rgba(0,0,0,0.16)" />
      {stage <= 1 ? <Egg /> : null}
      {stage === 2 ? <Pup /> : null}
      {stage === 3 ? <Fox /> : null}
      {stage === 4 ? <Dragon /> : null}
      {stage >= 5 ? <Titan /> : null}
    </svg>
  )
}

function Face({ x, y, fill = '#1a237e' }: { x: number; y: number; fill?: string }) {
  return (
    <g>
      <rect x={x} y={y} width="6" height="6" fill={fill} />
      <rect x={x + 14} y={y} width="6" height="6" fill={fill} />
      <rect x={x + 4} y={y + 10} width="12" height="3" fill="#ef6c00" />
    </g>
  )
}

function Egg() {
  return (
    <g>
      <rect x="24" y="16" width="32" height="8" fill="#ffe082" />
      <rect x="20" y="24" width="40" height="40" fill="#ffd54f" stroke="#f9a825" strokeWidth="2" />
      <rect x="26" y="28" width="8" height="8" fill="#fff8e1" />
      <Face x={30} y={40} fill="#6d4c41" />
    </g>
  )
}

function Pup() {
  const fur = '#d4a017'
  return (
    <g>
      <rect x="18" y="34" width="40" height="18" rx="3" fill={fur} />
      <rect x="24" y="42" width="22" height="8" fill="#fff3d6" />
      <rect x="46" y="24" width="20" height="18" rx="3" fill={fur} />
      <rect x="60" y="32" width="12" height="8" fill="#fff3d6" />
      <rect x="68" y="34" width="4" height="4" fill="#212121" />
      <rect x="50" y="30" width="4" height="6" fill="#1a120c" />
      <rect x="58" y="30" width="4" height="6" fill="#1a120c" />
      <circle cx="51.2" cy="31.2" r="1" fill="#fff" />
      <rect x="44" y="22" width="6" height="12" rx="2" fill="#b8860b" />
      <rect x="62" y="22" width="6" height="12" rx="2" fill="#b8860b" />
      <rect x="48" y="40" width="16" height="4" fill="#e53935" />
      <rect x="54" y="43" width="4" height="4" fill="#ffd54f" />
      <rect x="22" y="50" width="6" height="14" fill={fur} />
      <rect x="32" y="50" width="6" height="14" fill={fur} />
      <rect x="42" y="50" width="6" height="14" fill={fur} />
      <rect x="50" y="50" width="6" height="14" fill={fur} />
      <rect x="12" y="30" width="8" height="6" fill={fur} />
      <rect x="8" y="22" width="6" height="12" fill={fur} />
    </g>
  )
}

function Fox() {
  return (
    <g>
      <polygon points="28,28 22,8 36,26" fill="#ff7043" />
      <polygon points="52,28 58,8 44,26" fill="#ff7043" />
      <rect x="18" y="34" width="40" height="16" fill="#ff7043" />
      <rect x="48" y="28" width="22" height="12" fill="#ff7043" />
      <rect x="64" y="32" width="10" height="6" fill="#ffe0b2" />
      <rect x="52" y="30" width="4" height="6" fill="#1a120c" />
      <rect x="60" y="30" width="4" height="6" fill="#1a120c" />
      <rect x="8" y="28" width="14" height="10" fill="#ff7043" />
      <rect x="4" y="20" width="10" height="12" fill="#ffe0b2" />
      <rect x="22" y="48" width="6" height="14" fill="#ff7043" />
      <rect x="40" y="48" width="6" height="14" fill="#ff7043" />
    </g>
  )
}

function Dragon() {
  return (
    <g>
      <rect x="8" y="30" width="16" height="8" fill="#ff8f00" />
      <rect x="56" y="30" width="16" height="8" fill="#ff8f00" />
      <rect x="20" y="34" width="38" height="18" fill="#ffc107" />
      <rect x="46" y="22" width="20" height="16" fill="#ffc107" />
      <rect x="50" y="10" width="5" height="14" fill="#ffe082" />
      <rect x="60" y="10" width="5" height="14" fill="#ffe082" />
      <rect x="50" y="28" width="4" height="6" fill="#1a120c" />
      <rect x="58" y="28" width="4" height="6" fill="#1a120c" />
      <rect x="10" y="40" width="12" height="8" fill="#ffc107" />
      <rect x="24" y="50" width="6" height="14" fill="#ffc107" />
      <rect x="42" y="50" width="6" height="14" fill="#ffc107" />
    </g>
  )
}

function Titan() {
  return (
    <g>
      <rect x="36" y="8" width="8" height="12" fill="#90a4ae" />
      <rect x="34" y="4" width="12" height="8" fill="#ff4fd8" />
      <rect x="18" y="22" width="44" height="32" fill="#5c6bc0" />
      <rect x="24" y="30" width="32" height="10" fill="#00e5ff" />
      <rect x="8" y="28" width="10" height="16" fill="#3949ab" />
      <rect x="62" y="28" width="10" height="16" fill="#3949ab" />
      <rect x="26" y="54" width="10" height="12" fill="#263238" />
      <rect x="44" y="54" width="10" height="12" fill="#263238" />
      <rect x="28" y="64" width="6" height="8" fill="#40c4ff" />
      <rect x="46" y="64" width="6" height="8" fill="#40c4ff" />
    </g>
  )
}
