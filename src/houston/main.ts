/**
 * Photo-real Houston preview: a flyover of Google's Photorealistic 3D Tiles. Competitor pins
 * drop onto the city, the visitor's pin lands at #7, then a Lead Clickz lightning bolt strikes
 * it and rides alongside as it climbs to #1. Test page for the card's next AR scene.
 */
import * as THREE from 'three';
import { TilesRenderer } from '3d-tiles-renderer';
import {
  GoogleCloudAuthPlugin,
  GLTFExtensionsPlugin,
  ReorientationPlugin,
  TileCompressionPlugin,
  TilesFadePlugin,
  UnloadTilesPlugin,
} from '3d-tiles-renderer/plugins';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const KEY = import.meta.env.VITE_GOOGLE_MAP_TILES_KEY as string | undefined;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const load = $<HTMLDivElement>('load');
if (!KEY) load.textContent = 'Map key missing';

const DEG = Math.PI / 180;
const GROUND = -10; // Houston sits ~10 m below the WGS84 ellipsoid
const CENTER = { lat: 29.7545, lon: -95.3745 };
const YOU = { lat: 29.7445, lon: -95.3905 }; // Montrose
const COMPS = [
  { n: 'Precision Pros', r: 4.7, lat: 29.7604, lon: -95.3698, h: 360 }, // Downtown
  { n: 'Bayou City Masters', r: 4.6, lat: 29.7404, lon: -95.3778, h: 340 }, // Midtown
  { n: 'Gulf Coast Co.', r: 4.5, lat: 29.752, lon: -95.348, h: 320 }, // EaDo
  { n: 'Fourth Ward Service', r: 4.3, lat: 29.759, lon: -95.385, h: 280 },
  { n: 'Museum District Pros', r: 4.2, lat: 29.7255, lon: -95.39, h: 260 },
  { n: 'Heights Repair', r: 4.0, lat: 29.7795, lon: -95.392, h: 240 },
];
const LC_BLUE = 0x027bff;
const LC_CYAN = 0x22d3ee;

/* timeline (seconds) */
const T = 24;
const DROP0 = 0.9; // first competitor pin starts falling
const DROP_GAP = 0.32;
const YOU_DROP = DROP0 + COMPS.length * DROP_GAP + 0.5;
const STRIKE = 9.2; // Lead Clickz bolt hits
const RISE = STRIKE + 0.5; // pin starts climbing
const scenes: [number, string, string][] = [
  [0, 'This is Houston on Google', 'Customers call the top 3'],
  [5.6, 'You’re buried at #7', 'Most calls go to someone else'],
  [STRIKE - 0.6, 'Now add Lead Clickz', ''],
  [RISE + 0.6, 'Lead Clickz is working', 'Reviews, calls and sales stack up'],
  [RISE + 6.4, 'You’re #1 in Houston', ''],
];

/* renderer & scene */
const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
{
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d')!;
  const l = g.createLinearGradient(0, 0, 0, 256);
  l.addColorStop(0, '#4f86c6');
  l.addColorStop(0.6, '#a9c7e6');
  l.addColorStop(1, '#e8eef2');
  g.fillStyle = l;
  g.fillRect(0, 0, 4, 256);
  const sky = new THREE.CanvasTexture(c);
  sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = sky;
}
scene.fog = new THREE.Fog(0xc9d9ea, 6000, 22000);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 2.2));
const sun = new THREE.DirectionalLight(0xfff1dc, 2);
sun.position.set(1, 2, 1);
scene.add(sun);
const camera = new THREE.PerspectiveCamera(50, 1, 2, 60000);

