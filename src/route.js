import * as THREE from 'three';
import { add, box, cyl, lit, plain, rand, panda } from './kit.js';

export const SPACING = 300;
const SPAN = 420; // length of scenery built around each stop

function ground(g, color, from = -38, to = -950) {
  const m = add(g, new THREE.PlaneGeometry(1800, from - to), lit(color), [0, -0.05, (from + to) / 2]);
  m.rotation.x = -Math.PI / 2;
}
function water(g, color, opacity = 1) {
  const m = add(g, new THREE.PlaneGeometry(1800, 910), plain(color, { transparent: opacity < 1, opacity, depthWrite: opacity === 1 }), [0, -0.3, -493]);
  m.rotation.x = -Math.PI / 2;
  return m;
}
function hills(g, color, count = 7) {
  const mat = lit(color);
  for (let i = 0; i < count; i++) {
    const h = rand(50, 110);
    add(g, new THREE.ConeGeometry(rand(90, 160), h, 6), mat, [-SPAN / 2 + (i / (count - 1)) * SPAN, h / 2 - 4, rand(-720, -560)]);
  }
}
const crownGeo = new THREE.IcosahedronGeometry(1, 0);
function trees(g, colors, count, zNear, zFar, size = 3) {
  const bark = lit('#5a4035');
  const mats = colors.map((c) => lit(c));
  for (let i = 0; i < count; i++) {
    const x = rand(-150, 150), z = rand(zFar, zNear), s = rand(0.7, 1.3) * size;
    cyl(g, s * 0.1, s * 0.15, s, bark, [x, s / 2, z], 5);
    add(g, crownGeo, mats[i % mats.length], [x, s * 1.45, z], [s, s * 0.85, s]);
  }
}
function torii(g, x, z, h, mat, turn = 0) {
  const t = new THREE.Group();
  t.position.set(x, 0, z);
  t.rotation.y = turn;
  for (const s of [-1, 1]) cyl(t, h * 0.05, h * 0.065, h, mat, [s * h * 0.42, h / 2, 0], 7);
  box(t, h * 1.05, h * 0.07, h * 0.09, mat, [0, h * 0.76, 0]);
  box(t, h * 1.3, h * 0.1, h * 0.14, mat, [0, h, 0]);
  box(t, h * 1.38, h * 0.045, h * 0.17, lit('#262322'), [0, h * 1.07, 0]);
  g.add(t);
}

function tokyo(g) {
  ground(g, '#7d838a');
  const tones = ['#8d99a6', '#a7aeb5', '#77818e', '#b8b1a6'].map((c) => lit(c));
  const glow = plain('#ffe3a0');
  for (let i = 0; i < 90; i++) {
    const z = rand(-520, -26);
    const h = rand(8, 26) + Math.min(40, -z / 9) * Math.random();
    const w = rand(9, 20), x = rand(-150, 150);
    if (x > -72 && x < 34 && z > -250) continue; // keep the view to the tower clear
    box(g, w, h, rand(9, 18), tones[i % 4], [x, h / 2, z]);
    if (i % 3 === 0) box(g, w * 0.7, 1.1, 19, glow, [x, h * rand(0.4, 0.85), z]);
  }
  const orange = lit('#e1542c'), white = lit('#f3eee6');
  const stages = [[26, 17, 20], [17, 11, 18], [11, 6.5, 16], [6.5, 3.5, 15], [3.5, 1.2, 14]];
  const tower = new THREE.Group();
  tower.position.set(0, 0, -200);
  tower.scale.setScalar(0.55);
  g.add(tower);
  let y = 0;
  stages.forEach(([bottom, top, h], i) => {
    add(tower, new THREE.CylinderGeometry(top, bottom, h, 4, 1), i % 2 ? white : orange, [0, y + h / 2, 0]).rotation.y = Math.PI / 4;
    y += h;
    if (i === 1) box(tower, 27, 5, 27, white, [0, y, 0]);
  });
  cyl(tower, 0.2, 0.7, 22, orange, [0, y + 11, 0], 4);
}

