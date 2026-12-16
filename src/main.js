import * as THREE from 'three';
import '@fontsource/dotgothic16/latin-400.css';
import './style.css';
import { createAtmosphere } from './atmosphere.js';
import { createRoute, SPACING } from './route.js';
import { createTrain } from './train.js';
import { createRide } from './ride.js';
import { audio } from './audio.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#scene');
const params = new URLSearchParams(location.search);
// ?motion=full previews the full animation on a machine set to reduce motion
const calm = params.get('motion') !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.toggle('smooth', !calm);

// ---- start screen: never blocks the content ----
const boot = $('#boot');
if (location.hash || params.has('skip') || scrollY > 10) boot.remove();
else {
  const events = ['keydown', 'pointerdown', 'wheel', 'touchstart', 'scroll'];
  const dismiss = () => {
    boot.remove();
    events.forEach((e) => removeEventListener(e, dismiss, true));
  };
  events.forEach((e) => addEventListener(e, dismiss, { capture: true, passive: true }));
}

const ride = createRide({ onStop: () => audio.chime() });

$('#crt').addEventListener('click', (e) => {
  const off = document.body.classList.toggle('crt-off');
  e.currentTarget.setAttribute('aria-pressed', !off);
});
$('#sound').addEventListener('click', (e) => e.currentTarget.setAttribute('aria-pressed', audio.toggle()));

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
} catch (error) {
  $('#fallback').hidden = false;
  document.body.classList.add('failed');
  boot.remove();
  throw error;
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 1600);
const atmosphere = createAtmosphere(scene, canvas);
const route = createRoute(scene, calm);
const train = createTrain(scene);

let view = 'outside';
let paused = false;
$('#pause').addEventListener('click', (e) => {
  paused = !paused;
  e.currentTarget.textContent = paused ? 'Play' : 'Pause';
});
// the outside camera's distance, and how far off-screen the train travels before looping
let distance = 60, reach = 70;
$('#view').addEventListener('click', (e) => {
  view = view === 'inside' ? 'outside' : 'inside';
  e.currentTarget.querySelector('span').textContent = view === 'inside' ? 'Outside view' : 'Window seat';
  resize();
});

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  // a third of the screen's resolution, scaled up with hard pixels
  renderer.setSize(Math.ceil(w / 2.6), Math.ceil(h / 2.6), false);
  camera.aspect = w / h;
  camera.fov = view === 'inside' ? 56 : 40;
  const wide = w > 820;
  if (view === 'inside') camera.setViewOffset(w, h, wide ? Math.min(w * 0.2, 250) : 0, wide ? 0 : h * 0.19, w, h);
  // outside: the line runs across the middle, or above the text on a phone
  else camera.setViewOffset(w, h, 0, wide ? 0 : h * 0.14, w, h);
  const half = Math.tan(THREE.MathUtils.degToRad(20));
  distance = Math.min(105, Math.max(56, 34 / (half * camera.aspect)));
  reach = (distance + 2) * half * camera.aspect + 30;
  scene.fog.near = view === 'inside' ? 70 : distance + 30;
  scene.fog.far = view === 'inside' ? 760 : distance + 820;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const tunnel = $('#tunnel');
let pos = ride.position();
let now = 0;
let travelled = 0;
let streamed = 0;
const timer = new THREE.Timer();
timer.connect(document);
renderer.setAnimationLoop((stamp) => {
  timer.update(stamp);
  const elapsed = timer.getDelta();
  const dt = Math.min(elapsed, 0.05);
  now += dt;
  const speed = paused ? 0 : calm ? 11 : 20;
  travelled = (travelled + Math.min(elapsed, 0.25) * speed) % (reach * 2);
  if (view === 'inside') streamed += Math.min(elapsed, 0.25) * speed;

  const goal = ride.position();
  pos = calm ? goal : pos + (goal - pos) * (1 - Math.exp(-dt * 3.5));
  audio.clack(dt * speed);
  const x = pos * SPACING;

  atmosphere(pos);
  // a tunnel between stations hides the change of scenery
  const between = Math.abs(pos - Math.floor(pos) - 0.5);
  tunnel.style.opacity = pos > 0 && pos < 5 ? 1 - THREE.MathUtils.smoothstep(between, 0.03, 0.16) : 0;
  route.update(x, now, view === 'inside' ? streamed : null);
  const sway = train.set(x, view, now, calm, reach - travelled);
  if (view === 'inside') {
    camera.position.set(x, 2.62, 1.45);
    camera.lookAt(x, 2.5, -10);
    camera.rotateZ(sway);
  } else {
    camera.position.set(x, 3.4, distance);
    camera.lookAt(x, 3.4, 0);
  }
  renderer.render(scene, camera);
});
