export type KeyHintKind = 'game' | 'console' | 'mouse'

export interface KeyHint {
  kind: KeyHintKind
  label: string
}

export interface KeyGroup {
  id: string
  title: string
  keys: string[]
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')
const DIGITS = '0123456789'.split('')

export const KEY_GROUPS: KeyGroup[] = [
  {
    id: 'function',
    title: 'ปุ่มฟังก์ชัน (F1-F12)',
    keys: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12'],
  },
  {
    id: 'mouse',
    title: 'เมาส์',
    keys: ['mouse1', 'mouse2', 'mouse3', 'mouse4', 'mouse5', 'mwheelup', 'mwheeldown'],
  },
  {
    id: 'letters',
    title: 'ตัวอักษร (A-Z)',
    keys: LETTERS,
  },
  {
    id: 'digits',
    title: 'ตัวเลขแถวบน (0-9)',
    keys: DIGITS,
  },
  {
    id: 'special',
    title: 'ปุ่มพิเศษและลูกศร',
    keys: [
      'space',
      'tab',
      'shift',
      'ctrl',
      'alt',
      'capslock',
      'ins',
      'del',
      'home',
      'end',
      'pgup',
      'pgdn',
      'uparrow',
      'downarrow',
      'leftarrow',
      'rightarrow',
    ],
  },
  {
    id: 'numpad',
    title: 'Numpad',
    keys: ['kp_0', 'kp_1', 'kp_2', 'kp_3', 'kp_4', 'kp_5', 'kp_6', 'kp_7', 'kp_8', 'kp_9', 'kp_enter', 'kp_plus', 'kp_minus', 'kp_multiply', 'kp_slash', 'kp_del'],
  },
]

const GAME_KEYS = new Set(['w', 'a', 's', 'd', 'r', 'e', 'q', 'c', 'z', 'x', 'v', 'b', '1', '2', '3', '4'])
const MOUSE_HINTS = new Set(['mouse1', 'mouse2'])

export const PRESET_KEY_SET = new Set(KEY_GROUPS.flatMap((group) => group.keys))

export function keyHint(key: string): KeyHint | null {
  if (key === 'f7') return { kind: 'console', label: 'คอนโซล' }
  if (MOUSE_HINTS.has(key)) return { kind: 'mouse', label: 'ปุ่มเกมหลัก' }
  if (GAME_KEYS.has(key)) return { kind: 'game', label: 'ปุ่มเกมหลัก' }
  return null
}

export function isRecommendedFreeKey(key: string): boolean {
  return !keyHint(key)
}

export function extraKeysFromBinds(keys: string[]): string[] {
  return [...new Set(keys.filter((key) => key && !PRESET_KEY_SET.has(key)))]
}

export function displayKeyName(key: string): string {
  if (/^f\d+$/.test(key)) return key.toUpperCase()
  return key
}