/* Google Photorealistic 3D Tiles */
const tiles = new TilesRenderer();
tiles.registerPlugin(new GoogleCloudAuthPlugin({ apiToken: KEY ?? '', autoRefreshToken: true }));
const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
tiles.registerPlugin(new GLTFExtensionsPlugin({ dracoLoader: draco }));
tiles.registerPlugin(new TileCompressionPlugin());
tiles.registerPlugin(new UnloadTilesPlugin());
tiles.registerPlugin(new TilesFadePlugin());
tiles.registerPlugin(new ReorientationPlugin({ lat: CENTER.lat * DEG, lon: CENTER.lon * DEG, height: GROUND }));
tiles.errorTarget = 24;
tiles.setCamera(camera);
scene.add(tiles.group);

function geo(lat: number, lon: number, h: number, out = new THREE.Vector3()) {
  tiles.ellipsoid.getCartographicToPosition(lat * DEG, lon * DEG, h, out);
  tiles.group.updateMatrixWorld(true);
  return out.applyMatrix4(tiles.group.matrixWorld);
}

/* ---------- Lead Clickz bolt mark (same geometry as the card's logo) ---------- */
function boltShape(s: number) {
  const pts = [
    [6.3, 45],
    [-13.5, -5.4],
    [0, -2.7],
    [-6.3, -45],
    [13.5, 6.3],
    [0, 3.6],
  ];
  const sh = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? sh.lineTo(x * s, y * s) : sh.moveTo(x * s, y * s)));
  return sh;
}
function makeEmblem(scale: number) {
  const g = new THREE.Group();
  const boltGeo = new THREE.ExtrudeGeometry(boltShape(scale), { depth: 8 * scale, bevelEnabled: true, bevelSize: 1.2 * scale, bevelThickness: 1.2 * scale, bevelSegments: 2 });
  boltGeo.center();
  const bolt = new THREE.Mesh(boltGeo, new THREE.MeshStandardMaterial({ color: LC_BLUE, emissive: LC_BLUE, emissiveIntensity: 1.1, metalness: 0.3, roughness: 0.25, fog: false }));
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: LC_CYAN, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.2, fog: false });
  const arc = 2 * Math.atan2(32.9, 14.7);
  [-arc / 2, Math.PI - arc / 2].forEach((rot) => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(36 * scale, 3.4 * scale, 12, 48, arc), ringMat);
    r.rotation.z = rot;
    g.add(r);
  });
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(58 * scale, 48),
    new THREE.MeshBasicMaterial({ color: LC_CYAN, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  );
  halo.position.z = -6 * scale;
  g.add(bolt, halo);
  return { g, halo };
}

/* ---------- Google-style pins, built in metres ---------- */
type Pin = { g: THREE.Group; stem: THREE.Mesh; head: THREE.Group; mat: THREE.MeshStandardMaterial; dot: THREE.Mesh; mini?: THREE.Group };
function makePin(color: number): Pin {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 1, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }));
  const head = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, emissive: color, emissiveIntensity: 0.35, fog: false });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(34, 32, 20), mat);
  ball.position.y = 52;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(24, 40, 24), mat);
  tip.rotation.x = Math.PI;
  tip.position.y = 20;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(13, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
  dot.position.set(0, 52, 26);
  head.add(ball, tip, dot);
  g.add(stem, head);
  return { g, stem, head, mat, dot };
}
function setPin(p: Pin, h: number) {
  p.stem.scale.y = Math.max(h, 0.01);
  p.stem.position.y = h / 2;
  p.head.position.y = h;
}
const youPin = makePin(0x3d8bfd);
{
  // small white bolt that replaces the dot once Lead Clickz is on board
  const mini = new THREE.Group();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(boltShape(0.42)), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
  m.position.set(0, 52, 35);
  mini.add(m);
  mini.visible = false;
  youPin.head.add(mini);
  youPin.mini = mini;
}
const compPins = COMPS.map(() => makePin(0xea4335));
const emblem = makeEmblem(1.55);
emblem.g.visible = false;
scene.add(emblem.g);

