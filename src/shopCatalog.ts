import type { ShopItem, UnlockedGear } from './types'

export const OUTFIT_COLORS: Record<string, string> = {
  'classic-blue': '#1e88e5',
  'electric-green': '#00c853',
  'gold-shirt': '#ffc107',
  'magma-red': '#e53935',
  'night-purple': '#7e57c2',
  'slime-lime': '#7cb342',
  'golden-champion-armor': '#ffc107',
  'neon-cyber-samurai': '#00e5ff',
  'pulse-samurai-armor': '#7c4dff',
  'ember-champion-plate': '#ff6f00',
  'frost-knight-armor': '#81d4fa',
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'cap', name: 'Default Cap', category: 'hats', price: 0, blurb: 'Everyday hero lid.' },
  { id: 'gold-crown', name: 'Gold Crown', category: 'hats', price: 80, blurb: 'Shine like a math monarch.' },
  { id: 'knight-helm', name: 'Knight Helm', category: 'hats', price: 70, blurb: 'Clank into battle.' },
  { id: 'dino-hood', name: 'Dino Hood', category: 'hats', price: 90, blurb: 'Rawr, but make it algebra.' },
  { id: 'astro-helmet', name: 'Astro Helmet', category: 'hats', price: 110, blurb: 'Ready for space punches.' },
  { id: 'wizard-hat', name: 'Wizard Hat', category: 'hats', price: 100, blurb: 'Cast Correcticus Punchus.' },
  { id: 'classic', name: 'Classic Fists', category: 'gloves', price: 0, blurb: 'Trusty starter knuckles.' },
  { id: 'power-gloves', name: 'Power Gloves', category: 'gloves', price: 60, blurb: 'Chunky red punch power.' },
  { id: 'golden-gauntlets', name: 'Golden Gauntlets', category: 'gloves', price: 120, blurb: 'Heavy, shiny, heroic.' },
  { id: 'lightning-fists', name: 'Lightning Fists', category: 'gloves', price: 140, blurb: 'Crackling combo energy.' },
  { id: 'dragon-claws', name: 'Dragon Claws', category: 'gloves', price: 160, blurb: 'Legendary slash-punches.' },
  { id: 'classic-blue', name: 'Classic Blue', category: 'outfits', price: 0, blurb: 'Hub-hero blue.', color: '#1e88e5' },
  { id: 'electric-green', name: 'Electric Green', category: 'outfits', price: 40, blurb: 'Play-button energy.', color: '#00c853' },
  { id: 'gold-shirt', name: 'Gold Rush', category: 'outfits', price: 50, blurb: 'Coin-colored swagger.', color: '#ffc107' },
  { id: 'magma-red', name: 'Magma Red', category: 'outfits', price: 50, blurb: 'Hot streak shirt.', color: '#e53935' },
  { id: 'night-purple', name: 'Night Purple', category: 'outfits', price: 55, blurb: 'Dungeon-ready drip.', color: '#7e57c2' },
  { id: 'slime-lime', name: 'Slime Lime', category: 'outfits', price: 45, blurb: 'Goo crew colors.', color: '#7cb342' },
  { id: 'classic-pow', name: 'Classic POW', category: 'effects', price: 0, blurb: 'The original comic burst.' },
  { id: 'fire-burst', name: 'Fire Burst', category: 'effects', price: 75, blurb: 'Flaming impact letters.' },
  { id: 'lightning-zap', name: 'Lightning Zap', category: 'effects', price: 95, blurb: 'Zap-crack super hits.' },
  { id: 'rainbow-smash', name: 'Rainbow Smash', category: 'effects', price: 130, blurb: 'Full-spectrum KO sparkle.' },
  { id: 'wave', name: 'Wave', category: 'emotes', price: 0, blurb: 'Friendly hello for the whole server.' },
  { id: 'dance', name: 'Victory Dance', category: 'emotes', price: 0, blurb: 'Celebrate every correct answer.' },
  { id: 'backflip', name: 'Backflip', category: 'emotes', price: 70, blurb: 'Flip back to spawn in style.' },
  { id: 'flex', name: 'Power Flex', category: 'emotes', price: 85, blurb: 'Show off those math muscles.' },
  { id: 'spin', name: 'Robot Spin', category: 'emotes', price: 95, blurb: 'Whirl like a science bot.' },
  { id: 'companion', name: 'Buddy Pet', category: 'pets', price: 0, blurb: 'Your evolving adventure pal.' },
  {
    id: 'shadow-dominus-hood',
    name: 'Shadow Dominus Hood',
    category: 'hats',
    price: 1800,
    blurb: 'A sculpted dark hood with a mythic stare.',
    vault: true,
    rarity: 'legendary',
    week: 0,
  },
  {
    id: 'mythic-galaxy-crown',
    name: 'Mythic Galaxy Crown',
    category: 'hats',
    price: 2500,
    blurb: 'A floating crystal halo for arena legends.',
    vault: true,
    rarity: 'mythic',
    week: 0,
  },
  {
    id: 'golden-champion-armor',
    name: 'Golden Champion Armor',
    category: 'outfits',
    price: 1600,
    blurb: 'Prestige plate earned in boss chambers.',
    color: '#ffc107',
    vault: true,
    rarity: 'legendary',
    week: 0,
  },
  {
    id: 'neon-cyber-samurai',
    name: 'Neon Cyber Samurai',
    category: 'outfits',
    price: 2800,
    blurb: 'Cyan-magenta armor with a glowing sash.',
    color: '#00e5ff',
    vault: true,
    rarity: 'mythic',
    week: 0,
  },
  {
    id: 'obsidian-fire-dragon',
    name: 'Obsidian Fire Dragon',
    category: 'pets',
    price: 2500,
    blurb: 'A black dragon with ember wings and glowing eyes.',
    vault: true,
    rarity: 'mythic',
    week: 0,
  },
  {
    id: 'golden-cyber-wolf',
    name: 'Golden Cyber Wolf',
    category: 'pets',
    price: 4000,
    blurb: 'A gold wolf with neon seams and a visor glare.',
    vault: true,
    rarity: 'mythic',
    week: 0,
  },
  {
    id: 'supernova-aura',
    name: 'Supernova Aura',
    category: 'effects',
    price: 1200,
    blurb: 'A pulsing star-burst around your brawler.',
    vault: true,
    rarity: 'legendary',
    week: 0,
  },
  {
    id: 'golden-lightning-trail',
    name: 'Golden Lightning Trail',
    category: 'effects',
    price: 1800,
    blurb: 'Gold sparks crackle behind every sprint.',
    vault: true,
    rarity: 'mythic',
    week: 0,
  },
  { id: 'neon-visor-helm', name: 'Neon Visor Helm', category: 'hats', price: 1400, blurb: 'A cyan visor helm with magenta edge lights.', vault: true, rarity: 'legendary', week: 1 },
  { id: 'pulse-samurai-armor', name: 'Pulse Samurai Armor', category: 'outfits', price: 2200, blurb: 'Violet plate with a pulsing neon sash.', color: '#7c4dff', vault: true, rarity: 'mythic', week: 1 },
  { id: 'neon-kitsune', name: 'Neon Kitsune', category: 'pets', price: 2800, blurb: 'A cyan fox with twin glowing tails.', vault: true, rarity: 'mythic', week: 1 },
  { id: 'cyan-pulse-aura', name: 'Cyan Pulse Aura', category: 'effects', price: 900, blurb: 'A cool neon ring that pulses underfoot.', vault: true, rarity: 'legendary', week: 1 },
  { id: 'magenta-blade-trail', name: 'Magenta Blade Trail', category: 'effects', price: 1500, blurb: 'Hot pink streaks follow every dash.', vault: true, rarity: 'mythic', week: 1 },
  { id: 'infernal-horn-crown', name: 'Infernal Horn Crown', category: 'hats', price: 1900, blurb: 'Black horns lit with ember cracks.', vault: true, rarity: 'legendary', week: 2 },
  { id: 'ember-champion-plate', name: 'Ember Champion Plate', category: 'outfits', price: 2400, blurb: 'Gold armor with a burning chest core.', color: '#ff6f00', vault: true, rarity: 'mythic', week: 2 },
  { id: 'infernal-drake', name: 'Infernal Drake', category: 'pets', price: 3200, blurb: 'A red drake with coal wings and gold eyes.', vault: true, rarity: 'mythic', week: 2 },
  { id: 'magma-nova-aura', name: 'Magma Nova Aura', category: 'effects', price: 1100, blurb: 'A lava ring that flares on every punch.', vault: true, rarity: 'legendary', week: 2 },
  { id: 'gold-ember-trail', name: 'Gold Ember Trail', category: 'effects', price: 1700, blurb: 'Sparks of gold and ember trail behind you.', vault: true, rarity: 'mythic', week: 2 },
  { id: 'frost-knight-helm', name: 'Frost Knight Helm', category: 'hats', price: 1500, blurb: 'Ice-blue helm with a crystal crest.', vault: true, rarity: 'legendary', week: 3 },
  { id: 'frost-knight-armor', name: 'Frost Knight Armor', category: 'outfits', price: 2100, blurb: 'Pale plate with a frozen cape.', color: '#81d4fa', vault: true, rarity: 'mythic', week: 3 },
  { id: 'cosmic-phoenix', name: 'Cosmic Phoenix', category: 'pets', price: 4500, blurb: 'A starfire bird with wide glowing wings.', vault: true, rarity: 'mythic', week: 3 },
  { id: 'frost-aurora', name: 'Frost Aurora', category: 'effects', price: 1000, blurb: 'A cold aurora ribbon circles your feet.', vault: true, rarity: 'legendary', week: 3 },
  { id: 'phoenix-trail', name: 'Phoenix Trail', category: 'effects', price: 1800, blurb: 'Warm comet sparks follow every sprint.', vault: true, rarity: 'mythic', week: 3 },
]

