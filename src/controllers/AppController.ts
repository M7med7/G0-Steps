import { lookUpCard } from '../models/pilgrimCards';
import { isExamGroup, isExamKey } from '../models/questions';
import { canOpenFromLink, isTestingStopped, type AppState, type ScreeningStore } from '../models/ScreeningStore';
import {
  isAnswer,
  isCalibrationStep,
  isLanguage,
  isLocale,
  isScenarioName,
  isScreenName,
  isSensorMode,
  isSheetName,
  isSide,
  type ScenarioName,
} from '../models/types';
import type { AppView } from '../views/AppView';
import type { SheetView } from '../views/SheetView';
import type { HashRouter } from './HashRouter';
import type { PlatformController } from './PlatformController';
import type { ScanController } from './ScanController';

/** Long enough to see which answer was pressed before the next question slides in. */
const ANSWER_FEEDBACK_MS = 260;

export interface AppControllerDeps {
  readonly store: ScreeningStore;
  readonly appView: AppView;
  readonly sheetView: SheetView;
  readonly router: HashRouter;
  readonly scan: ScanController;
  readonly platform: PlatformController;
  readonly reduceMotion: boolean;
}

type Action = (data: DOMStringMap) => void;

/** Turns clicks, form input and links into store updates, and redraws the views after each one. */
export class AppController {
  private answerTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly actions: Readonly<Record<string, Action>>;

  constructor(private readonly deps: AppControllerDeps) {
    this.actions = { ...this.navigationActions(), ...this.screeningActions(), ...this.setupActions() };
  }

  start(doc: Document, win: Window): void {
    const { store, router } = this.deps;
    store.subscribe((state) => this.onStateChange(state));
    doc.addEventListener('click', (event) => this.onClick(event));
    doc.addEventListener('submit', (event) => this.onSubmit(event));
    // Escape closes the sheet's <dialog> natively. The close event doesn't bubble, so it is caught on the way down.
    doc.addEventListener('close', (event) => this.onDialogClosed(event), true);
    win.addEventListener('hashchange', () => this.openLinkedScreen());

    const linkedScreen = router.read();
    router.replace(store.getState().screen);
    this.onStateChange(store.getState());
    if (linkedScreen && canOpenFromLink(store.getState(), linkedScreen)) store.goTo(linkedScreen);
  }

  private openLinkedScreen(): void {
    const { store, router } = this.deps;
    const state = store.getState();
    const screen = router.read();
    if (screen === state.screen) return;
    if (screen && canOpenFromLink(state, screen)) store.goTo(screen);
    else router.replace(state.screen);
  }

  private onDialogClosed(event: Event): void {
    const isClosed = event.target instanceof HTMLDialogElement && !event.target.open;
    if (isClosed && this.deps.store.getState().openSheet) this.deps.store.setOpenSheet(null);
  }

  private onStateChange(state: AppState): void {
    this.deps.appView.render(state);
    this.deps.sheetView.render(state);
    this.deps.router.push(state.screen);
    this.deps.scan.sync(state);
  }

  private onClick(event: Event): void {
    if (!(event.target instanceof Element)) return;
    // The dialog element itself is only hit by clicks on its backdrop.
    if (event.target instanceof HTMLDialogElement) {
      this.deps.store.setOpenSheet(null);
      return;
    }
    const button = event.target.closest<HTMLButtonElement>('button[data-action]');
    if (button) this.actions[button.dataset['action'] ?? '']?.(button.dataset);
  }

  /** The card form: a barcode scanner types the code and presses Enter, which submits it. */
  private onSubmit(event: Event): void {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.dataset['action'] !== 'card-scan') return;
    event.preventDefault();
    const field = form.elements.namedItem('card');
    if (!(field instanceof HTMLInputElement)) return;
    const lookup = lookUpCard(field.value);
    if (lookup.ok) {
      this.deps.store.identify(lookup.profile);
      return;
    }
    this.deps.store.setCardError(lookup.reason);
    field.select();
  }

  // ------------------------------------------------------------ actions, by data-action name

  private navigationActions(): Record<string, Action> {
    const { store, scan } = this.deps;
    return {
      navigate: ({ screen }) => {
        if (!isScreenName(screen)) return;
        if (screen === 'scan') scan.cancel();
        store.goTo(screen);
      },
      'new-screening': () => {
        scan.cancel();
        store.newScreening();
      },
      'open-sheet': ({ sheet }) => isSheetName(sheet) && store.setOpenSheet(sheet),
      'close-sheet': () => store.setOpenSheet(null),
      'set-locale': ({ locale }) => isLocale(locale) && store.setLocale(locale),
      'set-language': ({ language }) => isLanguage(language) && store.setLanguage(language),
    };
  }

  private screeningActions(): Record<string, Action> {
    const { store } = this.deps;
    return {
      'pick-pilgrim': ({ card }) => {
        const lookup = lookUpCard(card ?? '');
        if (lookup.ok) store.identify(lookup.profile);
      },
      'no-card': () => store.identify(null),
      'exam-group': ({ group }) => isExamGroup(group) && store.showExamGroup(group),
      'exam-answer': ({ item, value }) => isExamKey(item) && isAnswer(value) && store.setExamAnswer(item, value),
      'exam-side': ({ item, side }) => isExamKey(item) && isSide(side) && store.setExamSide(item, side),
      'finish-exam': () => store.finishExam(),
      'start-questions': () => store.goTo('questions'),
      answer: ({ value }) => {
        if (!isAnswer(value)) return;
        store.answerQuestion(value);
        this.moveOnAfterFeedback();
      },
      'question-side': ({ side }) => isSide(side) && store.setQuestionSide(side),
      'follow-up': ({ value }) => isAnswer(value) && store.answerFollowUp(value),
      'next-question': () => store.nextQuestion(),
      'previous-question': () => {
        clearTimeout(this.answerTimer);
        store.previousQuestion();
      },
    };
  }

  private setupActions(): Record<string, Action> {
    const { scan, platform } = this.deps;
    return {
      'set-scenario': ({ scenario }) => isScenarioName(scenario) && this.runSampleCase(scenario),
      'set-sensor-mode': ({ mode }) => {
        if (!isSensorMode(mode)) return;
        scan.cancel();
        void platform.setSensorMode(mode);
      },
      'platform-connect': () => void platform.connect(),
      'platform-disconnect': () => {
        scan.cancel();
        void platform.disconnect();
      },
      calibrate: ({ step }) => isCalibrationStep(step) && void platform.calibrate(step),
    };
  }

  /** An answer that needs no side or follow-up moves on by itself. nextQuestion() ignores incomplete ones. */
  private moveOnAfterFeedback(): void {
    const { store, reduceMotion } = this.deps;
    const answeredIndex = store.getState().questionIndex;
    clearTimeout(this.answerTimer);
    this.answerTimer = setTimeout(
      () => {
        const { screen, questionIndex } = store.getState();
        if (screen === 'questions' && questionIndex === answeredIndex) store.nextQuestion();
      },
      reduceMotion ? 0 : ANSWER_FEEDBACK_MS,
    );
  }

  /** Loads a sample case and opens its scan, or its result when the case is urgent. */
  private runSampleCase(scenario: ScenarioName): void {
    const { store, scan } = this.deps;
    scan.cancel();
    store.setScenario(scenario);
    store.goTo(isTestingStopped(store.getState()) ? 'result' : 'scan');
  }
}