/* landing ripples (one per pin), call ripples (you), review stars */
const rippleMat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false });
function ripple(parent: THREE.Object3D) {
  const m = new THREE.Mesh(new THREE.RingGeometry(40, 52, 48), rippleMat());
  m.rotation.x = -Math.PI / 2;
  m.position.y = 12;
  parent.add(m);
  return m;
}
const compRipples = compPins.map((p) => ripple(p.g));
const youRipple = ripple(youPin.g);
const callRings = [0, 1].map(() => {
  const m = ripple(youPin.g);
  (m.material as THREE.MeshBasicMaterial).color.setHex(LC_CYAN);
  return m;
});
const beam = new THREE.Mesh(
  new THREE.CylinderGeometry(34, 80, 1, 32, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x5fe3ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
);
youPin.g.add(beam);
const starGeo = new THREE.ShapeGeometry(
  (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 9 : 22;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    return s;
  })(),
);
const starMat = new THREE.MeshBasicMaterial({ color: 0xffc21a, side: THREE.DoubleSide, fog: false });
const stars = Array.from({ length: 24 }, (_, i) => {
  const m = new THREE.Mesh(starGeo, starMat);
  m.visible = false;
  scene.add(m);
  return { m, a: (i / 24) * Math.PI * 2 + Math.random() * 0.4, d: i / 24 };
});

/* money: dollar bills and gold coins pour into the client's business */
function moneyTex(kind: 'bill' | 'coin') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = kind === 'bill' ? 128 : 256;
  const g = c.getContext('2d')!;
  if (kind === 'bill') {
    g.fillStyle = '#2f7d32';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#b9e6a8';
    g.lineWidth = 8;
    g.strokeRect(10, 10, 236, 108);
    g.fillStyle = '#d8f5c8';
    g.beginPath();
    g.ellipse(128, 64, 38, 44, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1b5e20';
    g.font = 'bold 72px Inter, sans-serif';
  } else {
    const r = g.createRadialGradient(100, 90, 20, 128, 128, 128);
    r.addColorStop(0, '#fff3b0');
    r.addColorStop(0.6, '#f5b800');
    r.addColorStop(1, '#b07800');
    g.fillStyle = r;
    g.beginPath();
    g.arc(128, 128, 124, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#8a5d00';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(128, 128, 100, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#7a5200';
    g.font = 'bold 150px Inter, sans-serif';
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('$', 128, kind === 'bill' ? 68 : 136);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const billMat = new THREE.MeshBasicMaterial({ map: moneyTex('bill'), side: THREE.DoubleSide, fog: false });
const coinMat = new THREE.MeshBasicMaterial({ map: moneyTex('coin'), side: THREE.DoubleSide, fog: false, transparent: true });
const billGeo = new THREE.PlaneGeometry(110, 55);
const coinGeo = new THREE.CircleGeometry(30, 32);
const money = Array.from({ length: 36 }, (_, i) => {
  const bill = i % 3 !== 0;
  const m = new THREE.Mesh(bill ? billGeo : coinGeo, bill ? billMat : coinMat);
  m.visible = false;
  scene.add(m);
  return { m, bill, a: Math.random() * Math.PI * 2, d: i / 36, spin: 2 + Math.random() * 4, r0: 700 + Math.random() * 500 };
});

/* lightning strike: jagged tubes, rebuilt every few frames while it flickers */
const strikeCore = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false }));
const strikeGlow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: LC_CYAN, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
strikeCore.visible = strikeGlow.visible = false;
scene.add(strikeGlow, strikeCore);
let strikeSeed = -1;
function buildStrike(top: THREE.Vector3, bottom: THREE.Vector3) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const n = 14;
  let prev = top.clone();
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    const p = top.clone().lerp(bottom, k);
    if (i < n) p.add(new THREE.Vector3((Math.random() - 0.5) * 260 * (1 - k * 0.6), 0, (Math.random() - 0.5) * 260 * (1 - k * 0.6)));
    path.add(new THREE.LineCurve3(prev, p));
    prev = p;
  }
  strikeCore.geometry.dispose();
  strikeGlow.geometry.dispose();
  strikeCore.geometry = new THREE.TubeGeometry(path, n * 2, 7, 5, false);
  strikeGlow.geometry = new THREE.TubeGeometry(path, n * 2, 26, 6, false);
}
const flash = document.createElement('div');
flash.style.cssText = 'position:fixed;inset:0;background:radial-gradient(circle at 50% 45%,rgba(200,245,255,.95),rgba(34,211,238,.35) 45%,transparent 75%);opacity:0;pointer-events:none;z-index:2';
document.body.appendChild(flash);

