import { selectResult, type AppState } from '../models/ScreeningStore';
import type { SheetName } from '../models/types';
import { createViewContext } from './context';
import { ICONS } from './icons';
import { morphChildren } from './morph';
import { detailsSheet } from './sheets/detailsSheet';
import { languageSheet } from './sheets/languageSheet';
import { pilgrimsSheet } from './sheets/pilgrimsSheet';
import { setupSheet } from './sheets/setupSheet';
import type { SheetContent } from './sheets/SheetContent';
import { whySheet } from './sheets/whySheet';

/** Shows the open sheet in a <dialog>, which keeps focus inside and gives it back when it closes. */
export class SheetView {
  private shownSheet: SheetName | null = null;

  constructor(private readonly dialog: HTMLDialogElement) {}

  render(state: AppState): void {
    const content = state.openSheet ? this.contentOf(state.openSheet, state) : null;
    if (!content) {
      this.shownSheet = null;
      if (this.dialog.open) this.dialog.close();
      return;
    }
    const html = this.layout(state, content);
    if (state.openSheet === this.shownSheet) morphChildren(this.dialog, html);
    else this.dialog.innerHTML = html;
    this.shownSheet = state.openSheet;
    if (!this.dialog.open) this.dialog.showModal();
  }

  private contentOf(sheet: SheetName, state: AppState): SheetContent | null {
    const ctx = createViewContext(state);
    switch (sheet) {
      case 'language':
        return languageSheet(ctx);
      case 'pilgrims':
        return pilgrimsSheet(ctx);
      case 'why':
        return whySheet(ctx);
      case 'details': {
        const result = selectResult(state);
        return result && detailsSheet(ctx, result);
      }
      case 'setup':
        return setupSheet(ctx);
    }
  }

  private layout(state: AppState, { title, body }: SheetContent): string {
    const { strings } = createViewContext(state);
    return `<div class="sheet-panel">
        <header class="sheet-head">
          <h2 id="sheet-title">${title}</h2>
          <button type="button" class="icon-button" data-action="close-sheet" aria-label="${strings.close}">${ICONS.close}</button>
        </header>
        <div class="sheet-body">${body}</div>
      </div>`;
  }
}
