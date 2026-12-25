import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  CONSOLE_CATEGORIES,
  HIGHLIGHT_GROUPS,
  commandQueueId,
  consoleCommands,
  matchesConsoleQuery,
  type ConsoleCategoryId,
  type ConsoleCommand,
} from '../data/consoleCommands';
import { items } from '../data/items';
import { sandboxGroups, type SandboxCommand } from '../data/sandbox';
import { GivecmdStore } from '../givecmd.store';
import { IconComponent } from './icon.component';
import { ItemTileComponent } from './item-tile.component';

const PAGE_SIZE = 80;

type CheatFilter = 'all' | 'safe' | 'cheat';
type KindFilter = 'all' | 'command' | 'convar';
type CategoryFilter = ConsoleCategoryId | 'recommended' | 'all';

const byName = new Map(consoleCommands.map((entry) => [entry.name, entry]));

// "คำสั่งเสริม" tab: event items, curated sandbox commands, and the full console catalog
@Component({
  selector: 'gc-sandbox-panel',
  imports: [IconComponent, ItemTileComponent, NgTemplateOutlet],
  host: { style: 'display: contents' },
  templateUrl: './sandbox-panel.component.html',
})
export class SandboxPanelComponent {
  readonly store = inject(GivecmdStore);

  readonly categories = CONSOLE_CATEGORIES;
  readonly cheatFilters: { id: CheatFilter; label: string }[] = [
    { id: 'all', label: 'ทั้งหมด' },
    { id: 'safe', label: 'ไม่ต้อง Cheat' },
    { id: 'cheat', label: 'Cheat เท่านั้น' },
  ];
  readonly kindFilters: { id: KindFilter; label: string }[] = [
    { id: 'all', label: 'ทุกชนิด' },
    { id: 'command', label: 'คำสั่ง (Command)' },
    { id: 'convar', label: 'ค่าตั้ง (ConVar)' },
  ];
  readonly eventItems = items.filter((item) => item.slot === 'Other');
  readonly curated = sandboxGroups.map((group) => ({
    ...group,
    commands: group.commands.map((entry) => ({ entry, catalog: byName.get(entry.command.split(' ')[0]) })),
  }));
  readonly highlights = HIGHLIGHT_GROUPS.map((group) => ({
    ...group,
    commands: consoleCommands.filter((entry) => entry.highlighted && entry.category === group.id),
  }));

  readonly category = signal<CategoryFilter>('recommended');
  readonly query = signal('');
  readonly cheatFilter = signal<CheatFilter>('all');
  readonly kindFilter = signal<KindFilter>('all');
  readonly visibleCount = signal(PAGE_SIZE);

  readonly filtered = computed(() => {
    const query = this.query();
    const searching = Boolean(query.trim());
    const category = this.category();
    const cheat = this.cheatFilter();
    const kind = this.kindFilter();
    return consoleCommands.filter((entry) => {
      if (!searching && category !== 'all' && category !== 'recommended' && entry.category !== category) return false;
      if (cheat === 'safe' && entry.isCheat) return false;
      if (cheat === 'cheat' && !entry.isCheat) return false;
      if (kind !== 'all' && entry.kind !== kind) return false;
      return matchesConsoleQuery(entry, query);
    });
  });

  // the recommended view shows curated groups until any filter is touched
  readonly showCatalog = computed(
    () =>
      this.category() !== 'recommended' ||
      Boolean(this.query().trim()) ||
      this.cheatFilter() !== 'all' ||
      this.kindFilter() !== 'all',
  );
  readonly visibleRows = computed(() => this.filtered().slice(0, this.visibleCount()));
  readonly countLabel = computed(() =>
    this.showCatalog() ? `${Math.min(this.visibleCount(), this.filtered().length)} / ${this.filtered().length}` : 'แนะนำ',
  );

  private resetPage(): void {
    this.visibleCount.set(PAGE_SIZE);
  }

  setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.resetPage();
  }

  setCategory(id: CategoryFilter): void {
    this.category.set(id);
    this.resetPage();
  }

  setCheat(id: CheatFilter): void {
    this.cheatFilter.set(id);
    this.resetPage();
  }

  setKind(id: KindFilter): void {
    this.kindFilter.set(id);
    this.resetPage();
  }

  more(): void {
    this.visibleCount.update((value) => value + PAGE_SIZE);
  }

  queued(entry: ConsoleCommand): number {
    return this.store.queuedQty()[commandQueueId(entry.copyText)] ?? 0;
  }

  // curated cards carry arguments (e.g. "citadel_give_gold 9999") the catalog entry lacks
  private asCommand(entry: SandboxCommand, catalog: ConsoleCommand | undefined): ConsoleCommand {
    if (catalog) return { ...catalog, copyText: entry.command };
    return {
      name: entry.command.split(' ')[0],
      kind: 'command',
      isCheat: false,
      cheatUnknown: false,
      category: 'setup',
      defaultValue: '',
      flags: '',
      description: '',
      thaiDescription: entry.hint,
      source: '',
      inBinaryDump: true,
      copyText: entry.command,
      usageHint: entry.command,
      highlighted: false,
    };
  }

  curatedSelect(entry: SandboxCommand, catalog: ConsoleCommand | undefined): void {
    if (catalog) void this.store.handleConsoleCommand(this.asCommand(entry, catalog));
    else void this.store.copyCommand(entry.command);
  }

  curatedBind(entry: SandboxCommand, catalog: ConsoleCommand | undefined): void {
    this.store.sendCommandToBind(this.asCommand(entry, catalog));
  }
}
