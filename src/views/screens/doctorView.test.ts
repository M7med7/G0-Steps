import { describe, expect, it } from 'vitest';
import { SAMPLE_CARDS } from '../../models/pilgrimCards';
import { assessScreening } from '../../models/riskAssessment';
import { SCENARIOS, scenarioAnswers, scenarioExam } from '../../models/scenarios';
import { createInitialState, type AppState } from '../../models/ScreeningStore';
import type { ScenarioName } from '../../models/types';
import { createViewContext } from '../context';
import { renderDoctor } from './doctorView';

function stateFor(scenario: ScenarioName, patch: Partial<AppState> = {}): AppState {
  return {
    ...createInitialState(scenario),
    screen: 'doctor',
    language: 'en',
    answers: scenarioAnswers(scenario),
    exam: scenarioExam(scenario),
    readings: { source: 'simulated', pressure: SCENARIOS[scenario].pressure, thermal: null, rgb: null, capturedAt: '2026-10-09T08:00:00.000Z' },
    scanProgress: 8,
    ...patch,
  };
}

const render = (state: AppState): string =>
  renderDoctor(createViewContext(state), assessScreening(state.answers, state.exam, state.readings?.pressure ?? null));

describe('renderDoctor', () => {
  it('explains a high result: category, the action required and the rules that fired with their sources', () => {
    const html = render(stateFor('high'));
    expect(html).toContain('High concern: priority clinical review');
    expect(html).toContain('Prompt clinician assessment');
    expect(html).toContain('Loss of protective sensation');
    expect(html).toContain('IWGDF prevention guideline (2023)');
  });

  it('lists positive exam findings with the side, and leaves out the "no" ones', () => {
    const html = render(stateFor('high'));
    expect(html).toContain('Blister');
    expect(html).toContain('Yes · Right foot');
    expect(html).not.toContain('Sudden cold or pale foot');
  });

  it('shows every zone as a share of load, never kPa', () => {
    const html = render(stateFor('high'));
    expect(html).toContain('91%');
    expect(html).toContain('not a pressure measurement in kPa');
    expect(html).not.toMatch(/\d\s*kPa/);
  });

  it('says it is screening support, not a diagnosis', () => {
    const html = render(stateFor('low'));
    expect(html).toContain('not a diagnosis');
  });

  it('says testing stopped for an urgent case with no scan', () => {
    const html = render(stateFor('urgent', { readings: null, scanProgress: 0 }));
    expect(html).toContain('Urgent');
    expect(html).toContain('Device testing stopped for an urgent finding');
    expect(html).toContain('No pressure reading');
  });

  it('shows the pilgrim language and the card', () => {
    const html = render(stateFor('low', { locale: 'ur', profile: SAMPLE_CARDS[1] ?? null }));
    expect(html).toContain('Answered in اردو');
    expect(html).toContain('Muhammad Bilal');
  });

  it('escapes the pilgrim name', () => {
    const card = { cardId: 'X', name: '<img src=x onerror=alert(1)>', age: 50, sex: 'male' as const, nationality: 'PK' };
    const html = render(stateFor('low', { profile: card }));
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img');
  });

  it('shows a source only for rules that cite one', () => {
    const html = render(stateFor('moderate'));
    expect(html).toContain('IWGDF');
    expect(html).not.toContain('illustrative');
  });
});
