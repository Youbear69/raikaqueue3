import { Injectable, computed, effect, signal } from '@angular/core';
import { commandQueueId, type ConsoleCommand } from './data/consoleCommands';
import { items, itemsById } from './data/items';
import {
  DEFAULT_BIND_DRAFT,
  buildBindOutput,
  looksLikeBooleanConvar,
  sanitizeKey,
  type BindDraft,
  type SavedBind,
} from './lib/binds';
import {
  collidingKeys,
  importSummary,
  mergeAliases,
  mergeExtras,
  type ImportMode,
  type ParsedCfg,
  type SavedAlias,
} from './lib/cfgParse';
import { copyText } from './lib/clipboard';
import { buildCommandLine, DEFAULT_PREFIXES, giveitemCommand, withPrefixes } from './lib/commands';
import { catalogCount, groupShopItems, visibleShopItems } from './lib/filter';
import {
  loadBinds,
  loadBuilder,
  loadCfgAliases,
  loadCfgExtras,
  loadClickMode,
  loadFavorites,
  loadPresets,
  saveBinds,
  saveBuilder,
  saveCfgAliases,
  saveCfgExtras,
  saveClickMode,
  saveFavorites,
  savePresets,
} from './lib/storage';
import {
  SETUP_COMMAND,
  type BuilderEntry,
  type ClickMode,
  type Item,
  type PrefixFlags,
  type SavedPreset,
  type TabId,
} from './types';

// What a feedback report is about; null target = general comment
export interface FeedbackTarget {
  target: string;
  targetName: string;
}

// Page state for /givecmd. Provided by GivecmdComponent, so it lives and dies with the page;
// everything the user builds is persisted to localStorage.
@Injectable()
export class GivecmdStore {
  readonly tab = signal<TabId>('weapon');
  readonly query = signal('');
  readonly showDisabled = signal(false);
  readonly favoritesOnly = signal(false);
  readonly favorites = signal<string[]>(loadFavorites());
  readonly entries = signal<BuilderEntry[]>(loadBuilder().entries);
  readonly prefixes = signal<PrefixFlags>(loadBuilder().prefixes);
  readonly presets = signal<SavedPreset[]>(loadPresets());
  readonly mode = signal<ClickMode>(loadClickMode());
  readonly slots = signal<Record<string, number | null>>({});
  readonly selected = signal<Item | null>(null);
  readonly toast = signal<string | null>(null);
  readonly copiedItemId = signal<string | null>(null);
  readonly copiedCommand = signal<string | null>(null);
  readonly copiedAll = signal(false);
  readonly copiedBind = signal(false);
  readonly drawerOpen = signal(false);
  readonly draggingId = signal<string | null>(null);
  readonly dropActive = signal(false);
  readonly nodItemId = signal<string | null>(null);
  readonly nodTick = signal(0);
  readonly binds = signal<SavedBind[]>(loadBinds());
  readonly bindDraft = signal<BindDraft>(DEFAULT_BIND_DRAFT);
  readonly bindOpen = signal(false);
  readonly cfgExtras = signal<string[]>(loadCfgExtras());
  readonly cfgAliases = signal<SavedAlias[]>(loadCfgAliases());
  readonly importBanner = signal('');
  readonly helpOpen = signal(false);
  // undefined = feedback form closed
  readonly feedback = signal<FeedbackTarget | null | undefined>(undefined);

  readonly favoriteSet = computed(() => new Set(this.favorites()));
  readonly queuedQty = computed<Record<string, number>>(() =>
    Object.fromEntries(this.entries().map((entry) => [entry.id, entry.qty])),
  );
  readonly queueCount = computed(() => this.entries().reduce((sum, entry) => sum + entry.qty, 0));
  readonly shopTab = computed(() => {
    const tab = this.tab();
    return tab === 'sandbox' || tab === 'binds' ? null : tab;
  });
  readonly commandLine = computed(() => buildCommandLine(this.entries(), this.prefixes()));

  readonly visibleItems = computed(() => {
    const tab = this.shopTab();
    if (!tab) return [];
    return visibleShopItems(items, {
      tab,
      query: this.query(),
      showDisabled: this.showDisabled(),
      favoritesOnly: this.favoritesOnly(),
      favorites: this.favoriteSet(),
    });
  });

