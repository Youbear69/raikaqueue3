import rawCommands from './consoleCommands.json'

export type ConsoleKind = 'command' | 'convar'

export type ConsoleCategoryId =
  | 'setup'
  | 'items'
  | 'hero'
  | 'spawn'
  | 'hud'
  | 'perf'
  | 'seasonal'
  | 'server'
  | 'replay'
  | 'ui'

export interface ConsoleCommand {
  name: string
  kind: ConsoleKind
  isCheat: boolean
  cheatUnknown: boolean
  category: ConsoleCategoryId
  defaultValue: string
  flags: string
  description: string
  thaiDescription: string
  source: string
  inBinaryDump: boolean
  copyText: string
  usageHint: string
  highlighted: boolean
}

export const CONSOLE_COMMAND_COUNT = 1250

export const CONSOLE_CATEGORIES: { id: ConsoleCategoryId | 'recommended' | 'all'; label: string }[] = [
  { id: 'recommended', label: 'แนะนำ' },
  { id: 'items', label: 'ไอเทมและเงิน' },
  { id: 'hero', label: 'ฮีโร่และ Sandbox' },
  { id: 'spawn', label: 'สปอว์นและบอท' },
  { id: 'seasonal', label: 'อีเวนต์และเทศกาล' },
  { id: 'setup', label: 'ตั้งค่าและคอนโซล' },
  { id: 'hud', label: 'HUD / เป้าเล็ง / กล้อง' },
  { id: 'perf', label: 'FPS / เน็ต / เสียง' },
  { id: 'server', label: 'เซิร์ฟเวอร์และล็อบบี้' },
  { id: 'replay', label: 'รีเพลย์และผู้ชม' },
  { id: 'ui', label: 'UI และตั้งค่าเกม' },
  { id: 'all', label: 'ทั้งหมด (1,250)' },
]

export const HIGHLIGHT_GROUPS: { id: ConsoleCategoryId; title: string }[] = [
  { id: 'items', title: 'ไอเทมและเงิน' },
  { id: 'hero', title: 'ฮีโร่และ Sandbox' },
  { id: 'spawn', title: 'สปอว์นและบอท' },
  { id: 'seasonal', title: 'อีเวนต์และเทศกาล' },
]

export const consoleCommands = rawCommands as ConsoleCommand[]

export function commandQueueId(copyText: string): string {
  return `cmd:${copyText}`
}

export function matchesConsoleQuery(entry: ConsoleCommand, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return `${entry.name} ${entry.copyText} ${entry.thaiDescription} ${entry.description}`.toLowerCase().includes(needle)
}
