import { isQuestionComplete, QUESTION_COUNT, QUESTIONS, type QuestionDef } from '../../models/questions';
import { currentQuestion } from '../../models/ScreeningStore';
import { ANSWERS } from '../../models/types';
import { answerPicker, sidePicker } from '../components/answerControls';
import { pilgrimHeading } from '../components/heading';
import type { ViewContext } from '../context';
import { ICONS } from '../icons';

function progress(ctx: ViewContext): string {
  const { questionIndex } = ctx.state;
  const segments = QUESTIONS.map((_, index) => `<li class="${index < questionIndex ? 'is-done' : index === questionIndex ? 'is-current' : ''}"></li>`).join('');
  return `<div class="question-progress">
      <span>${ctx.fill(ctx.strings.questionCount, { n: questionIndex + 1, total: QUESTION_COUNT })}</span>
      <ol aria-hidden="true">${segments}</ol>
    </div>`;
}

/** After a "yes" that needs more detail: which foot, the follow-up, and Next once both are answered. */
function followUps(ctx: ViewContext, question: QuestionDef): string {
  const { strings, state } = ctx;
  const response = state.answers[question.key];
  if (response.answer !== 'yes' || (!question.asksSide && !question.followUp)) return '';
  const side = question.asksSide
    ? `<div class="follow-up"><b>${strings.whichFoot}</b>${sidePicker({ strings, label: strings.whichFoot, action: 'question-side' }, response.side)}</div>`
    : '';
  const followUpText = question.followUp ? strings.followUps[question.followUp].question : '';
  const followUp = question.followUp
    ? `<div class="follow-up"><b>${followUpText}</b>${answerPicker({ strings, label: followUpText, action: 'follow-up' }, state.answers[question.followUp].answer)}</div>`
    : '';
  return `<div class="card follow-ups">${side}${followUp}
      <button type="button" class="button button-primary" data-action="next-question"${isQuestionComplete(question, state.answers) ? '' : ' disabled'}>${strings.next}${ICONS.forward}</button>
    </div>`;
}

/** Step 3, for the pilgrim: one question per screen. The card is keyed by question, so each new one slides in. */
export function renderQuestions(ctx: ViewContext): string {
  const { strings, state } = ctx;
  const question = currentQuestion(state);
  const { answer: selected } = state.answers[question.key];
  const answers = ANSWERS.map(
    (answer) => `<button type="button" class="answer" data-action="answer" data-value="${answer}" aria-pressed="${answer === selected}">${strings[answer]}</button>`,
  ).join('');
  return `<section class="screen questions">
      ${progress(ctx)}
      <div class="question" data-key="question-${question.key}">
        ${pilgrimHeading(ctx, (text) => text.questions[question.key].question)}
        <div class="answers" role="group">${answers}</div>
        ${followUps(ctx, question)}
      </div>
      <div class="question-links">
        <button type="button" class="link-button" data-action="previous-question">${ICONS.back}${strings.back}</button>
        <button type="button" class="link-button" data-key="open-why" data-action="open-sheet" data-sheet="why">${ICONS.info}${strings.whyWeAsk}</button>
      </div>
    </section>`;
}
