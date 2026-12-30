import { useState } from 'react'
import { itemsIn } from '../shopCatalog'
import { useAppState } from '../state/AppState'
import type { ShopCategory } from '../types'
import { BlockyAvatar } from './BlockyAvatar'
import { PetHome } from './PetHome'

const TABS: { id: ShopCategory; label: string }[] = [
  { id: 'hats', label: 'Hats' },
  { id: 'gloves', label: 'Gloves' },
  { id: 'outfits', label: 'Outfits' },
  { id: 'effects', label: 'Effects' },
  { id: 'emotes', label: 'Emotes' },
]

export function Shop() {
  const { avatar, coins, unlocked, buyOrEquip, playSfx } = useAppState()
  const [tab, setTab] = useState<ShopCategory>('hats')
  const [notice, setNotice] = useState('')

  return (
    <main className="shop" data-testid="bloxshop">
      <section className="shop-preview studs">
        <BlockyAvatar avatar={avatar} size={120} title="Shop preview avatar" />
        <div>
          <p className="eyebrow">BloxShop</p>
          <h1>Dress your brawler</h1>
          <p>Spend BloxCoins on hats, gloves, outfits, punch effects, and emotes.</p>
        </div>
      </section>
      <PetHome />

      <div className="chip-row shop-tabs">
        {TABS.map((item) => (
          <button
            key={item.id}
            className={`toggle-chip ${tab === item.id ? 'on' : ''}`}
            type="button"
            onClick={() => {
              playSfx('click')
              setTab(item.id)
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice ? <p className="shop-notice">{notice}</p> : null}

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
            <article key={item.id} className={`shop-item ${equipped ? 'equipped' : ''}`} data-testid={`shop-item-${item.id}`}>
              <div className="shop-swatch" style={{ background: item.color ?? '#90caf9' }}>
                {item.category === 'outfits' ? '' : item.name.slice(0, 1)}
              </div>
              <h3>{item.name}</h3>
              <p>{item.blurb}</p>
              <button
                className={`chunk-btn ${owned ? 'play' : 'gold'}`}
                type="button"
                data-testid={`shop-buy-${item.id}`}
                onClick={() => {
                  playSfx('click')
                  const result = buyOrEquip(tab, item.id)
                  if (result === 'broke') {
                    setNotice(`Need ${item.price} BloxCoins for ${item.name}.`)
                    playSfx('wrong')
                  } else if (result === 'bought') {
                    setNotice(`Unlocked ${item.name}!`)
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
    </main>
  )
}
