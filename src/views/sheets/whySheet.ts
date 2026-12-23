import { QUESTIONS } from '../../models/questions';
import { currentQuestion } from '../../models/ScreeningStore';
import { responseText } from '../components/answerControls';
import type { ViewContext } from '../context';
import type { SheetContent } from './SheetContent';

const NOT_ANSWERED = '—';

/** Why the current question is asked, and the answers given so far. */
export function whySheet(ctx: ViewContext): SheetContent {
  const { strings, state } = ctx;
  const answers = QUESTIONS.map(
    ({ key }) => `<li><span>${strings.questions[key].short}</span><b>${responseText(strings, state.answers[key], NOT_ANSWERED)}</b></li>`,
  ).join('');
  return {
    title: strings.whyWeAsk,
    body: `<p class="lede">${strings.questions[currentQuestion(state).key].why}</p>
      <h3>${strings.yourAnswers}</h3>
      <ul class="response-list">${answers}</ul>`,
  };
}
