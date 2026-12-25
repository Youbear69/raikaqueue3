import { Component, computed, inject, signal } from '@angular/core';
import { GivecmdStore } from '../givecmd.store';
import { buildAutoexec, buildBindOutput, duplicateKeys, type SavedBind } from '../lib/binds';
import { BindBuilderComponent } from './bind-builder.component';
import { CfgImportComponent } from './cfg-import.component';
import { IconComponent } from './icon.component';
import { KeybindMapComponent } from './keybind-map.component';

// "คีย์ลัด" tab: bind builder, cfg import, key map / saved list, autoexec.cfg export
@Component({
  selector: 'gc-bind-panel',
  imports: [BindBuilderComponent, CfgImportComponent, IconComponent, KeybindMapComponent],
  host: { style: 'display: contents' },
  template: `
    @let draft = store.bindDraft();
    <div class="sandbox-board" data-testid="bind-panel">
      <section class="sandbox-group">
        <h2 class="m-0 mb-2 text-lg">คีย์ลัด (Bind)</h2>
        <p class="hint mt-0 mb-3">
          ปุ่มในหน้าตั้งค่าของ Deadlock แยกจากคำสั่ง bind ในคอนโซล ควรใช้ปุ่มที่ยังว่าง เช่น F8 ถึง F11 หรือ k
          คำสั่งที่ต้องเปิด cheat เช่น giveitem, kingme, noclip ใช้ได้ใน Hideout, Sandbox, Explore NYC
          หรือห้องที่เปิด cheat
        </p>
        <gc-bind-builder
          [draft]="draft"
          [fallbackCommands]="draft.commands"
          placeholder="ใส่คำสั่งที่ต้องการผูก เช่น giveitem upgrade_glass_cannon"
          [copied]="!!store.copiedCommand() && store.copiedCommand() === draftOutput()"
          (draftChange)="store.bindDraft.set($event)"
          (copy)="store.copyCommand($event)"
          (save)="store.saveCurrentBind(true)"
        />
      </section>

      <gc-cfg-import (imported)="store.importCfg($event.parsed, $event.mode)" />
      @if (store.importBanner()) {
        <p class="cfg-import-banner" data-testid="cfg-import-banner">{{ store.importBanner() }}</p>
      }

      <section class="sandbox-group">
        <div class="mode-toggle bind-view-toggle" role="group" aria-label="มุมมองคีย์ลัด">
          <button type="button" [attr.aria-pressed]="view() === 'map'" data-testid="bind-view-map" (click)="view.set('map')">
            ผังปุ่มแบบหน้าตั้งค่า
          </button>
          <button type="button" [attr.aria-pressed]="view() === 'list'" data-testid="bind-view-list" (click)="view.set('list')">
            รายการที่บันทึก
          </button>
        </div>
      </section>

      @if (view() === 'map') {
        <gc-keybind-map />
      } @else {
        <section class="sandbox-group">
          <h2 class="m-0 mb-3 text-lg">คีย์ลัดที่บันทึกไว้</h2>
          <div class="console-list">
            @for (bind of store.binds(); track bind.id) {
              @let out = outputOf(bind);
              @let conflict = conflicts().has(bind.key);
              <article class="console-row" [class.is-conflict]="conflict" [attr.data-testid]="'saved-bind-' + bind.id">
                <div>
                  <div class="console-row-top">
                    <span class="console-badge">{{ bind.key }}</span>
                    <span class="console-badges">
                      <span class="console-badge">{{ bind.mode }}</span>
                      @if (bind.label) {
                        <span class="console-badge">{{ bind.label }}</span>
                      }
                    </span>
                  </div>
                  @if (conflict) {
                    <p class="console-doc-note">ปุ่มนี้ถูกใช้ซ้ำในคีย์ลัดอื่น</p>
                  }
                  <pre class="command-box mono m-0 pre-wrap text-xs">{{ out }}</pre>
                </div>
                <div class="bind-row-actions">
                  <button type="button" class="ghost-btn" [attr.data-testid]="'copy-saved-bind-' + bind.id" (click)="store.copyCommand(out)">
                    <gc-icon name="copy" />
                    คัดลอก
                  </button>
                  <button type="button" class="ghost-btn" [attr.data-testid]="'edit-saved-bind-' + bind.id" (click)="edit(bind)">
                    <gc-icon name="pencil" />
                    แก้ไข
                  </button>
                  <button type="button" class="icon-btn" [attr.aria-label]="'ลบคีย์ลัด ' + bind.key" [attr.data-testid]="'delete-saved-bind-' + bind.id" (click)="store.deleteBind(bind.id)">
                    <gc-icon name="trash" />
                  </button>
                </div>
              </article>
            } @empty {
              <p class="hint m-0">ยังไม่มีคีย์ลัดที่บันทึกไว้</p>
            }
          </div>
        </section>
      }

      <section class="sandbox-group" data-testid="cfg-extras-panel">
        <h2 class="m-0 mb-2 text-lg">บรรทัดตั้งค่าอื่นๆ จากไฟล์</h2>
        <p class="hint mt-0 mb-3">
          เก็บบรรทัดที่ไม่ใช่ bind, alias หรือ unbind เช่น fps_max และ citadel_crosshair เพื่อส่งออกกลับไปโดยไม่หาย
        </p>
        <textarea
          class="search-input bind-commands cfg-extras-input w-full"
          [value]="extrasText()"
          placeholder="ยังไม่มีบรรทัดตั้งค่าอื่นจากไฟล์"
          data-testid="cfg-extras-input"
          (input)="setExtras($any($event.target).value)"
        ></textarea>
        <button type="button" class="ghost-btn" data-testid="cfg-extras-clear" (click)="store.cfgExtras.set([])">
          ล้างบรรทัดตั้งค่าอื่น
        </button>
      </section>

      <section class="sandbox-group">
        <h2 class="m-0 mb-2 text-lg">ส่งออก autoexec.cfg</h2>
        <p class="hint mt-0 mb-3">
          บันทึกไฟล์ไว้ที่ Steam\\steamapps\\common\\Deadlock\\game\\citadel\\cfg\\autoexec.cfg และอย่าบันทึกเป็น
          .cfg.txt จากนั้นใส่ Launch Options ใน Steam เป็น -console -exec autoexec หรือทดสอบในเกมด้วย exec autoexec
        </p>
        <pre class="command-box mono m-0 pre-wrap text-xs" data-testid="autoexec-preview">{{ autoexec() }}</pre>
        <div class="bind-actions">
          <button type="button" class="primary-btn" data-testid="copy-autoexec" (click)="store.copyCommand(autoexec())">
            <gc-icon name="copy" />
            คัดลอกทั้งหมด
          </button>
          <button type="button" class="ghost-btn" data-testid="download-autoexec" (click)="download()">
            <gc-icon name="download" />
            ดาวน์โหลด autoexec.cfg
          </button>
        </div>
        <div class="bind-presets mt-3">
          @for (command of utilCommands; track command) {
            <button type="button" class="ghost-btn" [attr.data-testid]="'copy-util-' + command" (click)="store.copyCommand(command)">
              {{ command }}
            </button>
          }
          @if (draft.key) {
            <button type="button" class="ghost-btn" data-testid="copy-util-unbind" (click)="store.copyCommand('unbind ' + draft.key)">
              unbind {{ draft.key }}
            </button>
          }
        </div>
        <p class="hint">
          คำสั่ง unbindall จะล้างปุ่มทั้งหมด จึงไม่ใส่เป็นปุ่มลัดในหน้านี้ หากจำเป็นต้องใช้
          ให้ตรวจค่าเริ่มต้นด้วย binddefaults ก่อน
        </p>
      </section>
    </div>
  `,
})
export class BindPanelComponent {
  readonly store = inject(GivecmdStore);
  readonly view = signal<'map' | 'list'>('map');
  readonly utilCommands = ['-console -exec autoexec', 'exec autoexec', 'key_listboundkeys', 'binddefaults'];

  readonly autoexec = computed(() =>
    buildAutoexec(this.store.binds(), this.store.cfgExtras(), this.store.cfgAliases()),
  );
  readonly conflicts = computed(() => duplicateKeys(this.store.binds()));
  readonly extrasText = computed(() => this.store.cfgExtras().join('\n'));
  readonly draftOutput = computed(() => {
    const draft = this.store.bindDraft();
    return buildBindOutput({ ...draft, commandsLocked: true }, draft.commands);
  });

  outputOf(bind: SavedBind): string {
    return buildBindOutput({ ...bind, commandsLocked: true, editingId: bind.id }, bind.commands);
  }

  edit(bind: SavedBind): void {
    this.store.editBind(bind);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  setExtras(text: string): void {
    this.store.cfgExtras.set(text ? text.split('\n') : []);
  }

  download(): void {
    const url = URL.createObjectURL(new Blob([this.autoexec()], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'autoexec.cfg';
    link.click();
    URL.revokeObjectURL(url);
  }
}
