import { unlockAudio } from '../audio'
import { useMultiplayer } from '../multiplayer/MultiplayerContext'
import { useAppState } from '../state/AppState'
import { BlockyAvatar } from './BlockyAvatar'
import { LearnBloxEmblem } from './LearnBloxEmblem'

export function TopBar() {
  const { nickname, coins, avatar, soundEnabled, toggleSound, playSfx, openPicker } = useAppState()
  const mp = useMultiplayer()

  return (
    <header className="top-bar studs">
      <div className="logo-lockup" aria-label="LearnBlox">
        <LearnBloxEmblem size={36} />
        <span className="logo-text">LearnBlox</span>
      </div>

      <button
        className="player-chip"
        type="button"
        data-testid="player-profile-pill"
        onClick={() => {
          playSfx('click')
          openPicker()
        }}
        aria-label="Switch player profile"
      >
        <BlockyAvatar avatar={avatar} size={42} title={`${nickname}'s avatar`} />
        <span className="nick-label">{nickname}</span>
      </button>

      <button
        className="together-btn"
        type="button"
        data-testid="play-together-btn"
        onClick={() => {
          playSfx('click')
          mp.openPicker()
        }}
      >
        {mp.status === 'live' && mp.code ? mp.code : 'Together'}
      </button>

      <div className="coin-pill" data-testid="bloxcoins" aria-label={`${coins} BloxCoins`}>
        <span className="coin-icon" aria-hidden="true">
          B
        </span>
        <strong>{coins}</strong>
      </div>

      <button
        className="icon-btn"
        type="button"
        aria-label={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
        onClick={() => {
          unlockAudio()
          toggleSound()
        }}
      >
        {soundEnabled ? '🔊' : '🔇'}
      </button>
    </header>
  )
}
