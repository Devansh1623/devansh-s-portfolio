import * as THREE from 'three';
import { POND, SAND, TREE } from './world.js';

// One camera view per page section: what to look at, from which angle, how close
const VIEWS = {
  home: { at: [0, 0.2, 0], azimuth: 0.12, lift: 0.46, zoom: 1 },
  about: { at: [TREE.x, 2.6, TREE.z], azimuth: 0.35, lift: 0.3, zoom: 0.62 },
  work: { at: [5.1, 1.4, -3.8], azimuth: -0.5, lift: 0.34, zoom: 0.52 },
  education: { at: [POND.x, 0.6, POND.z], azimuth: 0.55, lift: 0.55, zoom: 0.52 },
  certs: { at: [-0.4, 0.8, 2.6], azimuth: -0.25, lift: 0.4, zoom: 0.62 },
  contact: { at: [SAND.x, 0.2, SAND.z], azimuth: -0.15, lift: 1.05, zoom: 0.55 },
};

export function createTour() {
  const sections = [...document.querySelectorAll('main section')];
  const links = [...document.querySelectorAll('nav a[href^="#"]:not(.brand)')];
  const target = new THREE.Vector3();
  const offset = new THREE.Vector3();

  let from = 'home', to = 'home', mix = 0;

  function read() {
    const line = scrollY + innerHeight * 0.5;
    const zone = innerHeight * 0.45;
    let i = 0;
    sections.forEach((s, n) => { if (s.offsetTop <= line) i = n; });
    let a = i, b = i;
    mix = 0;
    const next = sections[i + 1];
    if (next && line > next.offsetTop - zone) {
      b = i + 1;
      mix = (line - (next.offsetTop - zone)) / (zone * 2);
    } else if (i > 0 && line < sections[i].offsetTop + zone) {
      a = i - 1;
      mix = (line - (sections[i].offsetTop - zone)) / (zone * 2);
    }
    mix = THREE.MathUtils.smoothstep(mix, 0, 1);
    from = sections[a].id;
    to = sections[b].id;
    const id = mix < 0.5 ? from : to;
    for (const link of links) {
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  // Returns where the camera should be at this point of the scroll
  function view(distance) {
    const a = VIEWS[from], b = VIEWS[to];
    const lerp = THREE.MathUtils.lerp;
    target.set(...a.at.map((v, i) => lerp(v, b.at[i], mix)));
    offset.set(Math.sin(lerp(a.azimuth, b.azimuth, mix)), lerp(a.lift, b.lift, mix), Math.cos(lerp(a.azimuth, b.azimuth, mix)))
      .normalize().multiplyScalar(distance * lerp(a.zoom, b.zoom, mix));
    return { target, position: offset.add(target) };
  }

  read();
  return { read, view };
}
