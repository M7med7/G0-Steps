import { zoneState } from '../../models/riskAssessment';
import { SENSOR_COUNT } from '../../models/ScreeningStore';
import { FEET, ZONES, type Foot, type PressureMap, type Zone } from '../../models/types';
import type { ViewContext } from '../context';

/** `live` shows a connected device's latest frame on every zone at once. */
export type FootMapMode = { kind: 'idle' } | { kind: 'scanning'; sensorsRead: number } | { kind: 'live' } | { kind: 'final' };

type ZoneClass = 'z-idle' | 'z-pending' | 'z-normal' | 'z-elevated' | 'z-high';

/* Right-foot plantar outline in a 200×470 box; the left foot is its mirror image. */
const SOLE_PATH =
  'M62 118 C100 100 150 104 172 128 C188 148 186 190 176 230 C168 270 160 300 158 340 C156 390 150 440 112 452 ' +
  'C74 462 50 430 52 390 C54 350 76 320 78 285 C80 255 40 240 32 200 C26 160 36 128 62 118 Z';
/** Ids for the sole clip and sheen. One foot map is on screen at a time, so fixed ids are safe. */
const SOLE_CLIP_ID = 'fm-sole';
const SHEEN_ID = 'fm-sheen';
const BIG_TOE = '<ellipse class="zone zone-toe" cx="70" cy="78" rx="24" ry="30"/>';
const LESSER_TOES: readonly (readonly [number, number, number, number])[] = [
  [112, 70, 13, 17],
  [138, 78, 12, 15],
  [158, 92, 11, 13],
  [174, 110, 9, 11],
];
const clipped = (d: string): string => `<path class="zone" clip-path="url(#${SOLE_CLIP_ID})" d="${d}"/>`;
/*
 * Each sensor colours the region of the sole around it, so the four regions cover the whole foot:
 * toes, inner forefoot, outer forefoot and rearfoot (arch and heel). Still one value per region from one sensor,
 * never a continuous heatmap (STANDARDS §5).
 */
const ZONE_SHAPES: Readonly<Record<Zone, string>> = {
  hallux: BIG_TOE + LESSER_TOES.map(([cx, cy, rx, ry]) => `<ellipse class="zone zone-toe" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join(''),
  // Regions are drawn in ZONES order and overlap: each one covers the last, so only its curved edge shows as a seam.
  medialForefoot: clipped('M-20 0 H220 V330 H-20 Z'),
  lateralForefoot: clipped('M114 0 C108 80 114 170 102 330 H220 V0 Z'),
  // The rearfoot seam follows the back of the ball of the foot.
  heel: clipped('M-20 258 C40 232 140 230 220 262 V480 H-20 Z'),
};

/** Order in which the 8 sensors report during the scan animation; also the order zones appear on the result. */
const READ_ORDER: readonly (readonly [Foot, Zone])[] = ZONES.flatMap((zone) => FEET.map((foot) => [foot, zone] as const));
const readIndex = (foot: Foot, zone: Zone): number => READ_ORDER.findIndex(([f, z]) => f === foot && z === zone);

function zoneClass(mode: FootMapMode, pressure: PressureMap | null, foot: Foot, zone: Zone): ZoneClass {
  if (mode.kind === 'idle') return 'z-idle';
  if (!pressure) return 'z-pending';
  if (mode.kind === 'scanning' && readIndex(foot, zone) >= mode.sensorsRead) return 'z-pending';
  return `z-${zoneState(pressure[foot][zone])}`;
}

function oneFoot(foot: Foot, mode: FootMapMode, pressure: PressureMap | null): string {
  const zones = ZONES.map((zone) => {
    const cls = zoneClass(mode, pressure, foot, zone);
    return `<g class="zone-g ${cls}" style="--i:${readIndex(foot, zone)}">${ZONE_SHAPES[zone]}</g>`;
  }).join('');
  // Base fill, then the regions, then the outline on top so region edges never cover it.
  const sheen = `<path class="sole-sheen" fill="url(#${SHEEN_ID})" d="${SOLE_PATH}"/>`;
  return `<path class="sole-base" d="${SOLE_PATH}"/>${zones}${sheen}<path class="sole" pathLength="1" d="${SOLE_PATH}"/>`;
}

/** True while the platform is still being read, so the scan beam sweeps the feet. */
const isScanning = (mode: FootMapMode): boolean =>
  mode.kind === 'live' || (mode.kind === 'scanning' && mode.sensorsRead < SENSOR_COUNT);

/** Both feet in plantar view. The left foot is always on the viewer's left, whatever the text direction. */
export function renderFootMap(ctx: ViewContext, mode: FootMapMode, pressure: PressureMap | null): string {
  const scanning = isScanning(mode);
  const state = scanning ? 'is-scanning' : mode.kind === 'final' || (mode.kind === 'scanning' && pressure) ? 'is-complete' : `is-${mode.kind}`;
  return `<div class="feet ${state}">
    <svg viewBox="0 0 440 500" role="img" aria-label="${ctx.strings.footMapLabel}">
      <defs>
        <clipPath id="${SOLE_CLIP_ID}"><path d="${SOLE_PATH}"/></clipPath>
        <linearGradient id="${SHEEN_ID}" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity="0.32"/>
          <stop offset="0.45" stop-color="#fff" stop-opacity="0.08"/>
          <stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <g transform="translate(200 0) scale(-1 1)">${oneFoot('L', mode, pressure)}</g>
      <g transform="translate(240 0)">${oneFoot('R', mode, pressure)}</g>
      <text class="foot-label" x="100" y="492">${ctx.strings.leftShort}</text>
      <text class="foot-label" x="340" y="492">${ctx.strings.rightShort}</text>
    </svg>
    <div class="scan-beam" aria-hidden="true"></div>
  </div>`;
}

export function renderLegend(ctx: ViewContext): string {
  return `<ul class="legend">
    <li><span class="swatch swatch-normal"></span>${ctx.strings.legendNormal}</li>
    <li><span class="swatch swatch-raised"></span>${ctx.strings.legendRaised}</li>
    <li><span class="swatch swatch-high"></span>${ctx.strings.legendHigh}</li>
  </ul>`;
}
