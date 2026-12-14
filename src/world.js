import * as THREE from 'three';

export const POND = { x: -4.4, z: 0.6, r: 2.7 };
export const SAND = { x: 4.3, z: 0.9, w: 5, d: 4.6 };
export const TREE = { x: 0, z: -4.4 };

const rand = (a, b) => a + Math.random() * (b - a);
const mat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...extra });

function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
}
const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
const cyl = (r1, r2, h, m, x, y, z, p, seg = 8) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m, x, y, z, p);

export function buildWorld(scene) {
  const stone = mat('#9a958d');
  const darkStone = mat('#77716b');
  const moss = mat('#6f8a4e');
  const wood = mat('#6b4a38');
  const red = mat('#b4371f', { roughness: 0.6 });

  // Island: flat grass top, earth rim, rocky underside
  cyl(10, 9.6, 0.6, mat('#85a060'), 0, -0.3, 0, scene, 40);
  cyl(9.6, 8.9, 1.5, mat('#8a6a52'), 0, -1.35, 0, scene, 24);
  const under = mesh(new THREE.ConeGeometry(8.9, 6.5, 16, 4), darkStone, 0, -5.35, 0, scene);
  under.rotation.x = Math.PI;
  const pos = under.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // displace by position so shared vertices stay welded
    const n = 1 + 0.08 * Math.sin(x * 2.1 + y * 3.3) * Math.cos(z * 1.7 - y);
    pos.setXYZ(i, x * n, y, z * n);
  }
  under.geometry.computeVertexNormals();

  // Moss mounds and grass-edge shrubs
  const blob = new THREE.IcosahedronGeometry(1, 1);
  for (const [x, z, s] of [[-7.6, -3.4, 1], [-6.9, -4.6, 0.7], [7.6, -1.8, 0.8], [-3, -8, 0.9], [3.2, -8.2, 1.1], [-8, 3.6, 0.7], [6.8, 5.6, 0.6], [-4.6, 7.2, 0.8]]) {
    mesh(blob, moss, x, 0, z, scene).scale.set(s, s * 0.6, s);
  }

  // Stepping stones
  for (let i = 0; i < 9; i++) {
    const s = cyl(0.55, 0.62, 0.14, stone, Math.sin(i * 1.3) * 0.4, 0.05, 6.4 - i * 1.02, scene, 9);
    s.scale.set(rand(0.85, 1.15), 1, rand(0.7, 0.9));
    s.rotation.y = rand(0, 3);
  }

  // Torii
  const torii = new THREE.Group();
  torii.position.set(0, 0, 7.9);
  for (const x of [-1.35, 1.35]) cyl(0.14, 0.18, 2.8, red, x, 1.4, 0, torii, 10);
  box(3.4, 0.2, 0.22, red, 0, 2.2, 0, torii);
  box(3.9, 0.24, 0.34, red, 0, 2.8, 0, torii);
  box(4.15, 0.13, 0.42, mat('#262322'), 0, 2.98, 0, torii);
  scene.add(torii);

  // Pond rim
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const r = mesh(blob, i % 4 ? stone : darkStone, POND.x + Math.cos(a) * (POND.r + 0.15), 0.06, POND.z + Math.sin(a) * (POND.r + 0.15), scene);
    r.scale.set(rand(0.25, 0.38), rand(0.16, 0.26), rand(0.25, 0.38));
    r.rotation.y = rand(0, 3);
  }

  // Arched bridge across the back of the pond
  const bridge = new THREE.Group();
  bridge.position.set(POND.x, 0, POND.z - 0.9);
  const span = POND.r + 0.5;
  for (let i = 0; i <= 16; i++) {
    const t = (i / 16) * 2 - 1;
    const x = t * span;
    const y = 0.2 + (1 - t * t) * 0.75;
    const plank = box((span * 2) / 16 + 0.03, 0.09, 0.95, wood, x, y, 0, bridge);
    plank.rotation.z = Math.atan((-2 * t * 0.75) / span);
    if (i % 4 === 0) for (const z of [-0.5, 0.5]) cyl(0.05, 0.05, 0.55, red, x, y + 0.27, z, bridge, 6);
  }
  for (const z of [-0.5, 0.5]) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-span, 0.75, z), new THREE.Vector3(0, 2.25, z), new THREE.Vector3(span, 0.75, z));
    mesh(new THREE.TubeGeometry(curve, 24, 0.06, 6), red, 0, 0, 0, bridge);
  }
  scene.add(bridge);

  // Sand bed frame and rocks
  for (const [w, d, x, z] of [[SAND.w + 0.4, 0.2, 0, -SAND.d / 2 - 0.1], [SAND.w + 0.4, 0.2, 0, SAND.d / 2 + 0.1], [0.2, SAND.d, -SAND.w / 2 - 0.1, 0], [0.2, SAND.d, SAND.w / 2 + 0.1, 0]]) {
    box(w, 0.2, d, wood, SAND.x + x, 0.1, SAND.z + z, scene);
  }
  const rocks = [{ x: 5.4, z: -0.2, s: 0.6 }, { x: 3.2, z: 1.7, s: 0.42 }, { x: 5.6, z: 2.3, s: 0.28 }];
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  for (const r of rocks) {
    const m = mesh(rockGeo, darkStone, r.x, r.s * 0.45, r.z, scene);
    m.scale.set(r.s, r.s * 0.8, r.s * 0.85);
    m.rotation.set(rand(-0.2, 0.2), rand(0, 3), rand(-0.2, 0.2));
    const cap = mesh(blob, moss, r.x, r.s * 0.95, r.z, scene);
    cap.scale.set(r.s * 0.55, r.s * 0.18, r.s * 0.5);
  }

  // Tea pavilion with wind chime
  const hut = new THREE.Group();
  hut.position.set(5.3, 0, -4.2);
  hut.rotation.y = -0.45;
  box(3.2, 0.35, 2.8, wood, 0, 0.18, 0, hut);
  for (const x of [-1.35, 1.35]) for (const z of [-1.15, 1.15]) box(0.16, 2, 0.16, wood, x, 1.35, z, hut);
  box(2.7, 1.8, 0.08, mat('#efe6d2'), 0, 1.3, -1.15, hut);
  for (const x of [-0.9, 0, 0.9]) box(0.06, 1.8, 0.1, wood, x, 1.3, -1.13, hut);
  const roof = mesh(new THREE.ConeGeometry(2.85, 1.15, 4), mat('#3d4652'), 0, 2.9, 0, hut);
  roof.rotation.y = Math.PI / 4;
  cyl(0.08, 0.14, 0.35, darkStone, 0, 3.55, 0, hut);

  const chime = new THREE.Group();
  chime.position.set(-1.45, 2.3, 1.35);
  cyl(0.008, 0.008, 0.3, wood, 0, -0.15, 0, chime, 4);
  mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), mat('#a9d3d6', { roughness: 0.2, side: THREE.DoubleSide }), 0, -0.45, 0, chime);
  cyl(0.006, 0.006, 0.4, wood, 0, -0.65, 0, chime, 4);
  box(0.14, 0.4, 0.02, red, 0, -1.02, 0, chime);
  const chimeHit = mesh(new THREE.SphereGeometry(0.6), new THREE.MeshBasicMaterial({ visible: false }), 0, -0.6, 0, chime);
  hut.add(chime);
  scene.add(hut);

  // Sakura
  const tree = new THREE.Group();
  tree.position.set(TREE.x, 0, TREE.z);
  const bark = mat('#4f3830');
  const limb = (pts, r) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 16, r, 7), bark, 0, 0, 0, tree);
  limb([[0, 0, 0], [0.25, 1.2, 0], [-0.15, 2.3, 0.1], [0.1, 3.2, 0]], 0.38);
  limb([[0.1, 1.6, 0], [1.3, 2.6, 0.2], [2.4, 3.3, 0.3]], 0.17);
  limb([[-0.1, 2.1, 0.1], [-1.2, 3, 0], [-2.5, 3.4, 0.4]], 0.16);
  limb([[0, 2.8, 0], [0.5, 3.9, -0.5], [0.3, 4.6, -0.8]], 0.13);
  for (const [x, z] of [[0.5, 0.2], [-0.45, 0.25], [0.1, -0.5]]) limb([[0, 0.45, 0], [x * 0.8, 0.15, z * 0.8], [x * 1.6, 0, z * 1.6]], 0.12);

  const crowns = [[0, 4.6, 0, 1.7], [2.3, 3.7, 0.3, 1.25], [-2.4, 3.8, 0.4, 1.3], [0.4, 5.1, -0.9, 1.2], [1.2, 4.6, 0.7, 1.1], [-1.2, 4.7, -0.2, 1.2]];
  const PER = 170;
  const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.19, 0), mat('#ffffff', { emissive: '#4a1f2b', emissiveIntensity: 0.35 }), crowns.length * PER);
  const dummy = new THREE.Object3D();
  const tints = ['#f7b9c8', '#f4a4ba', '#fbd3dc', '#ee8fac', '#fde5ea'].map((c) => new THREE.Color(c));
  let n = 0;
  for (const [cx, cy, cz, r] of crowns) {
    for (let i = 0; i < PER; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(r * Math.cbrt(rand(0.3, 1)));
      dummy.position.set(cx + v.x, cy + v.y * 0.6, cz + v.z);
      dummy.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      dummy.scale.setScalar(rand(0.6, 1.35));
      dummy.updateMatrix();
      canopy.setMatrixAt(n, dummy.matrix);
      canopy.setColorAt(n++, tints[(Math.random() * tints.length) | 0]);
    }
  }
  canopy.castShadow = true;
  tree.add(canopy);
  scene.add(tree);

  // Lanterns
  const spots = [[-1.9, 5], [1.9, 3.6], [-2.3, -2.3], [7.4, 4.1]];
  const lanterns = spots.map(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    cyl(0.36, 0.44, 0.16, stone, 0, 0.08, 0, g, 6);
    cyl(0.12, 0.16, 0.75, stone, 0, 0.53, 0, g, 6);
    cyl(0.34, 0.24, 0.14, stone, 0, 0.97, 0, g, 6);
    const glass = mat('#efe2c0', { emissive: '#ffa63d', emissiveIntensity: 0 });
    const lamp = box(0.34, 0.34, 0.34, glass, 0, 1.21, 0, g);
    for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) box(0.06, 0.36, 0.06, darkStone, a, 1.21, b, g);
    cyl(0.06, 0.5, 0.3, darkStone, 0, 1.53, 0, g, 6);
    mesh(blob, stone, 0, 1.74, 0, g).scale.setScalar(0.09);
    const light = new THREE.PointLight('#ffa648', 0, 6, 1.6);
    light.position.y = 1.21;
    g.add(light);
    scene.add(g);
    return { group: g, lamp, glass, light, lit: false };
  });

  return { tree, canopy, lanterns, chime, chimeHit, rocks };
}
