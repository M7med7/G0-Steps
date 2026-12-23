import { LOCALE_META } from '../../i18n/locales/meta';
import type { Locale } from '../../models/types';

export interface LanguageGridProps {
  readonly choices: readonly Locale[];
  readonly current: Locale;
  /** The data-action each choice sends, with the language in `data-<field>`. */
  readonly action: 'set-locale' | 'set-language';
  readonly field: 'locale' | 'language';
  readonly label: string;
}

/** Every name is written in its own script, so a pilgrim can find theirs without reading the current language. */
export function languageGrid({ choices, current, action, field, label }: LanguageGridProps): string {
  const buttons = choices
    .map((locale) => {
      const { nativeName, dir } = LOCALE_META[locale];
      return `<button type="button" class="choice" data-action="${action}" data-${field}="${locale}" lang="${locale}" dir="${dir}" aria-pressed="${locale === current}">${nativeName}</button>`;
    })
    .join('');
  return `<div class="choice-grid" role="group" aria-label="${label}">${buttons}</div>`;
}
