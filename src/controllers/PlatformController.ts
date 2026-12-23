import { toPressureMap, withReference, withZero, type RawFrame } from '../models/pressureProtocol';
import type { ScreeningStore } from '../models/ScreeningStore';
import type { PressureDevice } from '../models/sensors/PressureDevice';
import type { CalibrationStep, SensorMode } from '../models/types';
import type { CalibrationStorage } from './calibrationStorage';
import { calibrationFor } from './ScanController';

/** How often the live foot map refreshes while the platform streams. */
const LIVE_REFRESH_MS = 200;
/** Zero step: how long the empty platform is averaged. */
const ZERO_CAPTURE_MS = 2000;
/** Reference step: time to press each of the 8 sensors with the reference weight. */
const REFERENCE_CAPTURE_MS = 12000;

export interface PlatformControllerDeps {
  readonly store: ScreeningStore;
  /** Returns null when this browser can't reach the device (no Web Serial). */
  readonly createDevice: (mode: Exclude<SensorMode, 'preset'>) => PressureDevice | null;
  readonly calibrationStorage: CalibrationStorage;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The browser throws NotFoundError when the person closes the port picker without choosing; that's not a failure. */
const isPickerClosed = (error: unknown): boolean => error instanceof DOMException && error.name === 'NotFoundError';

/** Connects, disconnects and calibrates the pressure platform. */
export class PlatformController {
  private device: PressureDevice | null = null;
  private stopListening: (() => void)[] = [];
  private lastLiveAt = 0;
  private calibrationFrames: RawFrame[] = [];

  constructor(private readonly deps: PlatformControllerDeps) {}

  /** The device to scan with, or null while it is missing or still connecting. */
  connectedDevice(): PressureDevice | null {
    return this.deps.store.getState().deviceStatus === 'connected' ? this.device : null;
  }

  async setSensorMode(mode: SensorMode): Promise<void> {
    const { store, createDevice } = this.deps;
    if (mode === store.getState().sensorMode) return;
    await this.disconnect();
    store.setSensorMode(mode);
    if (mode === 'esp32' && !createDevice('esp32')) store.setDeviceStatus('unsupported');
  }

  async connect(): Promise<void> {
    const { store, createDevice } = this.deps;
    const mode = store.getState().sensorMode;
    if (mode === 'preset' || this.device) return;
    const device = createDevice(mode);
    if (!device) {
      store.setDeviceStatus('unsupported');
      return;
    }
    store.setDeviceStatus('connecting');
    try {
      await device.connect();
    } catch (error) {
      if (!isPickerClosed(error)) console.warn('Could not connect to the platform', error);
      store.setDeviceStatus(isPickerClosed(error) ? 'disconnected' : 'error');
      return;
    }
    // The source was switched while the port picker was open.
    if (store.getState().sensorMode !== mode) {
      await device.disconnect();
      return;
    }
    this.device = device;
    this.stopListening = [device.onFrame((frame) => this.onFrame(frame)), device.onLost((error) => void this.onLost(error))];
    store.setDeviceStatus('connected');
  }

  async disconnect(status: 'disconnected' | 'error' = 'disconnected'): Promise<void> {
    const { store } = this.deps;
    const device = this.device;
    this.device = null;
    this.stopListening.forEach((stop) => stop());
    this.stopListening = [];
    if (device) {
      try {
        await device.disconnect();
      } catch (error) {
        console.warn('The platform did not close cleanly', error);
      }
    }
    if (store.getState().sensorMode !== 'preset') store.setDeviceStatus(status);
  }

  /** Records one calibration step from the connected board and saves the result. */
  async calibrate(step: CalibrationStep): Promise<void> {
    const { store, calibrationStorage } = this.deps;
    const state = store.getState();
    if (state.sensorMode !== 'esp32' || state.deviceStatus !== 'connected' || state.calibrating) return;
    this.calibrationFrames = [];
    store.setCalibrating(step);
    await sleep(step === 'zero' ? ZERO_CAPTURE_MS : REFERENCE_CAPTURE_MS);

    const frames = this.calibrationFrames;
    this.calibrationFrames = [];
    const current = store.getState();
    // The device dropped during the step; setDeviceStatus has already ended it.
    if (current.calibrating !== step) return;
    if (frames.length === 0) {
      store.setCalibrating(null);
      store.setDeviceStatus('error');
      return;
    }
    const recordedAt = new Date().toISOString();
    const { calibration, weak } =
      step === 'zero'
        ? { calibration: withZero(current.calibration, frames, recordedAt), weak: [] }
        : withReference(current.calibration, frames, recordedAt);
    store.setCalibration(calibration, weak);
    calibrationStorage.save(calibration);
  }

  private async onLost(error: unknown): Promise<void> {
    console.warn('Lost the connection to the platform', error);
    await this.disconnect('error');
  }

  private onFrame(frame: RawFrame): void {
    const { store } = this.deps;
    const state = store.getState();
    if (state.calibrating) this.calibrationFrames.push(frame);
    const isRecording = state.screen === 'scan' && !state.readings;
    const now = performance.now();
    if ((isRecording || state.calibrating) && now - this.lastLiveAt >= LIVE_REFRESH_MS) {
      this.lastLiveAt = now;
      store.setLivePressure(toPressureMap(frame, calibrationFor(state)));
    }
  }
}
