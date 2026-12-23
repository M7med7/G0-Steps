import type { ScreeningResult, ZoneFlag } from '../../models/types';
import { renderFootMap, renderLegend } from '../components/footMap';
import type { ViewContext } from '../context';
import { adviceList, MAIN_ADVICE_COUNT } from '../screens/resultView';
import type { SheetContent } from './SheetContent';

function markedArea(ctx: ViewContext, flag: ZoneFlag): string {
  const { strings } = ctx;
  return `<li><span>${strings.zones[flag.zone]} · ${strings.sides[flag.foot]}</span><b>${strings.flagReasons[flag.reason]}</b></li>`;
}

function footMapAndAreas(ctx: ViewContext, result: ScreeningResult): string {
  const { strings, state } = ctx;
  if (!state.readings) return `<p class="lede">${strings.notMeasured}</p>`;
  const areas = result.zoneFlags.length
    ? `<ul class="response-list">${result.zoneFlags.map((flag) => markedArea(ctx, flag)).join('')}</ul>`
    : `<p class="note">${strings.noMarkedAreas}</p>`;
  return `<div class="zone-loads">
      <div>${renderFootMap(ctx, { kind: 'final' }, state.readings.pressure)}${renderLegend(ctx)}</div>
      <div><h3>${strings.markedAreas}</h3>${areas}</div>
    </div>`;
}

/** The foot map and the advice that didn't fit on the pilgrim's result. */
export function detailsSheet(ctx: ViewContext, result: ScreeningResult): SheetContent {
  const { strings } = ctx;
  const moreAdvice = result.recommendations.slice(MAIN_ADVICE_COUNT);
  return {
    title: strings.details,
    body: `${footMapAndAreas(ctx, result)}
      ${moreAdvice.length ? `<h3>${strings.moreAdvice}</h3>${adviceList(ctx, moreAdvice)}` : ''}`,
  };
}