export const WEEKLY_DROP_NAMES = ['Shadow Vault', 'Neon Samurai', 'Infernal Champ', 'Frost Phoenix'] as const

export function startOfWeek(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = start.getDay()
  start.setDate(start.getDate() - (day === 0 ? 6 : day - 1))
  return start
}

export function weeklyDropIndex(date = new Date()): 0 | 1 | 2 | 3 {
  const epoch = new Date(2024, 0, 1)
  const weeks = Math.round((startOfWeek(date).getTime() - epoch.getTime()) / 604800000)
  return (((weeks % 4) + 4) % 4) as 0 | 1 | 2 | 3
}

export function weeklyDropCountdown(date = new Date()) {
  const next = startOfWeek(date)
  next.setDate(next.getDate() + 7)
  const hoursLeft = Math.max(0, Math.floor((next.getTime() - date.getTime()) / 3600000))
  return { days: Math.floor(hoursLeft / 24), hours: hoursLeft % 24 }
}

export function vaultItems(week = weeklyDropIndex()): ShopItem[] {
  return SHOP_ITEMS.filter((item) => item.vault && item.week === week)
}

export function ownedVaultItems(unlocked: UnlockedGear): ShopItem[] {
  return SHOP_ITEMS.filter((item) => item.vault && unlocked[item.category]?.includes(item.id))
}

export function starterItems(category: ShopItem['category']): ShopItem[] {
  return SHOP_ITEMS.filter((item) => item.category === category && !item.vault)
}

export function itemsIn(category: ShopItem['category']): ShopItem[] {
  return SHOP_ITEMS.filter((item) => item.category === category && !item.vault)
}

export function findItem(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id)
}
