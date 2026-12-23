import { LOCALES } from '../../models/types';
import { pilgrimHeading } from '../components/heading';
import { languageGrid } from '../components/languageGrid';
import type { ViewContext } from '../context';
import { ICONS } from '../icons';

/** The volunteer hands the station over, and the pilgrim picks their language. */
export function renderHandover(ctx: ViewContext): string {
  const { strings, state } = ctx;
  return `<section class="screen screen-centered handover">
      ${pilgrimHeading(ctx, (text) => text.handoverTitle)}
      <p class="lede">${strings.handoverLede}</p>
      ${languageGrid({ choices: LOCALES, current: state.locale, action: 'set-locale', field: 'locale', label: strings.chooseLanguage })}
      <div class="action-bar action-bar-centered">
        <button type="button" class="button button-primary button-large" data-action="start-questions">${strings.startQuestions}${ICONS.forward}</button>
      </div>
    </section>`;
}
