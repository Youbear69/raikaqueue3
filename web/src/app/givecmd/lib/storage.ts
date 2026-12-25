import type { BuilderEntry, PrefixFlags, SavedPreset } from '../types'
import { DEFAULT_PREFIXES } from './commands'
import type { BindMode, SavedBind } from './binds'
import type { SavedAlias } from './cfgParse'

const FAVORITES_KEY = 'giveitem-copy-favorites'
const PRESETS_KEY = 'giveitem-copy-presets'
const BUILDER_KEY = 'giveitem-copy-builder'

export interface StoredBuilder {
  entries: BuilderEntry[]
  prefixes: PrefixFlags
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}

export function loadFavorites(): string[] {
  const value = readJson<unknown>(FAVORITES_KEY, [])
  return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
}

export function saveFavorites(ids: string[]): void {
  writeJson(FAVORITES_KEY, ids)
}

export function loadPresets(): SavedPreset[] {
  const value = readJson<unknown>(PRESETS_KEY, [])
  if (!Array.isArray(value)) return []
  return value.filter(isPreset).map((preset) => ({
    ...preset,
    entries: preset.entries
      .filter((entry) => entry && typeof entry.id === 'string' && entry.qty > 0)
      .map((entry) => normalizeEntry(entry)),
    prefixes: normalizePrefixes(preset.prefixes),
  }))
}

export function savePresets(presets: SavedPreset[]): void {
  writeJson(PRESETS_KEY, presets)
}

export function loadBuilder(): StoredBuilder {
  const value = readJson<Partial<StoredBuilder>>(BUILDER_KEY, {})
  return {
    entries: Array.isArray(value.entries)
      ? value.entries
          .filter(
            (entry): entry is BuilderEntry =>
              !!entry &&
              typeof entry.id === 'string' &&
              typeof entry.qty === 'number' &&
              entry.qty > 0,
          )
          .map((entry) => normalizeEntry(entry))
      : [],
    prefixes: normalizePrefixes(value.prefixes),
  }
}

export function saveBuilder(builder: StoredBuilder): void {
  writeJson(BUILDER_KEY, builder)
}

function normalizeEntry(entry: BuilderEntry): BuilderEntry {
  const command = typeof entry.command === 'string' && entry.command.trim() ? entry.command.trim() : undefined
  return {
    id: entry.id,
    qty: entry.qty,
    slot:
      typeof entry.slot === 'number' && entry.slot >= 0 && entry.slot <= 3
        ? entry.slot
        : null,
    ...(command ? { command } : {}),
  }
}

function normalizePrefixes(value: Partial<PrefixFlags> | undefined): PrefixFlags {
  return {
    ...DEFAULT_PREFIXES,
    svCheats: Boolean(value?.svCheats),
    infiniteMoney: Boolean(value?.infiniteMoney),
    enhanced: Boolean(value?.enhanced),
    corrupted: Boolean(value?.corrupted),
  }
}

function isPreset(value: unknown): value is SavedPreset {
  if (!value || typeof value !== 'object') return false
  const preset = value as SavedPreset
  return (
    typeof preset.id === 'string' &&
    typeof preset.name === 'string' &&
    Array.isArray(preset.entries) &&
    typeof preset.savedAt === 'number'
  )
}

const BINDS_KEY = 'giveitem-copy-binds'

function isBindMode(value: unknown): value is BindMode {
  return value === 'bind' || value === 'alias' || value === 'toggle'
}

export function loadBinds(): SavedBind[] {
  const value = readJson<unknown>(BINDS_KEY, [])
  if (!Array.isArray(value)) return []
  return value.filter((entry): entry is SavedBind => {
    if (!entry || typeof entry !== 'object') return false
    const bind = entry as SavedBind
    return typeof bind.id === 'string' && typeof bind.key === 'string' && isBindMode(bind.mode)
  }).map((bind) => ({
    id: bind.id,
    key: bind.key,
    mode: bind.mode,
    aliasName: typeof bind.aliasName === 'string' ? bind.aliasName : 'mykit',
    commands: typeof bind.commands === 'string' ? bind.commands : '',
    cvar: typeof bind.cvar === 'string' ? bind.cvar : '',
    value1: typeof bind.value1 === 'string' ? bind.value1 : '0',
    value2: typeof bind.value2 === 'string' ? bind.value2 : '1',
    label: typeof bind.label === 'string' ? bind.label : '',
    savedAt: typeof bind.savedAt === 'number' ? bind.savedAt : Date.now(),
  }))
}

export function saveBinds(binds: SavedBind[]): void {
  writeJson(BINDS_KEY, binds)
}

const EXTRAS_KEY = 'giveitem-copy-cfg-extras'
const ALIASES_KEY = 'giveitem-copy-cfg-aliases'

export function loadCfgExtras(): string[] {
  const value = readJson<unknown>(EXTRAS_KEY, [])
  return Array.isArray(value) ? value.filter((line) => typeof line === 'string') : []
}

export function saveCfgExtras(lines: string[]): void {
  writeJson(EXTRAS_KEY, lines)
}

export function loadCfgAliases(): SavedAlias[] {
  const value = readJson<unknown>(ALIASES_KEY, [])
  if (!Array.isArray(value)) return []
  return value.filter((entry): entry is SavedAlias => {
    if (!entry || typeof entry !== 'object') return false
    const alias = entry as SavedAlias
    return typeof alias.name === 'string' && typeof alias.commands === 'string'
  })
}

export function saveCfgAliases(aliases: SavedAlias[]): void {
  writeJson(ALIASES_KEY, aliases)
}

const MODE_KEY = 'giveitem-copy-click-mode'

export function loadClickMode(): 'instant' | 'multi' {
  return localStorage.getItem(MODE_KEY) === 'instant' ? 'instant' : 'multi'
}

export function saveClickMode(mode: 'instant' | 'multi'): void {
  localStorage.setItem(MODE_KEY, mode)
}
