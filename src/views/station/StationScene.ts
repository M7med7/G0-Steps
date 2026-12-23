/*
 * Owns the WebGL canvas for the 3D station page: lights, camera, orbit controls, labels and every animation.
 * The controller tells it what to focus on; it never changes app state itself.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { STATION_LAYERS, type StationFocus, type StationLayerId, type StationPartId, type StationSelection } from '../../models/stationLayers';
import { buildGroundShadow, layerY, type LayerObject } from './builtInModel';
import { distanceToFit } from './framing';

const CAMERA_SECONDS = 1.1;
const EXPLODE_SECONDS = 1.3;
const FADE_SECONDS = 0.45;
/** How visible the layers below stay while one is in focus. Layers above it are hidden so nothing blocks the view. */
const FADED_ALPHA = 0.1;
/** Viewing direction for a focused layer: in front, a little to the right and from above, like the concept render. */
const FOCUS_DIRECTION = new THREE.Vector3(0.38, 0.95, 1).normalize();
const OVERVIEW_DIRECTION = new THREE.Vector3(0.5, 0.42, 1).normalize();
const HOVER_EMISSIVE = new THREE.Color(0xb08326);
/** Lighting tuned towards the Blender previews: PBR Neutral colour (keeps the PCB and whites true), the studio image for reflections, one key light. */
const EXPOSURE = 1.0;
const ENVIRONMENT_INTENSITY = 1.5;
/** Turns the studio image so its bright panels reflect in the metal parts from the usual viewing angles. */
const ENVIRONMENT_ROTATION_Y = Math.PI * 0.5;
const KEY_INTENSITY = 1.6;
const FILL_INTENSITY = 0.25;
/** Share of the free space the model fills. A single part is shown smaller, so the layer around it stays in view. */
const MODEL_FILL = 0.96;
const PART_FILL = 0.4;
/** The end of a label's leader line overlaps the model by about this much, in pixels. */
const LABEL_OVERLAP_PX = 40;
/** In a shorter space than this the layer labels would cover each other, so they stay hidden. */
const MIN_LABEL_FRAME_PX = 300;

export interface LabelText {
  readonly layers: Readonly<Record<StationLayerId, string>>;
  readonly parts: Readonly<Record<StationPartId, string>>;
}

interface MaterialBase {
  readonly opacity: number;
  readonly transparent: boolean;
  readonly depthWrite: boolean;
  readonly emissive: THREE.Color;
}

interface CameraPose {
  readonly position: THREE.Vector3;
  readonly target: THREE.Vector3;
  /** Where the target is drawn, in pixels from the centre of the canvas. */
  readonly offset: THREE.Vector2;
}

interface CameraTween {
  readonly from: CameraPose;
  to: CameraPose;
  elapsed: number;
}

