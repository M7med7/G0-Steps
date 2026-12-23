import { UI } from '../../i18n/copy';
import { LOCALE_META } from '../../i18n/locales';
import { summarize, type ScreeningRecord } from '../../models/screeningLog';
import { staffHeading } from '../components/heading';
import { levelPill } from '../components/levelPill';
import type { ViewContext } from '../context';
import { escapeHtml } from '../html';

function markedAreas(ctx: ViewContext, record: ScreeningRecord): string {
  const { strings } = ctx;
  const areas = record.zones.map(({ foot, zone }) => `${strings.zones[zone]} (${foot === 'L' ? strings.leftShort : strings.rightShort})`);
  return areas.join(ctx.language === 'ar' ? '، ' : ', ') || '—';
}

function row(ctx: ViewContext, record: ScreeningRecord): string {
  const { strings } = ctx;
  const { nativeName } = LOCALE_META[record.language];
  const current = record.isCurrent ? `<span class="chip">${ctx.staffText(UI.thisScreening)}</span>` : '';
  return `<tr class="${record.isCurrent ? 'is-current' : ''}">
      <td>${escapeHtml(record.time)}</td>
      <td>${escapeHtml(record.id)}${current}</td>
      <td class="wide-only"><bdi lang="${record.language}">${nativeName}</bdi></td>
      <td>${levelPill(record.category, strings.categories[record.category].title)}</td>
      <td class="wide-only">${markedAreas(ctx, record)}</td>
      <td class="${record.referred ? 'is-referred' : ''}">${record.referred ? strings.yes : strings.no}</td>
    </tr>`;
}

/** Today's screenings for the volunteer, newest first. */
export function renderVolunteer(ctx: ViewContext, log: readonly ScreeningRecord[]): string {
  const { screened, highConcern, referred } = summarize(log);
  return `<section class="screen volunteer">
      <div class="volunteer-head">
        ${staffHeading(ctx, UI.todaysScreenings)}
        <button type="button" class="button button-primary" data-action="new-screening">${ctx.strings.nextPilgrim}</button>
      </div>
      <dl class="stats">
        <div class="card"><dt>${ctx.staffText(UI.screened)}</dt><dd>${screened}</dd></div>
        <div class="card"><dt>${ctx.staffText(UI.highConcern)}</dt><dd class="is-high">${highConcern}</dd></div>
        <div class="card"><dt>${ctx.staffText(UI.referred)}</dt><dd>${referred}</dd></div>
      </dl>
      <div class="card"><table class="log-table">
        <thead><tr>
          <th scope="col">${ctx.staffText(UI.colTime)}</th><th scope="col">${ctx.staffText(UI.colScreening)}</th><th scope="col" class="wide-only">${ctx.staffText(UI.colLanguage)}</th>
          <th scope="col">${ctx.staffText(UI.colResult)}</th><th scope="col" class="wide-only">${ctx.staffText(UI.colAreas)}</th><th scope="col">${ctx.staffText(UI.colReferral)}</th>
        </tr></thead>
        <tbody>${log.map((record) => row(ctx, record)).join('')}</tbody>
      </table></div>
    </section>`;
}
