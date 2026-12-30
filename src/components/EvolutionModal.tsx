import { useAppState } from '../state/AppState'
import { PetCompanion } from './PetCompanion'

export function EvolutionModal() {
  const { evolutionEvent, clearEvolutionEvent, playSfx } = useAppState()
  if (!evolutionEvent) return null

  return (
    <div className="overlay evo-overlay" data-testid="pet-evolved">
      <div className="overlay-card studs">
        <h2>PET EVOLVED!</h2>
        <PetCompanion stage={evolutionEvent.stage} size={110} />
        <p>
          Your buddy became <strong>{evolutionEvent.name}</strong>!
        </p>
        <p className="bonus-line">+{evolutionEvent.bonus} BloxCoins</p>
        <button
          className="chunk-btn play huge"
          type="button"
          onClick={() => {
            playSfx('evolve')
            clearEvolutionEvent()
          }}
        >
          Awesome!
        </button>
      </div>
    </div>
  )
}
