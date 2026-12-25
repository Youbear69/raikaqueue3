import { Component, HostListener, inject } from '@angular/core';
import { GivecmdStore } from '../givecmd.store';

// "วิธีใช้" guide: how to open the Deadlock console and use the copied commands.
// Opens while store.helpOpen is true. Text only — update it here when the game changes.
@Component({
  selector: 'gc-help-guide',
  host: { style: 'display: contents' },
  template: `
    <div class="fb-scrim" data-testid="help-guide" (click)="close()">
      <section class="fb-card help-card" role="dialog" aria-label="วิธีใช้" (click)="$event.stopPropagation()">
        <h2 class="m-0 text-lg">วิธีใช้</h2>

        <h3 class="help-head">1. เปิดคอนโซลในเกม (ทำครั้งเดียว)</h3>
        <ol class="help-list">
          <li>เปิด Deadlock ไปที่ Settings แล้วเลือกแท็บ Options</li>
          <li>เปิดตัวเลือกคอนโซล (Dev command console)</li>
          <li>กด <kbd class="help-key">F7</kbd> เพื่อเปิดหรือปิดคอนโซล</li>
        </ol>
        <p class="hint m-0">ถ้ากด F7 แล้วไม่ขึ้น ลองตามนี้</p>
        <ul class="help-list help-sub" data-testid="help-console-fix">
          <li>
            ใน Steam คลิกขวาที่ Deadlock เลือก Properties พิมพ์ <span class="mono">-console</span> ในช่อง Launch Options
            แล้วเปิดเกมใหม่
          </li>
          <li>บางเครื่องเกมไม่รับปุ่ม F7 ให้เปลี่ยนปุ่มเปิดคอนโซลในหน้าตั้งค่าปุ่มของเกมเป็นปุ่มอื่น เช่น F9</li>
        </ul>

        <h3 class="help-head">2. เปิดโหมดที่ใช้คำสั่งได้</h3>
        <ol class="help-list">
          <li>เข้าโหมด Sandbox (โหมดทดสอบฮีโร่) คำสั่งเสกไอเท็มใช้ในแมตช์ปกติไม่ได้</li>
          <li>
            เปิดคอนโซลแล้วพิมพ์คำสั่งนี้ 1 ครั้ง
            <button type="button" class="help-cmd mono" data-testid="help-copy-cheats" (click)="store.copyCommand('sv_cheats true')">
              sv_cheats true
            </button>
          </li>
        </ol>

        <h3 class="help-head">3. ใช้คำสั่งจากเว็บนี้</h3>
        <ol class="help-list">
          <li>กดเลือกไอเท็ม ไอเท็มจะเข้า "รายการที่เลือก"</li>
          <li>กด "คัดลอกทั้งหมด"</li>
          <li>ในเกม กด F7 กด Ctrl+V เพื่อวาง แล้วกด Enter</li>
        </ol>
        <p class="hint m-0">
          โหมด "คัดลอกทันที" คัดลอกคำสั่งตั้งแต่กดไอเท็ม แท็บ "คำสั่งเสริม" มีคำสั่งอื่นของ Sandbox
          แท็บ "คีย์ลัด" ผูกคำสั่งกับปุ่มและส่งออกเป็น autoexec.cfg
        </p>

        <h3 class="help-head">ใช้ไม่ได้</h3>
        <p class="hint m-0">
          เช็กว่าอยู่ในโหมด Sandbox และพิมพ์ sv_cheats true แล้ว ถ้ายังไม่ได้ กด "แจ้งปัญหา" ที่ไอเท็มหรือคำสั่งนั้น
          คำสั่งอาจเปลี่ยนหลังเกมอัปเดต
        </p>

        <div class="fb-foot">
          <span></span>
          <button type="button" class="primary-btn" data-testid="help-close" (click)="close()">ปิด</button>
        </div>
      </section>
    </div>
  `,
})
export class HelpGuideComponent {
  readonly store = inject(GivecmdStore);

  @HostListener('document:keydown.escape')
  close(): void {
    this.store.helpOpen.set(false);
  }
}
