import { DEFAULT_CALIBRATION, type Calibration } from '../models/pressureProtocol';
import { SENSOR_COUNT, usesDevice, type AppState, type ScreeningStore } from '../models/ScreeningStore';
import { CAPTURE_MS, DeviceSource } from '../models/sensors/DeviceSource';
import type { PressureDevice } from '../models/sensors/PressureDevice';
import { SensorReadError, type SensorSource } from '../models/sensors/SensorSource';
import type { ScenarioName } from '../models/types';

/** Time between sensors reporting when a sample case is scanned. */
const SENSOR_STEP_MS = 450;

export interface ScanControllerDeps {
  readonly store: ScreeningStore;
  readonly createPresetSource: (scenario: ScenarioName) => SensorSource;
  /** The connected platform, or null when there is none. */
  readonly connectedDevice: () => PressureDevice | null;
  readonly reduceMotion: boolean;
}

/** The calibration that matches the current source. The fake device always encodes with the default. */
export const calibrationFor = (state: AppState): Calibration =>
  state.sensorMode === 'esp32' ? state.calibration : DEFAULT_CALIBRATION;

/** Runs the pressure scan: starts it, shows its progress, and stops it when the screen changes. */
export class ScanController {
  private progressTimer: ReturnType<typeof setInterval> | null = null;
  /** Incremented on every read, so a slow outdated read can't overwrite a newer one. */
  private readToken = 0;
  private isReading = false;

  constructor(private readonly deps: ScanControllerDeps) {}

  /** Starts a read when the scan screen opens, and stops it when the screen is left. */
  sync(state: AppState): void {
    if (state.screen !== 'scan') {
      this.cancel();
      return;
    }
    if (state.readings || state.sensorError || this.isReading) return;
    void this.readSensors(state);
  }

  /** Drops any read in progress. Used when the pilgrim, sample case or sensor source changes underneath it. */
  cancel(): void {
    this.readToken += 1;
    this.isReading = false;
    this.stopProgress();
  }

  private sourceFor(state: AppState): SensorSource | null {
    if (state.sensorMode === 'preset') return this.deps.createPresetSource(state.scenario);
    const device = this.deps.connectedDevice();
    return device ? new DeviceSource(device, calibrationFor(state)) : null;
  }

  private async readSensors(state: AppState): Promise<void> {
    const { store, reduceMotion } = this.deps;
    const source = this.sourceFor(state);
    if (!source) {
      store.setSensorError('noDevice');
      return;
    }
    const isDevice = usesDevice(state);
    const token = ++this.readToken;
    this.isReading = true;
    if (isDevice) this.showRecordingProgress();
    try {
      const readings = await source.read();
      if (token !== this.readToken) return;
      this.stopProgress();
      store.setReadings(readings);
      if (!isDevice && !reduceMotion) this.revealSensorsOneByOne();
      else store.setScanProgress(SENSOR_COUNT);
    } catch (error) {
      if (token !== this.readToken) return;
      this.stopProgress();
      if (!(error instanceof SensorReadError)) console.warn('Sensor read failed', error);
      store.setSensorError(error instanceof SensorReadError ? error.reason : 'readFailed');
    } finally {
      if (token === this.readToken) this.isReading = false;
    }
  }

  private revealSensorsOneByOne(): void {
    this.stopProgress();
    this.progressTimer = setInterval(() => {
      const next = this.deps.store.getState().scanProgress + 1;
      this.deps.store.setScanProgress(next);
      if (next >= SENSOR_COUNT) this.stopProgress();
    }, SENSOR_STEP_MS);
  }

  /** A device records for CAPTURE_MS. The ring fills over that time but only completes when the readings arrive. */
  private showRecordingProgress(): void {
    this.stopProgress();
    this.progressTimer = setInterval(() => {
      const next = Math.min(this.deps.store.getState().scanProgress + 1, SENSOR_COUNT - 1);
      this.deps.store.setScanProgress(next);
    }, CAPTURE_MS / SENSOR_COUNT);
  }

  private stopProgress(): void {
    if (this.progressTimer !== null) clearInterval(this.progressTimer);
    this.progressTimer = null;
  }
}
