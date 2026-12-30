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

export function BlockyAvatar({ avatar, size = 72, pose = 'idle', title = 'Blocky hero' }: BlockyAvatarProps) {
  const shirt = OUTFIT_COLORS[avatar.outfit] ?? '#1e88e5'
  const glove = GLOVE_COLORS[avatar.gloves] ?? '#ffcc80'
  const punch = pose === 'punch'
  const hurt = pose === 'hurt'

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
      {/* legs */}
      <rect x="24" y="70" width="12" height="18" rx="2" fill="#1565c0" />
      <rect x="44" y="70" width="12" height="18" rx="2" fill="#1565c0" />
      <rect x="24" y="84" width="12" height="6" rx="1" fill="#0d47a1" />
      <rect x="44" y="84" width="12" height="6" rx="1" fill="#0d47a1" />
      {/* torso */}
      <rect x="22" y="46" width="36" height="26" rx="3" fill={shirt} stroke="#0d47a1" strokeWidth="1.5" />
      <rect x="26" y="50" width="8" height="8" rx="1" fill="rgba(255,255,255,0.28)" />
      {/* left arm */}
      <rect x="10" y="48" width="12" height="20" rx="2" fill={shirt} />
      <rect x="9" y="64" width="14" height="10" rx="2" fill={glove} stroke="#5d4037" strokeWidth="1" />
      {/* right arm / punch */}
      {punch ? (
        <>
          <rect x="56" y="50" width="20" height="12" rx="2" fill={shirt} />
          <rect x="70" y="47" width="12" height="16" rx="2" fill={glove} stroke="#5d4037" strokeWidth="1" />
        </>
      ) : (
        <>
          <rect x="58" y="48" width="12" height="20" rx="2" fill={shirt} />
          <rect x="57" y="64" width="14" height="10" rx="2" fill={glove} stroke="#5d4037" strokeWidth="1" />
        </>
      )}
      {/* head */}
      <rect x="22" y="16" width="36" height="30" rx="4" fill="#ffe0b2" stroke="#ef6c00" strokeWidth="1.5" />
      <rect x="26" y="12" width="8" height="6" rx="1.5" fill="#ffcc80" />
      <rect x="36" y="12" width="8" height="6" rx="1.5" fill="#ffcc80" />
      <rect x="46" y="12" width="8" height="6" rx="1.5" fill="#ffcc80" />
      <rect x="30" y="26" width="6" height="6" fill={hurt ? '#b71c1c' : '#1a237e'} />
      <rect x="44" y="26" width="6" height="6" fill={hurt ? '#b71c1c' : '#1a237e'} />
      {hurt ? (
        <rect x="32" y="38" width="16" height="3" rx="1" fill="#6d4c41" />
      ) : (
        <rect x="31" y="37" width="18" height="4" rx="1.5" fill="#ef6c00" />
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
          <rect x="24" y="10" width="32" height="8" fill="#ffd54f" stroke="#f9a825" strokeWidth="1" />
          <polygon points="24,10 30,2 36,10" fill="#ffca28" />
          <polygon points="34,10 40,0 46,10" fill="#ffc107" />
          <polygon points="44,10 50,2 56,10" fill="#ffca28" />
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
          <polygon points="40,0 22,18 58,18" fill="#5e35b1" stroke="#311b92" strokeWidth="1.2" />
          <rect x="18" y="16" width="44" height="6" rx="2" fill="#7e57c2" />
          <circle cx="40" cy="8" r="2.4" fill="#ffd54f" />
        </g>
      )
    default:
      return (
        <g>
          <rect x="20" y="12" width="40" height="10" rx="2" fill="#e53935" />
          <rect x="46" y="16" width="18" height="6" rx="2" fill="#c62828" />
        </g>
      )
  }
}
