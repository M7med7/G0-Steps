import logoUrl from '../../assets/logo.webp';
import { STATION_LAYER_COPY, STATION_PART_COPY, STATION_UI } from '../../i18n/stationCopy';
import { LOCALE_META } from '../../i18n/locales/meta';
import { translate, type Bilingual } from '../../i18n/translate';
import { LAYER_PARTS, layerNumber, STATION_LAYERS, type StationSelection, type StationViewState } from '../../models/stationLayers';
import type { Language } from '../../models/types';
import { segmented } from '../components/segmented';
import { ICONS } from '../icons';
import { appHref } from '../links';

/** The 3D page's copy is Arabic and English only. */
const STATION_LANGUAGES: readonly Language[] = ['ar', 'en'];

type Translate = (text: Bilingual, placeholders?: Readonly<Record<string, string | number>>) => string;

const translator =
  (language: Language): Translate =>
  (text, placeholders) =>
    translate(text, language, placeholders);

export function renderStationTopBar(state: StationViewState): string {
  const t = translator(state.language);
  const view = segmented({
    label: t(STATION_UI.view),
    options: [
      { value: 'false', label: t(STATION_UI.assembled) },
      { value: 'true', label: t(STATION_UI.layers) },
    ],
    selected: String(state.exploded),
    action: 'set-exploded',
    field: 'exploded',
  });
  const language = segmented({
    label: t(STATION_UI.language),
    options: STATION_LANGUAGES.map((value) => ({ value, label: LOCALE_META[value].nativeName })),
    selected: state.language,
    action: 'set-language',
    field: 'language',
  });
  return `<a class="brand" href="${appHref(state.language)}"><img src="${logoUrl}" alt="" width="30" height="32"><b>FootGuard<span class="brand-arabic"> · خطاك</span></b></a>
    <div class="topbar-center">${view}</div>
    <div class="topbar-actions">${language}<a class="button button-secondary" href="${appHref(state.language)}">${t(STATION_UI.openApp)}</a></div>`;
}

function overview(t: Translate): string {
  const layers = STATION_LAYERS.map(
    (id) =>
      `<li><button type="button" class="layer" data-action="select-layer" data-layer="${id}"><i>${layerNumber(id)}</i><span>${t(STATION_LAYER_COPY[id].name)}</span>${ICONS.next}</button></li>`,
  ).join('');
  return `<h1 tabindex="-1">${t(STATION_UI.pageTitle)}</h1>
    <ol class="layer-list" aria-label="${t(STATION_UI.layerList)}">${layers}</ol>`;
}

function parts(t: Translate, { layer, part }: StationSelection): string {
  const layerParts = LAYER_PARTS[layer];
  if (!layerParts.length) return '';
  const label = t(STATION_UI.partsTitle);
  const picker = segmented({
    label,
    options: layerParts.map((id) => ({ value: id, label: t(STATION_PART_COPY[id].name) })),
    selected: part,
    action: 'select-part',
    field: 'part',
  });
  const detail = part ? `<p class="part-detail">${t(STATION_PART_COPY[part].detail)}</p>` : '';
  return `<h2>${label}</h2>${picker}${detail}`;
}

function layerDetail(t: Translate, selection: StationSelection): string {
  const { name, detail } = STATION_LAYER_COPY[selection.layer];
  return `<button type="button" class="link-button" data-action="overview">${ICONS.back}${t(STATION_UI.backToAll)}</button>
    <p class="layer-count">${t(STATION_UI.layerCount, { n: layerNumber(selection.layer), total: STATION_LAYERS.length })}</p>
    <h1 tabindex="-1">${t(name)}</h1>
    <p class="lede">${t(detail)}</p>
    ${parts(t, selection)}
    <div class="layer-steps">
      <button type="button" class="button button-secondary" data-action="step" data-step="-1">${t(STATION_UI.previous)}</button>
      <button type="button" class="button button-secondary" data-action="step" data-step="1">${t(STATION_UI.next)}</button>
    </div>`;
}

export function renderStationPanel(state: StationViewState): string {
  const t = translator(state.language);
  const content = state.focus ? layerDetail(t, state.focus) : overview(t);
  return `<div class="station-panel-body" data-key="panel-${state.focus?.layer ?? 'overview'}">${content}</div>`;
}
