import * as THREE from 'three';

// Everything far from the island: hills, islets, clouds, sun, birds, shooting stars
const rand = (a, b) => a + Math.random() * (b - a);
const flat = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, fog: false, ...extra });

export function createScenery(scene, calm) {
  const ring = (angle, radius, y) => new THREE.Vector3(Math.sin(angle) * radius, y, -Math.cos(angle) * radius);

  // two ranges of mountains, tinted towards the horizon colour
  const ranges = [
    { radius: 78, top: 1, count: 22, depth: 0.22, tint: new THREE.Color('#4d5f7c') },
    { radius: 100, top: 3, count: 18, depth: 0.12, tint: new THREE.Color('#6a7896') },
  ].map((r) => {
    const material = flat('#ffffff');
    for (let i = 0; i < r.count; i++) {
      const h = rand(12, 20);
      const hill = new THREE.Mesh(new THREE.ConeGeometry(rand(13, 22), h, 6, 1, true), material);
      hill.position.copy(ring((i / r.count) * Math.PI * 2 + rand(-0.08, 0.08), r.radius, r.top - h / 2 - rand(5, 11)));
      scene.add(hill);
    }
    return { ...r, material };
  });

  const puff = document.createElement('canvas');
  puff.width = puff.height = 128;
  const pg = puff.getContext('2d');
  for (const [x, y, r] of [[44, 72, 34], [66, 58, 40], [90, 74, 30]]) {
    const grad = pg.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    pg.fillStyle = grad;
    pg.fillRect(0, 0, 128, 128);
  }
  const cloudMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(puff), transparent: true, depthWrite: false, fog: false });
  const clouds = Array.from({ length: 16 }, (_, i) => {
    const s = new THREE.Sprite(cloudMat);
    const w = rand(11, 20);
    s.scale.set(w, w * 0.45, 1);
    s.userData = { angle: (i / 16) * Math.PI * 2, radius: rand(42, 62), y: rand(-9, 3), speed: rand(0.006, 0.014) };
    scene.add(s);
    return s;
  });

  // a plain disc: no rays
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 16), flat('#ffd9a0', { transparent: true }));
  scene.add(sun);

  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, 0.75, 0, -0.1, 0, 0, -0.14], 3));
  const birdMat = flat('#2f2b33', { side: THREE.DoubleSide, transparent: true });
  const flock = Array.from({ length: 7 }, (_, i) => {
    const bird = new THREE.Group();
    const left = new THREE.Mesh(wingGeo, birdMat);
    const right = new THREE.Mesh(wingGeo, birdMat);
    right.scale.x = -1;
    bird.add(left, right);
    bird.scale.setScalar(0.8);
    bird.userData = { left, right, lag: i * 0.07 + rand(0, 0.03), side: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.8 };
    scene.add(bird);
    return bird;
  });

  const trail = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const streakMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, fog: false });
  const streak = new THREE.Line(trail, streakMat);
  streak.frustumCulled = false;
  scene.add(streak);
  let meteor = null;
  let wait = 2;
  let night = 0;

  // t runs 0..4/3: dawn, noon, dusk, night, dawn again
  function set(t, low, dark) {
    night = dark;
    for (const r of ranges) r.material.color.copy(low).lerp(r.tint, r.depth + 0.25);
    cloudMat.color.copy(low).lerp(new THREE.Color('#ffffff'), 0.7 * (1 - dark));
    cloudMat.opacity = 0.8 - 0.55 * dark;
    const day = t / (4 / 3); // 0..1 over a full cycle
    const a = day < 0.75 ? day / 0.75 : 0;
    sun.position.copy(ring(-1.1 + a * 2.2, 66, -6 + Math.sin(a * Math.PI) * 9));
    sun.material.opacity = 1 - THREE.MathUtils.smoothstep(dark, 0.3, 0.7);
    birdMat.opacity = 1 - THREE.MathUtils.smoothstep(dark, 0.2, 0.6);
  }

  function update(dt, time) {
    const pace = calm ? 0.25 : 1;
    for (const s of clouds) {
      const c = s.userData;
      c.angle += c.speed * dt * pace;
      s.position.copy(ring(c.angle, c.radius, c.y));
    }
    for (const bird of flock) {
      const u = bird.userData;
      const a = time * 0.16 * pace - u.lag;
      bird.position.copy(ring(a, 15 + u.side * 0.6, 4.6 + Math.sin(time * 0.7 + u.lag * 9) * 0.3 + Math.abs(u.side) * 0.12));
      bird.rotation.y = -a - Math.PI / 2 + Math.PI;
      const flap = Math.sin(time * 7 * pace + u.lag * 40) * 0.55;
      u.left.rotation.z = flap;
      u.right.rotation.z = -flap;
    }

    // shooting stars, at night only and never under reduced motion
    if (!meteor && night > 0.85 && !calm && (wait -= dt) < 0) {
      meteor = { from: ring(rand(-0.9, 0.9), 55, rand(0, 4)), dir: new THREE.Vector3(rand(8, 14) * (Math.random() < 0.5 ? -1 : 1), rand(-7, -4), 0), age: 0 };
      wait = rand(2, 6);
    }
    if (meteor) {
      meteor.age += dt;
      const head = meteor.from.clone().addScaledVector(meteor.dir, meteor.age);
      const tail = head.clone().addScaledVector(meteor.dir, -0.35);
      const p = trail.attributes.position;
      p.setXYZ(0, head.x, head.y, head.z);
      p.setXYZ(1, tail.x, tail.y, tail.z);
      p.needsUpdate = true;
      streakMat.opacity = Math.sin(Math.min(1, meteor.age) * Math.PI);
      if (meteor.age > 1) meteor = null;
    }
  }

  return { set, update };
}
