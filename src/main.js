import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import '@fontsource/shippori-mincho/latin-400.css';
import '@fontsource/shippori-mincho/latin-600.css';
import './style.css';
import { buildWorld, TREE, POND } from './world.js';
import { createSand } from './sand.js';
import { createPond } from './pond.js';
import { createSky } from './sky.js';
import { audio } from './audio.js';
import { createTour } from './tour.js';
import { createScenery } from './scenery.js';
import { createIsles } from './isles.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#scene');
// ?motion=full previews the full animation on a machine set to reduce motion
const calm = new URLSearchParams(location.search).get('motion') !== 'full'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (error) {
  $('#fallback').hidden = false;
  document.body.classList.add('failed');
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);

const world = buildWorld(scene);
const sand = createSand(scene, world.rocks);
const pond = createPond(scene);
const sky = createSky(scene);
const scenery = createScenery(scene, calm);
const isles = createIsles(scene, calm);
document.documentElement.classList.toggle('smooth', !calm);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.2, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.enableZoom = false; // the wheel scrolls the page
controls.minPolarAngle = 0.35;
controls.maxPolarAngle = 1.38;
controls.listenToKeyEvents(canvas);
controls.keyRotateSpeed = 8;
// with panning off, arrow keys need to rotate instead
canvas.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -0.12, ArrowRight: 0.12 }[e.key];
  if (step) following = false;
  if (step) camera.position.sub(controls.target).applyAxisAngle(camera.up, step).add(controls.target);
});

// let touch screens scroll the page with a vertical swipe
canvas.style.touchAction = 'pan-y';
canvas.addEventListener('touchstart', (e) => {
  const t = e.touches[0];
  if (pick(t)?.kind === 'sand') e.preventDefault();
}, { passive: false });

const tour = createTour();
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.remove('waiting'); seen.unobserve(e.target); }
}, { threshold: 0.05 });
for (const card of document.querySelectorAll('.card')) {
  if (card.getBoundingClientRect().top > innerHeight) card.classList.add('waiting');
  seen.observe(card);
}
let following = true;
controls.addEventListener('start', () => { following = false; });
addEventListener('scroll', () => { following = true; intro = 1; tour.read(); }, { passive: true });

// Fit the whole island on any aspect ratio
const viewDir = new THREE.Vector3(0.12, 0.46, 1).normalize();
let distance = 0;
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // keep the garden clear of the text: beside it on wide screens, above it on phones
  const wide = w > 820;
  camera.setViewOffset(w, h, wide ? Math.min(w * 0.22, 260) : 0, wide ? 0 : h * 0.2, w, h);
  camera.updateProjectionMatrix();
  const previous = distance;
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  distance = Math.max(31, 9 / (half * camera.aspect));
  // fog follows the camera, so narrow screens are not washed out
  scene.fog.near = distance + 5;
  scene.fog.far = distance + 48;
  controls.minDistance = distance * 0.3;
  controls.maxDistance = distance * 1.25;
  // keep the visitor's angle and zoom across resizes and rotation
  if (!previous) camera.position.copy(controls.target).addScaledVector(viewDir, distance);
  else camera.position.sub(controls.target).multiplyScalar(distance / previous).add(controls.target);
}
addEventListener('resize', resize);
resize();

// Opening glide, abandoned as soon as the visitor takes over
let intro = calm ? 1 : 0;

// ---- petals ----
const COUNT = calm ? 200 : 500;
const petalGeo = new THREE.CircleGeometry(0.085, 5).scale(1, 0.65, 1);
const petalMesh = new THREE.InstancedMesh(petalGeo, new THREE.MeshStandardMaterial({ color: '#f9c3d1', emissive: '#a8506a', emissiveIntensity: 0.3, side: THREE.DoubleSide }), COUNT);
petalMesh.frustumCulled = false;
scene.add(petalMesh);
const petals = Array.from({ length: COUNT }, (_, i) => ({ pos: new THREE.Vector3(), rest: 0, vel: 0, phase: rand(0, 6.28), live: i < COUNT * 0.5 }));
const dummy = new THREE.Object3D();

function spawn(p, anyHeight) {
  p.live = true;
  p.rest = 0;
  p.vel = rand(0.35, 0.8);
  p.pos.set(TREE.x + rand(-3.4, 3.4), anyHeight ? rand(0, 5) : rand(3.2, 5.2), TREE.z + rand(-1.6, 3));
}
petals.forEach((p) => p.live && spawn(p, true));
let nextSlot = 0;

