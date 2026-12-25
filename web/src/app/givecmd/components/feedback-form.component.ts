import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { FEEDBACK_TEXT_MAX, QueueService, type FeedbackKind } from '../../services/queue.service';
import { GivecmdStore } from '../givecmd.store';

const LAST_SENT_KEY = 'giveitem-copy-feedback-sent';
const COOLDOWN_MS = 30_000;

// Report form: "this item / command does not work" or a general comment.
// Opens whenever store.feedback is set (null = general comment).
@Component({
  selector: 'gc-feedback-form',
  host: { style: 'display: contents' },
  template: `
    <div class="fb-scrim" data-testid="feedback-form" (click)="close()">
      <form class="fb-card" (click)="$event.stopPropagation()" (submit)="send($event)">
        <h2 class="m-0 text-lg">แสดงความคิดเห็น / แจ้งปัญหา</h2>
        @if (sent()) {
          <p class="m-0" data-testid="feedback-sent">ส่งแล้ว ขอบคุณที่ช่วยแจ้ง</p>
          <div class="fb-foot">
            <span></span>
            <button type="button" class="primary-btn" (click)="close()">ปิด</button>
          </div>
        } @else {
          <div class="fb-kinds" role="group" aria-label="ประเภท">
            @for (k of kinds; track k.id) {
              <button type="button" class="tool-btn" [attr.aria-pressed]="kind() === k.id" [attr.data-testid]="'feedback-kind-' + k.id" (click)="kind.set(k.id)">
                {{ k.label }}
              </button>
            }
          </div>
          <label class="grid gap-1">
            <span class="hint">ไอเท็มหรือคำสั่งที่เกี่ยวข้อง (เว้นว่างได้)</span>
            <input
              class="search-input fb-target mono"
              [value]="target()"
              maxlength="200"
              placeholder="เช่น upgrade_glass_cannon"
              data-testid="feedback-target"
              (input)="target.set($any($event.target).value)"
            />
          </label>
          <label class="grid gap-1">
            <span class="hint">รายละเอียด {{ kind() === 'other' ? '' : '(เว้นว่างได้)' }}</span>
            <textarea
              class="search-input fb-text"
              [value]="text()"
              [attr.maxlength]="max"
              placeholder="เช่น พิมพ์คำสั่งแล้วไม่ได้ไอเท็ม หรือขึ้นข้อความว่าอะไร"
              data-testid="feedback-text"
              (input)="text.set($any($event.target).value)"
            ></textarea>
          </label>
          @if (error()) {
            <p class="fb-error m-0" data-testid="feedback-error">{{ error() }}</p>
          }
          <div class="fb-foot">
            <span class="hint">{{ text().length }} / {{ max }}</span>
            <div class="flex gap-2">
              <button type="button" class="ghost-btn" (click)="close()">ยกเลิก</button>
              <button type="submit" class="primary-btn" data-testid="feedback-send" [disabled]="busy()">
                {{ busy() ? 'กำลังส่ง...' : 'ส่ง' }}
              </button>
            </div>
          </div>
        }
      </form>
    </div>
  `,
})
export class FeedbackFormComponent implements OnInit {
  private readonly svc = inject(QueueService);
  private readonly store = inject(GivecmdStore);

  readonly kinds: { id: FeedbackKind; label: string }[] = [
    { id: 'broken', label: 'ใช้คำสั่งไม่ได้' },
    { id: 'wrong', label: 'ข้อมูลผิด' },
    { id: 'other', label: 'อื่น ๆ' },
  ];
  readonly max = FEEDBACK_TEXT_MAX;
  readonly kind = signal<FeedbackKind>('other');
  readonly target = signal('');
  readonly text = signal('');
  readonly busy = signal(false);
  readonly sent = signal(false);
  readonly error = signal('');
  private targetName = '';

  ngOnInit(): void {
    const about = this.store.feedback();
    if (about) {
      this.kind.set('broken');
      this.target.set(about.target);
      this.targetName = about.targetName;
    }
  }

  @HostListener('document:keydown.escape')
  close(): void {
    this.store.feedback.set(undefined);
  }

  async send(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    const text = this.text().trim();
    const target = this.target().trim();
    if (this.kind() === 'other' ? !text : !text && !target) {
      this.error.set(this.kind() === 'other' ? 'กรุณาพิมพ์รายละเอียด' : 'กรุณาระบุไอเท็ม/คำสั่ง หรือพิมพ์รายละเอียด');
      return;
    }
    // rules cannot rate-limit, so slow repeat sends down here
    const wait = COOLDOWN_MS - (Date.now() - Number(localStorage.getItem(LAST_SENT_KEY) ?? 0));
    if (wait > 0) {
      this.error.set(`เพิ่งส่งไป รออีก ${Math.ceil(wait / 1000)} วินาทีแล้วลองใหม่`);
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      // keep the item name only while the target is still the item the form was opened for
      const name = target === this.store.feedback()?.target ? this.targetName : '';
      await this.svc.sendFeedback(this.kind(), text, target, name);
      localStorage.setItem(LAST_SENT_KEY, String(Date.now()));
      this.sent.set(true);
    } catch {
      this.error.set('ส่งไม่สำเร็จ ลองใหม่อีกครั้ง');
    } finally {
      this.busy.set(false);
    }
  }
}
