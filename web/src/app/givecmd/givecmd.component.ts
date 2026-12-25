import { Component, ViewEncapsulation, inject } from '@angular/core';
import { SiteBgComponent } from '../shared/site-bg/site-bg.component';
import { SiteNavComponent } from '../shared/site-nav/site-nav.component';
import { BindPanelComponent } from './components/bind-panel.component';
import { FeedbackFormComponent } from './components/feedback-form.component';
import { HelpGuideComponent } from './components/help-guide.component';
import { IconComponent } from './components/icon.component';
import { InspectPanelComponent } from './components/inspect-panel.component';
import { ItemTileComponent } from './components/item-tile.component';
import { SandboxPanelComponent } from './components/sandbox-panel.component';
import { GivecmdStore } from './givecmd.store';
import type { TabId } from './types';

const TABS: { id: TabId; label: string }[] = [
  { id: 'weapon', label: 'อาวุธ (Weapon)' },
  { id: 'vitality', label: 'พลังชีวิต (Vitality)' },
  { id: 'spirit', label: 'สปิริต (Spirit)' },
  { id: 'broker', label: 'โบรกเกอร์ (Broker)' },
  { id: 'sandbox', label: 'คำสั่งเสริม' },
  { id: 'binds', label: 'คีย์ลัด (Bind)' },
];

const TIER_COSTS: Record<number, string> = { 1: '$800', 2: '$1600', 3: '$3200', 4: '$6400', 5: '$9999' };

// Public /givecmd page: copy Deadlock `giveitem` and sandbox console commands.
// Item and command data live in ./data (items.json, consoleCommands.json) — edit there.
// Styles are unencapsulated so the child components share them; every rule is nested
// under .givecmd-app, and the four files stay under the per-file style budget.
@Component({
  selector: 'givecmd-page',
  imports: [
    SiteBgComponent,
    SiteNavComponent,
    BindPanelComponent,
    FeedbackFormComponent,
    HelpGuideComponent,
    IconComponent,
    InspectPanelComponent,
    ItemTileComponent,
    SandboxPanelComponent,
  ],
  providers: [GivecmdStore],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './givecmd.component.html',
  styleUrls: ['./givecmd-1.css', './givecmd-2.css', './givecmd-3.css', './givecmd-4.css'],
})
export class GivecmdComponent {
  readonly store = inject(GivecmdStore);
  readonly tabs = TABS;
  readonly tierCosts = TIER_COSTS;

  onPanelLeave(event: DragEvent): void {
    const host = event.currentTarget as HTMLElement;
    if (!host.contains(event.relatedTarget as Node | null)) this.store.dropActive.set(false);
  }
}
