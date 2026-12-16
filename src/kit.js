import * as THREE from 'three';

// Shared low-poly helpers: vertex-lit, flat-shaded, no shadows
export const rand = (a, b) => a + Math.random() * (b - a);
export const lit = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
export const plain = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });

export function add(parent, geo, mat, [x, y, z], scale) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (scale) m.scale.set(...scale);
  parent.add(m);
  return m;
}
export const box = (parent, w, h, d, mat, pos) => add(parent, new THREE.BoxGeometry(w, h, d), mat, pos);
export const cyl = (parent, r1, r2, h, mat, pos, seg = 7) => add(parent, new THREE.CylinderGeometry(r1, r2, h, seg), mat, pos);

const ball = new THREE.SphereGeometry(1, 10, 7);
const white = lit('#f4f1e8');
const black = lit('#26232a');
const cane = lit('#7fae45');

export function panda(parent, { x = 0, y = 0, z = 0, facing = 0, scale = 1, asleep = false }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = facing;
  g.scale.setScalar(scale);
  const body = add(g, ball, white, [0, 0.62, 0], [0.62, 0.66, 0.54]);
  add(g, ball, black, [0, 0.86, 0], [0.6, 0.3, 0.53]);
  for (const s of [-1, 1]) add(g, ball, black, [s * 0.42, 0.2, 0.4], [0.24, 0.2, 0.36]);

  const head = new THREE.Group();
  head.position.set(0, 1.46, 0.08);
  add(head, ball, white, [0, 0, 0], [0.48, 0.43, 0.42]);
  for (const s of [-1, 1]) {
    add(head, ball, black, [s * 0.34, 0.34, -0.02], [0.17, 0.17, 0.1]);
    add(head, ball, black, [s * 0.18, 0.02, 0.36], [0.12, 0.15, 0.07]).rotation.z = s * 0.5;
    if (asleep) box(head, 0.11, 0.025, 0.03, white, [s * 0.18, 0.01, 0.43]);
    else add(head, ball, white, [s * 0.16, 0.05, 0.43], [0.035, 0.035, 0.02]);
  }
  add(head, ball, white, [0, -0.15, 0.36], [0.2, 0.14, 0.14]);
  add(head, ball, black, [0, -0.11, 0.5], [0.07, 0.05, 0.04]);
  g.add(head);

  add(g, ball, black, [-0.46, 0.82, 0.3], [0.19, 0.38, 0.2]).rotation.set(-0.7, 0, 0.35);
  const arm = new THREE.Group();
  arm.position.set(0.46, 1.02, 0.12);
  add(arm, ball, black, [-0.06, -0.16, 0.24], [0.18, 0.2, 0.36]);
  if (!asleep) cyl(arm, 0.06, 0.07, 0.95, cane, [-0.24, 0.02, 0.48]).rotation.z = 0.75;
  else arm.rotation.x = 0.35;
  g.add(arm);
  parent.add(g);

  const phase = rand(0, 6);
  return (time, calm) => {
    if (asleep) {
      const breath = calm ? 0 : Math.sin(time * 1.4);
      body.scale.set(0.62 + breath * 0.015, 0.66 + breath * 0.025, 0.54 + breath * 0.02);
      head.rotation.set(0.28 + breath * 0.03, 0, 0.3);
    } else {
      const bite = Math.max(0, Math.sin(time * 1.1 + phase));
      arm.rotation.x = -bite * 0.55;
      head.rotation.x = bite * 0.14;
    }
  };
}
