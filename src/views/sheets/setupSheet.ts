import { CATEGORY_COPY, DEVICE_STATUS_COPY, SENSOR_MODE_COPY, UI } from '../../i18n/copy';
import { SENSOR_ORDER } from '../../models/pressureProtocol';
import { usesDevice } from '../../models/ScreeningStore';
import { SCENARIO_NAMES, SENSOR_MODES } from '../../models/types';
import { renderFootMap } from '../components/footMap';
import { segmented } from '../components/segmented';
import type { ViewContext } from '../context';
import { CATEGORY_ICONS } from '../icons';
import type { SheetContent } from './SheetContent';

function readingSource(ctx: ViewContext): string {
  const label = ctx.staffText(UI.readingSource);
  const options = SENSOR_MODES.map((mode) => ({ value: mode, label: ctx.staffText(SENSOR_MODE_COPY[mode]) }));
  return `<section><h3>${label}</h3>${segmented({ label, options, selected: ctx.state.sensorMode, action: 'set-sensor-mode', field: 'mode' })}</section>`;
}

function connection(ctx: ViewContext): string {
  const { deviceStatus, calibrating } = ctx.state;
  const isBusy = deviceStatus === 'connecting' || calibrating !== null;
  const button =
    deviceStatus === 'connected'
      ? `<button type="button" class="button button-secondary" data-action="platform-disconnect"${isBusy ? ' disabled' : ''}>${ctx.staffText(UI.disconnect)}</button>`
      : `<button type="button" class="button button-primary" data-action="platform-connect"${isBusy || deviceStatus === 'unsupported' ? ' disabled' : ''}>${ctx.staffText(UI.connect)}</button>`;
  return `<section><h3>${ctx.staffText(UI.platform)}</h3>
      <div class="setup-row">${button}<span class="device-status is-${deviceStatus}" role="status">${ctx.staffText(DEVICE_STATUS_COPY[deviceStatus])}</span></div>
    </section>`;
}

function sensorName(ctx: ViewContext, index: number): string {
  const sensor = SENSOR_ORDER[index];
  if (!sensor) return `#${index + 1}`;
  const [foot, zone] = sensor;
  return `${ctx.strings.zones[zone]} (${foot === 'L' ? ctx.strings.leftShort : ctx.strings.rightShort})`;
}

function calibrationStatus(ctx: ViewContext): string {
  const { calibrating, calibration } = ctx.state;
  if (calibrating === 'zero') return ctx.staffText(UI.recordingZero);
  if (calibrating === 'reference') return ctx.staffText(UI.recordingReference);
  if (!calibration.zeroedAt) return ctx.staffText(UI.notCalibrated);
  return ctx.staffText(calibration.referencedAt ? UI.calibrated : UI.zeroOnly);
}

/** Only the real board needs calibrating. The live map shows which sensor is being pressed. */
function calibration(ctx: ViewContext): string {
  const { sensorMode, deviceStatus, calibrating, livePressure, weakSensors } = ctx.state;
  if (sensorMode !== 'esp32' || deviceStatus !== 'connected') return '';
  const disabled = calibrating ? ' disabled' : '';
  const weak = weakSensors.length
    ? `<p class="error-message">${ctx.staffText(UI.weakSensors, { sensors: weakSensors.map((index) => sensorName(ctx, index)).join(' · ') })}</p>`
    : '';
  return `<section><h3>${ctx.staffText(UI.calibration)}</h3>
      <div class="setup-row">
        <button type="button" class="button button-secondary" data-action="calibrate" data-step="zero"${disabled}>${ctx.staffText(UI.recordZero)}</button>
        <button type="button" class="button button-secondary" data-action="calibrate" data-step="reference"${disabled}>${ctx.staffText(UI.recordReference)}</button>
      </div>
      <p class="note" role="status">${calibrationStatus(ctx)}</p>
      ${weak}
      ${calibrating && livePressure ? renderFootMap(ctx, { kind: 'live' }, livePressure) : ''}
    </section>`;
}

function sampleCases(ctx: ViewContext): string {
  const buttons = SCENARIO_NAMES.map(
    (scenario) =>
      `<button type="button" class="choice tone-${scenario}" data-action="set-scenario" data-scenario="${scenario}">${CATEGORY_ICONS[scenario]}${ctx.strings.categories[scenario].title}</button>`,
  ).join('');
  return `<section><h3>${ctx.staffText(UI.runCase)}</h3><div class="choice-grid case-grid">${buttons}</div></section>`;
}

/** For the team: where readings come from, the platform's connection and calibration, and ready-made cases. */
export function setupSheet(ctx: ViewContext): SheetContent {
  return {
    title: ctx.staffText(UI.stationSetup),
    body: `${readingSource(ctx)}${usesDevice(ctx.state) ? connection(ctx) : ''}${calibration(ctx)}${sampleCases(ctx)}`,
  };
}
