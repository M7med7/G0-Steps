import { isScanComplete, SENSOR_COUNT, usesDevice } from '../../models/ScreeningStore';
import type { SensorErrorReason } from '../../models/types';
import { renderFootMap } from '../components/footMap';
import { pilgrimHeading } from '../components/heading';
import type { ViewContext } from '../context';
import { ICONS } from '../icons';

function sensorError(ctx: ViewContext, reason: SensorErrorReason): string {
  return `<section class="screen scan">
      <div class="scan-guide">
        ${pilgrimHeading(ctx, (text) => text.scanTitle)}
        <p class="error-message" role="alert">${ICONS.plug}${ctx.strings.sensorErrors[reason]}</p>
        <button type="button" class="button button-primary button-large" data-action="navigate" data-screen="scan">${ctx.strings.retry}</button>
      </div>
      <div class="scan-stage">${renderFootMap(ctx, { kind: 'idle' }, null)}</div>
    </section>`;
}

function progressRing(percent: number, label: string, isDone: boolean): string {
  return `<div class="ring${isDone ? ' is-done' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="${label}">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="ring-track" cx="60" cy="60" r="52"/>
        <circle class="ring-fill" cx="60" cy="60" r="52" pathLength="100" style="stroke-dashoffset:${100 - percent}"/>
      </svg>
      <b>${isDone ? ICONS.check : `${percent}<small>%</small>`}</b>
    </div>`;
}

/** Step 4, for the pilgrim: stand still while the platform reads both feet. */
export function renderScan(ctx: ViewContext): string {
  const { state, strings } = ctx;
  if (state.sensorError) return sensorError(ctx, state.sensorError);

  const isDone = isScanComplete(state);
  // A device records all 8 sensors at once, so it shows the live map instead of sensors reporting one by one.
  const isRecording = usesDevice(state) && !isDone;
  const percent = isDone ? 100 : Math.round((state.scanProgress / SENSOR_COUNT) * 100);
  const footMap = isRecording
    ? renderFootMap(ctx, { kind: 'live' }, state.livePressure)
    : renderFootMap(ctx, { kind: 'scanning', sensorsRead: state.scanProgress }, state.readings?.pressure ?? null);

  return `<section class="screen scan">
      <div class="scan-guide">
        ${pilgrimHeading(ctx, (text) => (isDone ? text.scanComplete : text.scanTitle))}
        ${progressRing(percent, isDone ? strings.scanComplete : strings.scanRecording, isDone)}
        ${
          isDone
            ? `<button type="button" class="button button-primary button-large" data-action="navigate" data-screen="result">${strings.showResult}${ICONS.forward}</button>`
            : `<p class="lede">${strings.scanLede}</p>`
        }
      </div>
      <div class="scan-stage">${footMap}</div>
    </section>`;
}
