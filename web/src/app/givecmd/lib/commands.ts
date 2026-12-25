import {
  PREFIX_COMMANDS,
  type BuilderEntry,
  type PrefixFlags,
} from '../types'

export const DEFAULT_PREFIXES: PrefixFlags = {
  svCheats: false,
  infiniteMoney: false,
  enhanced: false,
  corrupted: false,
}

export function giveitemCommand(id: string, slot?: number | null): string {
  if (slot !== undefined && slot !== null) {
    return `giveitem ${id} ${slot}`
  }
  return `giveitem ${id}`
}

export function prefixParts(prefixes: PrefixFlags): string[] {
  return PREFIX_COMMANDS.filter((prefix) => prefixes[prefix.key]).map(
    (prefix) => prefix.command,
  )
}

export function withPrefixes(command: string, prefixes: PrefixFlags): string {
  const parts = prefixParts(prefixes)
  return parts.length ? `${parts.join(';')};${command}` : command
}

export function buildCommandLine(
  entries: BuilderEntry[],
  prefixes: PrefixFlags,
): string {
  const giveitems: string[] = []

  for (const entry of entries) {
    const qty = Math.max(1, Math.min(20, Math.floor(entry.qty)))
    for (let i = 0; i < qty; i += 1) {
      giveitems.push(entry.command ? entry.command : giveitemCommand(entry.id, entry.slot))
    }
  }

  if (giveitems.length === 0) return ''
  return [...prefixParts(prefixes), ...giveitems].join(';')
}

export function formatCommandPreview(commandLine: string): string {
  return commandLine.split(';').join(';\n')
}

export function countGiveitems(entries: BuilderEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.qty, 0)
}
