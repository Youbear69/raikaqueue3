import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { QueueService, type Feedback, type FeedbackKind } from '../services/queue.service';

type StatusFilter = 'open' | 'done' | 'all';

const KIND_LABEL: Record<FeedbackKind, string> = {
  broken: 'ใช้คำสั่งไม่ได้',
  wrong: 'ข้อมูลผิด',
  other: 'อื่น ๆ',
};

// Admin inbox for reports sent from /givecmd. The fix itself is made in
// web/src/app/givecmd/data (items.json / consoleCommands.json); this page only tracks them.
@Component({
  selector: 'feedback-page',
  imports: [DatePipe],
  templateUrl: './feedback.component.html',
  // Reuses the master page styles (cards, rows, inputs)
  styleUrl: '../master/master.component.css',
  styles: `
    .master-container {
      max-width: none;
      margin: 0;
    }
    .fb-chip {
      border-radius: 999px;
    }
    .fb-chip.on {
      background: var(--badge-green);
    }
    .fb-target {
      font-family: ui-monospace, Consolas, monospace;
      overflow-wrap: anywhere;
    }
    .fb-text {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    .fb-done td {
      color: var(--text-gray);
    }
    .fb-nowrap {
      white-space: nowrap;
    }
  `,
})
export class FeedbackComponent {
  readonly svc = inject(QueueService);
  readonly kindLabel = KIND_LABEL;
  readonly kindIds: FeedbackKind[] = ['broken', 'wrong', 'other'];
  readonly statusFilters: { id: StatusFilter; label: string }[] = [
    { id: 'open', label: 'รอแก้' },
    { id: 'done', label: 'แก้แล้ว' },
    { id: 'all', label: 'ทั้งหมด' },
  ];

  readonly status = signal<StatusFilter>('open');
  readonly kind = signal<FeedbackKind | 'all'>('all');
  readonly target = signal<string | null>(null);
  // id awaiting the second click of a delete
  readonly confirmDelete = signal<string | null>(null);

  readonly openCount = computed(() => this.svc.feedback().filter((f) => f.status === 'open').length);

  // open reports per item / command, most reported first
  readonly byTarget = computed(() => {
    const map = new Map<string, { target: string; name: string; count: number }>();
    for (const f of this.svc.feedback()) {
      if (f.status !== 'open' || !f.target) continue;
      const row = map.get(f.target) ?? { target: f.target, name: f.targetName ?? '', count: 0 };
      row.count += 1;
      map.set(f.target, row);
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  });

  readonly rows = computed(() => {
    const status = this.status();
    const kind = this.kind();
    const target = this.target();
    return this.svc.feedback().filter(
      (f) =>
        (status === 'all' || f.status === status) &&
        (kind === 'all' || f.kind === kind) &&
        (target === null || f.target === target),
    );
  });

  toggleTarget(target: string): void {
    this.target.set(this.target() === target ? null : target);
  }

  toggleStatus(f: Feedback): void {
    this.svc.setFeedbackStatus(f.id, f.status === 'open' ? 'done' : 'open');
  }

  remove(f: Feedback): void {
    if (this.confirmDelete() !== f.id) {
      this.confirmDelete.set(f.id);
      return;
    }
    this.svc.deleteFeedback(f.id);
    this.confirmDelete.set(null);
  }
}
