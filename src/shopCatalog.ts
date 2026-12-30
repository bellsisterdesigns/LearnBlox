import type { ShopItem } from './types'

export const OUTFIT_COLORS: Record<string, string> = {
  'classic-blue': '#1e88e5',
  'electric-green': '#00c853',
  'gold-shirt': '#ffc107',
  'magma-red': '#e53935',
  'night-purple': '#7e57c2',
  'slime-lime': '#7cb342',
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
]

export function itemsIn(category: ShopItem['category']): ShopItem[] {
  return SHOP_ITEMS.filter((item) => item.category === category)
}

export function findItem(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id)
}
