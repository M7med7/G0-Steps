import { UI } from '../../i18n/copy';
import { SAMPLE_CARDS } from '../../models/pilgrimCards';
import { countryName, initials } from '../components/profileChip';
import type { ViewContext } from '../context';
import { escapeHtml } from '../html';
import type { SheetContent } from './SheetContent';

export function pilgrimsSheet(ctx: ViewContext): SheetContent {
  const pilgrims = SAMPLE_CARDS.map(
    (profile) => `<li><button type="button" class="pilgrim" data-action="pick-pilgrim" data-card="${escapeHtml(profile.cardId)}">
        <span class="avatar" aria-hidden="true">${initials(profile.name)}</span>
        <span><b dir="auto">${escapeHtml(profile.name)}</b><small>${escapeHtml(profile.age)} · ${countryName(ctx, profile)}</small></span>
      </button></li>`,
  ).join('');
  return { title: ctx.staffText(UI.pilgrims), body: `<ul class="pilgrim-list">${pilgrims}</ul>` };
}
