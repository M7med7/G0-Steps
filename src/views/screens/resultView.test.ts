import { describe, expect, it } from 'vitest';
import { SAMPLE_CARDS } from '../../models/pilgrimCards';
import { assessScreening } from '../../models/riskAssessment';
import { SCENARIOS, scenarioAnswers, scenarioExam } from '../../models/scenarios';
import { createInitialState } from '../../models/ScreeningStore';
import type { ScenarioName, ScreeningResult } from '../../models/types';
import { createViewContext } from '../context';
import { MAIN_ADVICE_COUNT, qrPayload, renderResult } from './resultView';

const resultFor = (scenario: ScenarioName): ScreeningResult =>
  assessScreening(scenarioAnswers(scenario), scenarioExam(scenario), SCENARIOS[scenario].pressure);

const render = (scenario: ScenarioName): string =>
  renderResult(
    createViewContext({ ...createInitialState(scenario), screen: 'result', locale: 'en', profile: SAMPLE_CARDS[0] ?? null }),
    resultFor(scenario),
  );

describe('renderResult', () => {
  it('shows the category and only the most important advice', () => {
    const html = render('moderate');
    expect(html).toContain('Moderate concern');
    expect(html.match(/<li>/g)?.length).toBeLessThanOrEqual(MAIN_ADVICE_COUNT);
  });

  it('shows the referral alert only when the pilgrim is referred', () => {
    expect(render('high')).toContain('role="alert"');
    expect(render('low')).not.toContain('role="alert"');
  });

  it('keeps the pilgrim out of the screen and the QR code', () => {
    const name = SAMPLE_CARDS[0]?.name ?? '';
    expect(render('low')).not.toContain(name);
    expect(qrPayload(resultFor('low'))).toBe('FOOTGUARD v1 | low | refer=no | zones=none');
  });
});