function fuji(g) {
  water(g, '#6fa6c4', 0.72);
  const mountain = new THREE.Group();
  const rock = lit('#53698f', { fog: false });
  const snow = lit('#f7f8fc', { fog: false });
  add(mountain, new THREE.CylinderGeometry(78, 330, 132, 14, 1), rock, [0, 66, 0]);
  add(mountain, new THREE.CylinderGeometry(26, 78, 40, 14, 1), snow, [0, 152, 0]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const tongue = add(mountain, new THREE.ConeGeometry(17, 48, 4), snow, [Math.cos(a) * 89, 112, Math.sin(a) * 89]);
    tongue.rotation.set(Math.PI, 0, 0);
  }
  mountain.scale.setScalar(0.68);
  mountain.position.set(0, -1, -690);
  g.add(mountain);
  const reflection = mountain.clone();
  reflection.scale.y = -0.68;
  reflection.position.y = -0.6;
  reflection.traverse((o) => { if (o.isMesh) o.material = o.material.clone(), o.material.side = THREE.DoubleSide; });
  g.add(reflection);
  trees(g, ['#f4a4ba', '#f7b9c8', '#ee8fac'], 22, -24, -37, 1.25);
}

function kyoto(g) {
  ground(g, '#8fa36b');
  hills(g, '#5f7f58');
  const red = lit('#c83a1e');
  for (let x = -140; x <= 20; x += 4.2) torii(g, x, -15, 6.2, red, Math.PI / 2);
  const roof = lit('#3d4652'), wall = lit('#b4371f');
  const px = 72, pz = -92;
  box(g, 30, 3, 30, lit('#b7b0a3'), [px, 1.5, pz]);
  for (let i = 0; i < 5; i++) {
    const w = 17 - i * 2, y = 3 + i * 9.4;
    box(g, w, 6.4, w, wall, [px, y + 3.2, pz]);
    add(g, new THREE.ConeGeometry(w * 1.18, 4, 4), roof, [px, y + 8, pz]).rotation.y = Math.PI / 4;
  }
  cyl(g, 0.25, 0.5, 13, lit('#e8b84a'), [px, 56, pz], 5);
  trees(g, ['#6f9a4c', '#f4a4ba'], 34, -40, -210, 5);
}

function arashiyama(g) {
  ground(g, '#6f8f4e');
  hills(g, '#41663f', 8);
  const n = 620;
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.22, 1, 5), lit('#7fae45'), n);
  const tops = new THREE.InstancedMesh(crownGeo, lit('#4f8a35'), n);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    let x = rand(-150, 150);
    if (x > 38 && x < 92) x -= 70; // leave the river open
    const z = rand(-150, -8), h = rand(10, 22);
    d.position.set(x, h / 2, z);
    d.scale.set(1, h, 1);
    d.rotation.set(0, 0, rand(-0.06, 0.06));
    d.updateMatrix();
    stems.setMatrixAt(i, d.matrix);
    d.position.y = h;
    d.scale.set(rand(1.6, 2.8), rand(1.5, 2.6), rand(1.6, 2.8));
    d.updateMatrix();
    tops.setMatrixAt(i, d.matrix);
  }
  g.add(stems, tops);
  const river = add(g, new THREE.PlaneGeometry(52, 700), plain('#69b5b3'), [65, 0.03, -330]);
  river.rotation.x = -Math.PI / 2;
  const wood = lit('#8a5a3b');
  box(g, 64, 0.8, 5, wood, [65, 5, -58]);
  for (let x = 40; x <= 90; x += 10) cyl(g, 0.7, 0.8, 5, wood, [x, 2.5, -58], 6);
  box(g, 64, 0.3, 0.3, wood, [65, 6.8, -55.8]);
  add(g, new THREE.CylinderGeometry(1, 1.12, 1.2, 14), lit('#a9b86c'), [-28, 0.6, -7.2], [15, 1, 2.2]);
  return [
    panda(g, { x: -34, y: 1.2, z: -7.4, facing: 0.2, scale: 1.55 }),
    panda(g, { x: -28, y: 1.2, z: -7, facing: -0.15, scale: 1.3 }),
    panda(g, { x: -21, y: 1.2, z: -7.6, facing: -0.4, scale: 1.45 }),
  ];
}