/* placed once the tileset frame exists */
let ready = false;
const youPos = new THREE.Vector3();
const centerPos = new THREE.Vector3();
const north = new THREE.Vector3();
const east = new THREE.Vector3();
const compBase: THREE.Vector3[] = COMPS.map(() => new THREE.Vector3());
tiles.addEventListener('load-root-tileset', () => {
  requestAnimationFrame(() => {
    geo(CENTER.lat, CENTER.lon, GROUND, centerPos);
    geo(YOU.lat, YOU.lon, GROUND, youPos);
    north.copy(geo(CENTER.lat + 0.01, CENTER.lon, GROUND)).sub(centerPos).setY(0).normalize();
    east.copy(geo(CENTER.lat, CENTER.lon + 0.01, GROUND)).sub(centerPos).setY(0).normalize();
    scene.add(youPin.g);
    COMPS.forEach((c, i) => {
      geo(c.lat, c.lon, GROUND, compBase[i]);
      scene.add(compPins[i].g);
    });
    ready = true;
    t0 = performance.now() - START * 1000;
  });
});
tiles.addEventListener('tiles-load-end', () => {
  load.style.opacity = '0';
});

/* labels */
const labelsEl = $('labels');
const items = [
  ...COMPS.map((c, i) => ({ c, pin: compPins[i], you: false, el: document.createElement('div') })),
  { c: null, pin: youPin, you: true, el: document.createElement('div') },
];
items.forEach((it) => {
  it.el.className = 'pin' + (it.you ? ' you' : '');
  labelsEl.appendChild(it.el);
});
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch);
const BOLT_SVG =
  '<svg viewBox="-50 -50 100 100" width="13" height="13" style="vertical-align:-2px;margin-right:4px"><path d="M 6.3 -45 L -13.5 5.4 L 0 2.7 L -6.3 45 L 13.5 -6.3 L 0 -3.6 Z" fill="currentColor"/></svg>';

/* story helpers (?t=12 jumps into the story, ?t=12&freeze holds that moment, for checking) */
const qs = new URLSearchParams(location.search);
const START = Number(qs.get('t')) || 0;
const FREEZE = qs.has('freeze');
let t0 = performance.now();
const clamp01 = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
const ease = (x: number) => {
  x = clamp01(x);
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const backOut = (x: number) => {
  x = clamp01(x);
  const c = 1.9;
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};
/** Height above the ground while a pin falls and bounces; 0 once settled. */
function dropOffset(k: number) {
  const fall = 0.55;
  if (k < 0) return Infinity;
  if (k < fall) return 1400 * (1 - (k / fall) ** 2);
  const b = k - fall;
  return Math.abs(Math.sin(b * 11)) * 70 * Math.exp(-b * 6);
}
/** Squash on landing: 1 normally, flatter right at impact. */
const squash = (k: number) => (k < 0.55 ? 1 : 1 - 0.28 * Math.exp(-(k - 0.55) * 9) * Math.abs(Math.cos((k - 0.55) * 11)));

const cap = $('caption');
let lastCap = -1;
function setCap(i: number) {
  if (i === lastCap) return;
  lastCap = i;
  cap.style.opacity = '0';
  setTimeout(() => {
    const [, title, sub] = scenes[i];
    const icon = i === 2 ? BOLT_SVG.replace('width="13" height="13"', 'width="30" height="30"').replace('vertical-align:-2px', 'vertical-align:-4px;color:#7fdcff') : '';
    cap.innerHTML = `${icon}${title}${sub ? `<small>${sub}</small>` : ''}`;
    cap.style.opacity = '1';
  }, 180);
}
const biz = $<HTMLInputElement>('biz');
/** Close the phone keyboard and replay the story with the new name. */
function showMe() {
  biz.blur();
  t0 = performance.now();
  lastCap = -1;
}
biz.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') showMe();
});
$('go').addEventListener('click', showMe);
const cta = $<HTMLAnchorElement>('cta');
const st = {
  rank: document.querySelector('#sRank b') as HTMLElement,
  rev: document.querySelector('#sRev b') as HTMLElement,
  revs: document.querySelector('#sRev span') as HTMLElement,
  calls: document.querySelector('#sCalls b') as HTMLElement,
  cash: document.querySelector('#sCash b') as HTMLElement,
};
$('replay').addEventListener('click', () => {
  t0 = performance.now();
  lastCap = -1;
});

