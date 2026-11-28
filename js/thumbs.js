// Renders each piece once into a small picture for the tray.
import * as THREE from '../vendor/three.module.min.js';
import { PIECES } from './data.js';
import { buildPiece } from './models.js';

export function makeThumbs() {
  const size = 128;
  const canvas = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(size, size, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff6e0, 0x7a8a6a, 1.8));
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.2);
  sun.position.set(3, 6, 4);
  scene.add(sun);
  const cam = new THREE.OrthographicCamera(-0.8, 0.8, 0.8, -0.8, 0.1, 50);
  const out = {};
  for (const type of Object.keys(PIECES)) {
    const net = PIECES[type].net;
    const g = buildPiece(type, { waterLinks: [0, 1, 0, 1], pathLinks: net?.includes('water') ? [1, 0, 1, 0] : [0, 1, 0, 1], flowing: true, working: true, seed: 5 });
    scene.add(g);
    const box = new THREE.Box3().setFromObject(g);
    const c = box.getCenter(new THREE.Vector3());
    const s = Math.max(box.max.y - box.min.y, 0.9);
    cam.left = -s * 0.75; cam.right = s * 0.75; cam.top = s * 0.75; cam.bottom = -s * 0.75;
    cam.updateProjectionMatrix();
    cam.position.set(c.x + 5, c.y + 3.6, c.z + 5);
    cam.lookAt(c);
    r.render(scene, cam);
    out[type] = canvas.toDataURL();
    scene.remove(g);
  }
  r.dispose();
  return out;
}
