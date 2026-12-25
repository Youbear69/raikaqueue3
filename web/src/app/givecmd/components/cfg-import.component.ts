import { Component, output, signal } from '@angular/core';
import { importSummary, parseAutoexec, type ImportMode, type ParsedCfg } from '../lib/cfgParse';
import { IconComponent } from './icon.component';

@Component({
  selector: 'gc-cfg-import',
  imports: [IconComponent],
  host: { style: 'display: contents' },
  template: `
    <section class="sandbox-group" data-testid="cfg-import-panel">
      <h2 class="m-0 mb-2 text-lg">นำเข้า autoexec.cfg</h2>
      <p class="hint mt-0 mb-3">
        อัปโหลดไฟล์ .cfg หรือ .txt รวมถึงกรณีที่บันทึกเป็น autoexec.cfg.txt หรือวางข้อความ cfg โดยตรง
        เลือกโหมดรวมกับรายการเดิม หรือแทนที่ทั้งหมดก่อนนำเข้า
      </p>
      <div
        class="cfg-dropzone"
        [class.is-active]="dropActive()"
        data-testid="cfg-dropzone"
        (dragover)="$event.preventDefault(); dropActive.set(true)"
        (dragleave)="dropActive.set(false)"
        (drop)="onDrop($event)"
      >
        <gc-icon name="upload" [size]="18" />
        <p class="m-0">ลากไฟล์มาวางที่นี่ หรือเลือกไฟล์จากเครื่อง</p>
        <button type="button" class="ghost-btn" data-testid="cfg-upload-btn" (click)="file.click()">
          เลือกไฟล์ autoexec.cfg
        </button>
        <input #file type="file" accept=".cfg,.txt,text/plain" hidden data-testid="cfg-file-input" (change)="onPick(file)" />
      </div>
      <div class="bind-actions mt-3">
        <button type="button" class="ghost-btn" [attr.aria-pressed]="pasteOpen()" data-testid="cfg-paste-toggle" (click)="pasteOpen.set(!pasteOpen())">
          วางข้อความ cfg
        </button>
      </div>
      @if (pasteOpen()) {
        <div class="cfg-paste" data-testid="cfg-paste-panel">
          <textarea
            #paste
            class="search-input bind-commands"
            placeholder="วางเนื้อหา autoexec.cfg ที่นี่"
            data-testid="cfg-paste-input"
          ></textarea>
          <button type="button" class="ghost-btn" data-testid="cfg-paste-parse" (click)="readText(paste.value, 'ข้อความที่วาง')">
            อ่านข้อความ
          </button>
        </div>
      }
      <div class="mode-toggle bind-import-modes" role="group" aria-label="โหมดนำเข้า">
        <button type="button" [attr.aria-pressed]="mode() === 'merge'" data-testid="cfg-mode-merge" (click)="mode.set('merge')">
          รวมกับรายการเดิม
        </button>
        <button type="button" [attr.aria-pressed]="mode() === 'replace'" data-testid="cfg-mode-replace" (click)="mode.set('replace')">
          แทนที่ทั้งหมด
        </button>
      </div>
      @if (error()) {
        <p class="console-doc-note">{{ error() }}</p>
      }
      @if (pending(); as p) {
        <div class="cfg-import-preview" data-testid="cfg-import-preview">
          <p class="hint m-0">พร้อมนำเข้าจาก {{ sourceLabel() }}: {{ summary(p) }}</p>
          <button type="button" class="primary-btn" data-testid="cfg-import-apply" (click)="apply(p)">นำเข้าไฟล์</button>
        </div>
      }
      <p class="hint" data-testid="cfg-import-note">
        autoexec.cfg แสดงเฉพาะคำสั่ง bind ในไฟล์นี้ ไม่รวมปุ่มจากเมนูเกมที่เก็บใน user_keys_0_slot0.vcfg
        ป้ายปุ่มเกมหลักเป็นเพียงคำใบ้สำหรับอ้างอิง ไม่ได้อ่านค่าปุ่มจริงจากเกม
      </p>
    </section>
  `,
})
export class CfgImportComponent {
  readonly imported = output<{ parsed: ParsedCfg; mode: ImportMode }>();

  readonly mode = signal<ImportMode>('merge');
  readonly pasteOpen = signal(false);
  readonly pending = signal<ParsedCfg | null>(null);
  readonly sourceLabel = signal('');
  readonly dropActive = signal(false);
  readonly error = signal('');

  summary(parsed: ParsedCfg): string {
    return importSummary(parsed).replace('นำเข้าแล้ว: ', '');
  }

  readText(text: string, label: string): void {
    try {
      this.pending.set(parseAutoexec(text));
      this.sourceLabel.set(label);
      this.error.set('');
    } catch {
      this.pending.set(null);
      this.error.set('อ่านไฟล์ไม่สำเร็จ');
    }
  }

  private async readFile(file: File): Promise<void> {
    const name = file.name.toLowerCase();
    if (!name.endsWith('.cfg') && !name.endsWith('.txt')) {
      this.error.set('รองรับเฉพาะไฟล์ .cfg และ .txt');
      return;
    }
    this.readText(await file.text(), file.name);
  }

  onPick(input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (file) void this.readFile(file);
    input.value = '';
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dropActive.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) void this.readFile(file);
  }

  apply(parsed: ParsedCfg): void {
    this.imported.emit({ parsed, mode: this.mode() });
    this.pending.set(null);
    this.pasteOpen.set(false);
  }
}
