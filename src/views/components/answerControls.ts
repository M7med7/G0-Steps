import type { LocaleStrings } from '../../i18n/locales';
import { ANSWERS, SIDES, type Answer, type Response, type Side } from '../../models/types';
import { segmented } from './segmented';

interface AnswerControlProps {
  readonly strings: LocaleStrings;
  readonly label: string;
  readonly action: string;
  readonly data?: Readonly<Record<string, string>>;
}

/** Yes / No / Not sure in one compact row. */
export function answerPicker({ strings, label, action, data }: AnswerControlProps, selected: Answer | null): string {
  const options = ANSWERS.map((answer) => ({ value: answer, label: strings[answer] }));
  return segmented({ label, options, selected, action, field: 'value', data });
}

/** Right / Left / Both. */
export function sidePicker({ strings, label, action, data }: AnswerControlProps, selected: Side | null): string {
  const names: Readonly<Record<Side, string>> = { R: strings.rightShort, L: strings.leftShort, both: strings.sides.both };
  const options = SIDES.map((side) => ({ value: side, label: names[side] }));
  return segmented({ label, options, selected, action, field: 'side', data });
}

/** "Yes · Right foot", "Not sure", or `missing` when there is no answer yet. */
export function responseText(strings: LocaleStrings, response: Response, missing: string): string {
  if (response.answer === null) return missing;
  const side = response.answer === 'yes' && response.side ? ` · ${strings.sides[response.side]}` : '';
  return `${strings[response.answer]}${side}`;
}
