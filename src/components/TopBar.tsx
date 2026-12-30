import { useState } from 'react'
import { unlockAudio } from '../audio'
import { useAppState } from '../state/AppState'
import { BlockyAvatar } from './BlockyAvatar'
import { LearnBloxEmblem } from './LearnBloxEmblem'

export function TopBar() {
  const { nickname, setNickname, coins, avatar, soundEnabled, toggleSound, playSfx } = useAppState()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(nickname)

  function startEdit() {
    setDraft(nickname)
    setEditing(true)
    playSfx('click')
  }

  function commit() {
    setNickname(draft)
    setEditing(false)
  }

  return (
    <header className="top-bar studs">
      <div className="logo-lockup" aria-label="LearnBlox">
        <LearnBloxEmblem size={36} />
        <span className="logo-text">LearnBlox</span>
      </div>

      <button className="player-chip" type="button" onClick={startEdit} aria-label="Edit nickname">
        <BlockyAvatar avatar={avatar} size={42} title={`${nickname}'s avatar`} />
        {editing ? (
          <input
            className="nick-input"
            value={draft}
            maxLength={16}
            autoFocus
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commit()
            }}
          />
        ) : (
          <span className="nick-label">{nickname}</span>
        )}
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
