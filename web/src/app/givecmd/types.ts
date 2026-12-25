export type ItemSlot = 'Weapon' | 'Armor' | 'Tech' | 'Other'

export interface Item {
  id: string
  name: string
  description: string
  cost: number | null
  tier: number | null
  slot: ItemSlot
  activation: string
  isDisabled: boolean
  streetBrawl: boolean
  hasEnhanced: boolean
  hasCorrupted: boolean
  christmasTier: number | null
  imageUrl: string | null
}

export type ShopTab = 'weapon' | 'vitality' | 'spirit' | 'broker'

export type TabId = ShopTab | 'sandbox' | 'binds'

export interface BuilderEntry {
  id: string
  qty: number
  slot: number | null
  command?: string
}

export type ClickMode = 'instant' | 'multi'

export interface PrefixFlags {
  svCheats: boolean
  infiniteMoney: boolean
  enhanced: boolean
  corrupted: boolean
}

export interface SavedPreset {
  id: string
  name: string
  entries: BuilderEntry[]
  prefixes: PrefixFlags
  savedAt: number
}

export function isImbueItem(item: { description: string }): boolean {
  return /imbue/i.test(item.description)
}

export const PREFIX_COMMANDS: {
  key: keyof PrefixFlags
  command: string
  label: string
}[] = [
  { key: 'svCheats', command: 'sv_cheats true', label: 'เปิด sv_cheats' },
  {
    key: 'infiniteMoney',
    command: 'citadel_hero_testing_infinite_money true',
    label: 'เงินไม่จำกัด',
  },
  {
    key: 'enhanced',
    command: 'citadel_item_purchases_force_enhanced true',
    label: 'บังคับ Enhanced',
  },
  {
    key: 'corrupted',
    command: 'citadel_item_purchases_force_corrupted true',
    label: 'บังคับ Corrupted',
  },
]

export const SETUP_COMMAND =
  'sv_cheats true;citadel_hero_testing_enabled true;citadel_hero_testing_infinite_money true;citadel_hero_testing_legendary_items true'
