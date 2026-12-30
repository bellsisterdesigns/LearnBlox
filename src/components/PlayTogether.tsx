import { useState } from 'react'
import { useMultiplayer } from '../multiplayer/MultiplayerContext'
import { WORLD_TITLES } from '../multiplayer/types'
import { BlockyAvatar } from './BlockyAvatar'

export function PlayTogether() {
  const mp = useMultiplayer()
  const [joinCode, setJoinCode] = useState('')
  const [copied, setCopied] = useState(false)

  if (!mp.pickerOpen) return null

  async function copyCode() {
    if (!mp.code) return
    try {
      await navigator.clipboard.writeText(mp.code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1200)
    } catch {
      setCopied(false)
    }
  }

  async function shareCode() {
    if (!mp.code) return
    if (navigator.share) {
      try {
        await navigator.share({ title: 'LearnBlox Room', text: `Join my LearnBlox room: ${mp.code}` })
        return
      } catch {
        // Fall through to copy.
      }
    }
    await copyCode()
  }

  return (
    <div className="overlay-scrim" data-testid="play-together">
      <section className="picker-card studs">
        <p className="eyebrow">Zero-login multiplayer</p>
        <h2>Play Together</h2>

        {mp.status === 'live' && mp.code ? (
          <>
            <p className="room-code" data-testid="room-code">
              {mp.code}
            </p>
            <div className="picker-actions">
              <button className="chunk-btn gold" type="button" data-testid="copy-room-code" onClick={() => void copyCode()}>
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
              <button className="chunk-btn play" type="button" data-testid="share-room-code" onClick={() => void shareCode()}>
                Share
              </button>
            </div>
            <div className="teammate-list" data-testid="room-roster">
              {mp.peers.map((peer) => (
                <div key={peer.id} className="teammate-row">
                  <BlockyAvatar avatar={peer.avatar} size={42} title={peer.nickname} />
                  <div>
                    <strong>{peer.nickname}</strong>
                    <small>
                      {peer.isHost ? 'Host · ' : ''}
                      {WORLD_TITLES[peer.worldId]} · {peer.score} coins
                    </small>
                  </div>
                </div>
              ))}
            </div>
            <button className="chunk-btn ghost" type="button" data-testid="leave-room" onClick={mp.leaveRoom}>
              Leave Room
            </button>
          </>
        ) : (
          <>
            {mp.error ? (
              <p className="room-error" data-testid="room-error">
                {mp.error}
              </p>
            ) : null}
            {!navigator.onLine ? (
              <p className="room-error" data-testid="offline-room">
                Connect to Wi-Fi to use Room Codes
              </p>
            ) : null}
            <button
              className="chunk-btn play huge"
              type="button"
              data-testid="host-room"
              disabled={mp.status === 'connecting'}
              onClick={() => void mp.hostRoom()}
            >
              {mp.status === 'connecting' && mp.role === 'host' ? 'Opening Room…' : 'Host Room'}
            </button>
            <form
              className="join-form"
              onSubmit={(event) => {
                event.preventDefault()
                void mp.joinRoom(joinCode)
              }}
            >
              <input
                data-testid="join-code-input"
                value={joinCode}
                maxLength={4}
                placeholder="K7M4"
                autoCapitalize="characters"
                onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              />
              <button className="chunk-btn gold" type="submit" data-testid="join-room" disabled={mp.status === 'connecting'}>
                Join Room
              </button>
            </form>
          </>
        )}

        <button className="chunk-btn ghost" type="button" data-testid="close-play-together" onClick={mp.closePicker}>
          Close
        </button>
      </section>
    </div>
  )
}
