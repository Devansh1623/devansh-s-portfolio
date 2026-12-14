import * as THREE from 'three';
import { POND } from './world.js';

const rand = (a, b) => a + Math.random() * (b - a);

export function createPond(scene) {
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(POND.r, 48),
    new THREE.MeshStandardMaterial({ color: '#3f7f86', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(POND.x, 0.09, POND.z);
  water.receiveShadow = true;
  water.renderOrder = 2;
  scene.add(water);

  const bottom = new THREE.Mesh(new THREE.CircleGeometry(POND.r, 48), new THREE.MeshStandardMaterial({ color: '#1f3d40' }));
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.set(POND.x, 0.012, POND.z);
  scene.add(bottom);

  const ringGeo = new THREE.RingGeometry(0.93, 1, 48);
  const ripples = [];
  function ripple(x, z, size = 1.3, delay = 0) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#dff3f2', transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.1, z);
    m.renderOrder = 3;
    scene.add(m);
    ripples.push({ m, age: -delay, size });
  }

  const bodyGeo = new THREE.SphereGeometry(0.2, 10, 8).scale(0.6, 0.35, 1.55);
  const tailGeo = new THREE.ConeGeometry(0.13, 0.28, 4).rotateX(Math.PI / 2).translate(0, 0, -0.13).scale(1, 0.25, 1);
  const koi = [];
  function addKoi(color, patch, scale = 1) {
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color, roughness: 0.5, emissive: color, emissiveIntensity: 0.18 });
    g.add(new THREE.Mesh(bodyGeo, skin));
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6).scale(1, 0.5, 1.5), new THREE.MeshStandardMaterial({ color: patch }));
    spot.position.set(0, 0.04, rand(-0.05, 0.12));
    g.add(spot);
    const tail = new THREE.Mesh(tailGeo, skin);
    tail.position.z = -0.27;
    g.add(tail);
    g.scale.setScalar(scale);
    g.position.set(POND.x + rand(-1.5, 1.5), 0.055, POND.z + rand(-1.5, 1.5));
    scene.add(g);
    koi.push({ g, tail, heading: rand(0, 6.28), speed: 0.5, goal: null, until: 0, phase: rand(0, 6) });
  }
  addKoi('#e8632b', '#f7f1e6');
  addKoi('#f4efe4', '#d5452a');
  addKoi('#d5452a', '#1f1c1c', 0.85);
  addKoi('#f4efe4', '#262322', 0.9);
  addKoi('#e8632b', '#262322', 0.75);

  const food = [];
  const pellet = new THREE.SphereGeometry(0.035, 6, 4);
  const pelletMat = new THREE.MeshBasicMaterial({ color: '#c79a55' });
  let feeds = 0;
  let golden = false;

  const clampToPond = (v, margin) => {
    const dx = v.x - POND.x, dz = v.z - POND.z, d = Math.hypot(dx, dz), max = POND.r - margin;
    if (d > max) { v.x = POND.x + (dx / d) * max; v.z = POND.z + (dz / d) * max; }
    return v;
  };

  // Returns true when this feeding summons the golden koi
  function touch(point, time) {
    ripple(point.x, point.z, 1.4);
    ripple(point.x, point.z, 1, 0.18);
    const goal = clampToPond(point.clone(), 0.45);
    for (const k of koi) { k.goal = goal; k.until = time + rand(3, 5); }
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(pellet, pelletMat);
      p.position.set(goal.x + rand(-0.25, 0.25), 0.1, goal.z + rand(-0.25, 0.25));
      scene.add(p);
      food.push({ p, age: 0 });
    }
    if (++feeds >= 5 && !golden) {
      golden = true;
      addKoi('#ffc22e', '#fff0b0', 1.35);
      return true;
    }
    return false;
  }

  function update(dt, time) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.age += dt;
      if (r.age < 0) continue;
      const t = r.age / 1.6;
      // keep rings inside the water's edge
      const room = POND.r - Math.hypot(r.m.position.x - POND.x, r.m.position.z - POND.z);
      r.m.scale.setScalar(Math.max(0.01, Math.min(room, r.size * (1 - (1 - t) ** 3))));
      r.m.material.opacity = 0.7 * (1 - t);
      if (t >= 1) { scene.remove(r.m); r.m.material.dispose(); ripples.splice(i, 1); }
    }
    for (let i = food.length - 1; i >= 0; i--) {
      food[i].age += dt;
      if (food[i].age > 3) { scene.remove(food[i].p); food.splice(i, 1); }
    }
    for (const k of koi) {
      const p = k.g.position;
      const fed = k.goal && time < k.until;
      const dx = p.x - POND.x, dz = p.z - POND.z;
      let want = k.heading + Math.sin(time * 0.6 + k.phase) * 0.5;
      if (fed) {
        const near = Math.hypot(k.goal.x - p.x, k.goal.z - p.z) < 0.4;
        want = near ? k.heading + 1.4 : Math.atan2(k.goal.x - p.x, k.goal.z - p.z);
      } else if (Math.hypot(dx, dz) > POND.r - 0.7) {
        want = Math.atan2(-dx, -dz);
      }
      const turn = Math.atan2(Math.sin(want - k.heading), Math.cos(want - k.heading));
      k.heading += turn * Math.min(1, dt * (fed ? 3.5 : 1.4));
      k.speed += ((fed ? 1.3 : 0.45) - k.speed) * Math.min(1, dt * 2);
      p.x += Math.sin(k.heading) * k.speed * dt;
      p.z += Math.cos(k.heading) * k.speed * dt;
      clampToPond(p, 0.35);
      k.g.rotation.y = k.heading;
      k.tail.rotation.y = Math.sin(time * (4 + k.speed * 6) + k.phase) * 0.5;
    }
  }

  return { water, ripple, touch, update };
}
