export type BindMode = 'bind' | 'alias' | 'toggle'

export interface BindDraft {
  key: string
  mode: BindMode
  aliasName: string
  commands: string
  commandsLocked: boolean
  cvar: string
  value1: string
  value2: string
  label: string
  editingId: string | null
}

export interface SavedBind {
  id: string
  key: string
  mode: BindMode
  aliasName: string
  commands: string
  cvar: string
  value1: string
  value2: string
  label: string
  savedAt: number
}

export const PRESET_KEYS = ['f6', 'f8', 'f9', 'f10', 'f11', 'k', 'h', 'j', 'n', 'm', 'mouse4', 'mouse5']

export const DEFAULT_BIND_DRAFT: BindDraft = {
  key: 'f8',
  mode: 'bind',
  aliasName: 'mykit',
  commands: '',
  commandsLocked: false,
  cvar: '',
  value1: '0',
  value2: '1',
  label: '',
  editingId: null,
}

const CODE_KEYS: Record<string, string> = {
  Space: 'space',
  Tab: 'tab',
  Enter: 'enter',
  Backspace: 'backspace',
  Insert: 'ins',
  Delete: 'del',
  Home: 'home',
  End: 'end',
  PageUp: 'pgup',
  PageDown: 'pgdn',
  ArrowLeft: 'leftarrow',
  ArrowRight: 'rightarrow',
  ArrowUp: 'uparrow',
  ArrowDown: 'downarrow',
  NumpadEnter: 'kp_enter',
  NumpadAdd: 'kp_plus',
  NumpadSubtract: 'kp_minus',
  NumpadMultiply: 'kp_multiply',
  NumpadDivide: 'kp_slash',
  NumpadDecimal: 'kp_del',
  ShiftLeft: 'shift',
  ShiftRight: 'shift',
  ControlLeft: 'ctrl',
  ControlRight: 'ctrl',
  AltLeft: 'alt',
  AltRight: 'alt',
  CapsLock: 'capslock',
  Escape: 'escape',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
}

export function sanitizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9_`\-=[\]\\;',./]/g, '')
}

export function sanitizeAlias(value: string): string {
  const cleaned = value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
  return cleaned || 'mykit'
}

export function sourceKeyFromKeyboard(event: KeyboardEvent): string | null {
  if (event.key === 'Escape') return null
  if (event.code.startsWith('Key') && event.code.length === 4) {
    return event.code.slice(3).toLowerCase()
  }
  if (event.code.startsWith('Digit') && event.code.length === 6) {
    return event.code.slice(5)
  }
  if (/^F([1-9]|1[0-2])$/.test(event.code)) {
    return event.code.toLowerCase()
  }
  if (/^Numpad[0-9]$/.test(event.code)) {
    return `kp_${event.code.slice(6)}`
  }
  return CODE_KEYS[event.code] ?? null
}

export function sourceKeyFromMouseButton(button: number): string | null {
  if (button === 0) return 'mouse1'
  if (button === 1) return 'mouse3'
  if (button === 2) return 'mouse2'
  if (button === 3) return 'mouse4'
  if (button === 4) return 'mouse5'
  return null
}

export function quoteCommands(commands: string): string {
  return commands
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\s*\n+\s*/g, ';')
    .replace(/;{2,}/g, ';')
    .replace(/^;|;$/g, '')
    .trim()
}

export function buildBindOutput(draft: BindDraft, fallbackCommands: string): string {
  const key = sanitizeKey(draft.key)
  if (!key) return ''
  if (draft.mode === 'toggle') {
    const cvar = draft.cvar.trim()
    if (!cvar) return ''
    return `bind ${key} "toggle ${cvar} ${draft.value1.trim() || '0'} ${draft.value2.trim() || '1'}"`
  }
  const commands = quoteCommands((draft.commandsLocked ? draft.commands : fallbackCommands || draft.commands).trim())
  if (!commands) return ''
  if (draft.mode === 'alias') {
    const aliasName = sanitizeAlias(draft.aliasName)
    return `alias ${aliasName} "${commands}"\nbind ${key} ${aliasName}`
  }
  return `bind ${key} "${commands}"`
}

export function quoteCfgValue(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

export function buildAutoexec(
  binds: SavedBind[],
  extras: string[] = [],
  importedAliases: { name: string; commands: string }[] = [],
): string {
  const aliases: string[] = []
  const bindLines: string[] = []
  const seenAlias = new Set<string>()

  for (const alias of importedAliases) {
    const aliasName = sanitizeAlias(alias.name)
    if (!aliasName || seenAlias.has(aliasName)) continue
    aliases.push(`alias ${aliasName} ${quoteCfgValue(alias.commands)}`)
    seenAlias.add(aliasName)
  }

  for (const bind of binds) {
    const draft: BindDraft = {
      ...DEFAULT_BIND_DRAFT,
      ...bind,
      commandsLocked: true,
      editingId: bind.id,
    }
    const output = buildBindOutput(draft, bind.commands)
    if (!output) continue
    if (bind.mode === 'alias') {
      const aliasName = sanitizeAlias(bind.aliasName)
      if (!seenAlias.has(aliasName)) {
        aliases.push(`alias ${aliasName} ${quoteCfgValue(bind.commands)}`)
        seenAlias.add(aliasName)
      }
      bindLines.push(`bind ${sanitizeKey(bind.key)} ${aliasName}`)
    } else {
      bindLines.push(output)
    }
  }

  const extraLines = extras.map((line) => line.replace(/\r$/, '')).filter((line) => line.trim())
  return [
    '// GIVECMD Deadlock autoexec.cfg',
    '// aliases first, then binds',
    '',
    ...aliases,
    ...(aliases.length ? [''] : []),
    ...bindLines,
    ...(extraLines.length ? ['', '// preserved settings', ...extraLines] : []),
    '',
  ].join('\n')
}

export function duplicateKeys(binds: SavedBind[]): Set<string> {
  const counts = new Map<string, number>()
  for (const bind of binds) {
    const key = sanitizeKey(bind.key)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([key]) => key))
}

export function looksLikeBooleanConvar(defaultValue: string, kind: string): boolean {
  if (kind !== 'convar') return false
  return ['true', 'false', '0', '1'].includes(defaultValue.trim().toLowerCase())
}
