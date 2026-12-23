import * as QRCode from 'qrcode';
import { selectResult, type AppState } from '../models/ScreeningStore';
import { buildScreeningLog } from '../models/screeningLog';
import type { ScreenName } from '../models/types';
import { renderTopBar } from './components/topBar';
import { createViewContext } from './context';
import { morphChildren } from './morph';
import { renderDoctor } from './screens/doctorView';
import { renderExam } from './screens/examView';
import { renderHandover } from './screens/handoverView';
import { renderIdentify } from './screens/identifyView';
import { renderQuestions } from './screens/questionsView';
import { renderResult } from './screens/resultView';
import { renderScan } from './screens/scanView';
import { renderVolunteer } from './screens/volunteerView';

const QR_SIZE_PX = 180;

export interface AppElements {
  readonly root: HTMLElement;
  readonly topBar: HTMLElement;
  readonly screen: HTMLElement;
}

function renderScreen(state: AppState): string {
  const ctx = createViewContext(state);
  const result = selectResult(state);
  switch (state.screen) {
    case 'identify':
      return renderIdentify(ctx);
    case 'exam':
      return renderExam(ctx);
    case 'handover':
      return renderHandover(ctx);
    case 'questions':
      return renderQuestions(ctx);
    case 'scan':
      return renderScan(ctx);
    case 'result':
      return result ? renderResult(ctx, result) : renderScan(ctx);
    case 'doctor':
      return result ? renderDoctor(ctx, result) : renderScan(ctx);
    case 'volunteer':
      return renderVolunteer(ctx, buildScreeningLog(result, state.locale));
  }
}

/** One step is one screenful for the reader: a screen, or a question or exam group within it. */
function stepOf(state: AppState): string {
  if (state.screen === 'questions') return `questions-${state.questionIndex}`;
  if (state.screen === 'exam') return `exam-${state.examGroup}`;
  return state.screen;
}

/** Draws the top bar and the current screen. Buttons carry data-action attributes; the controller handles them. */
export class AppView {
  private shownScreen: ScreenName | null = null;
  private shownStep: string | null = null;

  constructor(private readonly elements: AppElements) {}

  render(state: AppState): void {
    const { root, topBar, screen } = this.elements;
    const ctx = createViewContext(state);
    root.lang = ctx.locale;
    root.dir = ctx.dir;
    morphChildren(topBar, renderTopBar(ctx));

    // A new screen is drawn fresh so it animates in. Updates within a screen only patch what changed.
    const isNewScreen = state.screen !== this.shownScreen;
    const isNewStep = stepOf(state) !== this.shownStep;
    const hadFollowUps = this.followUps() !== null;
    if (isNewScreen) screen.innerHTML = renderScreen(state);
    else morphChildren(screen, renderScreen(state));

    if (isNewStep) window.scrollTo(0, 0);
    if (isNewScreen || (isNewStep && state.screen === 'questions')) this.focusScreen();
    if (!isNewStep && !hadFollowUps) this.followUps()?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    this.shownScreen = state.screen;
    this.shownStep = stepOf(state);
    void this.drawQrCode();
  }

  /** On a phone the follow-up questions open below the answers, so they are scrolled into view. */
  private followUps(): HTMLElement | null {
    return this.elements.screen.querySelector<HTMLElement>('.follow-ups');
  }

  /** The card field takes the barcode scanner's keystrokes. Other screens focus their heading. */
  private focusScreen(): void {
    const target = this.elements.screen.querySelector<HTMLElement>('[autofocus]') ?? this.elements.screen.querySelector<HTMLElement>('h1');
    target?.focus({ preventScroll: true });
  }

  private async drawQrCode(): Promise<void> {
    const canvas = this.elements.screen.querySelector<HTMLCanvasElement>('canvas[data-qr]:not([data-drawn])');
    if (!canvas) return;
    canvas.dataset['drawn'] = 'true';
    const styles = getComputedStyle(this.elements.root);
    const color = { dark: styles.getPropertyValue('--text').trim(), light: styles.getPropertyValue('--surface').trim() };
    try {
      await QRCode.toCanvas(canvas, canvas.dataset['qr'] ?? '', { width: QR_SIZE_PX, margin: 1, color });
    } catch (error) {
      console.warn('Could not draw the QR code', error);
      canvas.remove();
    }
  }
}
