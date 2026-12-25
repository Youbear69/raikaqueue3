import { Component, computed, inject, signal } from '@angular/core';
import { GivecmdStore } from '../givecmd.store';
import {
  DEFAULT_BIND_DRAFT,
  buildBindOutput,
  duplicateKeys,
  sanitizeKey,
  type BindDraft,
  type SavedBind,
} from '../lib/binds';
import { KEY_GROUPS, displayKeyName, extraKeysFromBinds, isRecommendedFreeKey, keyHint } from '../lib/keyGroups';
import { BindBuilderComponent } from './bind-builder.component';

type StatusFilter = 'all' | 'bound' | 'unbound' | 'conflict' | 'free';

function commandText(bind: SavedBind | undefined): string {
  if (!bind) return '';
  if (bind.mode === 'toggle') return `toggle ${bind.cvar} ${bind.value1} ${bind.value2}`;
  return bind.commands;
}

// Settings-screen style list of every key with its bind status and an inline editor
@Component({
  selector: 'gc-keybind-map',
  imports: [BindBuilderComponent],
  host: { style: 'display: contents' },
  template: `
    <section class="sandbox-group" data-testid="keybind-map">
      <h2 class="m-0 mb-2 text-lg">ผังปุ่มแบบหน้าตั้งค่า</h2>
      <p class="hint mt-0 mb-3">
        แต่ละแถวแสดงสถานะปุ่มจากรายการที่บันทึกและไฟล์ที่นำเข้า ปุ่มที่ตั้งแล้วใช้ช่องสีเน้น
        ส่วนปุ่มว่างใช้ช่องเส้นประ
      </p>
      <div class="bind-status-summary" data-testid="bind-status-summary">
        <span>ตั้งแล้ว {{ counts().bound }}</span>
        <span>ยังไม่ตั้ง {{ counts().unbound }}</span>
        <span>ซ้ำ/ชนปุ่ม {{ counts().conflict }}</span>
      </div>
      <div class="console-pills" data-testid="bind-status-filters">
        @for (f of filters(); track f.id) {
          <button type="button" class="tool-btn" [attr.aria-pressed]="filter() === f.id" [attr.data-testid]="'bind-filter-' + f.id" (click)="filter.set(f.id)">
            {{ f.label }}
          </button>
        }
      </div>
      <input
        class="search-input bind-map-search"
        [value]="query()"
        placeholder="ค้นหาชื่อปุ่ม คำสั่ง alias หรือป้ายชื่อ"
        data-testid="bind-map-search"
        (input)="query.set($any($event.target).value)"
      />
      @for (group of visibleGroups(); track group.id) {
        <details class="bind-map-group" open [attr.data-testid]="'bind-group-' + group.id">
          <summary>{{ group.title }}</summary>
          <div class="bind-map-list">
            @for (row of group.rows; track row.key) {
              <article class="bind-map-row" [class.is-bound]="row.bound" [class.is-conflict]="row.conflict" [attr.data-testid]="'bind-map-row-' + row.key">
                <div class="bind-map-meta">
                  <strong class="mono">{{ keyName(row.key) }}</strong>
                  <span class="console-badge">{{ group.title }}</span>
                  @if (row.hint; as hint) {
                    <span class="console-badge" [class]="'bind-hint-' + hint.kind">{{ hint.label }}</span>
                  }
                  @if (row.conflict) {
                    <span class="console-badge is-cheat">ซ้ำ/ชนปุ่ม</span>
                  }
                </div>
                <div class="bind-map-command">
                  @if (row.bind; as bind) {
                    <p class="mono m-0">{{ text(bind) }}</p>
                    @if (bind.mode === 'alias') {
                      <p class="hint m-0">alias {{ bind.aliasName }}: {{ bind.commands }}</p>
                    }
                    @if (bind.label) {
                      <p class="hint m-0">{{ bind.label }}</p>
                    }
                  } @else {
                    <p class="hint m-0">ยังไม่ได้ตั้ง</p>
                  }
                </div>
                <div class="bind-map-slot">
                  <button
                    type="button"
                    class="bind-keycap"
                    [class.is-bound]="row.bound"
                    [class.is-empty]="!row.bound"
                    [attr.data-testid]="'bind-keycap-' + row.key"
                    (click)="openEditor(row.key)"
                  >
                    {{ row.bound ? 'ตั้งแล้ว' : 'ว่าง' }}
                  </button>
                  <button type="button" class="ghost-btn" [attr.data-testid]="'bind-setup-' + row.key" (click)="openEditor(row.key)">
                    {{ row.bound ? 'แก้' : 'ตั้งค่า' }}
                  </button>
                  <button type="button" class="ghost-btn" [attr.data-testid]="'bind-clear-' + row.key" [disabled]="!row.bound" (click)="store.clearMappedKey(row.key)">
                    ล้างปุ่ม
                  </button>
                </div>
                @if (editingKey() === row.key) {
                  <div class="bind-map-editor" [attr.data-testid]="'bind-inline-editor-' + row.key">
                    <gc-bind-builder
                      [compact]="true"
                      [draft]="draft()"
                      [fallbackCommands]="draft().commands"
                      placeholder="ใส่คำสั่งที่ต้องการผูกกับปุ่มนี้"
                      [copied]="!!store.copiedCommand() && store.copiedCommand() === editorOutput()"
                      (draftChange)="setDraft($event)"
                      (copy)="store.copyCommand($event)"
                      (save)="saveEditor()"
                    />
                    @if (store.commandLine(); as line) {
                      <button type="button" class="ghost-btn" [attr.data-testid]="'bind-from-queue-' + row.key" (click)="useQueue(line)">
                        ใช้คำสั่งจากรายการที่เลือก
                      </button>
                    }
                    <button type="button" class="ghost-btn" (click)="editingKey.set(null)">ปิด</button>
                  </div>
                }
              </article>
            }
          </div>
        </details>
      }
    </section>
  `,
})
export class KeybindMapComponent {
  readonly store = inject(GivecmdStore);
  readonly filter = signal<StatusFilter>('all');
  readonly query = signal('');
  readonly editingKey = signal<string | null>(null);
  readonly draft = signal<BindDraft>(DEFAULT_BIND_DRAFT);
  readonly keyName = displayKeyName;
  readonly text = commandText;

