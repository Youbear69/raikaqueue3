import type { Item, ShopTab } from '../types'

export function matchesQuery(item: Item, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return `${item.name} ${item.id} ${item.description}`.toLowerCase().includes(needle)
}

export function shopTabFor(item: Item): ShopTab | null {
  if (item.christmasTier !== null) return 'broker'
  if (item.slot === 'Weapon') return 'weapon'
  if (item.slot === 'Armor') return 'vitality'
  if (item.slot === 'Tech') return 'spirit'
  return null
}

export function itemTier(item: Item, tab: ShopTab): number | null {
  return tab === 'broker' ? item.christmasTier : item.tier
}

export function visibleShopItems(
  items: Item[],
  options: {
    tab: ShopTab
    query: string
    showDisabled: boolean
    favoritesOnly: boolean
    favorites: Set<string>
  },
): Item[] {
  const searching = Boolean(options.query.trim())
  return items.filter((item) => {
    const tab = shopTabFor(item)
    if (!tab) return false
    if (!searching && tab !== options.tab) return false
    if (!options.showDisabled && item.isDisabled) return false
    if (options.favoritesOnly && !options.favorites.has(item.id)) return false
    return matchesQuery(item, options.query)
  })
}

export function groupShopItems(items: Item[], tab: ShopTab): { tier: number; items: Item[] }[] {
  const tiers = tab === 'broker' ? [1, 2, 3, 4] : [1, 2, 3, 4, 5]
  return tiers
    .map((tier) => ({
      tier,
      items: items
        .filter((item) => itemTier(item, tab) === tier)
        .sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((row) => row.items.length > 0)
}

export function catalogCount(items: Item[], showDisabled: boolean): number {
  return items.filter((item) => showDisabled || !item.isDisabled).length
}

export function slotLabel(item: Item): string {
  if (item.christmasTier !== null) return 'Broker'
  if (item.slot === 'Weapon') return 'Weapon'
  if (item.slot === 'Armor') return 'Vitality'
  if (item.slot === 'Tech') return 'Spirit'
  return 'Other'
}

export function monogram(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
}