function nara(g) {
  ground(g, '#a3a057');
  hills(g, '#8a7a4a');
  trees(g, ['#d9582b', '#e89132', '#b8321f'], 48, -34, -230, 4.6);
  const roof = lit('#3b3f47'), wall = lit('#8b4a2f');
  box(g, 110, 4, 48, lit('#c3b9a5'), [-20, 2, -205]);
  box(g, 92, 25, 36, wall, [-20, 16.5, -205]);
  add(g, new THREE.ConeGeometry(82, 22, 4), roof, [-20, 39, -205], [1, 1, 0.55]).rotation.y = Math.PI / 4;
  box(g, 68, 14, 28, wall, [-20, 49, -205]);
  add(g, new THREE.ConeGeometry(63, 20, 4), roof, [-20, 66, -205], [1, 1, 0.55]).rotation.y = Math.PI / 4;
  const coat = lit('#b98150'), dark = lit('#6e4a2d');
  const heads = [];
  for (let i = 0; i < 16; i++) {
    const deer = new THREE.Group();
    deer.position.set(rand(-90, 100), 0, rand(-33, -7));
    deer.rotation.y = rand(0, Math.PI * 2);
    box(deer, 1.7, 0.7, 0.55, coat, [0, 1.35, 0]);
    for (const [lx, lz] of [[-0.7, -0.2], [-0.7, 0.2], [0.7, -0.2], [0.7, 0.2]]) box(deer, 0.16, 1.05, 0.16, dark, [lx, 0.52, lz]);
    const neck = new THREE.Group();
    neck.position.set(0.78, 1.55, 0);
    box(neck, 0.28, 0.95, 0.3, coat, [0.12, 0.38, 0]);
    box(neck, 0.66, 0.32, 0.32, coat, [0.38, 0.95, 0]);
    if (i % 3 === 0) for (const s of [-1, 1]) box(neck, 0.08, 0.6, 0.08, dark, [0.25, 1.35, s * 0.18]).rotation.x = s * 0.5;
    deer.add(neck);
    g.add(deer);
    heads.push((time) => { neck.rotation.z = -Math.max(0, Math.sin(time * 0.6 + i * 1.9)) * 1.55; });
  }
  return heads;
}

function miyajima(g) {
  water(g, '#4c5f8c');
  torii(g, -8, -82, 27, lit('#d23c1c'));
  // a plain disc, no rays
  add(g, new THREE.CircleGeometry(62, 40), plain('#ff9a52', { fog: false }), [30, 46, -900]);
  const shine = plain('#ffb47a', { transparent: true, opacity: 0.55, depthWrite: false });
  const glints = [];
  for (let i = 0; i < 34; i++) {
    const z = -40 - i * 17;
    const bar = add(g, new THREE.PlaneGeometry(rand(10, 26) + i * 2.2, 1.4 + i * 0.12), shine, [30 * (i / 34), -0.2, z]);
    bar.rotation.x = -Math.PI / 2;
    glints.push(bar);
  }
  const isle = lit('#2f3b4d');
  for (const [x, z, r, h] of [[-230, -560, 150, 120], [250, -640, 190, 150], [-90, -800, 160, 90]]) {
    add(g, new THREE.ConeGeometry(r, h, 6), isle, [x, h / 2 - 3, z]);
  }
  trees(g, ['#3f5a43'], 16, -9, -28, 3.6);
  return [(time) => glints.forEach((b, i) => { b.scale.x = 1 + Math.sin(time * 1.2 + i) * 0.14; })];
}

// grass tufts and wildflowers, in a pattern that repeats every 120 units
function makeMeadow() {
  const g = new THREE.Group();
  const d = new THREE.Object3D();
  const kinds = [
    [new THREE.ConeGeometry(0.28, 0.9, 4), '#6f9d45', 130, 0.45],
    [new THREE.ConeGeometry(0.22, 0.65, 4), '#a9c65c', 110, 0.32],
    [new THREE.IcosahedronGeometry(0.16, 0), '#fff6d8', 45, 0.55],
    [new THREE.IcosahedronGeometry(0.16, 0), '#ffd34e', 40, 0.5],
    [new THREE.IcosahedronGeometry(0.16, 0), '#f0839d', 30, 0.5],
  ];
  for (const [geo, color, n, y] of kinds) {
    const mesh = new THREE.InstancedMesh(geo, lit(color), n * 5);
    mesh.frustumCulled = false;
    for (let i = 0; i < n; i++) {
      const x = rand(0, 120), z = Math.random() < 0.2 ? rand(-6.5, -3) : rand(3, 46), s = rand(0.8, 1.6);
      for (let k = 0; k < 5; k++) {
        d.position.set(x + (k - 2.5) * 120, y * s, z);
        d.scale.setScalar(s);
        d.updateMatrix();
        mesh.setMatrixAt(i * 5 + k, d.matrix);
      }
    }
    g.add(mesh);
  }
  return g;
}

// big summer cumulus
const mat = lit('#fffdf4', { fog: false, emissive: '#8f97a8' });
function makeClouds() {
  const g = new THREE.Group();
  const puff = new THREE.IcosahedronGeometry(1, 1);
  const banks = [[-330, 170, 1.15], [-90, 235, 0.8], [190, 190, 1.3], [470, 250, 0.9], [760, 180, 1.2], [1060, 240, 1], [1350, 185, 1.25], [1650, 230, 0.9]];
  for (const [x, y, s] of banks) {
    for (const [dx, dy, r] of [[-78, 0, 38], [-30, 26, 58], [28, 42, 70], [86, 16, 50], [132, -2, 32], [20, -6, 62]]) {
      add(g, puff, mat, [x + dx * s, y + dy * s, -930], [r * s, r * s * 0.72, 12]);
    }
  }
  return g;
}