  readonly rows = computed(() => {
    const tab = this.shopTab();
    if (!tab) return [];
    const visible = this.visibleItems();
    if (!this.query().trim()) return groupShopItems(visible, tab);
    return [1, 2, 3, 4, 5]
      .map((tier) => ({
        tier,
        items: visible
          .filter((item) => (item.christmasTier ?? item.tier) === tier)
          .sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .filter((row) => row.items.length > 0);
  });

  readonly liveCount = computed(() => {
    if (this.query().trim() || this.favoritesOnly()) return this.visibleItems().length;
    return catalogCount(items, this.showDisabled());
  });

  readonly selectedSlot = computed(() => {
    const item = this.selected();
    if (!item) return null;
    return this.entries().find((entry) => entry.id === item.id)?.slot ?? this.slots()[item.id] ?? null;
  });

  readonly selectedCommand = computed(() => {
    const item = this.selected();
    return item ? withPrefixes(giveitemCommand(item.id, this.selectedSlot()), this.prefixes()) : '';
  });

  // alternating class restarts the nod animation on every trigger
  readonly nodClass = computed(() => (this.nodTick() % 2 ? 'nod-a' : 'nod-b'));

  private toastTimer = 0;
  private copiedTimer = 0;
  private nodTimer = 0;

  constructor() {
    effect(() => saveFavorites(this.favorites()));
    effect(() => saveBuilder({ entries: this.entries(), prefixes: this.prefixes() }));
    effect(() => savePresets(this.presets()));
    effect(() => saveClickMode(this.mode()));
    effect(() => saveBinds(this.binds()));
    effect(() => saveCfgExtras(this.cfgExtras()));
    effect(() => saveCfgAliases(this.cfgAliases()));
  }

  showToast(message: string): void {
    this.toast.set(message);
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.set(null), 1800);
  }

  private armCopiedReset(): void {
    clearTimeout(this.copiedTimer);
    this.copiedTimer = window.setTimeout(() => {
      this.copiedItemId.set(null);
      this.copiedCommand.set(null);
      this.copiedAll.set(false);
      this.copiedBind.set(false);
    }, 1400);
  }

  private triggerNod(itemId: string | null): void {
    this.nodItemId.set(itemId);
    this.nodTick.update((value) => value + 1);
    clearTimeout(this.nodTimer);
    this.nodTimer = window.setTimeout(() => this.nodItemId.set(null), 620);
  }

  private isNarrow(): boolean {
    return window.matchMedia('(max-width: 980px)').matches;
  }

  async copyCommand(command: string, itemId?: string): Promise<boolean> {
    const ok = await copyText(command);
    if (!ok) {
      this.showToast('คัดลอกไม่สำเร็จ ลองคัดลอกด้วยตนเอง');
      return false;
    }
    this.copiedCommand.set(command);
    if (itemId) this.copiedItemId.set(itemId);
    this.armCopiedReset();
    this.showToast(`คัดลอกแล้ว: ${command}`);
    return true;
  }

  async copyBind(command: string): Promise<void> {
    if (await this.copyCommand(command)) {
      this.copiedBind.set(true);
      this.armCopiedReset();
    }
  }

  copySetup(): void {
    void this.copyCommand(SETUP_COMMAND);
  }

  private bump(id: string, fresh: BuilderEntry): void {
    this.entries.update((current) =>
      current.some((entry) => entry.id === id)
        ? current.map((entry) => (entry.id === id ? { ...entry, qty: Math.min(20, entry.qty + 1) } : entry))
        : [...current, fresh],
    );
  }

  addToBuilder(id: string): void {
    this.bump(id, { id, qty: 1, slot: this.slots()[id] ?? null });
  }

  private addCommandToBuilder(command: string): void {
    const id = commandQueueId(command);
    this.bump(id, { id, qty: 1, slot: null, command });
  }

  async handleConsoleCommand(entry: ConsoleCommand): Promise<void> {
    this.triggerNod(commandQueueId(entry.copyText));
    if (this.mode() === 'multi') {
      this.addCommandToBuilder(entry.copyText);
      this.showToast(`เพิ่มลงรายการแล้ว: ${entry.copyText}`);
    } else {
      await this.copyCommand(entry.copyText);
      if (this.isNarrow()) this.drawerOpen.set(true);
    }
  }

  async handleTile(item: Item): Promise<void> {
    this.selected.set(item);
    this.triggerNod(item.id);
    if (this.mode() === 'multi') {
      this.addToBuilder(item.id);
      this.showToast(`เพิ่มลงรายการแล้ว: ${item.name}`);
    } else {
      await this.copyCommand(this.selectedCommand(), item.id);
      if (this.isNarrow()) this.drawerOpen.set(true);
    }
  }

  private dropItem(id: string): void {
    const item = itemsById.get(id);
    if (!item) return;
    this.selected.set(item);
    this.addToBuilder(id);
    this.triggerNod(id);
    this.showToast(`เพิ่มลงรายการแล้ว: ${item.name}`);
  }

  panelDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    this.dropActive.set(true);
  }

  panelDrop(event: DragEvent): void {
    event.preventDefault();
    const id = event.dataTransfer?.getData('text/plain') || this.draggingId();
    this.dropActive.set(false);
    this.draggingId.set(null);
    if (id) this.dropItem(id);
  }

  toggleFavorite(id: string): void {
    this.favorites.update((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  changeQty(id: string, qty: number): void {
    if (qty <= 0) {
      this.removeEntry(id);
      return;
    }
    this.entries.update((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, qty: Math.min(20, qty) } : entry)),
    );
  }

  changeSlot(id: string, slot: number | null): void {
    this.slots.update((current) => ({ ...current, [id]: slot }));
    this.entries.update((current) => current.map((entry) => (entry.id === id ? { ...entry, slot } : entry)));
  }

  removeEntry(id: string): void {
    this.entries.update((current) => current.filter((entry) => entry.id !== id));
  }

  clearEntries(): void {
    this.entries.set([]);
    this.showToast('ล้างทั้งหมดแล้ว');
  }

  togglePrefix(key: keyof PrefixFlags): void {
    this.prefixes.update((current) => ({ ...current, [key]: !current[key] }));
  }

  async copyAll(): Promise<void> {
    const line = this.commandLine();
    if (!line) {
      this.showToast('ยังไม่มีคำสั่งให้คัดลอก');
      return;
    }
    if (!(await copyText(line))) {
      this.showToast('คัดลอกไม่สำเร็จ ลองคัดลอกด้วยตนเอง');
      return;
    }
    this.copiedAll.set(true);
    this.armCopiedReset();
    this.showToast(`คัดลอกแล้ว: ${line}`);
  }

  // ---- presets ----
  savePreset(name: string): void {
    const entries = this.entries();
    if (entries.length === 0) {
      this.showToast('ยังไม่มีชุดคำสั่งให้บันทึก');
      return;
    }
    const preset: SavedPreset = {
      id: `${Date.now()}`,
      name: name.trim() || `ชุดคำสั่ง ${this.presets().length + 1}`,
      entries,
      prefixes: this.prefixes(),
      savedAt: Date.now(),
    };
    this.presets.update((current) => [preset, ...current]);
    this.showToast('บันทึกชุดคำสั่งแล้ว');
  }

  loadPreset(id: string): void {
    const preset = this.presets().find((entry) => entry.id === id);
    if (!preset) return;
    this.entries.set(preset.entries);
    this.prefixes.set({ ...DEFAULT_PREFIXES, ...preset.prefixes });
    this.showToast('โหลดชุดคำสั่งแล้ว');
  }

  deletePreset(id: string): void {
    this.presets.update((current) => current.filter((preset) => preset.id !== id));
  }

  // ---- binds ----
  private rememberAlias(bind: SavedBind): void {
    if (bind.mode !== 'alias') return;
    this.cfgAliases.update((current) => [
      ...current.filter((alias) => alias.name !== bind.aliasName),
      { name: bind.aliasName, commands: bind.commands },
    ]);
  }

  private currentBindCommands(): string {
    const draft = this.bindDraft();
    if (draft.commandsLocked && draft.commands.trim()) return draft.commands.trim();
    return this.commandLine() || this.selectedCommand() || draft.commands.trim();
  }

  // useDraftCommands: the bind tab saves exactly what is typed; the side panel falls back to the list
  saveCurrentBind(useDraftCommands: boolean): void {
    const current = this.bindDraft();
    const commands = useDraftCommands ? current.commands.trim() : this.currentBindCommands();
    const draft = { ...current, commands, commandsLocked: true };
    const output = buildBindOutput(draft, commands);
    const key = sanitizeKey(draft.key);
    if (!output || !key) {
      this.showToast('ยังสร้างคำสั่ง bind ไม่ได้');
      return;
    }
    const saved: SavedBind = {
      id: draft.editingId ?? `${Date.now()}`,
      key,
      mode: draft.mode,
      aliasName: draft.aliasName,
      commands,
      cvar: draft.cvar,
      value1: draft.value1,
      value2: draft.value2,
      label: draft.label.trim(),
      savedAt: Date.now(),
    };
    this.binds.update((list) => [saved, ...list.filter((entry) => entry.id !== saved.id)]);
    this.bindDraft.set({ ...draft, key, editingId: saved.id });
    this.rememberAlias(saved);
    this.showToast('บันทึกคีย์ลัดแล้ว');
  }

  importCfg(parsed: ParsedCfg, mode: ImportMode): void {
    const collisions = collidingKeys(this.binds(), parsed.binds);
    if (mode === 'replace') {
      this.binds.set(parsed.binds);
      this.cfgAliases.set(parsed.aliases);
      this.cfgExtras.set(parsed.extras);
    } else {
      this.binds.update((current) => [...parsed.binds, ...current]);
      this.cfgAliases.update((current) => mergeAliases(current, parsed.aliases));
      this.cfgExtras.update((current) => mergeExtras(current, parsed.extras));
    }
    const warning = mode === 'merge' && collisions.length ? ` พบปุ่มชนกัน: ${collisions.join(', ')}` : '';
    const message = `${importSummary(parsed)}${warning}`;
    this.importBanner.set(message);
    this.showToast(message);
  }

  saveMappedBind(bind: SavedBind): void {
    this.binds.update((current) => [
      bind,
      ...current.filter((entry) => entry.id !== bind.id && sanitizeKey(entry.key) !== bind.key),
    ]);
    this.rememberAlias(bind);
    this.showToast(`บันทึกปุ่ม ${bind.key} แล้ว`);
  }

  clearMappedKey(key: string): void {
    this.binds.update((current) => current.filter((entry) => sanitizeKey(entry.key) !== key));
    this.showToast(`ล้างปุ่ม ${key} แล้ว`);
  }

  editBind(bind: SavedBind): void {
    this.bindDraft.set({
      key: bind.key,
      mode: bind.mode,
      aliasName: bind.aliasName,
      commands: bind.commands,
      commandsLocked: true,
      cvar: bind.cvar,
      value1: bind.value1,
      value2: bind.value2,
      label: bind.label,
      editingId: bind.id,
    });
    this.showToast('โหลดคีย์ลัดมาแก้ไขแล้ว');
  }

  deleteBind(id: string): void {
    this.binds.update((current) => current.filter((entry) => entry.id !== id));
    this.showToast('ลบคีย์ลัดแล้ว');
  }

  sendCommandToBind(entry: ConsoleCommand): void {
    const booleanToggle = looksLikeBooleanConvar(entry.defaultValue, entry.kind);
    this.bindDraft.update((current) => ({
      ...current,
      mode: booleanToggle ? 'toggle' : 'bind',
      commands: entry.copyText,
      commandsLocked: true,
      cvar: booleanToggle ? entry.name : current.cvar,
      value1: '0',
      value2: '1',
      label: entry.thaiDescription,
      editingId: null,
    }));
    this.bindOpen.set(true);
    if (this.isNarrow()) this.drawerOpen.set(true);
    this.showToast(`ส่งไปผูกปุ่มแล้ว: ${entry.name}`);
  }

  // ---- feedback ----
  reportItem(id: string): void {
    this.feedback.set({ target: id, targetName: itemsById.get(id)?.name ?? '' });
  }

  reportCommand(command: string): void {
    this.feedback.set({ target: command, targetName: '' });
  }
}