  private readonly groups = computed(() => {
    const binds = this.store.binds();
    const conflicts = duplicateKeys(binds);
    const extra = extraKeysFromBinds(binds.map((bind) => sanitizeKey(bind.key)));
    const groups = extra.length ? [...KEY_GROUPS, { id: 'extra', title: 'ปุ่มอื่นๆ จากไฟล์', keys: extra }] : KEY_GROUPS;
    return groups.map((group) => ({
      id: group.id,
      title: group.title,
      rows: group.keys.map((key) => {
        const matches = binds.filter((bind) => sanitizeKey(bind.key) === key);
        return {
          key,
          bind: matches[0] as SavedBind | undefined,
          bound: matches.length > 0,
          conflict: conflicts.has(key),
          hint: keyHint(key),
        };
      }),
    }));
  });

  readonly counts = computed(() => {
    const rows = this.groups().flatMap((group) => group.rows);
    return {
      bound: rows.filter((row) => row.bound).length,
      unbound: rows.filter((row) => !row.bound).length,
      conflict: rows.filter((row) => row.conflict).length,
    };
  });

  readonly filters = computed<{ id: StatusFilter; label: string }[]>(() => {
    const c = this.counts();
    return [
      { id: 'all', label: 'ทั้งหมด' },
      { id: 'bound', label: `ตั้งแล้ว (${c.bound})` },
      { id: 'unbound', label: `ยังไม่ตั้ง (${c.unbound})` },
      { id: 'conflict', label: `ซ้ำ/ชนปุ่ม (${c.conflict})` },
      { id: 'free', label: 'ปุ่มว่างแนะนำ' },
    ];
  });

  readonly visibleGroups = computed(() => {
    const filter = this.filter();
    const needle = this.query().trim().toLowerCase();
    return this.groups()
      .map((group) => ({
        ...group,
        rows: group.rows.filter((row) => {
          if (filter === 'bound' && !row.bound) return false;
          if (filter === 'unbound' && row.bound) return false;
          if (filter === 'conflict' && !row.conflict) return false;
          if (filter === 'free' && (row.bound || !isRecommendedFreeKey(row.key))) return false;
          const haystack = [
            row.key,
            row.bind?.mode === 'alias' ? row.bind.aliasName : '',
            row.bind?.label ?? '',
            commandText(row.bind),
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(needle);
        }),
      }))
      .filter((group) => group.rows.length > 0);
  });

  readonly editorOutput = computed(() => buildBindOutput(this.draft(), this.draft().commands));

  openEditor(key: string): void {
    const existing = this.store.binds().find((bind) => sanitizeKey(bind.key) === key);
    this.editingKey.set(key);
    this.draft.set(
      existing
        ? {
            key,
            mode: existing.mode,
            aliasName: existing.aliasName,
            commands: existing.commands,
            commandsLocked: true,
            cvar: existing.cvar,
            value1: existing.value1,
            value2: existing.value2,
            label: existing.label,
            editingId: existing.id,
          }
        : { ...DEFAULT_BIND_DRAFT, key, commandsLocked: true },
    );
  }

  // the row owns the key; the builder's key field cannot move the bind to another key
  setDraft(next: BindDraft): void {
    this.draft.set({ ...next, key: this.editingKey() ?? next.key });
  }

  useQueue(line: string): void {
    this.draft.update((current) => ({ ...current, commands: line, commandsLocked: true, mode: 'bind' }));
  }

  saveEditor(): void {
    const key = this.editingKey();
    const draft = this.draft();
    if (!key || !this.editorOutput()) return;
    this.store.saveMappedBind({
      id: draft.editingId ?? `${Date.now()}`,
      key,
      mode: draft.mode,
      aliasName: draft.aliasName,
      commands: draft.commands,
      cvar: draft.cvar,
      value1: draft.value1,
      value2: draft.value2,
      label: draft.label.trim(),
      savedAt: Date.now(),
    });
    this.editingKey.set(null);
  }
}
