import { Component, OnDestroy, computed, input, output, signal } from '@angular/core';
import {
  DEFAULT_BIND_DRAFT,
  PRESET_KEYS,
  buildBindOutput,
  sanitizeAlias,
  sanitizeKey,
  sourceKeyFromKeyboard,
  sourceKeyFromMouseButton,
  type BindDraft,
  type BindMode,
} from '../lib/binds';
import { displayKeyName } from '../lib/keyGroups';
import { IconComponent } from './icon.component';

const MODES: { id: BindMode; label: string }[] = [
  { id: 'bind', label: 'bind ปกติ' },
  { id: 'alias', label: 'alias + bind' },
  { id: 'toggle', label: 'toggle' },
];

@Component({
  selector: 'gc-bind-builder',
  imports: [IconComponent],
  template: `
    @let d = draft();
    <div class="bind-builder" [class.is-compact]="compact()" data-testid="bind-builder">
      <div class="bind-key-row">
        <input
          class="search-input bind-key-input"
          [value]="d.key"
          placeholder="ชื่อปุ่ม เช่น f8"
          data-testid="bind-key-input"
          (input)="keyInput($event)"
        />
        <button
          type="button"
          class="ghost-btn"
          [attr.aria-pressed]="capturing()"
          data-testid="bind-capture"
          (click)="toggleCapture()"
        >
          <gc-icon name="keyboard" />
          {{ capturing() ? 'กำลังจับปุ่ม' : 'กดเพื่อจับปุ่ม' }}
        </button>
      </div>
      @if (capturing()) {
        <p class="hint m-0">กดปุ่มหรือปุ่มข้างเมาส์ ยกเลิกด้วย Escape</p>
      }
      <div class="bind-presets">
        @for (preset of presetKeys; track preset) {
          <button
            type="button"
            class="slot-btn"
            [attr.aria-pressed]="key() === preset"
            [attr.data-testid]="'bind-preset-' + preset"
            (click)="patch({ key: preset })"
          >
            {{ keyName(preset) }}
          </button>
        }
      </div>
      <div class="mode-toggle bind-modes" role="group" aria-label="รูปแบบคำสั่ง bind">
        @for (mode of modes; track mode.id) {
          <button
            type="button"
            [attr.aria-pressed]="d.mode === mode.id"
            [attr.data-testid]="'bind-mode-' + mode.id"
            (click)="setMode(mode.id)"
          >
            {{ mode.label }}
          </button>
        }
      </div>
      @if (d.mode === 'alias') {
        <input
          class="search-input"
          [value]="d.aliasName"
          placeholder="ชื่อ alias"
          data-testid="bind-alias-name"
          (change)="patch({ aliasName: cleanAlias(val($event)) })"
        />
      }
      @if (d.mode === 'toggle') {
        <div class="bind-toggle-fields">
          <input
            class="search-input"
            [value]="d.cvar"
            placeholder="ชื่อ convar"
            data-testid="bind-cvar"
            (input)="patch({ cvar: val($event) })"
          />
          <input class="search-input" [value]="d.value1" data-testid="bind-value1" (input)="patch({ value1: val($event) })" />
          <input class="search-input" [value]="d.value2" data-testid="bind-value2" (input)="patch({ value2: val($event) })" />
        </div>
      } @else {
        <textarea
          class="search-input bind-commands"
          [value]="source()"
          [placeholder]="placeholder()"
          data-testid="bind-commands"
          (input)="patch({ commands: val($event), commandsLocked: true })"
        ></textarea>
      }
      <input
        class="search-input"
        [value]="d.label"
        placeholder="ป้ายชื่อภาษาไทย (ไม่บังคับ)"
        data-testid="bind-label"
        (input)="patch({ label: val($event) })"
      />
      <pre class="command-box mono m-0 pre-wrap text-xs" data-testid="bind-preview">{{ bindOutput() || placeholder() }}</pre>
      <div class="bind-actions">
        <button type="button" class="primary-btn" data-testid="copy-bind" [disabled]="!bindOutput()" (click)="copy.emit(bindOutput())">
          <gc-icon name="copy" />
          {{ copied() ? 'คัดลอกแล้ว' : 'คัดลอกคำสั่ง bind' }}
        </button>
        <button type="button" class="ghost-btn" data-testid="save-bind" [disabled]="!bindOutput()" (click)="save.emit()">
          บันทึกเป็นคีย์ลัด
        </button>
        <button type="button" class="ghost-btn" data-testid="new-bind" (click)="reset()">สร้างใหม่</button>
        @if (key()) {
          <button type="button" class="ghost-btn" data-testid="copy-unbind" (click)="copy.emit('unbind ' + key())">
            unbind {{ key() }}
          </button>
        }
      </div>
    </div>
  `,
})
export class BindBuilderComponent implements OnDestroy {
  readonly draft = input.required<BindDraft>();
  readonly fallbackCommands = input('');
  readonly placeholder = input('');
  readonly copied = input(false);
  readonly compact = input(false);
  readonly draftChange = output<BindDraft>();
  readonly copy = output<string>();
  readonly save = output<void>();

  readonly capturing = signal(false);
  readonly presetKeys = PRESET_KEYS;
  readonly modes = MODES;
  readonly keyName = displayKeyName;
  readonly cleanAlias = sanitizeAlias;

  readonly key = computed(() => sanitizeKey(this.draft().key));
  // the commands box mirrors the selected list until the user types in it
  readonly source = computed(() => {
    const d = this.draft();
    return d.commandsLocked ? d.commands : this.fallbackCommands() || d.commands;
  });
  readonly bindOutput = computed(() => buildBindOutput(this.draft(), this.fallbackCommands()));

  val(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  // write the cleaned name back, or rejected characters would stay in the box
  keyInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    el.value = sanitizeKey(el.value);
    this.patch({ key: el.value });
  }

  patch(change: Partial<BindDraft>): void {
    this.draftChange.emit({ ...this.draft(), ...change });
  }

  setMode(mode: BindMode): void {
    const next = { ...this.draft(), mode };
    if (mode === 'toggle' && !next.cvar.trim()) next.cvar = this.source().trim().split(/\s+/)[0] ?? '';
    this.draftChange.emit(next);
  }

  reset(): void {
    this.draftChange.emit({ ...DEFAULT_BIND_DRAFT, key: this.draft().key });
  }

  // ---- press-a-key capture ----
  private readonly onKey = (event: KeyboardEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      this.stopCapture();
      return;
    }
    const mapped = sourceKeyFromKeyboard(event);
    if (mapped) this.captured(mapped);
  };

  private readonly onMouse = (event: MouseEvent): void => {
    const mapped = sourceKeyFromMouseButton(event.button);
    if (!mapped) return;
    if ((event.target as HTMLElement | null)?.closest('[data-testid="bind-capture"]')) return;
    event.preventDefault();
    this.captured(mapped);
  };

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    this.captured(event.deltaY < 0 ? 'mwheelup' : 'mwheeldown');
  };

  private captured(key: string): void {
    this.patch({ key });
    this.stopCapture();
  }

  toggleCapture(): void {
    if (this.capturing()) {
      this.stopCapture();
      return;
    }
    this.capturing.set(true);
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('mousedown', this.onMouse, true);
    window.addEventListener('wheel', this.onWheel, { capture: true, passive: false });
  }

  private stopCapture(): void {
    this.capturing.set(false);
    window.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('mousedown', this.onMouse, true);
    window.removeEventListener('wheel', this.onWheel, true);
  }

  ngOnDestroy(): void {
    this.stopCapture();
  }
}
