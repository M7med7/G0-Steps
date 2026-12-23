import { NATIONALITY_NAMES, SEX_NAMES, UI } from '../../i18n/copy';
import type { PilgrimProfile } from '../../models/types';
import type { ViewContext } from '../context';
import { escapeHtml } from '../html';
import { ICONS } from '../icons';

export function countryName(ctx: ViewContext, profile: PilgrimProfile): string {
  const country = NATIONALITY_NAMES[profile.nationality];
  return country ? ctx.staffText(country) : escapeHtml(profile.nationality);
}

export function initials(name: string): string {
  const letters = name.split(' ').map((word) => word.charAt(0));
  return escapeHtml(letters.slice(0, 2).join(''));
}

/** Who is being screened, from the card. Shown to staff only, and never stored. */
export function profileChip(ctx: ViewContext): string {
  const { profile } = ctx.state;
  if (!profile) return `<div class="profile"><span class="avatar">${ICONS.card}</span><b>${ctx.staffText(UI.anonymous)}</b></div>`;
  const details = [escapeHtml(profile.age), ctx.staffText(SEX_NAMES[profile.sex]), countryName(ctx, profile)].join(' · ');
  return `<div class="profile">
      <span class="avatar" aria-hidden="true">${initials(profile.name)}</span>
      <div><b dir="auto">${escapeHtml(profile.name)}</b><span>${details}</span></div>
    </div>`;
}
