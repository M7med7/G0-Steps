import { STATION_LAYER_COPY, STATION_PART_COPY, STATION_UI } from '../i18n/stationCopy';
import { directionOf, translate } from '../i18n/translate';
import {
  STATION_LAYERS,
  LAYER_PARTS,
  focusLayer,
  focusPart,
  isStationLayerId,
  isStationPartId,
  layerOfPart,
  stepLayer,
  type StationLayerId,
  type StationPartId,
  type StationViewState,
} from '../models/stationLayers';
import { isLanguage } from '../models/types';
import { morphChildren } from '../views/morph';
import type { StationScene } from '../views/station/StationScene';
import { renderStationPanel, renderStationTopBar } from '../views/station/stationPanel';

/** A pointer that moves further than this between press and release is a drag, not a tap. */
const TAP_SLOP_PX = 6;

export interface StationElements {
  readonly root: HTMLElement;
  readonly top: HTMLElement;
  readonly panel: HTMLElement;
  readonly stage: HTMLElement;
  readonly hint: HTMLElement;
}

/** Handles input on the 3D station page and keeps the scene, panel and labels in step with the state. */
export class StationController {
  private state: StationViewState;
  private pressedAt: { x: number; y: number } | null = null;
  private hoverFrame = 0;

  constructor(
    private readonly scene: StationScene,
    private readonly el: StationElements,
    initial: StationViewState,
  ) {
    this.state = initial;
  }

  start(doc: Document): void {
    doc.addEventListener('click', (event) => this.onClick(event));
    doc.addEventListener('keydown', (event) => this.onKey(event));

    const stage = this.el.stage;
    stage.addEventListener('pointerdown', (event) => (this.pressedAt = { x: event.clientX, y: event.clientY }));
    stage.addEventListener('pointerup', (event) => this.onTap(event));
    stage.addEventListener('pointermove', (event) => this.onHover(event));
    stage.addEventListener('pointerleave', () => this.scene.setHover(null));

    this.render();
    this.scene.setExploded(this.state.exploded);
  }

  private update(next: Partial<StationViewState>): void {
    const before = this.state;
    this.state = { ...before, ...next };
    // The panel goes first: its size decides how much room the model has.
    this.render();
    if (this.state.focus !== before.focus) this.scene.setFocus(this.state.focus);
    if (this.state.exploded !== before.exploded) this.scene.setExploded(this.state.exploded);
  }

  private render(): void {
    const { language } = this.state;
    const root = this.el.root;
    root.lang = language;
    root.dir = directionOf(language);
    document.title = `FootGuard · ${translate(STATION_UI.pageTitle, language)}`;
    morphChildren(this.el.top, renderStationTopBar(this.state));
    morphChildren(this.el.panel, renderStationPanel(this.state));
    this.el.hint.textContent = translate(STATION_UI.hint, language);
    this.el.hint.hidden = this.state.focus !== null;
    this.scene.setLabels({
      layers: Object.fromEntries(STATION_LAYERS.map((id) => [id, translate(STATION_LAYER_COPY[id].name, language)])) as Record<StationLayerId, string>,
      parts: Object.fromEntries(
        STATION_LAYERS.flatMap((id) => LAYER_PARTS[id]).map((id) => [id, translate(STATION_PART_COPY[id].name, language)]),
      ) as Record<StationPartId, string>,
    });
  }

  private selectLayer(layer: StationLayerId): void {
    this.update({ focus: focusLayer(layer), exploded: true });
    this.el.panel.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }

  /** Pressing the part already in focus goes back to its whole layer. */
  private togglePart(part: StationPartId): void {
    const isInFocus = this.state.focus?.part === part;
    this.update({ focus: isInFocus ? focusLayer(layerOfPart(part)) : focusPart(part), exploded: true });
  }

  private onClick(event: MouseEvent): void {
    const clicked = event.target as Element | null;
    const target = clicked?.closest<HTMLElement>('[data-action]');
    if (!target) return;
    const { action } = target.dataset;
    if (action === 'select-layer' && isStationLayerId(target.dataset.layer)) this.selectLayer(target.dataset.layer);
    else if (action === 'select-part' && isStationPartId(target.dataset.part)) this.togglePart(target.dataset.part);
    else if (action === 'overview') this.update({ focus: null });
    else if (action === 'step') this.update({ focus: stepLayer(this.state.focus, target.dataset.step === '-1' ? -1 : 1), exploded: true });
    else if (action === 'set-exploded') this.update({ exploded: target.dataset.exploded === 'true', focus: null });
    else if (action === 'set-language' && isLanguage(target.dataset.language)) this.update({ language: target.dataset.language });
  }

  private onKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && this.state.focus) {
      this.update({ focus: null });
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.update({ focus: stepLayer(this.state.focus, event.key === 'ArrowDown' ? 1 : -1), exploded: true });
    }
  }

  private onTap(event: PointerEvent): void {
    const start = this.pressedAt;
    this.pressedAt = null;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP_PX) return;
    if ((event.target as Element | null)?.closest('[data-action]')) return; // a label, handled by onClick
    const hit = this.scene.pick(event.clientX, event.clientY);
    if (!hit) return;
    const current = this.state.focus;
    // Tapping a part zooms in on it; tapping the focused layer again with no part keeps the focus.
    if (hit.part && current?.layer === hit.layer) this.update({ focus: focusPart(hit.part) });
    else if (current?.layer !== hit.layer) this.selectLayer(hit.layer);
  }

  private onHover(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
    cancelAnimationFrame(this.hoverFrame);
    this.hoverFrame = requestAnimationFrame(() => {
      const hit = this.scene.pick(event.clientX, event.clientY);
      this.scene.setHover(hit?.layer ?? null);
    });
  }
}