const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class StationScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly labelRenderer = new CSS2DRenderer();
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  private readonly controls: OrbitControls;
  private readonly base = new Map<THREE.MeshStandardMaterial, MaterialBase>();
  private readonly alpha = new Map<StationLayerId, { current: number; target: number }>();
  private readonly layerLabels = new Map<StationLayerId, CSS2DObject>();
  private readonly partLabels = new Map<StationPartId, CSS2DObject>();
  private readonly raycaster = new THREE.Raycaster();
  private readonly timer = new THREE.Timer();

  /** 0 is assembled, 1 is fully open. */
  private explode = 0;
  private explodeTarget = 0;
  private cameraTween: CameraTween | null = null;
  private readonly offset = new THREE.Vector2();
  /** True once the person has turned or zoomed the model, until the page moves the camera again. */
  private isMovedByHand = false;
  private focus: StationFocus = null;
  private hovered: StationLayerId | null = null;
  private resizeObserver: ResizeObserver;

  constructor(
    private readonly host: HTMLElement,
    /** The part of the canvas that no bar or panel covers. The model is sized and centred to fit it. */
    private readonly frame: HTMLElement,
    private readonly reduceMotion: boolean,
    /** From the Blender model (stationModel.ts) or the procedural fallback (builtInModel.ts). */
    private readonly layers: Map<StationLayerId, LayerObject>,
    /** The studio image (studioEnvironment.ts), or null to use the built-in room lighting. */
    environment: THREE.Texture | null,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = EXPOSURE;
    this.renderer.domElement.classList.add('d-canvas');
    host.append(this.renderer.domElement);

    this.labelRenderer.domElement.classList.add('d-labels');
    host.append(this.labelRenderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = environment
      ? pmrem.fromEquirectangular(environment).texture
      : pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    environment?.dispose();
    pmrem.dispose();
    this.scene.environmentIntensity = ENVIRONMENT_INTENSITY;
    this.scene.environmentRotation.y = ENVIRONMENT_ROTATION_Y;

    const key = new THREE.DirectionalLight(0xffffff, KEY_INTENSITY);
    key.position.set(-6, 10, 7);
    this.scene.add(key, new THREE.HemisphereLight(0xffffff, 0x5d8f95, FILL_INTENSITY));

    for (const layer of this.layers.values()) {
      this.scene.add(layer.group);
      this.alpha.set(layer.id, { current: 1, target: 1 });
      for (const material of layer.materials) {
        this.base.set(material, {
          opacity: material.opacity,
          transparent: material.transparent,
          depthWrite: material.depthWrite,
          emissive: material.emissive.clone(),
        });
      }
    }
    this.scene.add(buildGroundShadow());
    this.createLabels();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 45;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.enablePan = false;
    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
      this.isMovedByHand = true;
    });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.placeLayers();
    this.resize();
    this.resizeObserver.observe(host);
    this.resizeObserver.observe(frame);
    this.renderer.setAnimationLoop((time) => this.animate(time));
  }

  /** 0 is assembled, 1 is fully exploded. */
  setExploded(exploded: boolean, animate = true): void {
    this.explodeTarget = exploded ? 1 : 0;
    if (!animate || this.reduceMotion) this.explode = this.explodeTarget;
    if (!this.focus) this.moveCamera(this.currentPose(), animate);
  }

  setFocus(focus: StationFocus): void {
    this.focus = focus;
    this.setHover(null);
    if (focus) this.explodeTarget = 1;
    const focusIndex = focus ? STATION_LAYERS.indexOf(focus.layer) : -1;
    STATION_LAYERS.forEach((id, index) => {
      const state = this.alpha.get(id);
      if (state) state.target = !focus || index === focusIndex ? 1 : index < focusIndex ? 0 : FADED_ALPHA;
    });
    for (const label of this.partLabels.values()) label.visible = focus?.layer === 'cameras' && !focus.part;
    this.moveCamera(this.currentPose(), true);
  }

  setLabels(text: LabelText): void {
    for (const [id, label] of this.layerLabels) setLabelText(label.element, text.layers[id]);
    for (const [id, label] of this.partLabels) setLabelText(label.element, text.parts[id]);
  }

  /** The layer and part under a point on the screen. Layers in focus win over faded ones in front of them. */
  pick(clientX: number, clientY: number): StationSelection | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const pointer = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(pointer, this.camera);
    const targetOf = (hit: THREE.Intersection): number => this.alpha.get(hit.object.userData.layer as StationLayerId)?.target ?? 0;
    const hits = this.raycaster.intersectObjects([...this.layers.values()].map((l) => l.group), true).filter((hit) => targetOf(hit) > 0);
    const hit = hits.find((h) => targetOf(h) > FADED_ALPHA) ?? hits[0];
    if (!hit) return null;
    const layer = hit.object.userData.layer as StationLayerId;
    const part = (hit.object.userData.part as StationPartId | undefined) ?? null;
    return { layer, part };
  }

  /** Tints a layer under the mouse to show it can be picked. The layer already in focus is never tinted. */
  setHover(target: StationLayerId | null): void {
    const layer = target === this.focus?.layer ? null : target;
    this.renderer.domElement.style.cursor = target ? 'pointer' : '';
    if (layer === this.hovered) return;
    this.hovered = layer;
    for (const object of this.layers.values()) {
      for (const material of object.materials) {
        const base = this.base.get(material);
        if (!base) continue;
        if (object.id === layer) material.emissive.copy(base.emissive).lerp(HOVER_EMISSIVE, 0.15);
        else material.emissive.copy(base.emissive);
      }
    }
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
  }

  // ------------------------------------------------------------ internals

  private createLabels(): void {
    for (const layer of this.layers.values()) {
      const el = labelElement('select-layer', 'layer', layer.id);
      const label = new CSS2DObject(el);
      // Right edge of the label sits on the left side of the layer, so its leader line points at it.
      label.center.set(1, 0.5);
      const box = layer.localBox;
      label.position.set(box.min.x + 0.05, (box.min.y + box.max.y) / 2, box.max.z * 0.25);
      layer.group.add(label);
      this.layerLabels.set(layer.id, label);

      for (const [part, object] of layer.parts) {
        const partEl = labelElement('select-part', 'part', part);
        partEl.classList.add('d-label-part');
        const partLabel = new CSS2DObject(partEl);
        partLabel.center.set(0.5, 1.15);
        const partBox = layer.partBoxes.get(part);
        partLabel.position.set(object.position.x, partBox ? partBox.max.y + 0.05 : 0.4, object.position.z - 0.35);
        partLabel.visible = false;
        layer.group.add(partLabel);
        this.partLabels.set(part, partLabel);
      }
    }
  }

  private resize(): void {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    const canvas = this.renderer.getSize(new THREE.Vector2());
    const isWidthChanged = canvas.x !== width;
    if (isWidthChanged || canvas.y !== height) {
      this.renderer.setSize(width, height, false);
      this.labelRenderer.setSize(width, height);
      this.camera.aspect = width / height;
    }

    if (this.cameraTween) this.cameraTween.to = this.currentPose();
    else if (isWidthChanged || !this.isMovedByHand) this.jumpCamera(this.currentPose());
    else this.applyOffset();
    // Resizing clears the canvas. Drawing again before the browser paints stops it flashing empty.
    this.draw();
  }

  private worldBox(layer: LayerObject, part: StationPartId | null, explode: number): THREE.Box3 {
    const local = (part && layer.partBoxes.get(part)) || layer.localBox;
    return local.clone().translate(new THREE.Vector3(0, layerY(layer.id, explode), 0));
  }

  /** Where the camera belongs for the layer in focus, or for the whole station. */
  private currentPose(): CameraPose {
    return this.focus ? this.focusPose(this.focus) : this.overviewPose(this.explodeTarget);
  }

  private overviewPose(explode: number): CameraPose {
    const box = new THREE.Box3();
    for (const layer of this.layers.values()) box.union(this.worldBox(layer, null, explode));
    return this.fit(box, OVERVIEW_DIRECTION, MODEL_FILL, explode === 1 ? this.labelRoom() : 0);
  }

  /** Space to keep free on the left for the layer labels, in pixels. */
  private labelRoom(): number {
    if (!this.hasRoomForLabels()) return 0;
    const widths = [...this.layerLabels.values()].map((label) => label.element.offsetWidth);
    return Math.max(...widths, LABEL_OVERLAP_PX) - LABEL_OVERLAP_PX;
  }

  private hasRoomForLabels(): boolean {
    return this.frame.clientHeight >= MIN_LABEL_FRAME_PX;
  }

  private focusPose(focus: StationSelection): CameraPose {
    const layer = this.layers.get(focus.layer);
    if (!layer) throw new Error(`Unknown layer ${focus.layer}`);
    return this.fit(this.worldBox(layer, focus.part, 1), FOCUS_DIRECTION, focus.part ? PART_FILL : MODEL_FILL, 0);
  }

  /** Camera pose that fits a box in the free part of the canvas, looking from a direction. */
  private fit(box: THREE.Box3, direction: THREE.Vector3, fill: number, roomOnLeft: number): CameraPose {
    const canvas = this.host.getBoundingClientRect();
    const frame = this.frame.getBoundingClientRect();
    const left = frame.left + roomOnLeft;
    const width = Math.max(frame.right - left, 1);
    const height = Math.max(frame.height, 1);
    const spreadPerPixel = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) / Math.max(canvas.height, 1);
    const distance = distanceToFit(box, direction, { horizontal: spreadPerPixel * width * fill, vertical: spreadPerPixel * height * fill });

    const target = box.getCenter(new THREE.Vector3());
    return {
      target,
      position: target.clone().addScaledVector(direction, distance),
      offset: new THREE.Vector2(left + width / 2 - (canvas.left + canvas.width / 2), frame.top + height / 2 - (canvas.top + canvas.height / 2)),
    };
  }

  private jumpCamera(pose: CameraPose): void {
    this.camera.position.copy(pose.position);
    this.controls.target.copy(pose.target);
    this.offset.copy(pose.offset);
    this.applyOffset();
    this.controls.update();
  }

  private applyOffset(): void {
    const { x: width, y: height } = this.renderer.getSize(new THREE.Vector2());
    this.camera.setViewOffset(width, height, -this.offset.x, -this.offset.y, width, height);
  }

  private moveCamera(pose: CameraPose, animate: boolean): void {
    this.isMovedByHand = false;
    if (!animate || this.reduceMotion) {
      this.cameraTween = null;
      this.jumpCamera(pose);
      return;
    }
    const from = { position: this.camera.position.clone(), target: this.controls.target.clone(), offset: this.offset.clone() };
    this.cameraTween = { from, to: pose, elapsed: 0 };
  }

  private placeLayers(): void {
    for (const layer of this.layers.values()) layer.group.position.y = layerY(layer.id, this.explode);
  }

  private animate(time: number): void {
    this.timer.update(time);
    // Capped so one long frame doesn't make an animation jump straight to its end.
    const dt = Math.min(this.timer.getDelta(), 0.25);

    if (this.explode !== this.explodeTarget) {
      const step = this.reduceMotion ? 1 : dt / EXPLODE_SECONDS;
      this.explode = this.explode < this.explodeTarget ? Math.min(this.explode + step, this.explodeTarget) : Math.max(this.explode - step, this.explodeTarget);
      this.placeLayers();
    }
    // Layer labels only make sense once the layers have room between them.
    const showLayerLabels = !this.focus && this.explode > 0.85 && this.hasRoomForLabels();
    // Hidden with CSS, not removed, so labelRoom() can still measure them.
    this.labelRenderer.domElement.classList.toggle('has-layer-labels', showLayerLabels);

    for (const [id, state] of this.alpha) {
      if (state.current === state.target) continue;
      const step = this.reduceMotion ? 1 : dt / FADE_SECONDS;
      state.current = state.current < state.target ? Math.min(state.current + step, state.target) : Math.max(state.current - step, state.target);
      this.applyAlpha(id, state.current);
    }

    const tween = this.cameraTween;
    if (tween) {
      tween.elapsed += dt;
      const t = easeInOut(Math.min(tween.elapsed / CAMERA_SECONDS, 1));
      this.camera.position.lerpVectors(tween.from.position, tween.to.position, t);
      this.controls.target.lerpVectors(tween.from.target, tween.to.target, t);
      this.offset.lerpVectors(tween.from.offset, tween.to.offset, t);
      this.applyOffset();
      if (t >= 1) this.cameraTween = null;
    }

    this.controls.update(dt);
    this.draw();
  }

  private draw(): void {
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  }

  private applyAlpha(id: StationLayerId, alpha: number): void {
    const layer = this.layers.get(id);
    if (!layer) return;
    const faded = alpha < 0.999;
    layer.group.visible = alpha > 0.001;
    for (const material of layer.materials) {
      const base = this.base.get(material);
      if (!base) continue;
      material.opacity = base.opacity * alpha;
      const transparent = base.transparent || faded;
      if (material.transparent !== transparent) {
        material.transparent = transparent;
        material.needsUpdate = true;
      }
      material.depthWrite = base.depthWrite && !faded;
    }
    // Faded layers draw after solid ones so they never hide the layer in focus.
    layer.group.traverse((child) => {
      const baseOrder = (child.userData.baseOrder as number | undefined) ?? child.renderOrder;
      child.userData.baseOrder = baseOrder;
      child.renderOrder = baseOrder + (faded ? 10 : 0);
    });
  }
}

function labelElement(action: string, key: string, value: string): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'd-label';
  el.dataset.action = action;
  el.dataset[key] = value;
  el.innerHTML = '<span class="d-label-text"></span><i class="d-leader" aria-hidden="true"></i>';
  return el;
}

function setLabelText(el: HTMLElement, text: string): void {
  const span = el.querySelector('.d-label-text');
  if (span) span.textContent = text;
}
