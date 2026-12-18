import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createVR } from '../src/render/vr.js';

function setup() {
  const axes = [0, 0, 0, 0];
  const session = { inputSources: [{ gamepad: { axes } }], visibilityState: 'visible' };
  const xr = { getReferenceSpace() {}, getSession: () => session };
  const traveller = { position: new THREE.Vector3(8, 0, 9) };
  const controls = { target: true, clearTarget() { this.target = false; } };
  const vr = createVR({ renderer: { xr }, scene: new THREE.Scene(), traveller, controls });
  const transform = {
    position: new THREE.Vector3(1, 2, 3),
    orientation: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.6, 1.2, 0, 'YXZ')),
  };
  const frame = { getViewerPose: () => ({ transform }), getPose: () => ({ transform }) };
  return { vr, frame, transform, axes, controls, session };
}

test('the book starts in front of a rotated viewer and stays put when they lean', () => {
  const { vr, frame, transform } = setup();
  vr.update(frame);
  assert.ok(vr.view.position.distanceTo(new THREE.Vector3(8, 3.3, 13.2)) < 1e-6);
  const start = vr.view.position.clone();
  transform.position.x += 0.1;
  vr.update(frame);
  assert.ok(Math.abs(start.distanceTo(vr.view.position) - 0.6) < 1e-6);
});

test('stick drift preserves the walking target and deliberate movement overrides it', () => {
  const { vr, frame, axes, controls, transform, session } = setup();
  axes[3] = -0.1;
  assert.deepEqual(vr.update(frame), { x: 0, z: 0 });
  assert.equal(controls.target, true);
  axes[3] = -1;
  assert.ok(vr.update(frame).z < -0.99);
  assert.equal(controls.target, false);
  transform.orientation.setFromEuler(new THREE.Euler(0, 1.2 + Math.PI / 2, 0));
  assert.ok(vr.update(frame).x < -0.99);
  session.visibilityState = 'visible-blurred';
  assert.equal(vr.update(frame), null);
});
