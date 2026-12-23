import type { LocaleStrings } from '../../i18n/locales';
import type { Bilingual } from '../../i18n/translate';
import type { ViewContext } from '../context';

/* Headings can take focus from script, so screen readers announce each new screen. */

export function staffHeading(ctx: ViewContext, text: Bilingual): string {
  return `<header class="heading"><h1 tabindex="-1">${ctx.staffText(text)}</h1></header>`;
}

/** The pilgrim's language, with a quieter second line that the volunteer can read. */
export function pilgrimHeading(ctx: ViewContext, pick: (strings: LocaleStrings) => string): string {
  return `<header class="heading">
      <h1 tabindex="-1">${pick(ctx.strings)}</h1>
      <p class="heading-second"><bdi lang="${ctx.secondLocale}">${pick(ctx.secondStrings)}</bdi></p>
    </header>`;
}
