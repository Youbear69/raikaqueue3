import rawItems from './items.json'
import type { Item } from '../types'

export const items = rawItems as Item[]

export const itemsById = new Map(items.map((item) => [item.id, item]))