/* drag to turn */
let yawOffset = 0;
let drag: { x: number; y: number } | null = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  biz.blur(); // tapping the map also closes the keyboard
  drag = { x: e.clientX, y: yawOffset };
});
addEventListener('pointermove', (e) => {
  if (drag) yawOffset = drag.y + (e.clientX - drag.x) * 0.006;
});
addEventListener('pointerup', () => (drag = null));

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w < h ? 60 : 45;
  camera.updateProjectionMatrix();
  tiles.setResolutionFromRenderer(camera, renderer);
}
addEventListener('resize', resize);
resize();

const v = new THREE.Vector3();
const camPos = new THREE.Vector3();
const look = new THREE.Vector3();
const tmp = new THREE.Vector3();
const headPos = new THREE.Vector3();
function orbit(center: THREE.Vector3, radius: number, alt: number, ang: number, out: THREE.Vector3) {
  return out
    .copy(center)
    .addScaledVector(east, Math.sin(ang) * radius)
    .addScaledVector(north, -Math.cos(ang) * radius)
    .setY(center.y + alt);
}
function fadeRipple(m: THREE.Mesh, k: number, size = 5) {
  const on = k > 0 && k < 1;
  (m.material as THREE.MeshBasicMaterial).opacity = on ? (1 - k) * 0.9 : 0;
  m.scale.setScalar(1 + clamp01(k) * size);
}

