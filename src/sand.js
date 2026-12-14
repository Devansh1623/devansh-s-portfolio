import * as THREE from 'three';
import { SAND } from './world.js';

const PX = 200; // canvas pixels per world unit
const TINES = 4;
const GAP = 17;

export function createSand(scene, rocks) {
  const canvas = document.createElement('canvas');
  canvas.width = SAND.w * PX;
  canvas.height = SAND.d * PX;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(SAND.w, SAND.d),
    new THREE.MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 2.5, roughness: 1 }),
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.set(SAND.x, 0.07, SAND.z);
  bed.receiveShadow = true;
  scene.add(bed);

  // A groove is a shadowed trough with a lit ridge beside it
  function groove(path) {
    g.lineCap = g.lineJoin = 'round';
    for (const [color, width, shift] of [['#fbf5e4', 8, 4], ['#8d7d5e', 8, -2]]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.save();
      g.translate(shift, shift);
      g.beginPath();
      path(g);
      g.stroke();
      g.restore();
    }
  }

  function reset() {
    g.fillStyle = '#d9cdb0';
    g.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = Math.random() > 0.5 ? '#e6dcc3' : '#c6b998';
      g.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
    }
    for (let y = 30; y < canvas.height; y += 58) {
      groove((c) => { c.moveTo(0, y); c.lineTo(canvas.width, y); });
    }
    for (const r of rocks) {
      const x = (r.x - SAND.x + SAND.w / 2) * PX;
      const y = (r.z - SAND.z + SAND.d / 2) * PX;
      g.fillStyle = '#d9cdb0';
      g.beginPath();
      g.arc(x, y, r.s * PX + 72, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 3; i++) groove((c) => c.arc(x, y, r.s * PX + 18 + i * 22, 0, Math.PI * 2));
    }
    texture.needsUpdate = true;
  }

  function rake(fromUv, toUv) {
    const a = { x: fromUv.x * canvas.width, y: (1 - fromUv.y) * canvas.height };
    const b = { x: toUv.x * canvas.width, y: (1 - toUv.y) * canvas.height };
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 1) return false;
    const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
    g.strokeStyle = '#d9cdb0';
    g.lineCap = 'round';
    g.lineWidth = TINES * GAP + 6;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
    for (let i = 0; i < TINES; i++) {
      const o = (i - (TINES - 1) / 2) * GAP;
      groove((c) => { c.moveTo(a.x + nx * o, a.y + ny * o); c.lineTo(b.x + nx * o, b.y + ny * o); });
    }
    texture.needsUpdate = true;
    return true;
  }

  reset();
  return { bed, rake, reset };
}
