import { suggestedLocale } from './pilgrimCards';
import { DEFAULT_CALIBRATION, type Calibration } from './pressureProtocol';
import {
  emptyAnswers,
  emptyExam,
  isQuestionComplete,
  QUESTION_COUNT,
  questionAt,
  withAnswer,
  type ExamGroup,
  type QuestionDef,
} from './questions';
import { assessScreening, hasUrgentFinding } from './riskAssessment';
import { scenarioAnswers, scenarioExam } from './scenarios';
import {
  PILGRIM_SCREENS,
  type Answer,
  type CalibrationStep,
  type DeviceStatus,
  type ExamFindings,
  type ExamKey,
  type Language,
  type Locale,
  type PilgrimProfile,
  type PressureMap,
  type RiskAnswers,
  type ScenarioName,
  type ScreeningResult,
  type ScreenName,
  type SensorErrorReason,
  type SensorMode,
  type SensorReadings,
  type SheetName,
  type Side,
} from './types';

export const SENSOR_COUNT = 8;

export type CardError = 'empty' | 'unknown';

export interface AppState {
  readonly screen: ScreenName;
  /** Staff screens: identify, exam, the clinical report and the volunteer list. */
  readonly language: Language;
  /** The pilgrim's screens: handover, questions, scan and result. */
  readonly locale: Locale;
  readonly scenario: ScenarioName;
  /** From the scanned card, for this screening only. Null when the pilgrim has no card. */
  readonly profile: PilgrimProfile | null;
  readonly cardError: CardError | null;
  readonly exam: ExamFindings;
  /** The exam is filled in one group at a time. */
  readonly examGroup: ExamGroup;
  readonly answers: RiskAnswers;
  readonly questionIndex: number;
  /** Sensors read so far during the scan, 0–SENSOR_COUNT. */
  readonly scanProgress: number;
  readonly readings: SensorReadings | null;
  /** Set when the last sensor read failed; the scan screen explains why and offers a retry. */
  readonly sensorError: SensorErrorReason | null;
  readonly sensorMode: SensorMode;
  readonly deviceStatus: DeviceStatus;
  /** The latest calibrated frame from a connected device, shown live while scanning. */
  readonly livePressure: PressureMap | null;
  /** Calibration for the real ESP32. The fake device always uses the default. */
  readonly calibration: Calibration;
  readonly calibrating: CalibrationStep | null;
  /** Sensors (by index in SENSOR_ORDER) that didn't respond during the last reference press. */
  readonly weakSensors: readonly number[];
  /** The panel open over the screen, if any. Only one can be open. */
  readonly openSheet: SheetName | null;
}

const ALWAYS_OPEN_SCREENS: readonly ScreenName[] = ['identify', 'volunteer'];
const RESULT_SCREENS: readonly ScreenName[] = ['scan', 'result', 'doctor'];

type Listener = (state: AppState) => void;

/** Everything that belongs to one pilgrim's screening, cleared for the next one. */
const freshScreening = (): Pick<
  AppState,
  'profile' | 'cardError' | 'exam' | 'examGroup' | 'answers' | 'questionIndex' | 'scanProgress' | 'readings' | 'sensorError' | 'livePressure'
> => ({
  profile: null,
  cardError: null,
  exam: emptyExam(),
  examGroup: 'inspect',
  answers: emptyAnswers(),
  questionIndex: 0,
  scanProgress: 0,
  readings: null,
  sensorError: null,
  livePressure: null,
});

export function createInitialState(scenario: ScenarioName = 'moderate', calibration: Calibration = DEFAULT_CALIBRATION): AppState {
  return {
    screen: 'identify',
    language: 'ar',
    locale: 'ar',
    scenario,
    ...freshScreening(),
    sensorMode: 'preset',
    deviceStatus: 'disconnected',
    calibration,
    calibrating: null,
    weakSensors: [],
    openSheet: null,
  };
}

