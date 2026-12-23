import * as THREE from 'three';

/** How far the view reaches sideways and up at one unit from the camera: the tangents of its half angles. */
export interface ViewSpread {
  readonly horizontal: number;
  readonly vertical: number;
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

/** The shortest distance from the centre of a box, along a direction, at which every corner of the box is in view. */
export function distanceToFit(box: THREE.Box3, direction: THREE.Vector3, spread: ViewSpread): number {
  const right = new THREE.Vector3().crossVectors(WORLD_UP, direction).normalize();
  const up = new THREE.Vector3().crossVectors(direction, right);
  const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);

  let distance = 0;
  for (const x of [-half.x, half.x]) {
    for (const y of [-half.y, half.y]) {
      for (const z of [-half.z, half.z]) {
        const corner = new THREE.Vector3(x, y, z);
        const sideways = Math.abs(corner.dot(right)) / spread.horizontal;
        const upwards = Math.abs(corner.dot(up)) / spread.vertical;
        // Corners nearer the camera look bigger, so they push it further back.
        distance = Math.max(distance, Math.max(sideways, upwards) + corner.dot(direction));
      }
    }
  }
  return distance;
}
