import type { RecommendationKey, ScreeningResult } from '../../models/types';
import { pilgrimHeading } from '../components/heading';
import type { ViewContext } from '../context';
import { CATEGORY_ICONS, ICONS } from '../icons';

/** The result shows the most important advice; the rest is in the details sheet. */
export const MAIN_ADVICE_COUNT = 3;

export function adviceList(ctx: ViewContext, advice: readonly RecommendationKey[]): string {
  const items = advice.map((key) => `<li>${ICONS.check}<span>${ctx.strings.recommendations[key]}</span></li>`).join('');
  return `<ul class="advice">${items}</ul>`;
}

/** The second line lets the volunteer act on it whatever language the pilgrim reads. */
function referralAlert(ctx: ViewContext, result: ScreeningResult): string {
  if (!result.refer) return '';
  const message = result.stopTesting ? 'urgentAlert' : 'referral';
  return `<div class="referral" role="alert">
      <b>${ctx.strings[message]}</b>
      <p><bdi lang="${ctx.secondLocale}">${ctx.secondStrings[message]}</bdi></p>
    </div>`;
}

/** Short summary encoded in the QR code. Never the card or the pilgrim's details. */
export function qrPayload(result: ScreeningResult): string {
  const zones = result.zoneFlags.map((flag) => `${flag.foot}-${flag.zone}`).join(',') || 'none';
  return `FOOTGUARD v1 | ${result.category} | refer=${result.refer ? 'yes' : 'no'} | zones=${zones}`;
}

/** Step 5, for the pilgrim: the category, what to do, and a QR code to keep. */
export function renderResult(ctx: ViewContext, result: ScreeningResult): string {
  const { strings } = ctx;
  return `<section class="screen result">
      <div class="verdict tone-${result.category}">
        <span class="verdict-icon">${CATEGORY_ICONS[result.category]}</span>
        ${pilgrimHeading(ctx, (text) => text.categories[result.category].title)}
        <p class="lede">${strings.categories[result.category].summary}</p>
        ${referralAlert(ctx, result)}
        ${adviceList(ctx, result.recommendations.slice(0, MAIN_ADVICE_COUNT))}
      </div>
      <aside class="result-side">
        <div class="card qr-card">
          <canvas data-qr="${qrPayload(result)}" role="img" aria-label="${strings.qrLabel}" width="180" height="180"></canvas>
          <p>${strings.qrNote}</p>
        </div>
        <button type="button" class="button button-secondary" data-key="open-details" data-action="open-sheet" data-sheet="details">${strings.details}</button>
        <button type="button" class="button button-primary" data-action="new-screening">${strings.nextPilgrim}</button>
      </aside>
    </section>`;
}
