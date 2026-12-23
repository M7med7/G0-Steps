import { fill, LOCALE_META, LOCALE_STRINGS, secondLocale, type LocaleStrings } from '../i18n/locales';
import { translate, type Bilingual } from '../i18n/translate';
import { isPilgrimScreen, type AppState } from '../models/ScreeningStore';
import type { Language, Locale } from '../models/types';

type Placeholders = Readonly<Record<string, string | number>>;

/** What every render function receives: the state, plus text in the language of the screen being shown. */
export interface ViewContext {
  readonly state: AppState;
  /** The pilgrim's language on their screens, the staff language on the rest. */
  readonly locale: Locale;
  readonly dir: 'rtl' | 'ltr';
  /** The staff language, for copy that only exists in Arabic and English. */
  readonly language: Language;
  readonly strings: LocaleStrings;
  /** The quieter second line on pilgrim screens, so the volunteer can follow along. */
  readonly secondLocale: Locale;
  readonly secondStrings: LocaleStrings;
  readonly staffText: (text: Bilingual, placeholders?: Placeholders) => string;
  readonly fill: (text: string, placeholders?: Placeholders) => string;
}

export function createViewContext(state: AppState): ViewContext {
  const { language } = state;
  const locale: Locale = isPilgrimScreen(state.screen) ? state.locale : language;
  const second = secondLocale(locale);
  return {
    state,
    locale,
    dir: LOCALE_META[locale].dir,
    language,
    strings: LOCALE_STRINGS[locale],
    secondLocale: second,
    secondStrings: LOCALE_STRINGS[second],
    staffText: (text, placeholders) => translate(text, language, placeholders),
    fill,
  };
}
