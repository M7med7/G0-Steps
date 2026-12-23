import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/foot-map.css';
import './styles/screens.css';
import './styles/screens-staff.css';
import './styles/screens-pilgrim.css';
import './styles/sheets.css';

import { AppController } from './controllers/AppController';
import { browserCalibrationStorage } from './controllers/calibrationStorage';
import { HashRouter } from './controllers/HashRouter';
import { PlatformController } from './controllers/PlatformController';
import { ScanController } from './controllers/ScanController';
import { SCENARIOS } from './models/scenarios';
import { createInitialState, ScreeningStore } from './models/ScreeningStore';
import { FakeDevice } from './models/sensors/FakeDevice';
import type { PressureDevice } from './models/sensors/PressureDevice';
import { SimulatedSource } from './models/sensors/SimulatedSource';
import { WebSerialDevice } from './models/sensors/WebSerialDevice';
import { isLanguage, type SensorMode } from './models/types';
import { AppView } from './views/AppView';
import { SheetView } from './views/SheetView';

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector} in index.html`);
  return element;
}

const calibrationStorage = browserCalibrationStorage(() => window.localStorage);
const store = new ScreeningStore(createInitialState('moderate', calibrationStorage.load() ?? undefined));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The fake device stands in for a pilgrim with the selected case's load, so switching case changes the stream. */
function createDevice(mode: Exclude<SensorMode, 'preset'>): PressureDevice | null {
  if (mode === 'fakeDevice') return new FakeDevice(() => SCENARIOS[store.getState().scenario].pressure);
  return navigator.serial ? new WebSerialDevice(navigator.serial) : null;
}

const platform = new PlatformController({ store, createDevice, calibrationStorage });
const scan = new ScanController({
  store,
  createPresetSource: (scenario) => new SimulatedSource(scenario),
  connectedDevice: () => platform.connectedDevice(),
  reduceMotion,
});
const controller = new AppController({
  store,
  appView: new AppView({
    root: document.documentElement,
    topBar: requireElement('#top-bar'),
    screen: requireElement('#screen'),
  }),
  sheetView: new SheetView(requireElement<HTMLDialogElement>('#sheet')),
  router: new HashRouter(window.location, window.history),
  scan,
  platform,
  reduceMotion,
});

// The 3D page links back with ?lang=, so the app opens in the language already in use.
const requestedLanguage = new URLSearchParams(window.location.search).get('lang');
if (isLanguage(requestedLanguage)) store.setLanguage(requestedLanguage);

controller.start(document, window);