function updatePetals(dt, time) {
  petals.forEach((p, i) => {
    if (!p.live) {
      dummy.scale.setScalar(0);
    } else {
      if (p.pos.y > 0.14) {
        p.pos.y -= p.vel * dt;
        p.pos.x += (Math.sin(time * 1.3 + p.phase) * 0.45 + 0.12) * dt;
        p.pos.z += (Math.cos(time + p.phase) * 0.3 + 0.35) * dt;
        dummy.rotation.set(time * 1.5 + p.phase, p.phase, Math.sin(time * 2 + p.phase));
      } else {
        p.rest += dt;
        dummy.rotation.set(-Math.PI / 2, 0, p.phase);
        if (p.rest > 8 || Math.hypot(p.pos.x, p.pos.z) > 10) spawn(p);
      }
      dummy.scale.setScalar(1);
    }
    dummy.position.copy(p.pos);
    dummy.updateMatrix();
    petalMesh.setMatrixAt(i, dummy.matrix);
  });
  petalMesh.instanceMatrix.needsUpdate = true;
}

let shaking = 0;
function shakeTree() {
  shaking = 1;
  const burst = calm ? 70 : 140;
  for (let i = 0; i < burst; i++) spawn(petals[(nextSlot = (nextSlot + 1) % COUNT)]);
  audio.rustle();
}

// ---- haiku and hints ----
const HAIKU = [
  'first light on the pond\none slow koi turns the whole sky\nover, and again',
  'the rake leaves a road\nno one will ever travel\nI walk it anyway',
  'petals on the bridge\neven the old stone lantern\nwears a little spring',
  'evening wind arrives\nthe small glass bell remembers\nwhat it wants to say',
];
let haikuTimer;
function say(text) {
  const el = $('#haiku');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(haikuTimer);
  haikuTimer = setTimeout(() => el.classList.remove('show'), 5000);
}

// ---- lanterns ----
let night = 0;
const skyLanterns = [];
function toggleLantern(i) {
  const l = world.lanterns[i];
  l.lit = !l.lit;
  if (l.lit) { say(HAIKU[i]); audio.lantern(); }
  if (world.lanterns.every((x) => x.lit) && night > 0.6 && !skyLanterns.length) release();
}
function release() {
  const geo = new THREE.CylinderGeometry(0.24, 0.17, 0.46, 8, 1, true);
  const material = new THREE.MeshBasicMaterial({ color: '#ffb45a', side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(rand(-8, 8), rand(-3, 1), rand(-8, 4));
    scene.add(m);
    skyLanterns.push({ m, v: rand(0.35, 0.8), phase: rand(0, 6) });
  }
  say('the lanterns answer\nand rise');
}

// ---- hint ----
function updateHint() {
  const label = world.lanterns.every((l) => l.lit) ? 'Put out the lanterns' : 'Light a lantern';
  if ($('#light').textContent !== label) $('#light').textContent = label;
  const t = Number($('#time').value);
  const set = (text) => { if ($('#hint').textContent !== text) $('#hint').textContent = text; };
  const waiting = t > 0.55 && t < 1.15 && !world.lanterns.some((l) => l.lit);
  set(waiting ? 'The lanterns are waiting.' : 'Touch anything. Drag the sand to rake it.');
}

// ---- time of day ----
const dial = $('#time');
function setTime() {
  const s = sky.set(Number(dial.value));
  night = s.night;
  scenery.set(Number(dial.value), s.low, s.dark);
  if ($('#timeName').textContent !== s.name) {
    $('#timeName').textContent = s.name;
    dial.setAttribute('aria-valuetext', s.name);
  }
  updateHint();
}
// a full day passes in two minutes until the visitor takes the dial
const DAY = 120;
let clock = Number(dial.value);
let running = true;
function run(on) {
  running = on;
  $('#cycle').setAttribute('aria-pressed', on);
}
dial.addEventListener('input', () => { run(false); clock = Number(dial.value); setTime(); });
$('#cycle').addEventListener('click', () => run(!running));
setTime();

// ---- input ----
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const targets = [sand.bed, pond.water, world.canopy, world.chimeHit, ...world.lanterns.map((l) => l.group), isles.chest, ...isles.pandas.map((p) => p.group)];

function pick(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(targets, true)[0];
  if (!hit) return null;
  for (let o = hit.object; o; o = o.parent) {
    if (o === isles.chest) return { kind: 'chest' };
    const bear = isles.pandas.find((p) => p.group === o);
    if (bear) return { kind: 'panda', bear };
  }
  const lantern = world.lanterns.findIndex((l) => hit.object.parent === l.group);
  if (lantern >= 0) return { kind: 'lantern', i: lantern };
  const kind = hit.object === sand.bed ? 'sand' : hit.object === pond.water ? 'pond' : hit.object === world.canopy ? 'tree' : 'chime';
  return { kind, point: hit.point, uv: hit.uv };
}

function ringChime() {
  chimeSwing = 1;
  audio.chime();
  for (let i = 0; i < (calm ? 14 : 30); i++) spawn(petals[(nextSlot = (nextSlot + 1) % COUNT)]);
}
let chimeSwing = 0;

let press = null;
let raking = null;
let now = 0;

// capture phase, so orbiting can be switched off before OrbitControls sees the press
addEventListener('pointerdown', (e) => {
  if (e.target !== canvas) return;
  intro = 1;
  if (!e.isPrimary) return;
  const hit = pick(e);
  press = { x: e.clientX, y: e.clientY, id: e.pointerId, hit, moved: false };
  if (hit?.kind === 'sand' && e.button === 0) {
    controls.enabled = false;
    raking = hit.uv.clone();
    canvas.setPointerCapture(e.pointerId);
  }
}, { capture: true });

canvas.addEventListener('pointermove', (e) => {
  if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) press.moved = true;
  if (raking && e.pointerId === press?.id) {
    const hit = pick(e);
    if (hit?.kind === 'sand' && sand.rake(raking, hit.uv)) raking.copy(hit.uv);
    return;
  }
  if (e.pointerType === 'mouse' && !press) {
    const kind = pick(e)?.kind;
    canvas.classList.toggle('over-sand', kind === 'sand');
    canvas.classList.toggle('over-thing', !!kind && kind !== 'sand');
  }
});

