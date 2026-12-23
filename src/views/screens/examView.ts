import { EXAM_COPY, EXAM_GROUP_COPY, UI } from '../../i18n/copy';
import { EXAM_GROUPS, EXAM_ITEMS, type ExamGroup } from '../../models/questions';
import { isTestingStopped } from '../../models/ScreeningStore';
import type { ExamKey } from '../../models/types';
import { answerPicker, sidePicker } from '../components/answerControls';
import { staffHeading } from '../components/heading';
import { profileChip } from '../components/profileChip';
import type { ViewContext } from '../context';
import { ICONS } from '../icons';

const itemsIn = (group: ExamGroup): readonly ExamKey[] => EXAM_ITEMS.filter((item) => item.group === group).map((item) => item.key);

const countMissing = (ctx: ViewContext, items: readonly ExamKey[]): number =>
  items.filter((key) => ctx.state.exam[key].answer === null).length;

function groupTabs(ctx: ViewContext): string {
  const tabs = EXAM_GROUPS.map((group, index) => {
    const items = itemsIn(group);
    const recorded = items.length - countMissing(ctx, items);
    const isDone = recorded === items.length;
    const isCurrent = group === ctx.state.examGroup;
    return `<li><button type="button" class="exam-tab${isDone ? ' is-done' : ''}" data-action="exam-group" data-group="${group}"${isCurrent ? ' aria-current="step"' : ''}>
        <i>${isDone ? ICONS.check : index + 1}</i>
        <span><b>${ctx.staffText(EXAM_GROUP_COPY[group].title)}</b><small>${recorded}/${items.length}</small></span>
      </button></li>`;
  }).join('');
  return `<ol class="exam-tabs">${tabs}</ol>`;
}

function examItem(ctx: ViewContext, key: ExamKey): string {
  const { strings, state } = ctx;
  const response = state.exam[key];
  const label = ctx.staffText(EXAM_COPY[key]);
  const isFound = response.answer === 'yes';
  const side = isFound ? sidePicker({ strings, label: strings.whichFoot, action: 'exam-side', data: { item: key } }, response.side) : '';
  return `<li class="exam-item${isFound ? ' is-found' : ''}">
      <p>${label}</p>
      <div class="exam-controls">${answerPicker({ strings, label, action: 'exam-answer', data: { item: key } }, response.answer)}${side}</div>
    </li>`;
}

/** An urgent finding ends the exam from any group. Otherwise Next walks the groups, then hands over. */
function forwardButton(ctx: ViewContext): string {
  if (isTestingStopped(ctx.state)) {
    return `<button type="button" class="button button-urgent" data-action="finish-exam">${ctx.staffText(UI.examUrgent)}${ICONS.forward}</button>`;
  }
  const nextGroup = EXAM_GROUPS[EXAM_GROUPS.indexOf(ctx.state.examGroup) + 1];
  if (nextGroup) {
    return `<button type="button" class="button button-primary" data-action="exam-group" data-group="${nextGroup}">${ctx.strings.next}${ICONS.forward}</button>`;
  }
  return `<button type="button" class="button button-primary" data-action="finish-exam">${ctx.staffText(UI.examContinue)}${ICONS.forward}</button>`;
}

function backButton(ctx: ViewContext): string {
  const previousGroup = EXAM_GROUPS[EXAM_GROUPS.indexOf(ctx.state.examGroup) - 1];
  if (!previousGroup) return '';
  return `<button type="button" class="link-button" data-action="exam-group" data-group="${previousGroup}">${ICONS.back}${ctx.strings.back}</button>`;
}

/** Step 2, for the medical volunteer: examine first, then measure. One group of findings at a time. */
export function renderExam(ctx: ViewContext): string {
  const { examGroup } = ctx.state;
  const missing = countMissing(ctx, EXAM_ITEMS.map((item) => item.key));
  const items = itemsIn(examGroup).map((key) => examItem(ctx, key)).join('');
  return `<section class="screen exam">
      <div class="exam-head">${staffHeading(ctx, UI.examTitle)}${profileChip(ctx)}</div>
      ${groupTabs(ctx)}
      <div class="card exam-card" data-key="exam-${examGroup}">
        <p class="note">${ctx.staffText(EXAM_GROUP_COPY[examGroup].note)}</p>
        <ul class="exam-items">${items}</ul>
      </div>
      <div class="action-bar">
        ${backButton(ctx)}
        <p class="note" aria-live="polite">${missing ? ctx.staffText(UI.examRemaining, { n: missing }) : ctx.staffText(UI.examDone)}</p>
        ${forwardButton(ctx)}
      </div>
    </section>`;
}
