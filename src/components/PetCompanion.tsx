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
  return (
    <g>
      <rect x="16" y="18" width="12" height="14" fill="#6d4c41" />
      <rect x="52" y="18" width="12" height="14" fill="#6d4c41" />
      <rect x="20" y="26" width="40" height="28" fill="#bcaaa4" stroke="#5d4037" strokeWidth="2" />
      <Face x={28} y={34} fill="#3e2723" />
      <rect x="22" y="54" width="36" height="12" fill="#8d6e63" />
      <rect x="24" y="64" width="10" height="8" fill="#6d4c41" />
      <rect x="46" y="64" width="10" height="8" fill="#6d4c41" />
    </g>
  )
}

function Fox() {
  return (
    <g>
      <rect x="16" y="12" width="12" height="16" fill="#ff8a65" />
      <rect x="52" y="12" width="12" height="16" fill="#ff8a65" />
      <rect x="20" y="24" width="40" height="26" fill="#ff7043" stroke="#d84315" strokeWidth="2" />
      <Face x={28} y={32} fill="#3e2723" />
      <rect x="22" y="50" width="36" height="14" fill="#e64a19" />
      <rect x="56" y="46" width="14" height="8" fill="#ffab91" />
      <rect x="24" y="64" width="10" height="8" fill="#bf360c" />
      <rect x="46" y="64" width="10" height="8" fill="#bf360c" />
    </g>
  )
}

function Dragon() {
  return (
    <g>
      <rect x="8" y="28" width="14" height="10" fill="#ffd54f" />
      <rect x="58" y="28" width="14" height="10" fill="#ffd54f" />
      <rect x="34" y="10" width="12" height="12" fill="#ffe082" />
      <rect x="20" y="22" width="40" height="26" fill="#ffca28" stroke="#f9a825" strokeWidth="2" />
      <Face x={28} y={30} fill="#4e342e" />
      <rect x="22" y="48" width="36" height="14" fill="#ffb300" />
      <rect x="24" y="62" width="12" height="10" fill="#ff8f00" />
      <rect x="44" y="62" width="12" height="10" fill="#ff8f00" />
    </g>
  )
}

function Titan() {
  return (
    <g>
      <rect x="34" y="8" width="12" height="10" fill="#40c4ff" />
      <rect x="18" y="18" width="44" height="26" fill="#7c4dff" stroke="#311b92" strokeWidth="2" />
      <rect x="24" y="24" width="32" height="12" fill="#b388ff" />
      <rect x="28" y="26" width="8" height="8" fill="#e1f5fe" />
      <rect x="44" y="26" width="8" height="8" fill="#e1f5fe" />
      <rect x="16" y="44" width="48" height="16" fill="#651fff" />
      <rect x="20" y="60" width="14" height="12" fill="#4527a0" />
      <rect x="46" y="60" width="14" height="12" fill="#4527a0" />
    </g>
  )
}
