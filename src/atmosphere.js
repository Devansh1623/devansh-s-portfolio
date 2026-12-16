import * as THREE from 'three';

// Sky, fog and light for each stop, plus night at the very end of the line
const c = (hex) => new THREE.Color(hex);
const KEYS = [
  { at: 0, top: c('#9fb0c6'), low: c('#e9d9cf'), sun: c('#ffe2c4'), sunI: 2.0, hemi: 1.6 },
  { at: 1, top: c('#3f93dd'), low: c('#bfe6f2'), sun: c('#fff4e0'), sunI: 2.6, hemi: 1.8 },
  { at: 2, top: c('#3487d8'), low: c('#cdeee8'), sun: c('#ffffff'), sunI: 2.8, hemi: 1.9 },
  { at: 3, top: c('#5fafc0'), low: c('#e8f3c8'), sun: c('#f4ffd2'), sunI: 2.3, hemi: 1.8 },
  { at: 4, top: c('#c97f5c'), low: c('#f6cf8a'), sun: c('#ffc074'), sunI: 2.6, hemi: 1.5 },
  { at: 4.95, top: c('#5b4a8a'), low: c('#f08a5d'), sun: c('#ff9a5a'), sunI: 2.2, hemi: 1.3 },
  { at: 5.12, top: c('#0b0f2b'), low: c('#4a3563'), sun: c('#8fa0e8'), sunI: 1.3, hemi: 1.0 },
];

export function createAtmosphere(scene, canvas) {
  const hemi = new THREE.HemisphereLight('#ffffff', '#6d6450', 1.5);
  const sun = new THREE.DirectionalLight('#ffffff', 2);
  sun.position.set(-0.5, 1, 0.7);
  scene.add(hemi, sun);
  scene.fog = new THREE.Fog('#e9d9cf', 70, 760);
  const top = new THREE.Color(), low = new THREE.Color();
  let last = '';

  return function set(s) {
    let i = 0;
    while (i < KEYS.length - 2 && s > KEYS[i + 1].at) i++;
    const a = KEYS[i], b = KEYS[i + 1];
    const f = THREE.MathUtils.smoothstep(s, a.at, b.at);
    top.lerpColors(a.top, b.top, f);
    low.lerpColors(a.low, b.low, f);
    scene.fog.color.copy(low);
    sun.color.lerpColors(a.sun, b.sun, f);
    sun.intensity = a.sunI + (b.sunI - a.sunI) * f;
    hemi.intensity = a.hemi + (b.hemi - a.hemi) * f;
    const sky = `linear-gradient(#${top.getHexString()}, #${low.getHexString()} 62%)`;
    if (sky !== last) canvas.style.background = last = sky;
  };
}