function frame(now: number) {
  requestAnimationFrame(frame);
  const t = FREEZE ? START : ((((now - t0) / 1000) % T) + T) % T;
  if (ready) {
    /* camera: wide over downtown → glide to the client's block → slow orbit */
    const ang = -0.95 + t * 0.022 + yawOffset;
    const glide = ease((t - 5.2) / 5.5);
    orbit(centerPos, 4300, 1900, ang, camPos);
    orbit(youPos, 1500, 430, ang + 0.15, tmp);
    camPos.lerp(tmp, glide);
    look.copy(centerPos).lerp(tmp.copy(youPos).lerp(centerPos, 0.12), glide).setY(lerp(150, 330, glide));
    // a short camera shake when the bolt lands
    const shake = Math.max(0, 1 - Math.abs(t - STRIKE - 0.05) * 5) * 14;
    camera.position.copy(camPos).add(tmp.set((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
    camera.lookAt(look);

    /* competitor pins drop in one by one */
    const grow = ease((t - RISE) / 5.5);
    COMPS.forEach((c, i) => {
      const k = t - (DROP0 + i * DROP_GAP);
      const p = compPins[i];
      const off = dropOffset(k);
      p.g.visible = off !== Infinity;
      p.g.position.copy(compBase[i]).setY(compBase[i].y + (off === Infinity ? 0 : off));
      setPin(p, lerp(c.h, c.h * 0.6, grow));
      p.head.scale.set(1.3, 1.3 * squash(k), 1.3);
      p.mat.emissiveIntensity = t > 3.2 && t < STRIKE && i < 3 ? 0.55 + Math.sin(now / 260) * 0.25 : 0.35;
      fadeRipple(compRipples[i], (k - 0.55) / 0.8);
    });

    /* the client's pin lands low at #7 */
    const ky = t - YOU_DROP;
    const offY = dropOffset(ky);
    youPin.g.visible = offY !== Infinity;
    youPin.g.position.copy(youPos).setY(youPos.y + (offY === Infinity ? 0 : offY));
    fadeRipple(youRipple, (ky - 0.55) / 0.8);

    /* Lead Clickz strike */
    const sk = t - STRIKE;
    const striking = sk > -0.25 && sk < 0.55;
    strikeCore.visible = strikeGlow.visible = striking;
    const yh = lerp(200, 620, grow);
    if (striking) {
      const seed = Math.floor(now / 70);
      if (seed !== strikeSeed) {
        strikeSeed = seed;
        youPin.head.getWorldPosition(headPos).y += 60;
        buildStrike(headPos.clone().setY(headPos.y + 2600).addScaledVector(east, 300), headPos);
      }
      const flick = sk < 0 ? clamp01((sk + 0.25) / 0.25) : 1 - clamp01(sk / 0.55);
      (strikeCore.material as THREE.MeshBasicMaterial).opacity = flick * (0.7 + Math.random() * 0.3);
      (strikeGlow.material as THREE.MeshBasicMaterial).opacity = flick * 0.5;
    }
    flash.style.opacity = String(Math.max(0, 1 - Math.abs(sk - 0.02) * 4) * 0.85);
    const powered = sk > 0;
    youPin.mat.color.setHex(powered ? LC_BLUE : 0x3d8bfd);
    youPin.mat.emissive.setHex(powered ? LC_BLUE : 0x3d8bfd);
    youPin.mat.emissiveIntensity = powered ? 0.75 + Math.sin(now / 180) * 0.15 : 0.35;
    youPin.dot.visible = !powered;
    if (youPin.mini) youPin.mini.visible = powered;

    setPin(youPin, yh);
    youPin.head.scale.setScalar(lerp(1.3, 2, grow) * (ky < 1.5 ? squash(ky) : 1));
    youPin.head.rotation.y = powered ? now / 700 : 0;
    beam.scale.set(1, yh, 1);
    beam.position.y = yh / 2;
    (beam.material as THREE.MeshBasicMaterial).opacity = grow * 0.2 + (grow > 0 ? Math.sin(now / 220) * 0.04 : 0);

    /* the bolt mark appears on the strike and rides beside the pin as its partner */
    emblem.g.visible = powered;
    if (powered) {
      youPin.head.getWorldPosition(headPos);
      const orbitA = now / 1400;
      tmp.copy(east).multiplyScalar(Math.cos(orbitA) * 150).addScaledVector(north, Math.sin(orbitA) * 150);
      emblem.g.position.copy(headPos).add(tmp).setY(headPos.y + lerp(70, 140, grow) + Math.sin(now / 500) * 12);
      emblem.g.scale.setScalar(Math.max(0.001, backOut(sk / 0.6)) * lerp(1, 1.35, grow));
      emblem.g.lookAt(camera.position);
      emblem.halo.scale.setScalar(1 + Math.sin(now / 240) * 0.08);
    }

    stars.forEach((s) => {
      const k = (t - RISE - 0.4 - s.d * 4.5) / 1.1;
      s.m.visible = k > 0 && k < 1;
      if (!s.m.visible) return;
      const r = lerp(800, 0, ease(k));
      s.m.position.set(youPos.x + Math.cos(s.a) * r, youPos.y + lerp(1200, yh + 60, ease(k)), youPos.z + Math.sin(s.a) * r);
      s.m.scale.setScalar(2 * (1 - k * 0.5));
      s.m.lookAt(camera.position);
    });
    money.forEach((c) => {
      const k = (t - RISE - 1.6 - c.d * 5.2) / 1.4;
      c.m.visible = k > 0 && k < 1;
      if (!c.m.visible) return;
      const e = ease(k);
      const r = lerp(c.r0, 40, e);
      const ang2 = c.a + e * 2.2; // swirl in
      c.m.position.set(youPos.x + Math.cos(ang2) * r, youPos.y + lerp(900, 40, e) + Math.sin(k * Math.PI) * 160, youPos.z + Math.sin(ang2) * r);
      if (c.bill) c.m.rotation.set(now / 400 + c.spin, now / 300 * c.spin, Math.sin(now / 200 + c.spin) * 0.8);
      else {
        c.m.lookAt(camera.position);
        c.m.rotateY((now / 1000) * c.spin);
      }
      c.m.scale.setScalar(1.6 * (1 - k * 0.45));
    });
    callRings.forEach((m, i) => fadeRipple(m, t > RISE + 1.5 ? (t * 0.9 + i * 0.5) % 1 : -1, 6));

    const rank = Math.round(lerp(7, 1, ease((t - RISE - 0.4) / 5.2)));
    const rating = lerp(3.9, 4.9, grow);
    const reviews = Math.round(lerp(12, 148, grow));
    const calls = Math.round(lerp(9, 46, ease((t - RISE - 1.5) / 4.2)));
    st.rank.textContent = `#${rank}`;
    st.rev.textContent = `${rating.toFixed(1)}★`;
    st.revs.textContent = `${reviews} reviews`;
    st.calls.textContent = String(calls);
    const cash = Math.round(lerp(4.8, 27.6, ease((t - RISE - 1.6) / 5)) * 10) / 10;
    st.cash.textContent = `$${cash.toFixed(1)}k`;
    $('sCash').classList.toggle('up', t > RISE + 1.6);
    $('sRank').classList.toggle('up', grow > 0.05);
    $('sRev').classList.toggle('up', grow > 0.05);
    $('sCalls').classList.toggle('up', t > RISE + 1.5);
    cta.classList.toggle('show', t > RISE + 6.6);
    let ci = 0;
    scenes.forEach((s, i) => {
      if (t >= s[0]) ci = i;
    });
    setCap(ci);

    /* labels show once each pin has landed */
    const name = esc(biz.value.trim() || 'Your Shop');
    items.forEach((it, i) => {
      const landedAt = it.you ? YOU_DROP + 0.7 : DROP0 + i * DROP_GAP + 0.7;
      v.set(0, 110, 0);
      it.pin.head.localToWorld(v);
      v.project(camera);
      const vis = t > landedAt && v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
      it.el.style.opacity = vis ? '' : '0';
      it.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
      if (it.you)
        it.el.innerHTML =
          `<span class="rank">#${rank}</span><b>${name}</b> <span class="st">${rating.toFixed(1)}★</span> ${reviews}` +
          (powered ? `<span class="pw">${BOLT_SVG}Powered by Lead Clickz</span>` : '');
      else if (it.c) {
        const r = i + 1 + (rank <= i + 1 ? 1 : 0);
        it.el.innerHTML = `<span class="rank">#${r}</span>${it.c.n} <span class="st">${it.c.r}★</span>`;
        it.el.classList.toggle('dim', grow > 0.5);
      }
    });
  } else {
    camera.position.set(0, 3000, 4000);
    camera.lookAt(0, 0, 0);
  }

  camera.updateMatrixWorld();
  tiles.update();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

/* Google's required data attributions */
setInterval(() => {
  const list: { type: string; value: string }[] = [];
  tiles.getAttributions(list as never);
  const text = list
    .filter((a) => a.type === 'string')
    .map((a) => a.value)
    .join('; ');
  if (text) $('attr').textContent = text;
}, 2000);
