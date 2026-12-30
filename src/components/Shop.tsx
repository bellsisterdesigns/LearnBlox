import { useEffect, useMemo, useState } from 'react'
import { renderShopThumb, shopThumbKey } from '../engine3d/shopPreview'
import { PET_STAGES } from '../progress'
import { itemsIn } from '../shopCatalog'
import { useAppState } from '../state/AppState'
import type { AvatarLoadout, ShopCategory, ShopItem } from '../types'
import { PetHome } from './PetHome'
import { ShopStage } from './ShopStage'

const TABS: { id: ShopCategory | 'pets'; label: string }[] = [
  { id: 'hats', label: 'Hats' },
  { id: 'gloves', label: 'Gloves' },
  { id: 'outfits', label: 'Outfits' },
  { id: 'effects', label: 'Effects' },
  { id: 'emotes', label: 'Emotes' },
  { id: 'pets', label: 'Pets' },
]

function previewLoadout(base: AvatarLoadout, category: ShopCategory | 'pets', id: string): AvatarLoadout {
  if (category === 'hats') return { ...base, hat: id }
  if (category === 'gloves') return { ...base, gloves: id }
  if (category === 'outfits') return { ...base, outfit: id }
  if (category === 'effects') return { ...base, effect: id }
  return base
}

export function Shop() {
  const { avatar, coins, unlocked, buyOrEquip, playSfx, pet } = useAppState()
  const [tab, setTab] = useState<ShopCategory | 'pets'>('hats')
  const [notice, setNotice] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [previewEmote, setPreviewEmote] = useState<string | null>(null)
  const [previewPet, setPreviewPet] = useState(pet.stage)
  const [thumbs, setThumbs] = useState<Record<string, string>>({})

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const stageAvatar = useMemo(
    () => (previewId && tab !== 'emotes' && tab !== 'pets' ? previewLoadout(avatar, tab, previewId) : avatar),
    [avatar, previewId, tab],
  )
  const previewing = Boolean(
    (previewId && tab !== 'pets' && previewId !== (tab === 'hats' ? avatar.hat : tab === 'gloves' ? avatar.gloves : tab === 'outfits' ? avatar.outfit : tab === 'effects' ? avatar.effect : previewEmote)) ||
      previewEmote ||
      previewPet !== pet.stage,
  )

  useEffect(() => {
    const next: Record<string, string> = {}
    if (tab === 'pets') {
      for (const stage of PET_STAGES) {
        const key = shopThumbKey(['pet', stage.stage])
        next[stage.name] = renderShopThumb({ key, avatar, petStage: stage.stage, showPetOnly: true, accent: '#ffd54f' })
      }
    } else {
      for (const item of itemsIn(tab)) {
        const loadout = previewLoadout(avatar, tab, item.id)
        const key = shopThumbKey([tab, item.id, loadout.hat, loadout.gloves, loadout.outfit, tab === 'emotes' ? item.id : ''])
        next[item.id] = renderShopThumb({
          key,
          avatar: loadout,
          emoteId: tab === 'emotes' ? item.id : undefined,
          accent: item.color ?? '#4fc3f7',
        })
      }
    }
    setThumbs(next)
  }, [tab, avatar])

  function tryItem(item: ShopItem) {
    playSfx('click')
    setPreviewId(item.id)
    setPreviewEmote(item.category === 'emotes' ? item.id : null)
  }

  return (
    <main className="shop" data-testid="bloxshop">
      <div className="shop-layout">
        <ShopStage avatar={stageAvatar} petStage={previewPet} emoteId={previewEmote} previewing={previewing} />
        <div className="shop-catalog">
        <section className="shop-preview studs">
          <div>
            <p className="eyebrow">BloxShop</p>
            <h1>Dress your brawler</h1>
            <p>Tap any card to try it on the live 3D avatar, then buy or equip.</p>
          </div>
        </section>

      <div className="chip-row shop-tabs">
        {TABS.map((item) => (
          <button
            key={item.id}
            className={`toggle-chip ${tab === item.id ? 'on' : ''}`}
            type="button"
            data-testid={`shop-tab-${item.id}`}
            onClick={() => {
              playSfx('click')
              setTab(item.id)
              setPreviewId(null)
              setPreviewEmote(null)
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice ? <p className="shop-notice">{notice}</p> : null}

      {tab === 'pets' ? (
        <div className="shop-grid">
          {PET_STAGES.map((stage) => (
            <article
              key={stage.stage}
              className={`shop-item ${previewPet === stage.stage ? 'equipped' : ''}`}
              data-testid={`shop-item-pet-${stage.stage}`}
              onClick={() => {
                playSfx('click')
                setPreviewPet(stage.stage)
              }}
            >
              <img className="shop-thumb" src={thumbs[stage.name]} alt={`${stage.name} preview`} />
              <h3>{stage.name}</h3>
              <p>{stage.stage <= pet.stage ? 'Unlocked evolution' : `Evolves at ${stage.minCoins} lifetime coins`}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="shop-grid">
          {itemsIn(tab).map((item) => {
            const owned = unlocked[tab].includes(item.id)
            const equipped =
              (tab === 'hats' && avatar.hat === item.id) ||
              (tab === 'gloves' && avatar.gloves === item.id) ||
              (tab === 'outfits' && avatar.outfit === item.id) ||
              (tab === 'effects' && avatar.effect === item.id) ||
              (tab === 'emotes' && owned)
            return (
              <article
                key={item.id}
                className={`shop-item ${equipped ? 'equipped' : ''} ${previewId === item.id ? 'previewing' : ''}`}
                data-testid={`shop-item-${item.id}`}
                onClick={() => tryItem(item)}
              >
                <img className="shop-thumb" src={thumbs[item.id]} alt={`${item.name} preview`} />
                <h3>{item.name}</h3>
                <p>{item.blurb}</p>
                <button
                  className={`chunk-btn ${owned ? 'play' : 'gold'}`}
                  type="button"
                  data-testid={`shop-buy-${item.id}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    playSfx('click')
                    tryItem(item)
                    const result = buyOrEquip(tab, item.id)
                    if (result === 'broke') {
                      setNotice(`Need ${item.price} BloxCoins for ${item.name}.`)
                      playSfx('wrong')
                    } else if (result === 'bought') {
                      setNotice(`Unlocked and equipped ${item.name}!`)
                      playSfx('buy')
                    } else {
                      setNotice(`Equipped ${item.name}!`)
                      playSfx('click')
                    }
                  }}
                >
                  {tab === 'emotes' ? (owned ? 'Unlocked' : `${item.price} B`) : equipped ? 'Equipped' : owned ? 'Equip' : `${item.price} B`}
                </button>
                {!owned && coins < item.price ? <small>Keep punching to earn more!</small> : null}
              </article>
            )
          })}
        </div>
      )}
        </div>
      </div>
      <PetHome compact />
    </main>
  )
}
