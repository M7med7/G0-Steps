import { CATEGORY_COPY, EXAM_COPY, RULE_COPY, UI } from '../../i18n/copy';
import { LOCALE_META } from '../../i18n/locales';
import { EXAM_ITEMS, QUESTIONS } from '../../models/questions';
import { zoneState } from '../../models/riskAssessment';
import { RULES } from '../../models/rules';
import { ZONES, type Foot, type PressureMap, type Response, type ScreeningResult, type Zone } from '../../models/types';
import { responseText } from '../components/answerControls';
import { renderFootMap, renderLegend } from '../components/footMap';
import { staffHeading } from '../components/heading';
import { levelPill } from '../components/levelPill';
import { profileChip } from '../components/profileChip';
import type { ViewContext } from '../context';
import { escapeHtml } from '../html';

const section = (title: string, content: string): string => `<section class="card report-section"><h2>${title}</h2>${content}</section>`;

/** The category and what the volunteer must do now. */
function summary(ctx: ViewContext, result: ScreeningResult): string {
  const copy = CATEGORY_COPY[result.category];
  return `${levelPill(result.category, ctx.staffText(copy.title))}
    ${result.stopTesting ? `<p class="report-stopped">${ctx.staffText(UI.testingStopped)}</p>` : ''}
    <div><h2>${ctx.staffText(UI.actionRequired)}</h2><p>${ctx.staffText(copy.action)}</p></div>
    <div><h2>${ctx.staffText(UI.criteria)}</h2><p class="note">${ctx.staffText(copy.criteria)}</p></div>
    <p class="note">${ctx.staffText(UI.doctorLede)}</p>`;
}

/** The rules that fired, strongest first, with the guideline behind each one that has a source. */
function firedRules(ctx: ViewContext, result: ScreeningResult): string {
  const items = RULES.filter((rule) => result.firedRules.includes(rule.id)).map((rule) => {
    const name = RULE_COPY[rule.id];
    const source = rule.source === 'illustrative' ? '' : `<small dir="ltr">${escapeHtml(rule.source)}</small>`;
    return `<li class="tone-${rule.category}"><span>${name ? ctx.staffText(name) : escapeHtml(rule.id)}</span>${source}</li>`;
  });
  return `<ul class="rule-list">${items.join('')}</ul>`;
}

function responseRow(ctx: ViewContext, label: string, response: Response): string {
  const text = responseText(ctx.strings, response, ctx.staffText(UI.notRecorded));
  return `<li class="answer-${response.answer ?? 'missing'}"><span>${label}</span><b>${text}</b></li>`;
}

/** Positive, unsure and missing exam items. "No" findings are left out so the report stays short. */
function examFindings(ctx: ViewContext): string {
  const { exam } = ctx.state;
  const rows = EXAM_ITEMS.filter(({ key }) => exam[key].answer !== 'no').map(({ key }) =>
    responseRow(ctx, ctx.staffText(EXAM_COPY[key]), exam[key]),
  );
  return rows.length ? `<ul class="response-list">${rows.join('')}</ul>` : `<p class="note">${ctx.staffText(UI.nothingFound)}</p>`;
}

/** Every question, plus the follow-ups that were asked, with the language the pilgrim answered in. */
function pilgrimAnswers(ctx: ViewContext): string {
  const { strings, state } = ctx;
  const rows = QUESTIONS.flatMap(({ key, followUp }) => {
    const main = responseRow(ctx, strings.questions[key].short, state.answers[key]);
    const wasFollowedUp = followUp !== null && state.answers[followUp].answer !== null;
    return wasFollowedUp ? [main, responseRow(ctx, strings.followUps[followUp].short, state.answers[followUp])] : [main];
  });
  return `<p class="note">${ctx.staffText(UI.answeredIn, { language: LOCALE_META[state.locale].nativeName })}</p>
    <ul class="response-list">${rows.join('')}</ul>`;
}

const percent = (load: number): string => `${Math.round(load * 100)}%`;

const loadCell = (pressure: PressureMap, foot: Foot, zone: Zone): string =>
  `<td class="load-${zoneState(pressure[foot][zone])}">${percent(pressure[foot][zone])}</td>`;

/** Every zone's relative load on both feet, with the left/right gap the asymmetry check looks at. */
function zoneTable(ctx: ViewContext, pressure: PressureMap): string {
  const { strings } = ctx;
  const rows = ZONES.map(
    (zone) => `<tr><th scope="row">${strings.zones[zone]}</th>${loadCell(pressure, 'L', zone)}${loadCell(pressure, 'R', zone)}
        <td>${percent(Math.abs(pressure.L[zone] - pressure.R[zone]))}</td></tr>`,
  ).join('');
  return `<table class="zone-table">
      <thead><tr><th scope="col">${ctx.staffText(UI.colZone)}</th><th scope="col">${strings.leftShort}</th><th scope="col">${strings.rightShort}</th><th scope="col">${ctx.staffText(UI.colGap)}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function zoneLoads(ctx: ViewContext): string {
  const { readings } = ctx.state;
  if (!readings) return `<p class="note">${ctx.staffText(UI.noReading)}</p>`;
  const time = new Date(readings.capturedAt).toLocaleTimeString(ctx.language === 'ar' ? 'ar-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  return `<div class="zone-loads">
      <div>${renderFootMap(ctx, { kind: 'final' }, readings.pressure)}${renderLegend(ctx)}</div>
      <div>
        ${zoneTable(ctx, readings.pressure)}
        <p class="note">${ctx.staffText(UI.capturedAt, { time: escapeHtml(time) })}</p>
        <p class="note">${ctx.staffText(UI.loadNote)}</p>
      </div>
    </div>`;
}

/** The clinical report: the same screening as the pilgrim's result, with the reasons behind it. */
export function renderDoctor(ctx: ViewContext, result: ScreeningResult): string {
  return `<section class="screen report">
      <aside class="report-summary">
        ${staffHeading(ctx, UI.doctorTitle)}
        ${profileChip(ctx)}
        ${summary(ctx, result)}
        <button type="button" class="button button-primary" data-action="new-screening">${ctx.strings.nextPilgrim}</button>
      </aside>
      <div class="report-sections">
        ${section(ctx.staffText(UI.whyThisCategory), firedRules(ctx, result))}
        ${section(ctx.staffText(UI.examFindings), examFindings(ctx))}
        ${section(ctx.staffText(UI.pilgrimAnswers), pilgrimAnswers(ctx))}
        ${section(ctx.staffText(UI.zoneLoads), zoneLoads(ctx))}
      </div>
    </section>`;
}
