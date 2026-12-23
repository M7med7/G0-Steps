import { isPilgrimScreen } from '../../models/ScreeningStore';
import { LOCALES, type Locale } from '../../models/types';
import { languageGrid } from '../components/languageGrid';
import type { ViewContext } from '../context';
import type { SheetContent } from './SheetContent';

/** Staff screens have Arabic and English copy only. */
const STAFF_LANGUAGES: readonly Locale[] = ['ar', 'en'];

export function languageSheet(ctx: ViewContext): SheetContent {
  const { state, strings } = ctx;
  const label = strings.chooseLanguage;
  const body = isPilgrimScreen(state.screen)
    ? languageGrid({ choices: LOCALES, current: state.locale, action: 'set-locale', field: 'locale', label })
    : languageGrid({ choices: STAFF_LANGUAGES, current: state.language, action: 'set-language', field: 'language', label });
  return { title: label, body };
}
