import { Component, inject, input, signal } from '@angular/core';
import { GivecmdStore } from '../givecmd.store';
import { monogram } from '../lib/filter';
import type { Item } from '../types';
import { IconComponent } from './icon.component';

@Component({
  selector: 'gc-item-tile',
  imports: [IconComponent],
  host: { style: 'display: contents' },
  template: `
    @let it = item();
    @let qty = store.queuedQty()[it.id] ?? 0;
    <button
      type="button"
      draggable="true"
      class="item-tile"
      [class.is-disabled]="it.isDisabled"
      [class.is-selected]="store.selected()?.id === it.id"
      [class.is-copied]="store.copiedItemId() === it.id"
      [class.is-queued]="qty > 0"
      [attr.data-testid]="'tile-' + it.id"
      (click)="onClick()"
      (dragstart)="onDragStart($event)"
      (dragend)="onDragEnd()"
    >
      <div class="tile-art" [class]="store.nodItemId() === it.id ? store.nodClass() : ''">
        @if (it.imageUrl && !failed()) {
          <img
            [src]="it.imageUrl"
            [alt]="it.name"
            referrerpolicy="no-referrer"
            loading="lazy"
            draggable="false"
            (error)="failed.set(true)"
          />
        } @else {
          <div class="tile-fallback">{{ mono(it.name) }}</div>
        }
        @if (tier(); as t) {
          <span class="tier-pill">T{{ t }}</span>
        }
        @if (qty > 0) {
          <span class="qty-badge" [attr.data-testid]="'tile-qty-' + it.id">
            @if (qty === 1) {
              <gc-icon name="check" [size]="12" [bold]="true" />
            } @else {
              ×{{ qty }}
            }
          </span>
        }
      </div>
      <p class="tile-name">{{ it.name }}</p>
    </button>
  `,
})
export class ItemTileComponent {
  readonly store = inject(GivecmdStore);
  readonly item = input.required<Item>();
  readonly tier = input<number | null>(null);
  readonly failed = signal(false);
  readonly mono = monogram;

  // a drag ends with a click on some browsers; swallow that one
  private dragged = false;

  onClick(): void {
    if (this.dragged) {
      this.dragged = false;
      return;
    }
    void this.store.handleTile(this.item());
  }

  onDragStart(event: DragEvent): void {
    this.dragged = true;
    event.dataTransfer?.setData('text/plain', this.item().id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy';
    this.store.draggingId.set(this.item().id);
  }

  onDragEnd(): void {
    this.store.draggingId.set(null);
    this.store.dropActive.set(false);
    setTimeout(() => (this.dragged = false), 0);
  }
}
