import { OUTFIT_COLORS } from '../shopCatalog'
import type { AvatarLoadout } from '../types'

interface BlockyAvatarProps {
  avatar: AvatarLoadout
  size?: number
  pose?: 'idle' | 'punch' | 'hurt'
  title?: string
}

const GLOVE_COLORS: Record<string, string> = {
  classic: '#ffcc80',
  'power-gloves': '#e53935',
  'golden-gauntlets': '#ffd54f',
  'lightning-fists': '#29b6f6',
  'dragon-claws': '#8e24aa',
}

function coversHair(hat: string) {
  return hat === 'knight-helm' || hat === 'dino-hood' || hat === 'astro-helmet'
}

export function BlockyAvatar({ avatar, size = 72, pose = 'idle', title = 'Blocky hero' }: BlockyAvatarProps) {
  const shirt = OUTFIT_COLORS[avatar.outfit] ?? '#1e88e5'
  const glove = GLOVE_COLORS[avatar.gloves] ?? '#ffcc80'
  const punch = pose === 'punch'
  const hurt = pose === 'hurt'
  const hair = !coversHair(avatar.hat)
  const tuckedHair = hair && Boolean(avatar.hat) && avatar.hat !== 'none'

  return (
    <svg
      className={`blocky-avatar pose-${pose}`}
      width={size}
      height={size}
      viewBox="0 0 80 96"
      role="img"
      aria-label={title}
      data-hat={avatar.hat}
      data-gloves={avatar.gloves}
      data-outfit={avatar.outfit}
      data-effect={avatar.effect}
    >
      <ellipse cx="40" cy="92" rx="18" ry="3.5" fill="rgba(0,0,0,0.18)" />
      <rect x="27" y="68" width="10" height="16" rx="1.5" fill="#1a237e" />
      <rect x="43" y="68" width="10" height="16" rx="1.5" fill="#1a237e" />
      <rect x="28" y="76" width="8" height="5" rx="1" fill="#283593" />
      <rect x="44" y="76" width="8" height="5" rx="1" fill="#283593" />
      <rect x="26" y="82" width="12" height="6" rx="1.5" fill={shirt} />
      <rect x="42" y="82" width="12" height="6" rx="1.5" fill={shirt} />
      <rect x="26" y="87" width="12" height="3" rx="1" fill="#f5f5f5" />
      <rect x="42" y="87" width="12" height="3" rx="1" fill="#f5f5f5" />
      <rect x="26" y="46" width="28" height="24" rx="3" fill="#1b2430" stroke="#0d1b2a" strokeWidth="1.4" />
      <rect x="26" y="46" width="8" height="24" fill={shirt} />
      <rect x="46" y="46" width="8" height="24" fill={shirt} />
      <rect x="35" y="48" width="10" height="20" fill="#263445" />
      <rect x="38.5" y="46" width="3" height="24" fill="#80deea" />
      <rect x="36" y="54" width="8" height="10" rx="1" fill={shirt} />
      <polygon points="40,55 37.5,61 40,60 38.8,66 43.5,58 40.4,59" fill="#fff176" />
      <rect x="15" y="48" width="10" height="18" rx="2" fill={shirt} />
      <rect x="15" y="62" width="10" height="3" fill="#eceff1" />
      <rect x="14" y="64" width="12" height="10" rx="2" fill={glove} stroke="#5d4037" strokeWidth="1" />
      {punch ? (
        <>
          <rect x="54" y="50" width="16" height="12" rx="2" fill={shirt} />
          <rect x="66" y="47" width="12" height="16" rx="2" fill={glove} stroke="#5d4037" strokeWidth="1" />
        </>
      ) : (
        <>
          <rect x="55" y="48" width="10" height="18" rx="2" fill={shirt} />
          <rect x="55" y="62" width="10" height="3" fill="#eceff1" />
          <rect x="54" y="64" width="12" height="10" rx="2" fill={glove} stroke="#5d4037" strokeWidth="1" />
        </>
      )}
      <rect x="24" y="16" width="32" height="30" rx="4" fill="#ffe0b2" stroke="#ef6c00" strokeWidth="1.5" />
      {hair ? (
        <g>
          <rect x="21" y="12" width="38" height="10" rx="2" fill="#6d4c41" />
          <rect x="24" y="18" width="10" height="5" fill="#4e342e" />
          {tuckedHair ? null : (
            <>
              <rect x="26" y="6" width="7" height="10" rx="1.5" fill="#6d4c41" />
              <rect x="35" y="3" width="7" height="12" rx="1.5" fill="#8d6e63" />
              <rect x="45" y="5" width="7" height="11" rx="1.5" fill="#6d4c41" />
              <rect x="53" y="8" width="6" height="9" rx="1.5" fill="#4e342e" />
            </>
          )}
        </g>
      ) : null}
      <ellipse cx="33" cy="29" rx="3.4" ry="4" fill={hurt ? '#b71c1c' : '#1a237e'} />
      <ellipse cx="47" cy="29" rx="3.4" ry="4" fill={hurt ? '#b71c1c' : '#1a237e'} />
      <circle cx="34.2" cy="27.6" r="1.1" fill="#fff" />
      <circle cx="48.2" cy="27.6" r="1.1" fill="#fff" />
      {hurt ? (
        <rect x="32" y="38" width="16" height="3" rx="1" fill="#6d4c41" />
      ) : (
        <path d="M31 37 Q40 44 49 37" fill="none" stroke="#ef6c00" strokeWidth="2.4" strokeLinecap="round" />
      )}
      <Hat hat={avatar.hat} />
    </svg>
  )
}

