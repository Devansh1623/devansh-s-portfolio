import * as THREE from 'three';

const c = (hex) => new THREE.Color(hex);
const KEYS = [
  { name: 'Dawn', top: c('#c9c3dc'), low: c('#f8d5cf'), sun: c('#ffc7b0'), sunI: 1.8, hemi: 1.1, pos: [-12, 6, 6], night: 0.1 },
  { name: 'Noon', top: c('#a9cfe0'), low: c('#eef0e8'), sun: c('#fff3df'), sunI: 2.6, hemi: 1.2, pos: [4, 16, 8], night: 0 },
  { name: 'Dusk', top: c('#8d6f96'), low: c('#f4a671'), sun: c('#ff9552'), sunI: 2.4, hemi: 1.15, pos: [13, 5, 4], night: 0.45 },
  { name: 'Night', top: c('#0c1130'), low: c('#2c3763'), sun: c('#9fb4ff'), sunI: 1.5, hemi: 0.95, pos: [-6, 12, -4], night: 1 },
];

KEYS.push(KEYS[0]);

export function createSky(scene) {
  const canvas = document.querySelector('#scene');
  const hemi = new THREE.HemisphereLight('#ffffff', '#6d6450', 1);
  const sun = new THREE.DirectionalLight('#ffffff', 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 45 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun);
  scene.fog = new THREE.Fog('#eef0e8', 34, 75);

  const points = (count, place, material) => {
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) a.set(place(), i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const p = new THREE.Points(geo, material);
    p.frustumCulled = false;
    scene.add(p);
    return p;
  };
  const stars = points(400, () => {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(80);
    return [v.x, Math.abs(v.y) - 12, v.z];
  }, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, fog: false }));

  const fireflies = points(60, () => [(Math.random() - 0.5) * 17, 0.4 + Math.random() * 3, (Math.random() - 0.5) * 17],
    new THREE.PointsMaterial({ color: '#d9ff8a', size: 0.13, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  const home = fireflies.geometry.attributes.position.array.slice();

  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.7, 24, 16), new THREE.MeshBasicMaterial({ color: '#fbf6e4', fog: false, transparent: true }));
  moon.position.set(15, 2, -34);
  scene.add(moon);

  const puff = document.createElement('canvas');
  puff.width = puff.height = 128;
  const pg = puff.getContext('2d');
  const grad = pg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  pg.fillStyle = grad;
  pg.fillRect(0, 0, 128, 128);
  const mistMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(puff), transparent: true, opacity: 0.8, depthWrite: false, fog: false });
  const mist = Array.from({ length: 18 }, (_, i) => {
    const s = new THREE.Sprite(mistMat);
    const a = (i / 18) * Math.PI * 2;
    const r = 8 + (i % 3) * 2.2;
    s.position.set(Math.cos(a) * r, -5.2 - (i % 4) * 0.7, Math.sin(a) * r);
    s.scale.set(9 + (i % 5), 3.4 + (i % 3) * 0.6, 1);
    s.userData.x = s.position.x;
    scene.add(s);
    return s;
  });

  const top = new THREE.Color(), low = new THREE.Color();

  // t: 0 dawn, 1 night, 4/3 dawn again
  function set(t) {
    const x = THREE.MathUtils.clamp(t, 0, 4 / 3) * 3;
    const i = Math.min(KEYS.length - 2, Math.floor(x));
    const f = x - i, a = KEYS[i], b = KEYS[i + 1];
    const mix = (k) => a[k] + (b[k] - a[k]) * f;
    top.lerpColors(a.top, b.top, f);
    low.lerpColors(a.low, b.low, f);
    const gradient = `linear-gradient(#${top.getHexString()}, #${low.getHexString()} 80%)`;
    if (canvas.style.background !== gradient) canvas.style.background = gradient;
    scene.fog.color.copy(low);
    mistMat.color.copy(low).lerp(c('#ffffff'), 0.35 * (1 - mix('night')));
    mistMat.opacity = 0.8 - 0.35 * mix('night');
    sun.color.lerpColors(a.sun, b.sun, f);
    sun.intensity = mix('sunI');
    sun.position.set(...a.pos.map((v, n) => v + (b.pos[n] - v) * f));
    hemi.intensity = mix('hemi');
    hemi.color.copy(top).lerp(c('#ffffff'), 0.55);
    const night = mix('night');
    const dark = THREE.MathUtils.smoothstep(night, 0.4, 1);
    stars.material.opacity = moon.material.opacity = dark;
    fireflies.material.opacity = dark;
    stars.visible = moon.visible = fireflies.visible = dark > 0.01;
    return { name: KEYS[Math.round(x)].name, night, low, dark };
  }

  function update(time) {
    mist.forEach((s, i) => { s.position.x = s.userData.x + Math.sin(time * 0.12 + i) * 0.7; });
    const p = fireflies.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i,
        home[i * 3] + Math.sin(time * 0.5 + i) * 0.6,
        home[i * 3 + 1] + Math.sin(time * 0.9 + i * 2.3) * 0.3,
        home[i * 3 + 2] + Math.cos(time * 0.4 + i * 1.7) * 0.6);
    }
    p.needsUpdate = true;
  }

  return { set, update };
}
