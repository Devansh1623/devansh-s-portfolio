import * as THREE from 'three';

// Floating islands with waterfalls, pandas, and original adventure-fantasy details
const rand = (a, b) => a + Math.random() * (b - a);
const lit = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...extra });

export function createIsles(scene, calm) {
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const white = lit('#f4f1e8', { flatShading: false });
  const black = lit('#26232a', { flatShading: false });
  const cane = lit('#7fae45');
  const leaf = lit('#5f9440', { side: THREE.DoubleSide });
  const grass = lit('#83a35c');
  const soil = lit('#8a6a52');
  const rock = lit('#6f6862');
  const gold = lit('#e8b84a', { metalness: 0.4, roughness: 0.4 });
  const wood = lit('#7a4a32');

  const part = (geo, mat, parent, pos, scale) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (scale) m.scale.set(...scale);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  const leafGeo = new THREE.ConeGeometry(0.09, 0.7, 4).scale(1, 1, 0.25);
  const caneGeo = new THREE.CylinderGeometry(0.07, 0.09, 1, 6);
  function bamboo(parent, x, z, count = 5) {
    const clump = new THREE.Group();
    clump.position.set(x, 0, z);
    for (let i = 0; i < count; i++) {
      const h = rand(1.8, 3.2);
      const cx = rand(-0.5, 0.5), cz = rand(-0.4, 0.4);
      part(caneGeo, cane, clump, [cx, h / 2, cz], [1, h, 1]);
      for (let k = 1; k < 4; k++) part(caneGeo, leaf, clump, [cx, (h * k) / 4, cz], [1.35, 0.05, 1.35]);
      for (let k = 0; k < 4; k++) {
        const l = part(leafGeo, leaf, clump, [cx + rand(-0.3, 0.3), h - rand(0, 0.5), cz + rand(-0.2, 0.2)]);
        l.rotation.set(rand(-0.4, 0.4), rand(0, 3), rand(0.9, 2.2) * (k % 2 ? 1 : -1));
      }
    }
    parent.add(clump);
    return clump;
  }

  const pandas = [];
  function panda(parent, x, z, facing, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = facing;
    g.scale.setScalar(scale);
    part(ball, white, g, [0, 0.62, 0], [0.62, 0.66, 0.54]);
    part(ball, black, g, [0, 0.86, 0], [0.6, 0.3, 0.53]);
    for (const s of [-1, 1]) part(ball, black, g, [s * 0.42, 0.2, 0.4], [0.24, 0.2, 0.36]);

    const head = new THREE.Group();
    head.position.set(0, 1.46, 0.08);
    part(ball, white, head, [0, 0, 0], [0.48, 0.43, 0.42]);
    for (const s of [-1, 1]) {
      part(ball, black, head, [s * 0.34, 0.34, -0.02], [0.17, 0.17, 0.1]);
      part(ball, black, head, [s * 0.18, 0.02, 0.36], [0.12, 0.15, 0.07]).rotation.z = s * 0.5;
      part(ball, white, head, [s * 0.16, 0.05, 0.43], [0.035, 0.035, 0.02]);
    }
    part(ball, white, head, [0, -0.15, 0.36], [0.2, 0.14, 0.14]);
    part(ball, black, head, [0, -0.11, 0.5], [0.07, 0.05, 0.04]);
    g.add(head);

    part(ball, black, g, [-0.46, 0.82, 0.3], [0.19, 0.38, 0.2]).rotation.set(-0.7, 0, 0.35);
    // the arm that lifts the bamboo, pivoting at the shoulder
    const arm = new THREE.Group();
    arm.position.set(0.46, 1.02, 0.12);
    part(ball, black, arm, [-0.06, -0.16, 0.24], [0.18, 0.2, 0.36]);
    const stick = part(caneGeo, cane, arm, [-0.24, 0.02, 0.48], [0.8, 0.95, 0.8]);
    stick.rotation.z = 0.75;
    part(leafGeo, leaf, arm, [-0.6, 0.38, 0.48]).rotation.z = 1.1;
    g.add(arm);
    parent.add(g);
    const p = { group: g, head, arm, phase: rand(0, 6), excited: 0 };
    pandas.push(p);
    return p;
  }

  // ---- waterfalls ----
  const streaks = document.createElement('canvas');
  streaks.width = 64;
  streaks.height = 256;
  const sg = streaks.getContext('2d');
  sg.fillStyle = 'rgba(150,215,235,0.75)';
  sg.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 60; i++) {
    sg.fillStyle = `rgba(255,255,255,${rand(0.3, 0.95)})`;
    sg.fillRect(rand(0, 62), rand(0, 256), rand(1, 4), rand(20, 70));
  }
  const flow = new THREE.CanvasTexture(streaks);
  flow.colorSpace = THREE.SRGBColorSpace;
  flow.wrapT = THREE.RepeatWrapping;

  const fallGeo = new THREE.PlaneGeometry(1.2, 8, 1, 16).translate(0, -4, 0);
  const pos = fallGeo.attributes.position;
  const rgba = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const d = -pos.getY(i) / 8;
    pos.setZ(i, 0.9 * Math.min(1, d * 4) ** 0.5);
    pos.setX(i, pos.getX(i) * (1 + d * 0.7));
    rgba.set([1, 1, 1, 1 - d ** 2], i * 4);
  }
  fallGeo.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  const fallMat = new THREE.MeshBasicMaterial({ map: flow, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const poolMat = new THREE.MeshBasicMaterial({ color: '#8fd0e0' });

  const spray = document.createElement('canvas');
  spray.width = spray.height = 64;
  const pg = spray.getContext('2d');
  const grad = pg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  pg.fillStyle = grad;
  pg.fillRect(0, 0, 64, 64);
  const glow = new THREE.CanvasTexture(spray);
  const sprayMat = new THREE.SpriteMaterial({ map: glow, transparent: true, opacity: 0.7, depthWrite: false });

  // ---- floating waypoint crystals ----
  const crystals = [];
  function crystal(parent, x, y, z, color, size = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(size);
    const gem = part(new THREE.OctahedronGeometry(0.45), lit(color, { emissive: color, emissiveIntensity: 0.9 }), g, [0, 0, 0], [0.7, 1.5, 0.7]);
    const rings = [0.7, 0.95].map((r, i) => part(new THREE.TorusGeometry(r, 0.035, 6, 32), gold, g, [0, -0.1 + i * 0.2, 0]));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(2.6);
    g.add(halo);
    parent.add(g);
    crystals.push({ g, gem, rings, y, phase: rand(0, 6) });
  }

  // ---- islands ----
  const ring = (angle, radius, y) => [Math.sin(angle) * radius, y, -Math.cos(angle) * radius];
  const colors = ['#5fe0d0', '#b98cff', '#ffd35c', '#6fc4ff', '#ff8a6b', '#9be86a'];
  const isles = [
    [-1.15, 17, -1, 1.15, true], [-0.65, 24, 1, 1, false], [0.5, 25, 0.5, 1, true],
    [1.1, 19, -2, 1.1, true], [-1.85, 15.5, -6, 0.85, true], [1.9, 16, -7, 0.85, false],
  ].map(([angle, radius, y, size, hasPanda], i) => {
    const g = new THREE.Group();
    g.position.set(...ring(angle, radius, y));
    g.scale.setScalar(size);
    g.lookAt(0, y, 0); // waterfalls and pandas face the garden
    part(new THREE.CylinderGeometry(3, 2.8, 0.5, 14), grass, g, [0, -0.25, 0]);
    part(new THREE.CylinderGeometry(2.8, 2.4, 0.7, 12), soil, g, [0, -0.85, 0]);
    part(new THREE.ConeGeometry(2.4, 3.6, 9).rotateX(Math.PI), rock, g, [0, -3, 0]);
    part(new THREE.CircleGeometry(0.85, 16).rotateX(-Math.PI / 2), poolMat, g, [0.6, 0.02, 2.1]);
    part(fallGeo, fallMat, g, [0.6, 0, 2.85]).castShadow = false;
    for (let k = 0; k < 3; k++) {
      const s = new THREE.Sprite(sprayMat);
      s.position.set(0.6 + (k - 1) * 0.7, -6.6 - (k % 2) * 0.5, 3.9);
      s.scale.set(2.6, 1.7, 1);
      g.add(s);
    }
    bamboo(g, -1.5, -0.9);
    if (i % 2) bamboo(g, 1.4, -1.5, 3);
    if (hasPanda) panda(g, -0.8, 0.8, 0.25, 1.15);
    crystal(g, 1.5, 2.6, -0.2, colors[i]);
    g.userData = { y, phase: i * 1.3 };
    scene.add(g);
    return g;
  });

  // a panda and its bamboo on the main island, and a chest to open
  bamboo(scene, -6.9, 4.2, 6);
  panda(scene, -5.6, 5, 0.55, 0.85);
  crystal(scene, -7.2, 2.6, -1.4, '#5fe0d0', 0.8);

  const chest = new THREE.Group();
  chest.position.set(3.4, 0, 5.3);
  chest.rotation.y = -0.4;
  part(new THREE.BoxGeometry(1.1, 0.55, 0.7), wood, chest, [0, 0.28, 0]);
  const lid = new THREE.Group();
  lid.position.set(0, 0.55, -0.35);
  part(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), wood, lid, [0, 0, 0.35]);
  for (const x of [-0.4, 0.4]) part(new THREE.TorusGeometry(0.355, 0.035, 6, 16, Math.PI).rotateY(Math.PI / 2), gold, lid, [x, 0, 0.35]);
  chest.add(lid);
  for (const x of [-0.4, 0.4]) part(new THREE.BoxGeometry(0.09, 0.57, 0.73), gold, chest, [x, 0.28, 0]);
  part(new THREE.BoxGeometry(0.18, 0.22, 0.06), gold, chest, [0, 0.5, 0.37]);
  scene.add(chest);

  // sparks that burst from the chest
  const sparkGeo = new THREE.OctahedronGeometry(0.09);
  const sparks = Array.from({ length: 36 }, (_, i) => {
    const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    m.visible = false;
    scene.add(m);
    return { m, v: new THREE.Vector3(), age: 9 };
  });
  let open = false;
  function toggleChest() {
    open = !open;
    if (open) for (const s of sparks) {
      s.age = 0;
      s.m.position.set(chest.position.x, 0.8, chest.position.z);
      s.v.set(rand(-1.6, 1.6), rand(2.5, 5), rand(-1.6, 1.6));
      s.m.visible = true;
    }
    return open;
  }

  // coloured motes circling the island, one per element
  const motes = colors.map((color) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(0.9);
    scene.add(s);
    return s;
  });

  function greet(p) { p.excited = 2; }

  function update(dt, time) {
    const pace = calm ? 0.3 : 1;
    flow.offset.y += dt * 0.7 * pace;
    for (const g of isles) g.position.y = g.userData.y + Math.sin(time * 0.45 + g.userData.phase) * 0.45 * pace;
    for (const p of pandas) {
      p.excited = Math.max(0, p.excited - dt);
      const bite = Math.max(0, Math.sin(time * 1.1 + p.phase));
      p.arm.rotation.x = -bite * 0.55;
      p.head.rotation.x = bite * 0.14 + Math.sin(time * 9) * 0.05 * bite * pace;
      p.head.rotation.z = p.excited ? Math.sin(time * 8) * 0.25 * pace : Math.sin(time * 0.5 + p.phase) * 0.08;
    }
    for (const c of crystals) {
      c.g.position.y = c.y + Math.sin(time * 1.2 + c.phase) * 0.22 * pace;
      c.gem.rotation.y += dt * pace;
      c.rings[0].rotation.x = Math.PI / 2 + Math.sin(time * 0.7 + c.phase) * 0.35;
      c.rings[1].rotation.x = Math.PI / 2 + Math.cos(time * 0.9 + c.phase) * 0.35;
    }
    motes.forEach((s, i) => {
      const a = time * 0.14 * pace + (i / motes.length) * Math.PI * 2;
      s.position.set(Math.cos(a) * 11.5, 1.6 + Math.sin(time * 0.8 + i) * 0.9, Math.sin(a) * 11.5);
    });
    lid.rotation.x += ((open ? -1.9 : 0) - lid.rotation.x) * Math.min(1, dt * 7);
    for (const s of sparks) {
      if (s.age > 1.6) { s.m.visible = false; continue; }
      s.age += dt;
      s.v.y -= 6 * dt;
      s.m.position.addScaledVector(s.v, dt);
      s.m.rotation.x += dt * 6;
      s.m.scale.setScalar(Math.max(0, 1 - s.age / 1.6));
    }
  }

  return { pandas, chest, toggleChest, greet, update };
}
