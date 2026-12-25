import {
  sanitizeAlias,
  sanitizeKey,
  type BindMode,
  type SavedBind,
} from './binds'

export interface SavedAlias {
  name: string
  commands: string
}

export interface ParsedCfg {
  binds: SavedBind[]
  aliases: SavedAlias[]
  extras: string[]
  bindCount: number
  aliasCount: number
  extraCount: number
}

export type ImportMode = 'merge' | 'replace'

const GENERATED_HEADERS = new Set([
  '// givecmd deadlock autoexec.cfg',
  '// aliases first, then binds',
  '// preserved settings',
])

function unescapeQuoted(value: string): string {
  return value.replace(/\\"/g, '"').replace(/\\\\/g, '\\')
}

export function tokenizeCfg(statement: string): string[] {
  const tokens: string[] = []
  let current = ''
  let inQuote = false
  let escaped = false
  for (let i = 0; i < statement.length; i += 1) {
    const ch = statement[i]
    if (escaped) {
      current += ch
      escaped = false
      continue
    }
    if (ch === '\\' && inQuote) {
      escaped = true
      current += ch
      continue
    }
    if (ch === '"') {
      inQuote = !inQuote
      continue
    }
    if (!inQuote && /\s/.test(ch)) {
      if (current) {
        tokens.push(current)
        current = ''
      }
      continue
    }
    current += ch
  }
  if (escaped) current += '\\'
  if (current) tokens.push(inQuote ? current : current)
  return tokens.map((token) => unescapeQuoted(token))
}

function stripLineComment(line: string): { code: string; commentOnly: boolean } {
  let inQuote = false
  let escaped = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (escaped) {
      escaped = false
      continue
    }
    if (ch === '\\' && inQuote) {
      escaped = true
      continue
    }
    if (ch === '"') {
      inQuote = !inQuote
      continue
    }
    if (!inQuote && ch === '/' && line[i + 1] === '/') {
      const code = line.slice(0, i)
      return { code, commentOnly: !code.trim() }
    }
  }
  return { code: line, commentOnly: false }
}

export function splitCfgStatements(code: string): string[] {
  const statements: string[] = []
  let current = ''
  let inQuote = false
  let escaped = false
  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i]
    if (escaped) {
      current += ch
      escaped = false
      continue
    }
    if (ch === '\\' && inQuote) {
      current += ch
      escaped = true
      continue
    }
    if (ch === '"') {
      inQuote = !inQuote
      current += ch
      continue
    }
    if (!inQuote && ch === ';') {
      if (current.trim()) statements.push(current.trim())
      current = ''
      continue
    }
    current += ch
  }
  if (current.trim()) statements.push(current.trim())
  return statements
}

function parseToggle(command: string): { cvar: string; value1: string; value2: string } | null {
  const match = command.trim().match(/^toggle\s+(\S+)\s+(\S+)\s+(\S+)$/i)
  if (!match) return null
  return { cvar: match[1], value1: match[2], value2: match[3] }
}

function makeBind(partial: Partial<SavedBind> & Pick<SavedBind, 'key' | 'mode' | 'commands'>): SavedBind {
  return {
    id: partial.id ?? `import-${partial.key}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    key: partial.key,
    mode: partial.mode,
    aliasName: partial.aliasName ?? '',
    commands: partial.commands,
    cvar: partial.cvar ?? '',
    value1: partial.value1 ?? '0',
    value2: partial.value2 ?? '1',
    label: partial.label ?? '',
    savedAt: partial.savedAt ?? Date.now(),
  }
}

export function parseAutoexec(source: string): ParsedCfg {
  const aliases = new Map<string, string>()
  const bound = new Map<string, string>()
  const extras: string[] = []
  const lines = source.replace(/^\uFEFF/, '').split(/\n/)

  for (const rawLine of lines) {
    const line = rawLine.replace(/\r$/, '')
    const trimmed = line.trim()
    if (!trimmed) continue
    if (trimmed.startsWith('//')) {
      if (!GENERATED_HEADERS.has(trimmed.toLowerCase())) extras.push(line)
      continue
    }

    const { code, commentOnly } = stripLineComment(line)
    if (commentOnly || !code.trim()) {
      if (!GENERATED_HEADERS.has(trimmed.toLowerCase())) extras.push(line)
      continue
    }

    const statements = splitCfgStatements(code)
    const extraParts: string[] = []
    let sawBindCommand = false

    for (const statement of statements) {
      const tokens = tokenizeCfg(statement)
      const command = tokens[0]?.toLowerCase() ?? ''
      if (command === 'alias' && tokens[1]) {
        const name = sanitizeAlias(tokens[1])
        aliases.set(name, tokens.slice(2).join(' '))
        sawBindCommand = true
        continue
      }
      if (command === 'bind' && tokens[1]) {
        const key = sanitizeKey(tokens[1])
        if (!key) {
          extraParts.push(statement)
          continue
        }
        const value = tokens.slice(2).join(' ')
        if (!value) {
          extraParts.push(statement)
          continue
        }
        bound.delete(key)
        bound.set(key, value)
        sawBindCommand = true
        continue
      }
      if (command === 'unbind' && tokens[1]) {
        bound.delete(sanitizeKey(tokens[1]))
        sawBindCommand = true
        continue
      }
      extraParts.push(statement)
    }

    if (extraParts.length) {
      extras.push(sawBindCommand ? extraParts.join('; ') : line.trimEnd())
    }
  }

  const aliasList: SavedAlias[] = [...aliases.entries()].map(([name, commands]) => ({ name, commands }))
  const binds: SavedBind[] = [...bound.entries()].map(([key, command]) => {
    const aliasName = command.trim().toLowerCase()
    const aliasCommands = !command.includes(' ') ? aliases.get(aliasName) : undefined
    if (aliasCommands !== undefined) {
      return makeBind({
        key,
        mode: 'alias',
        aliasName,
        commands: aliasCommands,
      })
    }
    const toggle = parseToggle(command)
    if (toggle) {
      return makeBind({
        key,
        mode: 'toggle',
        commands: command,
        cvar: toggle.cvar,
        value1: toggle.value1,
        value2: toggle.value2,
      })
    }
    return makeBind({
      key,
      mode: 'bind' satisfies BindMode,
      commands: command,
    })
  })

  return {
    binds,
    aliases: aliasList,
    extras,
    bindCount: binds.length,
    aliasCount: aliasList.length,
    extraCount: extras.length,
  }
}

export function importSummary(parsed: ParsedCfg): string {
  return `นำเข้าแล้ว: bind ${parsed.bindCount} รายการ, alias ${parsed.aliasCount} รายการ, ตั้งค่าอื่น ${parsed.extraCount} บรรทัด`
}

export function collidingKeys(existing: SavedBind[], incoming: SavedBind[]): string[] {
  const current = new Set(existing.map((bind) => sanitizeKey(bind.key)))
  return [...new Set(incoming.map((bind) => sanitizeKey(bind.key)).filter((key) => current.has(key)))]
}

export function mergeAliases(existing: SavedAlias[], incoming: SavedAlias[]): SavedAlias[] {
  const map = new Map(existing.map((alias) => [alias.name, alias]))
  for (const alias of incoming) {
    if (!map.has(alias.name)) map.set(alias.name, alias)
  }
  return [...map.values()]
}

export function mergeExtras(existing: string[], incoming: string[]): string[] {
  const seen = new Set(existing.map((line) => line.trim()))
  const next = [...existing]
  for (const line of incoming) {
    if (!seen.has(line.trim())) {
      next.push(line)
      seen.add(line.trim())
    }
  }
  return next
}