/** True while a device (real or fake) supplies the pressure instead of a preset. */
export const usesDevice = (state: AppState): boolean => state.sensorMode !== 'preset';

export const isScanComplete = (state: AppState): boolean =>
  state.readings !== null && state.scanProgress >= SENSOR_COUNT;

/** An urgent finding in the exam or the answers stops routine device testing: no scan. */
export const isTestingStopped = (state: AppState): boolean => hasUrgentFinding(state.answers, state.exam);

/** A real-board reading is unreliable while calibration reports a sensor that did not respond. */
const isReadingReliable = (state: AppState, readings: SensorReadings): boolean =>
  readings.source !== 'esp32' || state.weakSensors.length === 0;

/** Derived, never stored: the result exists once a scan has finished, or straight away when testing stopped. */
export function selectResult(state: AppState): ScreeningResult | null {
  if (state.readings && isScanComplete(state)) {
    return assessScreening(state.answers, state.exam, state.readings.pressure, isReadingReliable(state, state.readings));
  }
  if (isTestingStopped(state)) return assessScreening(state.answers, state.exam, null);
  return null;
}

export const currentQuestion = (state: AppState): QuestionDef => questionAt(state.questionIndex);

const hasScreeningStarted = ({ screen, profile, exam }: AppState): boolean =>
  !ALWAYS_OPEN_SCREENS.includes(screen) || profile !== null || Object.values(exam).some(({ answer }) => answer !== null);

/**
 * Whether a link, or the browser's Back button, may open a screen. The steps need a screening in progress, and the
 * scan and results need a result, so nobody lands on a screening that has already ended.
 */
export function canOpenFromLink(state: AppState, screen: ScreenName): boolean {
  if (ALWAYS_OPEN_SCREENS.includes(screen)) return true;
  if (!hasScreeningStarted(state)) return false;
  return !RESULT_SCREENS.includes(screen) || selectResult(state) !== null;
}

export const isPilgrimScreen = (screen: ScreenName): boolean => PILGRIM_SCREENS.includes(screen);

/** Holds app state. Every update replaces the state object; nothing is mutated in place. */
export class ScreeningStore {
  private state: AppState;
  private readonly listeners = new Set<Listener>();

  constructor(initial: AppState = createInitialState()) {
    this.state = initial;
  }

