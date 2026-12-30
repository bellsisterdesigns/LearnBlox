import { useAppState } from '../state/AppState'
import { PetCompanion } from './PetCompanion'

export function PetHome({ compact = false }: { compact?: boolean }) {
  const { pet, petSleeping, setPetSleeping, playSfx } = useAppState()

  return (
    <section className={`pet-home studs ${compact ? 'compact' : ''}`} data-testid="pet-home">
      <div className={`pet-house ${petSleeping ? 'asleep' : ''}`}>
        <PetCompanion stage={pet.stage} size={compact ? 64 : 88} title={pet.name} />
        {petSleeping ? (
          <div className="zzz" aria-hidden="true">
            <span>Z</span>
            <span>z</span>
            <span>z</span>
          </div>
        ) : null}
      </div>
      <div>
        <p className="eyebrow">Pet Home</p>
        <h2>{pet.name}</h2>
        <p>
          Stage {pet.stage}/5 · {pet.lifetimeCoins} lifetime BloxCoins
        </p>
        <div className="evo-bar" data-testid="pet-progress">
          <span style={{ width: `${Math.round(pet.progress * 100)}%` }} />
        </div>
        <small>{pet.nextName ? `Next: ${pet.nextName}` : 'Max evolution reached!'}</small>
        <div className="pet-home-actions">
          {petSleeping ? (
            <button
              className="chunk-btn play"
              type="button"
              data-testid="wake-pet"
              onClick={() => {
                playSfx('click')
                setPetSleeping(false)
              }}
            >
              Wake Up & Bring Along
            </button>
          ) : (
            <button
              className="chunk-btn gold"
              type="button"
              data-testid="sleep-pet"
              onClick={() => {
                playSfx('click')
                setPetSleeping(true)
              }}
            >
              Send to Sleep
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
