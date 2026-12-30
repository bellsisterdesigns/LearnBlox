import { BlockyAvatar } from '../../components/BlockyAvatar'
import { PetCompanion } from '../../components/PetCompanion'
import { SecretCoins } from '../../components/SecretCoins'
import { BlockySpectator, ColosseumBackdrop } from '../../components/WorldScenes'
import type { AvatarLoadout } from '../../types'
import type { EnemyDef } from './enemies'

export type HeroPose = 'idle' | 'punch' | 'hurt'
export type EnemyPose = 'idle' | 'hit' | 'ko'

interface BattleArenaProps {
  avatar: AvatarLoadout
  enemy: EnemyDef
  enemyHp: number
  wave: number
  hearts: number
  combo: number
  heroPose: HeroPose
  enemyPose: EnemyPose
  impact: string | null
  damage: number | null
  coinsFly: number | null
  shaking: boolean
  effect: string
  petStage: number
  petSleeping: boolean
  petCheer: boolean
  secrets: string[]
  onSecret: (id: string) => void
  powerBadges: string[]
  powerBanner: string | null
}

export function BattleArena({
  avatar,
  enemy,
  enemyHp,
  wave,
  hearts,
  combo,
  heroPose,
  enemyPose,
  impact,
  damage,
  coinsFly,
  shaking,
  effect,
  petStage,
  petSleeping,
  petCheer,
  secrets,
  onSecret,
  powerBadges,
  powerBanner,
}: BattleArenaProps) {
  const hpPct = Math.max(0, Math.round((enemyHp / enemy.maxHp) * 100))

  return (
    <section className={`battle-arena ${shaking ? 'shake' : ''}`} data-testid="battle-arena">
      <ColosseumBackdrop impact={heroPose === 'punch'} />
      <div className="spectator-row" aria-hidden="true">
        <BlockySpectator color="#e53935" />
        <BlockySpectator color="#1e88e5" />
        <BlockySpectator color="#ffca28" />
        <BlockySpectator color="#00c853" />
      </div>
      <div className="arena-hud">
        <div className="wave-chip" data-testid="wave-indicator">
          Wave {wave}
        </div>
        <div className="hearts" aria-label={`${hearts} hearts`} data-testid="player-hearts">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className={i < hearts ? 'heart on' : 'heart'}>
              ♥
            </span>
          ))}
        </div>
        <div className="combo-meter" aria-label={`Combo ${combo} of 3`} data-testid="combo-meter">
          {[1, 2, 3].map((pip) => (
            <span key={pip} className={combo >= pip ? 'pip on' : 'pip'} />
          ))}
          <em>{combo >= 3 ? 'SUPER PUNCH' : 'Combo'}</em>
        </div>
      </div>

      <div className="enemy-plate">
        <strong>{enemy.name}</strong>
        <div className="hp-bar" data-testid="enemy-hp" data-hp={enemyHp} data-max={enemy.maxHp}>
          <span style={{ width: `${hpPct}%`, background: enemy.accent }} />
        </div>
        <small>
          {enemyHp}/{enemy.maxHp} HP
        </small>
      </div>

      {powerBanner ? (
        <div className="power-banner" data-testid="powerup-banner">
          {powerBanner}
        </div>
      ) : null}
      {powerBadges.length ? (
        <div className="power-badges" data-testid="powerup-badges">
          {powerBadges.map((badge) => (
            <span key={badge}>{badge}</span>
          ))}
        </div>
      ) : null}

      <div className="arena-stage">
        <SecretCoins world="math" collected={secrets} onCollect={onSecret} />
        <div className={`hero-slot pose-${heroPose}`} data-testid="battle-hero">
          <BlockyAvatar avatar={avatar} size={118} pose={heroPose === 'punch' ? 'punch' : heroPose === 'hurt' ? 'hurt' : 'idle'} />
        </div>
        {!petSleeping ? (
          <div className="pet-slot" data-testid="arena-pet">
            <PetCompanion stage={petStage} size={62} cheer={petCheer} />
          </div>
        ) : null}
        <div className={`enemy-slot pose-${enemyPose}`} data-testid="battle-enemy" data-kind={enemy.kind}>
          <EnemySprite kind={enemy.kind} />
        </div>
        {impact ? (
          <div className={`impact-burst effect-${effect}`} data-testid="impact-burst">
            {impact}
          </div>
        ) : null}
        {damage !== null ? (
          <div className="float-damage" data-testid="float-damage">
            -{damage}
          </div>
        ) : null}
        {coinsFly !== null ? <div className="float-coins">+{coinsFly}</div> : null}
      </div>
    </section>
  )
}