function end(e) {
  if (!press || e.pointerId !== press.id) return;
  const { hit, moved } = press;
  press = raking = null;
  controls.enabled = true;
  updateHint();
  if (e.type !== 'pointerup' || moved || !hit) return;
  if (hit.kind === 'pond') {
    feed(hit.point);
  }
  if (hit.kind === 'tree') shakeTree();
  if (hit.kind === 'chime') ringChime();
  if (hit.kind === 'chest') openChest();
  if (hit.kind === 'panda') { isles.greet(hit.bear); say('the panda looks up,\nthen goes back to lunch'); }
  if (hit.kind === 'lantern') toggleLantern(hit.i);
  updateHint();
}
addEventListener('pointerup', end);
addEventListener('pointercancel', end);

function feed(point) {
  audio.drop();
  if (pond.touch(point, now)) say('a golden koi\nhas heard you');
}
$('#feed').addEventListener('click', () => feed(new THREE.Vector3(POND.x + rand(-1, 1), 0.09, POND.z + rand(-0.4, 1.4))));
$('#ring').addEventListener('click', ringChime);
$('#light').addEventListener('click', () => {
  const next = world.lanterns.findIndex((l) => !l.lit);
  if (next >= 0) toggleLantern(next);
  else world.lanterns.forEach((l) => { l.lit = false; });
  updateHint();

});

function openChest() {
  if (!isles.toggleChest()) return;
  audio.chime();
  say('a treasure chest!\ninside: one very good idea');
}
$('#open').addEventListener('click', openChest);

$('#shake').addEventListener('click', shakeTree);
$('#smooth').addEventListener('click', () => sand.reset());
$('#sound').addEventListener('click', (e) => e.currentTarget.setAttribute('aria-pressed', audio.toggle()));

// ---- loop ----
const timer = new THREE.Timer();
timer.connect(document);
renderer.setAnimationLoop((stamp) => {
  timer.update(stamp);
  const dt = Math.min(timer.getDelta(), 0.05);
  now += dt;

  if (intro < 1) {
    intro = Math.min(1, intro + dt / 2.6);
    const e = 1 - (1 - intro) ** 4;
    camera.position.copy(controls.target).addScaledVector(viewDir, distance * (1.2 - 0.2 * e));
  } else if (following) {
    const view = tour.view(distance);
    const k = calm ? 1 : 1 - Math.exp(-dt * 3.2);
    controls.target.lerp(view.target, k);
    camera.position.lerp(view.position, k);
  }
  controls.update(dt);

  if (running) {
    clock = (clock + (dt * (4 / 3)) / DAY) % (4 / 3);
    dial.value = clock;
    setTime();
  }
  scenery.update(dt, now);
  isles.update(dt, now);
  updatePetals(dt, now);
  pond.update(dt, now);
  sky.update(now);

  shaking = Math.max(0, shaking - dt * 1.4);
  world.canopy.position.x = calm ? Math.sin(now * 6) * 0.04 * shaking : Math.sin(now * 28) * 0.14 * shaking;
  chimeSwing = Math.max(0, chimeSwing - dt * 0.5);
  world.chime.rotation.z = calm ? Math.sin(now * 3) * 0.15 * chimeSwing : Math.sin(now * 1.4) * 0.05 + Math.sin(now * 7) * 0.45 * chimeSwing;

  world.lanterns.forEach((l, i) => {
    const target = l.lit ? 1 : 0;
    l.glow = (l.glow ?? 0) + (target - (l.glow ?? 0)) * Math.min(1, dt * 6);
    const flicker = 1 + Math.sin(now * 9 + i * 3) * 0.04;
    l.glass.emissiveIntensity = l.glow * 1.6 * flicker;
    l.light.intensity = l.glow * (3 + night * 14) * flicker;
  });

  for (const s of skyLanterns) {
    s.m.position.y += s.v * dt;
    s.m.position.x += Math.sin(now * 0.4 + s.phase) * 0.1 * dt;
    if (s.m.position.y > 18) s.m.position.y = -3;
  }

  renderer.render(scene, camera);
});
