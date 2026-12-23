import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { distanceToFit } from './framing';

const box = new THREE.Box3(new THREE.Vector3(-2, -3, -1), new THREE.Vector3(2, 3, 1));
const direction = new THREE.Vector3(0.5, 0.42, 1).normalize();

/** The furthest any corner reaches towards the edge of the view, where 1 is exactly on the edge. */
function reach(distance: number, spread: { horizontal: number; vertical: number }): number {
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(Math.atan(spread.vertical)) * 2, spread.horizontal / spread.vertical, 0.1, 200);
  camera.position.copy(direction).multiplyScalar(distance);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const corners = [-2, 2].flatMap((x) => [-3, 3].flatMap((y) => [-1, 1].map((z) => new THREE.Vector3(x, y, z).project(camera))));
  return Math.max(...corners.flatMap((corner) => [Math.abs(corner.x), Math.abs(corner.y)]));
}

describe('distanceToFit', () => {
  it.each([
    ['a tall phone', { horizontal: 0.1, vertical: 0.28 }],
    ['a wide screen', { horizontal: 0.5, vertical: 0.28 }],
  ])('fills the view on %s without cutting off a corner', (_name, spread) => {
    expect(reach(distanceToFit(box, direction, spread), spread)).toBeCloseTo(1, 5);
  });
});
