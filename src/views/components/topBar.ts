import logoUrl from '../../assets/logo.webp';
import { UI } from '../../i18n/copy';
import type { LocaleStrings } from '../../i18n/locales';
import { LOCALE_META } from '../../i18n/locales/meta';
import { selectResult } from '../../models/ScreeningStore';
import type { ScreenName } from '../../models/types';
import type { ViewContext } from '../context';
import { ICONS } from '../icons';
import { stationPageHref } from '../links';

type Step = keyof LocaleStrings['steps'];

const STEPS: readonly Step[] = ['identify', 'exam', 'questions', 'scan', 'result'];
const STEP_OF: Readonly<Record<ScreenName, Step>> = {
  identify: 'identify',
  exam: 'exam',
  handover: 'questions',
  questions: 'questions',
  scan: 'scan',
  result: 'result',
  doctor: 'result',
  volunteer: 'result',
};

/** Dots for the five steps. Only the current one shows its name, so the bar fits in every language. */
function progressSteps(ctx: ViewContext): string {
  const currentIndex = STEPS.indexOf(STEP_OF[ctx.state.screen]);
  const items = STEPS.map((step, index) => {
    const name = ctx.strings.steps[step];
    if (index === currentIndex) return `<li class="is-current" aria-current="step"><i>${index + 1}</i>${name}</li>`;
    return `<li class="${index < currentIndex ? 'is-done' : ''}"><span class="visually-hidden">${name}</span></li>`;
  }).join('');
  return `<ol class="steps">${items}</ol>`;
}

/** Once there is a result, the same screening can be read as the pilgrim, the clinician or the volunteer. */
function resultTabs(ctx: ViewContext): string {
  const { strings, state } = ctx;
  const tabs: readonly (readonly [ScreenName, string])[] = [
    ['result', strings.pilgrimView],
    ['doctor', strings.reportView],
    ['volunteer', strings.volunteerList],
  ];
  const buttons = tabs
    .map(
      ([screen, label]) =>
        `<button type="button" data-action="navigate" data-screen="${screen}"${state.screen === screen ? ' aria-current="page"' : ''}>${label}</button>`,
    )
    .join('');
  return `<nav class="segmented" aria-label="${strings.resultViews}">${buttons}</nav>`;
}

function center(ctx: ViewContext): string {
  const { state } = ctx;
  if (STEP_OF[state.screen] !== 'result') return progressSteps(ctx);
  return selectResult(state) ? resultTabs(ctx) : '';
}

/** Setup stays out of the pilgrim's way: it shows between screenings and when the platform needs attention. */
function setupButton(ctx: ViewContext): string {
  const { screen, sensorError } = ctx.state;
  if (screen !== 'identify' && screen !== 'volunteer' && !sensorError) return '';
  const label = ctx.staffText(UI.stationSetup);
  return `<button type="button" class="icon-button" data-key="open-setup" data-action="open-sheet" data-sheet="setup" aria-label="${label}" title="${label}">${ICONS.settings}</button>`;
}

function stationLink(ctx: ViewContext): string {
  if (ctx.state.screen !== 'identify') return '';
  const label = ctx.strings.station3d;
  return `<a class="icon-button" href="${stationPageHref(ctx.language)}" aria-label="${label}" title="${label}">${ICONS.cube}</a>`;
}

function languageButton(ctx: ViewContext): string {
  const { nativeName } = LOCALE_META[ctx.locale];
  return `<button type="button" class="language-button" data-key="open-language" data-action="open-sheet" data-sheet="language" aria-label="${ctx.strings.chooseLanguage}: ${nativeName}">${ICONS.globe}<span>${nativeName}</span></button>`;
}

export function renderTopBar(ctx: ViewContext): string {
  return `<div class="brand"><img src="${logoUrl}" alt="" width="30" height="32"><b>FootGuard<span class="brand-arabic"> · خطاك</span></b></div>
    <div class="topbar-center">${center(ctx)}</div>
    <div class="topbar-actions">${stationLink(ctx)}${setupButton(ctx)}${languageButton(ctx)}</div>`;
}