  getState(): AppState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private update(patch: Partial<AppState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener(this.state));
  }

  goTo(screen: ScreenName): void {
    const resetQuestions: Partial<AppState> = screen === 'questions' ? { questionIndex: 0 } : {};
    const freshScan: Partial<AppState> =
      screen === 'scan' ? { scanProgress: 0, readings: null, sensorError: null, livePressure: null } : {};
    this.update({ screen, ...resetQuestions, ...freshScan, openSheet: null });
  }

  setOpenSheet(openSheet: SheetName | null): void {
    this.update({ openSheet });
  }

  /** Picking a language also closes the language sheet. */
  setLanguage(language: Language): void {
    this.update({ language, openSheet: null });
  }

  setLocale(locale: Locale): void {
    this.update({ locale, openSheet: null });
  }

  /** Loads a sample case: its answers, exam and pressure. Any finished scan is discarded. */
  setScenario(scenario: ScenarioName): void {
    this.update({ scenario, answers: scenarioAnswers(scenario), exam: scenarioExam(scenario), readings: null, scanProgress: 0 });
  }

  /** Clears the last pilgrim's screening and goes back to the card scan. */
  newScreening(): void {
    this.update({ ...freshScreening(), screen: 'identify', openSheet: null });
  }

  // ------------------------------------------------------------ step 1: identify

  /** A recognised card, or null to continue without one. The pilgrim's screens open in the card's likely language. */
  identify(profile: PilgrimProfile | null): void {
    this.update({
      profile,
      cardError: null,
      locale: profile ? suggestedLocale(profile) : this.state.locale,
      screen: 'exam',
      openSheet: null,
    });
  }

  setCardError(cardError: CardError): void {
    this.update({ cardError });
  }

  // ------------------------------------------------------------ step 2: the volunteer's exam

  showExamGroup(examGroup: ExamGroup): void {
    this.update({ examGroup });
  }

  setExamAnswer(key: ExamKey, answer: Answer): void {
    this.update({ exam: { ...this.state.exam, [key]: withAnswer(this.state.exam[key], answer) } });
  }

  setExamSide(key: ExamKey, side: Side): void {
    const response = this.state.exam[key];
    if (response.answer !== 'yes') return;
    this.update({ exam: { ...this.state.exam, [key]: { ...response, side } } });
  }

  /** An urgent finding skips the device steps and goes straight to the report. */
  finishExam(): void {
    this.update({ screen: isTestingStopped(this.state) ? 'result' : 'handover' });
  }

  // ------------------------------------------------------------ step 3: the pilgrim's questions

  /** Records the current question's answer. nextQuestion() moves on once the question is complete. */
  answerQuestion(answer: Answer): void {
    const question = currentQuestion(this.state);
    const answers: RiskAnswers = {
      ...this.state.answers,
      [question.key]: withAnswer(this.state.answers[question.key], answer),
      ...(question.followUp && answer !== 'yes' ? { [question.followUp]: { answer: null, side: null } } : {}),
    };
    this.update({ answers });
  }

  setQuestionSide(side: Side): void {
    const { key } = currentQuestion(this.state);
    const response = this.state.answers[key];
    if (response.answer !== 'yes') return;
    this.update({ answers: { ...this.state.answers, [key]: { ...response, side } } });
  }

  answerFollowUp(answer: Answer): void {
    const { followUp } = currentQuestion(this.state);
    if (!followUp || this.state.answers[currentQuestion(this.state).key].answer !== 'yes') return;
    this.update({ answers: { ...this.state.answers, [followUp]: { answer, side: null } } });
  }

  /** Moves on once the current question is complete. After the last one the scan starts, unless an answer stopped testing. */
  nextQuestion(): void {
    const { answers, exam, questionIndex } = this.state;
    if (!isQuestionComplete(currentQuestion(this.state), answers)) return;
    if (questionIndex < QUESTION_COUNT - 1) this.update({ questionIndex: questionIndex + 1 });
    else this.goTo(hasUrgentFinding(answers, exam) ? 'result' : 'scan');
  }

  previousQuestion(): void {
    if (this.state.questionIndex === 0) {
      this.update({ screen: 'handover' });
      return;
    }
    this.update({ questionIndex: this.state.questionIndex - 1 });
  }

  // ------------------------------------------------------------ step 4: the scan

  setReadings(readings: SensorReadings): void {
    this.update({ readings, sensorError: null });
  }

  setSensorError(reason: SensorErrorReason): void {
    this.update({ readings: null, scanProgress: 0, sensorError: reason });
  }

  /** Switching source discards any scan in progress; the controller connects or disconnects devices. */
  setSensorMode(sensorMode: SensorMode): void {
    this.update({ sensorMode, deviceStatus: 'disconnected', livePressure: null, readings: null, scanProgress: 0, sensorError: null });
  }

  setDeviceStatus(deviceStatus: DeviceStatus): void {
    this.update(deviceStatus === 'connected' ? { deviceStatus } : { deviceStatus, livePressure: null, calibrating: null });
  }

  setLivePressure(livePressure: PressureMap): void {
    this.update({ livePressure });
  }

  setCalibrating(calibrating: CalibrationStep | null): void {
    this.update({ calibrating });
  }

  setCalibration(calibration: Calibration, weakSensors: readonly number[] = []): void {
    this.update({ calibration, weakSensors, calibrating: null });
  }

  setScanProgress(progress: number): void {
    this.update({ scanProgress: Math.max(0, Math.min(SENSOR_COUNT, progress)) });
  }
}
