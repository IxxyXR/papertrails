import * as THREE from 'three';
import { REFLECT } from './water.js';
import { state } from '../core/state.js';

// Six game units per metre makes the traveller 10 cm tall. Only translate
// the rig with the traveller. Head rotation and leaning belong to the user.
const SCALE = 6;
const DEAD_ZONE = 0.18;

export function createVR({ renderer, scene, traveller, controls, atlasmap, onExit }) {
  const xr = renderer.xr;
  const rig = new THREE.Group();
  rig.scale.setScalar(SCALE);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.02, 50);
  rig.add(camera);
  // Lights and weather need a world-space camera aimed at the book, even
  // when the viewer looks away. Three owns the local pose of the XR camera.
  const view = new THREE.PerspectiveCamera(70, 1);
  const origin = new THREE.Vector3();
  const right = new THREE.Vector3();
  const move = { x: 0, z: 0 };
  const ray = new THREE.Ray();
  const page = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.025);
  const hit = new THREE.Vector3();
  const ring = new THREE.RingGeometry(0.07, 0.1, 32).rotateX(-Math.PI / 2);
  const ink = new THREE.MeshBasicMaterial({ color: 0xffca55, toneMapped: false });
  const cursors = [];
  let centered = false;

  function aim(frame, source) {
    const pose = frame.getPose(source.targetRaySpace, xr.getReferenceSpace());
    if (!pose) return false;
    const { position, orientation } = pose.transform;
    ray.origin.copy(position).applyMatrix4(rig.matrixWorld);
    ray.direction.set(0, 0, -1).applyQuaternion(orientation).applyQuaternion(rig.quaternion);
    return ray.direction.y < 0 && ray.intersectPlane(page, hit)
      && hit.distanceToSquared(traveller.position) <= 36;
  }

  function select({ frame, inputSource }) {
    if (centered && aim(frame, inputSource)) controls.walkTo(hit.x, hit.z);
  }

  function update(frame) {
    move.x = move.z = 0;
    for (const cursor of cursors) cursor.visible = false;
    const pose = frame.getViewerPose(xr.getReferenceSpace());
    if (!pose) return null;
    const { position, orientation } = pose.transform;
    if (!centered) {
      // Align the book once, without following subsequent head turns.
      right.set(1, 0, 0).applyQuaternion(orientation);
      rig.rotation.y = Math.atan2(right.z, right.x);
      origin.copy(position).multiplyScalar(SCALE).applyQuaternion(rig.quaternion);
      centered = true;
    }
    const p = traveller.position;
    rig.position.set(p.x, 3.3, p.z + 4.2).sub(origin);
    rig.updateMatrixWorld();
    view.position.copy(position).applyMatrix4(rig.matrixWorld);
    view.lookAt(p);
    view.updateMatrixWorld();
    state.camPitch = -view.rotation.x * THREE.MathUtils.RAD2DEG;

    const session = xr.getSession();
    if (session.visibilityState !== 'visible') return null;
    let count = 0;
    for (const source of session.inputSources) {
      if (aim(frame, source)) {
        if (!cursors[count]) {
          const cursor = new THREE.Mesh(ring, ink);
          cursors.push(cursor);
          scene.add(cursor);
        }
        const cursor = cursors[count++];
        cursor.position.copy(hit);
        cursor.visible = true;
      }
      const axes = source.gamepad?.axes;
      if (!axes || axes.length < 2) continue;
      // xr-standard reserves the first pair for the touchpad.
      const i = axes.length >= 4 ? 2 : 0;
      const x = axes[i], z = axes[i + 1];
      const length = Math.hypot(x, z);
      if (length <= DEAD_ZONE) continue;
      const gain = (Math.min(length, 1) - DEAD_ZONE) / ((1 - DEAD_ZONE) * length);
      right.set(1, 0, 0).applyQuaternion(orientation).applyQuaternion(rig.quaternion);
      const k = gain / (Math.hypot(right.x, right.z) || 1);
      move.x = (x * right.x - z * right.z) * k;
      move.z = (x * right.z + z * right.x) * k;
      controls.clearTarget();
      break;
    }
    return move;
  }

  async function enable() {
    if (!navigator.xr || !await navigator.xr.isSessionSupported('immersive-vr')) return;
    xr.enabled = true;
    xr.setReferenceSpaceType('local');
    const button = document.getElementById('vr');
    button.hidden = false;
    const tone = renderer.toneMapping;
    xr.addEventListener('sessionstart', () => {
      atlasmap.show(false);
      controls.clearTarget();
      REFLECT.uniforms.uRefl.value.x = 0;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      xr.getSession().addEventListener('select', select);
      button.textContent = 'Exit VR';
    });
    xr.addEventListener('sessionend', () => {
      centered = false;
      for (const cursor of cursors) cursor.visible = false;
      controls.clearTarget();
      renderer.toneMapping = tone;
      button.textContent = 'Enter VR';
      onExit();
    });
    button.onclick = async () => {
      button.disabled = true;
      let session;
      try {
        if (xr.isPresenting) return await xr.getSession().end();
        controls.firstInput();
        session = await navigator.xr.requestSession('immersive-vr');
        await xr.setSession(session);
      } catch (error) {
        console.warn('VR session failed', error);
        if (session) await session.end().catch(() => {});
        button.textContent = xr.isPresenting ? 'Exit VR' : 'Retry VR';
      } finally {
        button.disabled = false;
      }
    };
  }

  enable().catch(error => console.warn('VR unavailable', error));
  return { update, view, camera };
}
