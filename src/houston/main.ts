/**
 * Photo-real Houston preview: a flyover of Google's Photorealistic 3D Tiles where the
 * visitor's business pin climbs from #7 to #1. Test page for the card's next AR scene.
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
  { n: 'Fourth Ward Service', r: 4.3, lat: 29.759, lon: -95.385, h: 270 },
  { n: 'Museum District Pros', r: 4.2, lat: 29.7255, lon: -95.39, h: 250 },
  { n: 'Heights Repair', r: 4.0, lat: 29.7795, lon: -95.392, h: 230 },
];

/* renderer & scene */
const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const sky = document.createElement('canvas');
sky.width = 4;
sky.height = 256;
{
  const g = sky.getContext('2d')!;
  const l = g.createLinearGradient(0, 0, 0, 256);
  l.addColorStop(0, '#4f86c6');
  l.addColorStop(0.6, '#a9c7e6');
  l.addColorStop(1, '#e8eef2');
  g.fillStyle = l;
  g.fillRect(0, 0, 4, 256);
}
const skyTex = new THREE.CanvasTexture(sky);
skyTex.colorSpace = THREE.SRGBColorSpace;
scene.background = skyTex;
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

/* geographic → scene position (valid once the tileset has been re-oriented) */
function geo(lat: number, lon: number, h: number, out = new THREE.Vector3()) {
  tiles.ellipsoid.getCartographicToPosition(lat * DEG, lon * DEG, h, out);
  tiles.group.updateMatrixWorld(true);
  return out.applyMatrix4(tiles.group.matrixWorld);
}

/* Google-style pins, built in metres */
type Pin = { g: THREE.Group; stem: THREE.Mesh; head: THREE.Group; ball: THREE.Mesh };
function makePin(color: number): Pin {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(3, 3, 1, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }),
  );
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
  return { g, stem, head, ball };
}
function setPin(p: Pin, h: number) {
  p.stem.scale.y = h;
  p.stem.position.y = h / 2;
  p.head.position.y = h;
}
const youPin = makePin(0x027bff);
const compPins = COMPS.map(() => makePin(0xea4335));
const beam = new THREE.Mesh(
  new THREE.CylinderGeometry(40, 90, 1, 32, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x5fe3ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
);
youPin.g.add(beam);
const rings = [0, 1, 2].map(() => {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(60, 75, 64),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false }),
  );
  m.rotation.x = -Math.PI / 2;
  youPin.g.add(m);
  return m;
});
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 9 : 22;
  const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
  if (i) starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  else starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
}
const starMat = new THREE.MeshBasicMaterial({ color: 0xffc21a, side: THREE.DoubleSide, fog: false });
const stars = Array.from({ length: 40 }, (_, i) => {
  const m = new THREE.Mesh(new THREE.ShapeGeometry(starShape), starMat);
  m.visible = false;
  scene.add(m);
  return { m, a: Math.random() * Math.PI * 2, d: i / 40 };
});

