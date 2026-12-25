import { Component, computed, inject, signal } from '@angular/core';
import { itemsById } from '../data/items';
import { GivecmdStore } from '../givecmd.store';
import { formatCommandPreview } from '../lib/commands';
import { monogram } from '../lib/filter';
import { PREFIX_COMMANDS, isImbueItem, type BuilderEntry, type Item } from '../types';
import { BindBuilderComponent } from './bind-builder.component';
import { IconComponent } from './icon.component';

// Right-hand panel: the selected list, copy-all, bind builder, prefixes and saved sets.
// Rendered twice (desktop side panel + mobile drawer); all state is in the store.
@Component({
  selector: 'gc-inspect-panel',
  imports: [BindBuilderComponent, IconComponent],
  host: { style: 'display: contents' },
  templateUrl: './inspect-panel.component.html',
})
export class InspectPanelComponent {
  readonly store = inject(GivecmdStore);
  readonly failedId = signal<string | null>(null);
  readonly presetName = signal('');
  readonly prefixCommands = PREFIX_COMMANDS;
  readonly slotChoices = [0, 1, 2, 3];
  readonly mono = monogram;
  readonly preview = formatCommandPreview;
  readonly isImbue = isImbueItem;

  readonly bindFallback = computed(() => this.store.commandLine() || this.store.selectedCommand());
  readonly bindPlaceholder = computed(
    () => this.bindFallback() || 'ยังไม่มีคำสั่งในรายการ เลือกไอเท็มหรือใส่คำสั่งเอง',
  );

  itemOf(entry: BuilderEntry): Item | undefined {
    return entry.command ? undefined : itemsById.get(entry.id);
  }

  onDrop(event: DragEvent): void {
    event.stopPropagation();
    this.store.panelDrop(event);
  }

  onBindToggle(event: Event): void {
    this.store.bindOpen.set((event.target as HTMLDetailsElement).open);
  }

  savePreset(): void {
    this.store.savePreset(this.presetName());
    this.presetName.set('');
  }

  report(entry: BuilderEntry): void {
    if (entry.command) this.store.reportCommand(entry.command);
    else this.store.reportItem(entry.id);
  }
}