function EnemySprite({ kind }: { kind: EnemyDef['kind'] }) {
  switch (kind) {
    case 'goblin':
      return (
        <svg viewBox="0 0 90 110" className="enemy-svg" aria-label="Goblin Noob">
          <ellipse cx="45" cy="104" rx="20" ry="4" fill="rgba(0,0,0,0.18)" />
          <rect x="28" y="78" width="12" height="20" fill="#5d4037" />
          <rect x="50" y="78" width="12" height="20" fill="#5d4037" />
          <rect x="24" y="50" width="42" height="30" rx="3" fill="#8d6e63" />
          <rect x="22" y="18" width="46" height="34" rx="4" fill="#a1887f" />
          <polygon points="22,22 10,8 30,20" fill="#6d4c41" />
          <polygon points="68,22 80,8 60,20" fill="#6d4c41" />
          <rect x="32" y="30" width="8" height="8" fill="#fff59d" />
          <rect x="50" y="30" width="8" height="8" fill="#fff59d" />
          <rect x="36" y="44" width="18" height="4" fill="#3e2723" />
        </svg>
      )
    case 'skeleton':
      return (
        <svg viewBox="0 0 90 110" className="enemy-svg" aria-label="Brick Skeleton">
          <ellipse cx="45" cy="104" rx="20" ry="4" fill="rgba(0,0,0,0.18)" />
          <rect x="30" y="78" width="10" height="20" fill="#cfd8dc" />
          <rect x="50" y="78" width="10" height="20" fill="#cfd8dc" />
          <rect x="26" y="50" width="38" height="30" rx="2" fill="#eceff1" stroke="#90a4ae" />
          <rect x="32" y="56" width="26" height="4" fill="#90a4ae" />
          <rect x="32" y="64" width="26" height="4" fill="#90a4ae" />
          <rect x="24" y="16" width="42" height="34" rx="3" fill="#f5f5f5" stroke="#90a4ae" />
          <rect x="32" y="28" width="8" height="10" fill="#263238" />
          <rect x="50" y="28" width="8" height="10" fill="#263238" />
          <rect x="36" y="42" width="18" height="4" fill="#263238" />
        </svg>
      )
    case 'golem':
      return (
        <svg viewBox="0 0 90 110" className="enemy-svg" aria-label="Magma Golem">
          <ellipse cx="45" cy="104" rx="22" ry="4" fill="rgba(0,0,0,0.18)" />
          <rect x="24" y="76" width="16" height="22" fill="#bf360c" />
          <rect x="50" y="76" width="16" height="22" fill="#bf360c" />
          <rect x="18" y="44" width="54" height="36" rx="3" fill="#ff7043" />
          <rect x="16" y="12" width="58" height="36" rx="4" fill="#ff8a65" />
          <rect x="28" y="26" width="10" height="8" fill="#ffe082" />
          <rect x="52" y="26" width="10" height="8" fill="#ffe082" />
          <rect x="34" y="40" width="22" height="5" fill="#bf360c" />
          <rect x="40" y="54" width="10" height="16" fill="#ffcc80" />
        </svg>
      )
    case 'boss':
      return (
        <svg viewBox="0 0 110 120" className="enemy-svg boss" aria-label="Boss Mech">
          <ellipse cx="55" cy="114" rx="28" ry="4" fill="rgba(0,0,0,0.2)" />
          <rect x="28" y="86" width="18" height="22" fill="#3949ab" />
          <rect x="64" y="86" width="18" height="22" fill="#3949ab" />
          <rect x="18" y="48" width="74" height="42" rx="4" fill="#5c6bc0" />
          <rect x="22" y="12" width="66" height="40" rx="4" fill="#7986cb" />
          <rect x="34" y="26" width="14" height="10" fill="#ffeb3b" />
          <rect x="62" y="26" width="14" height="10" fill="#ffeb3b" />
          <rect x="40" y="42" width="30" height="6" fill="#1a237e" />
          <rect x="8" y="56" width="14" height="22" fill="#303f9f" />
          <rect x="88" y="56" width="14" height="22" fill="#303f9f" />
          <rect x="48" y="4" width="14" height="10" fill="#ff5252" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 90 110" className="enemy-svg" aria-label="Slime Block">
          <rect x="24" y="100" width="42" height="5" fill="rgba(0,0,0,0.16)" />
          <rect x="22" y="22" width="14" height="12" fill="#81c784" />
          <rect x="38" y="16" width="14" height="12" fill="#81c784" />
          <rect x="54" y="22" width="14" height="12" fill="#81c784" />
          <rect x="18" y="34" width="54" height="58" fill="#66bb6a" stroke="#2e7d32" strokeWidth="2" />
          <rect x="30" y="52" width="10" height="12" fill="#1b5e20" />
          <rect x="50" y="52" width="10" height="12" fill="#1b5e20" />
          <rect x="34" y="74" width="22" height="6" fill="#2e7d32" />
        </svg>
      )
  }
}
