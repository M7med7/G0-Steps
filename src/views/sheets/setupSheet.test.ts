import { describe, expect, it } from 'vitest';
import { createInitialState, type AppState } from '../../models/ScreeningStore';
import { createViewContext } from '../context';
import { setupSheet } from './setupSheet';

const render = (patch: Partial<AppState>): string =>
  setupSheet(createViewContext({ ...createInitialState('low'), language: 'en', ...patch })).body;

describe('setupSheet', () => {
  it('offers a connection only when readings come from a device', () => {
    expect(render({ sensorMode: 'preset' })).not.toContain('platform-connect');
    expect(render({ sensorMode: 'esp32' })).toContain('data-action="platform-connect"');
  });

  it('offers calibration only while the USB platform is connected', () => {
    expect(render({ sensorMode: 'esp32', deviceStatus: 'connected' })).toContain('data-step="zero"');
    expect(render({ sensorMode: 'esp32', deviceStatus: 'disconnected' })).not.toContain('data-step="zero"');
    expect(render({ sensorMode: 'fakeDevice', deviceStatus: 'connected' })).not.toContain('data-step="zero"');
  });

  it('cannot connect in a browser without Web Serial', () => {
    expect(render({ sensorMode: 'esp32', deviceStatus: 'unsupported' })).toMatch(/platform-connect" disabled/);
  });

  it('names the sensors that did not respond', () => {
    expect(render({ sensorMode: 'esp32', deviceStatus: 'connected', weakSensors: [0] })).toContain('Sensors that did not respond: ');
  });
});