const mod = (v, n) => ((v % n) + n) % n;

// Scenery that streams past the window seat. Each depth loops over a span wider than
// the view, so things wrap round off-screen. The far distance and the ground stay put.
function loopers(group, build) {
  const items = [];
  for (const o of [...group.children]) {
    const z = o.position.z;
    const flat = o.geometry?.type === 'PlaneGeometry' && (o.geometry.parameters.width > 1000 || build === miyajima);
    if (z < -560 || flat) continue;
    let period = z > -40 ? 300 : z > -130 ? 340 : z > -260 ? 600 : 1300;
    if (build === arashiyama) period = 340;
    items.push({ o, base: o.position.x, period });
    if (o.isInstancedMesh) {
      // one mesh holds the whole grove, so a second copy fills in behind it
      const twin = o.clone();
      o.frustumCulled = twin.frustumCulled = false;
      group.add(twin);
      items.push({ o: twin, base: o.position.x + period, period: period * 2 });
      items[items.length - 2].period = period * 2;
    }
  }
  return items;
}

export function createRoute(scene, calm) {
  const stops = [tokyo, fuji, kyoto, arashiyama, nara, miyajima].map((build, i) => {
    const group = new THREE.Group();
    group.position.x = i * SPACING;
    const movers = build(group) ?? [];
    scene.add(group);
    return { group, movers, items: loopers(group, build) };
  });

  // track, near verge and poles travel with the train and wrap seamlessly
  const near = new THREE.Group();
  const verge = add(near, new THREE.PlaneGeometry(900, 260), lit('#8d9a66'), [0, -0.02, 92]);
  verge.rotation.x = -Math.PI / 2;
  box(near, 900, 0.3, 4.6, lit('#8b8781'), [0, 0.1, 0]);
  for (const z of [-0.75, 0.75]) box(near, 900, 0.16, 0.12, lit('#c2c6c9'), [0, 0.36, z]);
  const ties = new THREE.Group();
  const tieMat = lit('#5b4a3c');
  for (let x = -240; x <= 240; x += 1.5) box(ties, 0.4, 0.12, 2.6, tieMat, [x, 0.27, 0]);
  const poles = new THREE.Group();
  const poleMat = lit('#4b4d52');
  for (let x = -270; x <= 270; x += 30) {
    cyl(poles, 0.13, 0.17, 9, poleMat, [x, 4.5, -4.2], 5);
    box(poles, 0.14, 0.14, 2.6, poleMat, [x, 8.3, -4.2]);
  }
  box(poles, 600, 0.04, 0.04, poleMat, [0, 8.4, -3.1]);
  box(poles, 600, 0.04, 0.04, poleMat, [0, 8.4, -5.3]);
  scene.add(near, ties, poles);
  const meadow = makeMeadow();
  const clouds = makeClouds();
  scene.add(meadow, clouds);

  return {
    // streamed is how far the window seat has travelled, or null for the side view
    update(x, time, streamed) {
      const shift = streamed ?? 0;
      near.position.x = x;
      meadow.position.x = Math.round(x / 120) * 120 - mod(shift, 120);
      // far away, so they drift only a little as the page scrolls
      clouds.position.x = x * 0.93;
      ties.position.x = Math.round(x / 1.5) * 1.5 - mod(shift, 1.5);
      poles.position.x = Math.round(x / 30) * 30 - mod(shift, 30);
      const s = x / SPACING;
      stops.forEach((stop, i) => {
        stop.group.visible = Math.round(s) === i;
        if (stop.group.visible) {
          const eye = x - stop.group.position.x;
          for (const { o, base, period } of stop.items) {
            o.position.x = streamed === null ? base : eye + mod(base - shift - eye + period / 2, period) - period / 2;
          }
        }
        if (stop.group.visible && !calm) stop.movers.forEach((move) => move(time, calm));
      });
      verge.material.color.set(s > 4.55 ? '#d8c690' : s < 0.5 ? '#97a080' : '#94b257');
      meadow.visible = s >= 0.5 && s < 4.55;
      mat.color.set(s > 4.55 ? '#ffc9b0' : s > 3.5 ? '#ffe4bd' : '#fffdf4');
    },
  };
}
