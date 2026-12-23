/*
 * The station's physical layers, top to bottom, as shown in the team's exploded concept render.
 * Pure data and state transitions for the 3D station view. No DOM, no Three.js.
 */
import type { Language } from './types';

export type StationLayerId =
  | 'topGlass'
  | 'cameras'
  | 'insulation'
  | 'circuit'
  | 'innerFrame'
  | 'supports'
  | 'pressureSensors'
  | 'outerShell';

export type StationPartId = 'mlxCamera' | 'esp32Camera';

/** Top to bottom, the order the panel lists them and the arrow keys step through them. */
export const STATION_LAYERS: readonly StationLayerId[] = [
  'topGlass',
  'cameras',
  'insulation',
  'circuit',
  'innerFrame',
  'supports',
  'pressureSensors',
  'outerShell',
];

/** Parts inside a layer that can be focused on their own. */
export const LAYER_PARTS: Readonly<Record<StationLayerId, readonly StationPartId[]>> = {
  topGlass: [],
  cameras: ['esp32Camera', 'mlxCamera'],
  insulation: [],
  circuit: [],
  innerFrame: [],
  supports: [],
  pressureSensors: [],
  outerShell: [],
};

export const isStationLayerId = (value: unknown): value is StationLayerId =>
  typeof value === 'string' && (STATION_LAYERS as readonly string[]).includes(value);

export const isStationPartId = (value: unknown): value is StationPartId => value === 'mlxCamera' || value === 'esp32Camera';

export function layerOfPart(part: StationPartId): StationLayerId {
  const layer = STATION_LAYERS.find((id) => LAYER_PARTS[id].includes(part));
  if (!layer) throw new Error(`Part ${part} belongs to no layer`);
  return layer;
}

export interface StationSelection {
  readonly layer: StationLayerId;
  readonly part: StationPartId | null;
}

/** null means the overview of the whole station. */
export type StationFocus = StationSelection | null;

/** Everything the 3D station page shows. Replaced, never mutated, on each change. */
export interface StationViewState {
  readonly language: Language;
  readonly exploded: boolean;
  readonly focus: StationFocus;
}

export function focusLayer(layer: StationLayerId): StationSelection {
  return { layer, part: null };
}

export function focusPart(part: StationPartId): StationSelection {
  return { layer: layerOfPart(part), part };
}

/** Moves to the next layer down (step 1) or up (step -1), wrapping around. From the overview it starts at the top or bottom. */
export function stepLayer(focus: StationFocus, step: 1 | -1): StationSelection {
  const count = STATION_LAYERS.length;
  const from = focus ? STATION_LAYERS.indexOf(focus.layer) : step === 1 ? -1 : count;
  const next = STATION_LAYERS[(from + step + count) % count];
  if (!next) throw new Error('STATION_LAYERS is empty');
  return focusLayer(next);
}

/** Position from the top, starting at 1, for "Layer n of 8". */
export function layerNumber(layer: StationLayerId): number {
  return STATION_LAYERS.indexOf(layer) + 1;
}
