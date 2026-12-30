import { useEffect, useMemo, useState } from 'react'
import { renderShopThumb, shopThumbKey } from '../engine3d/shopPreview'
import { PET_STAGES } from '../progress'
import { itemsIn, vaultItems } from '../shopCatalog'
import { useAppState } from '../state/AppState'
import type { AvatarLoadout, ShopCategory, ShopItem } from '../types'
import { PetHome } from './PetHome'
import { ShopStage } from './ShopStage'

type ShopTab = ShopCategory | 'pets' | 'vault'

const TABS: { id: ShopTab; label: string }[] = [
  { id: 'hats', label: 'Hats' },
  { id: 'gloves', label: 'Gloves' },
  { id: 'outfits', label: 'Outfits' },
  { id: 'effects', label: 'Effects' },
  { id: 'emotes', label: 'Emotes' },
  { id: 'pets', label: 'Pets' },
  { id: 'vault', label: 'Exclusive' },
]

function previewLoadout(base: AvatarLoadout, category: ShopCategory | 'pets', id: string): AvatarLoadout {
  if (category === 'hats') return { ...base, hat: id }
  if (category === 'gloves') return { ...base, gloves: id }
  if (category === 'outfits') return { ...base, outfit: id }
  if (category === 'effects') return { ...base, effect: id }
  if (category === 'pets') return { ...base, pet: id }
  return base
}

function equippedId(avatar: AvatarLoadout, category: ShopCategory, emote: string | null) {
  if (category === 'hats') return avatar.hat
  if (category === 'gloves') return avatar.gloves
  if (category === 'outfits') return avatar.outfit
  if (category === 'effects') return avatar.effect
  if (category === 'pets') return avatar.pet
  return emote
}

export function Shop() {
  const { avatar, coins, unlocked, buyOrEquip, playSfx, pet } = useAppState()
  const [tab, setTab] = useState<ShopTab>('hats')
  const [notice, setNotice] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [previewCategory, setPreviewCategory] = useState<ShopCategory | 'pets' | null>(null)
  const [previewEmote, setPreviewEmote] = useState<string | null>(null)
  const [previewPet, setPreviewPet] = useState(pet.stage)
  const [thumbs, setThumbs] = useState<Record<string, string>>({})

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const stageAvatar = useMemo(() => {
    if (previewId && previewCategory && previewCategory !== 'pets') return previewLoadout(avatar, previewCategory, previewId)
    if (previewId && previewCategory === 'pets') return previewLoadout(avatar, 'pets', previewId)
    return avatar
  }, [avatar, previewCategory, previewId])

  const previewing = Boolean(
    (previewId && previewCategory && previewId !== equippedId(avatar, previewCategory === 'pets' ? 'pets' : previewCategory, previewEmote)) ||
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
    } else if (tab === 'vault') {
      for (const item of vaultItems()) {
        const loadout = previewLoadout(avatar, item.category, item.id)
        const key = shopThumbKey(['vault', item.id, loadout.hat, loadout.outfit, loadout.effect, loadout.pet])
        next[item.id] = renderShopThumb({
          key,
          avatar: loadout,
          petStage: pet.stage,
          petCosmetic: item.category === 'pets' ? item.id : loadout.pet,
          showPetOnly: item.category === 'pets',
          accent: item.rarity === 'mythic' ? '#ea80fc' : '#ffd54f',
        })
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
  }, [tab, avatar, pet.stage])

  function tryItem(item: ShopItem) {
    playSfx('click')
    setPreviewId(item.id)
    setPreviewCategory(item.category)
    setPreviewEmote(item.category === 'emotes' ? item.id : null)
  }

  function buyItem(item: ShopItem) {
    playSfx('click')
    tryItem(item)
    const result = buyOrEquip(item.category, item.id)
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
  }

  const catalog = tab === 'vault' ? vaultItems() : tab === 'pets' ? [] : itemsIn(tab)

  return (
    <main className="shop" data-testid="bloxshop">
      <div className="shop-layout">
        <ShopStage avatar={stageAvatar} petStage={previewPet} emoteId={previewEmote} previewing={previewing} />
        <div className="shop-catalog">
          <section className={`shop-preview studs ${tab === 'vault' ? 'vault-preview' : ''}`}>
            <div>
              <p className="eyebrow">{tab === 'vault' ? 'Exclusive Vault' : 'BloxShop'}</p>
              <h1>{tab === 'vault' ? 'Legendary vault drip' : 'Dress your brawler'}</h1>
              <p>
                {tab === 'vault'
                  ? 'Mythic gear costs a real grind. Win math battles and boss chambers to unlock it.'
                  : 'Tap any card to try it on the live 3D avatar, then buy or equip.'}
              </p>
            </div>
          </section>

          <div className="chip-row shop-tabs">
            {TABS.map((item) => (
              <button
                key={item.id}
                className={`toggle-chip ${tab === item.id ? 'on' : ''} ${item.id === 'vault' ? 'vault-chip' : ''}`}
                type="button"
                data-testid={`shop-tab-${item.id}`}
                onClick={() => {
                  playSfx('click')
                  setTab(item.id)
                  setPreviewId(null)
                  setPreviewCategory(null)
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
                    setPreviewId('companion')
                    setPreviewCategory('pets')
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
              {catalog.map((item) => {
                const owned = unlocked[item.category].includes(item.id)
                const equipped =
                  (item.category === 'hats' && avatar.hat === item.id) ||
                  (item.category === 'gloves' && avatar.gloves === item.id) ||
                  (item.category === 'outfits' && avatar.outfit === item.id) ||
                  (item.category === 'effects' && avatar.effect === item.id) ||
                  (item.category === 'pets' && avatar.pet === item.id) ||
                  (item.category === 'emotes' && owned)
                return (
                  <article
                    key={item.id}
                    className={`shop-item ${equipped ? 'equipped' : ''} ${previewId === item.id ? 'previewing' : ''} ${item.vault ? 'vault-item' : ''}`}
                    data-testid={`shop-item-${item.id}`}
                    onClick={() => tryItem(item)}
                  >
                    {item.rarity ? <span className={`rarity-badge ${item.rarity}`}>{item.rarity.toUpperCase()}</span> : null}
                    <img className="shop-thumb" src={thumbs[item.id]} alt={`${item.name} preview`} />
                    <h3>{item.name}</h3>
                    <p>{item.blurb}</p>
                    <button
                      className={`chunk-btn ${owned ? 'play' : 'gold'}`}
                      type="button"
                      data-testid={`shop-buy-${item.id}`}
                      onClick={(event) => {
                        event.stopPropagation()
                        buyItem(item)
                      }}
                    >
                      {item.category === 'emotes' ? (owned ? 'Unlocked' : `${item.price} B`) : equipped ? 'Equipped' : owned ? 'Equip' : `${item.price} B`}
                    </button>
                    {!owned && coins < item.price ? <small>Win math battles to earn more!</small> : null}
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
