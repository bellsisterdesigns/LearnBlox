import { useState } from 'react'
import { OUTFIT_COLORS } from '../shopCatalog'
import { useAppState } from '../state/AppState'
import { BlockyAvatar } from './BlockyAvatar'

const STARTER_OUTFITS = ['classic-blue', 'electric-green', 'magma-red', 'gold-shirt', 'night-purple', 'slime-lime']

export function ProfileSwitcher() {
  const {
    profiles,
    activeProfileId,
    pickerOpen,
    closePicker,
    switchProfile,
    addProfile,
    playSfx,
  } = useAppState()
  const [adding, setAdding] = useState(false)
  const [nickname, setNickname] = useState('')
  const [outfit, setOutfit] = useState(STARTER_OUTFITS[0])

  if (!pickerOpen) return null

  return (
    <div className="overlay-scrim" data-testid="profile-picker">
      <section className="picker-card studs">
        <p className="eyebrow">LearnBlox Players</p>
        <h2>Who's Playing?</h2>
        <div className="profile-grid">
          {profiles.map((profile) => (
            <button
              key={profile.id}
              className={`profile-tile ${profile.id === activeProfileId ? 'on' : ''}`}
              type="button"
              data-testid={`profile-${profile.id}`}
              onClick={() => {
                playSfx('click')
                switchProfile(profile.id)
                closePicker()
              }}
            >
              <BlockyAvatar
                avatar={{ hat: 'cap', gloves: 'classic', outfit: profile.outfit, effect: 'classic-pow', pet: 'companion' }}
                size={72}
                title={`${profile.nickname}'s avatar`}
              />
              <strong>{profile.nickname}</strong>
            </button>
          ))}
          <button
            className="profile-tile add"
            type="button"
            data-testid="add-player"
            onClick={() => {
              playSfx('click')
              setAdding(true)
            }}
          >
            <span className="add-plus">+</span>
            <strong>Add Player</strong>
          </button>
        </div>

        {adding ? (
          <form
            className="add-player-form"
            onSubmit={(event) => {
              event.preventDefault()
              addProfile(nickname, outfit)
              setAdding(false)
              setNickname('')
              closePicker()
            }}
          >
            <label>
              Nickname
              <input
                data-testid="new-player-name"
                value={nickname}
                maxLength={16}
                onChange={(event) => setNickname(event.target.value)}
                placeholder="Nephew"
              />
            </label>
            <div className="outfit-picks">
              {STARTER_OUTFITS.map((id) => (
                <button
                  key={id}
                  className={`outfit-dot ${outfit === id ? 'on' : ''}`}
                  type="button"
                  aria-label={id}
                  data-testid={`starter-${id}`}
                  style={{ background: OUTFIT_COLORS[id] }}
                  onClick={() => setOutfit(id)}
                />
              ))}
            </div>
            <button className="chunk-btn play" type="submit" data-testid="create-player">
              Create Player
            </button>
          </form>
        ) : (
          <button
            className="chunk-btn play"
            type="button"
            data-testid="profile-continue"
            onClick={() => {
              playSfx('click')
              closePicker()
            }}
          >
            Play as {profiles.find((profile) => profile.id === activeProfileId)?.nickname ?? 'BloxKid'}
          </button>
        )}
      </section>
    </div>
  )
}
