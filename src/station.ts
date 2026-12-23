import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/station.css';

import { STATION_UI } from './i18n/stationCopy';
import { isLanguage, type Language } from './models/types';
import { translate } from './i18n/translate';
import { StationController } from './controllers/StationController';
import { StationScene } from './views/station/StationScene';
import { buildStation } from './views/station/builtInModel';
import { loadStationModel } from './views/station/stationModel';
import { loadStudioEnvironment } from './views/station/studioEnvironment';

function requireElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id} in station.html`);
  return el;
}

function webglAvailable(): boolean {
  const canvas = document.createElement('canvas');
  return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
}

const stage = requireElement('station-stage');
// The screening app links here with ?lang=, so the page opens in the language already in use.
const requested = new URLSearchParams(window.location.search).get('lang');
const language: Language = isLanguage(requested) ? requested : document.documentElement.lang === 'en' ? 'en' : 'ar';

if (!webglAvailable()) {
  stage.innerHTML = `<p class="stage-message is-error">${translate(STATION_UI.noWebgl, language)}</p>`;
} else {
  void start();
}

async function start(): Promise<void> {
  const loading = document.createElement('p');
  loading.className = 'stage-message';
  loading.setAttribute('role', 'status');
  loading.textContent = translate(STATION_UI.loading, language);
  stage.append(loading);
  // The Blender model, or the procedural one if the file can't be loaded or is missing a layer.
  // The studio lighting image loads alongside it; without it the scene uses its built-in room lighting.
  const [layers, environment] = await Promise.all([
    loadStationModel().catch((error: unknown) => {
      console.warn('Station model not loaded, using the built-in model instead.', error);
      return buildStation();
    }),
    loadStudioEnvironment().catch((error: unknown) => {
      console.warn('Studio lighting not loaded, using the built-in lighting instead.', error);
      return null;
    }),
  ]);
  loading.remove();

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new StationScene(requireElement('station-canvas'), requireElement('station-frame'), reduceMotion, layers, environment);
  const controller = new StationController(
    scene,
    {
      root: document.documentElement,
      top: requireElement('station-top'),
      panel: requireElement('station-panel'),
      stage,
      hint: requireElement('station-hint'),
    },
    // Starts assembled, then opens up, so the first thing people see is the layers coming apart.
    { language, exploded: true, focus: null },
  );
  scene.setExploded(false, false);
  controller.start(document);
}