/* placed once the tileset frame exists */
let ready = false;
const youPos = new THREE.Vector3();
const centerPos = new THREE.Vector3();
const north = new THREE.Vector3();
const east = new THREE.Vector3();
tiles.addEventListener('load-root-tileset', () => {
  requestAnimationFrame(() => {
    geo(CENTER.lat, CENTER.lon, GROUND, centerPos);
    geo(YOU.lat, YOU.lon, GROUND, youPos);
    north.copy(geo(CENTER.lat + 0.01, CENTER.lon, GROUND)).sub(centerPos).setY(0).normalize();
    east.copy(geo(CENTER.lat, CENTER.lon + 0.01, GROUND)).sub(centerPos).setY(0).normalize();
    youPin.g.position.copy(youPos);
    scene.add(youPin.g);
    COMPS.forEach((c, i) => {
      geo(c.lat, c.lon, GROUND, compPins[i].g.position);
      scene.add(compPins[i].g);
    });
    ready = true;
    t0 = performance.now();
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

/* story */
const T = 22;
let t0 = performance.now();
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const scenes: [number, string, string][] = [
  [0, 'This is Houston on Google', 'Customers call the top 3'],
  [5.5, 'You’re buried at #7', 'Most calls go to someone else'],
  [9, 'Now add Lead Clickz', 'Reviews, ranking and calls start stacking'],
  [15.5, 'You’re #1 in Houston', ''],
];
const cap = $('caption');
let lastCap = -1;
function setCap(i: number) {
  if (i === lastCap) return;
  lastCap = i;
  cap.style.opacity = '0';
  setTimeout(() => {
    cap.innerHTML = `${scenes[i][1]}${scenes[i][2] ? `<small>${scenes[i][2]}</small>` : ''}`;
    cap.style.opacity = '1';
  }, 200);
}
const biz = $<HTMLInputElement>('biz');
const cta = $<HTMLAnchorElement>('cta');
const st = {
  rank: document.querySelector('#sRank b') as HTMLElement,
  rev: document.querySelector('#sRev b') as HTMLElement,
  revs: document.querySelector('#sRev span') as HTMLElement,
  calls: document.querySelector('#sCalls b') as HTMLElement,
};
$('replay').addEventListener('click', () => {
  t0 = performance.now();
  lastCap = -1;
  cta.classList.remove('show');
});

/* drag to turn */
let yawOffset = 0;
let drag: { x: number; y: number } | null = null;
renderer.domElement.addEventListener('pointerdown', (e) => (drag = { x: e.clientX, y: yawOffset }));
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
function orbit(center: THREE.Vector3, radius: number, alt: number, ang: number, out: THREE.Vector3) {
  return out
    .copy(center)
    .addScaledVector(east, Math.sin(ang) * radius)
    .addScaledVector(north, -Math.cos(ang) * radius)
    .setY(center.y + alt);
}

function frame(now: number) {
  requestAnimationFrame(frame);
  const t = (((now - t0) / 1000) % T + T) % T;
  if (ready) {
    // camera: wide orbit over downtown → glide to the client's neighbourhood → orbit their pin
    // camera sits south-west of the action so the downtown skyline stands behind the pin
    const ang = -0.95 + t * 0.022 + yawOffset;
    const glide = ease((t - 5) / 6);
    orbit(centerPos, 4300, 1900, ang, camPos);
    orbit(youPos, 1500, 430, ang + 0.15, tmp);
    camPos.lerp(tmp, glide);
    look.copy(centerPos).lerp(tmp.copy(youPos).lerp(centerPos, 0.12), glide).setY(lerp(150, 330, glide));
    camera.position.copy(camPos);
    camera.lookAt(look);

    const grow = ease((t - 9.2) / 6);
    const yh = lerp(200, 620, grow);
    setPin(youPin, yh);
    youPin.head.scale.setScalar(lerp(1.3, 2, grow));
    youPin.head.rotation.y = now / 900;
    beam.scale.set(1, yh, 1);
    beam.position.y = yh / 2;
    (beam.material as THREE.MeshBasicMaterial).opacity = grow * 0.22 + (grow > 0 ? Math.sin(now / 220) * 0.04 : 0);
    COMPS.forEach((c, i) => {
      setPin(compPins[i], lerp(c.h, c.h * 0.6, grow));
      compPins[i].head.scale.setScalar(1.3);
      (compPins[i].ball.material as THREE.MeshStandardMaterial).emissiveIntensity = t > 2.5 && t < 9 && i < 3 ? 0.9 : 0.35;
    });
    stars.forEach((s) => {
      const k = (t - 9.2 - s.d * 5.5) / 1.2;
      s.m.visible = k > 0 && k < 1;
      if (!s.m.visible) return;
      const r = lerp(900, 0, ease(k));
      s.m.position.set(youPos.x + Math.cos(s.a) * r, youPos.y + lerp(1300, yh + 60, ease(k)), youPos.z + Math.sin(s.a) * r);
      s.m.scale.setScalar(2.2);
      s.m.lookAt(camera.position);
    });
    rings.forEach((m, i) => {
      const k = (t * 1.1 + i * 0.33) % 1;
      (m.material as THREE.MeshBasicMaterial).opacity = t > 11 ? (1 - k) * 0.9 : 0;
      m.scale.setScalar(1 + k * 6);
      m.position.y = 15;
    });

    const rank = Math.round(lerp(7, 1, ease((t - 9.8) / 5.5)));
    const rating = lerp(3.9, 4.9, grow);
    const reviews = Math.round(lerp(12, 148, grow));
    const calls = Math.round(lerp(9, 46, ease((t - 11) / 4.5)));
    st.rank.textContent = `#${rank}`;
    st.rev.textContent = `${rating.toFixed(1)}★`;
    st.revs.textContent = `${reviews} reviews`;
    st.calls.textContent = String(calls);
    $('sRank').classList.toggle('up', grow > 0.05);
    $('sRev').classList.toggle('up', grow > 0.05);
    $('sCalls').classList.toggle('up', t > 11);
    cta.classList.toggle('show', t > 15.8);
    let ci = 0;
    scenes.forEach((s, i) => {
      if (t >= s[0]) ci = i;
    });
    setCap(ci);

    const name = esc(biz.value.trim() || 'Your Shop');
    items.forEach((it, i) => {
      const head = it.pin.head;
      v.set(0, 110, 0);
      head.localToWorld(v);
      v.project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
      it.el.style.opacity = vis ? '' : '0';
      it.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
      if (it.you) it.el.innerHTML = `<span class="rank">#${rank}</span><b>${name}</b> <span class="st">${rating.toFixed(1)}★</span> ${reviews}`;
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
  const text = list.filter((a) => a.type === 'string').map((a) => a.value).join('; ');
  if (text) $('attr').textContent = text;
}, 2000);
