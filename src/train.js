import * as THREE from 'three';
import { add, box, cyl, lit, plain, panda } from './kit.js';

const L = 16; // car length
const FLOOR = 1.2;

function interior() {
  const g = new THREE.Group();
  const wall = lit('#d9d3bf');
  const trim = lit('#9aa39a');
  const seat = lit('#2f6b4f');
  const metal = lit('#b9c0c4');

  box(g, L * 2, 0.2, 3.6, lit('#8d8a7c'), [0, FLOOR - 0.1, 0]);
  box(g, L * 2, 0.2, 3.6, lit('#eeeadb'), [0, 4.05, 0]);
  // window wall: sill, header and pillars, open in between
  box(g, L * 2, 0.95, 0.14, wall, [0, FLOOR + 0.45, -1.68]);
  box(g, L * 2, 0.4, 0.14, wall, [0, 3.85, -1.68]);
  for (let x = -14; x <= 14; x += 4) {
    box(g, 0.28, 1.6, 0.16, trim, [x, 2.9, -1.68]);
    box(g, 3.72, 0.05, 0.1, trim, [x + 2, 3.22, -1.68]);
  }
  // far bench, under the windows
  box(g, L * 2, 0.16, 0.62, seat, [0, FLOOR + 0.48, -1.3]);
  box(g, L * 2, 0.4, 0.62, trim, [0, FLOOR + 0.2, -1.3]);
  box(g, L * 2, 0.34, 0.12, seat, [0, FLOOR + 0.75, -1.56]);
  // rails and hanging straps
  cyl(g, 0.025, 0.025, L * 2, metal, [0, 3.62, -0.75], 6).rotation.z = Math.PI / 2;
  const straps = [];
  const ring = new THREE.TorusGeometry(0.09, 0.018, 5, 12);
  for (let x = -12; x <= 12; x += 1.25) {
    const s = new THREE.Group();
    s.position.set(x, 3.62, -0.75);
    box(s, 0.035, 0.34, 0.02, lit('#c9c2a8'), [0, -0.17, 0]);
    add(s, ring, lit('#f1efe4'), [0, -0.42, 0]);
    g.add(s);
    straps.push(s);
  }
  // ceiling lamps
  for (let x = -12; x <= 12; x += 4) box(g, 1.8, 0.05, 0.22, plain('#fff8d8'), [x, 3.93, -0.3]);

  const sleeper = panda(g, { x: -0.45, y: FLOOR + 0.54, z: -1.22, scale: 0.6, asleep: true });
  return { group: g, straps, sleeper, bear: g.children[g.children.length - 1] };
}

function exterior() {
  const g = new THREE.Group();
  const body = lit('#efe8d2');
  const stripe = lit('#b4371f');
  const roof = lit('#6d7478');
  const glass = plain('#ffdf9a');
  const dark = lit('#2b2d31');
  for (const cx of [-L - 0.6, 0, L + 0.6]) {
    box(g, L, 2.7, 3, body, [cx, FLOOR + 1.45, 0]);
    box(g, L + 0.02, 0.42, 3.04, stripe, [cx, FLOOR + 0.75, 0]);
    box(g, L - 0.6, 0.35, 2.6, roof, [cx, FLOOR + 2.98, 0]);
    for (let x = -6; x <= 6; x += 3) box(g, 2.2, 0.95, 3.06, glass, [cx + x, FLOOR + 1.95, 0]);
    for (const wx of [-5.5, -4, 4, 5.5]) for (const z of [-1, 1]) {
      cyl(g, 0.48, 0.48, 0.25, dark, [cx + wx, 0.72, z], 10).rotation.x = Math.PI / 2;
    }
  }
  box(g, 1.2, 0.15, 0.15, dark, [-L / 2 - 0.3, FLOOR + 0.4, 0]);
  box(g, 1.2, 0.15, 0.15, dark, [L / 2 + 0.3, FLOOR + 0.4, 0]);
  for (const z of [-0.8, 0.8]) box(g, 0.15, 0.35, 0.45, plain('#fff6c2'), [L * 1.5 + 0.65, FLOOR + 0.8, z]);
  return g;
}

export function createTrain(scene) {
  const inside = interior();
  const outside = exterior();
  outside.rotation.y = Math.PI; // headlights lead, right to left
  scene.add(inside.group, outside);
  return {
    set(x, view, time, calm, offset) {
      const sway = calm ? 0 : Math.sin(time * 1.7) * 0.006;
      inside.group.visible = view === 'inside';
      outside.visible = view === 'outside';
      inside.group.position.x = x;
      outside.position.x = x + offset;
      outside.position.y = calm ? 0 : Math.sin(time * 6) * 0.025;
      inside.straps.forEach((s, i) => { s.rotation.x = calm ? 0 : Math.sin(time * 1.7 + i * 0.12) * 0.12; });
      // on a phone the window is narrow, so the panda shuffles along the bench
      inside.bear.position.x = innerWidth > 820 ? -0.45 : -0.78;
      inside.sleeper(time, calm);
      return sway;
    },
  };
}