function Hat({ hat }: { hat: string }) {
  switch (hat) {
    case 'gold-crown':
      return (
        <g>
          <rect x="24" y="8" width="32" height="8" fill="#ffd54f" stroke="#f9a825" strokeWidth="1" />
          <polygon points="24,8 30,0 36,8" fill="#ffca28" />
          <polygon points="34,8 40,-2 46,8" fill="#ffc107" />
          <polygon points="44,8 50,0 56,8" fill="#ffca28" />
        </g>
      )
    case 'knight-helm':
      return (
        <g>
          <rect x="20" y="10" width="40" height="18" rx="3" fill="#90a4ae" stroke="#455a64" strokeWidth="1.5" />
          <rect x="28" y="22" width="24" height="6" fill="#37474f" />
          <rect x="37" y="4" width="6" height="8" fill="#cfd8dc" />
        </g>
      )
    case 'dino-hood':
      return (
        <g>
          <rect x="18" y="10" width="44" height="22" rx="8" fill="#66bb6a" stroke="#2e7d32" strokeWidth="1.5" />
          <polygon points="22,12 18,2 30,12" fill="#43a047" />
          <polygon points="50,12 62,2 58,12" fill="#43a047" />
          <rect x="30" y="26" width="6" height="6" fill="#1a237e" />
          <rect x="44" y="26" width="6" height="6" fill="#1a237e" />
        </g>
      )
    case 'astro-helmet':
      return (
        <g>
          <rect x="18" y="8" width="44" height="36" rx="10" fill="rgba(179,229,252,0.55)" stroke="#0277bd" strokeWidth="2" />
          <rect x="24" y="14" width="32" height="18" rx="4" fill="rgba(255,255,255,0.25)" />
        </g>
      )
    case 'wizard-hat':
      return (
        <g>
          <polygon points="40,-2 22,16 58,16" fill="#5e35b1" stroke="#311b92" strokeWidth="1.2" />
          <rect x="18" y="14" width="44" height="6" rx="2" fill="#7e57c2" />
          <circle cx="40" cy="6" r="2.4" fill="#ffd54f" />
        </g>
      )
    default:
      return (
        <g>
          <rect x="20" y="10" width="40" height="8" rx="2" fill="#e53935" />
          <rect x="46" y="13" width="18" height="5" rx="2" fill="#c62828" />
        </g>
      )
  }
}
