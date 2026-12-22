/**
 * Real drone footage of Houston with Google Maps-style pins tracked onto real rooftops.
 * The visitor's pin lands at #7, Lead Clickz powers it up, and it climbs to #1.
 * Pin positions come from optical-flow tracking of the clip (houston-drone-track.json).
 */
type Track = { fps: number; n: number; pts: ([number, number] | null)[][] };

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const video = $<HTMLVideoElement>('v');
const pinsEl = $('pins');
const cap = $('caption');
const biz = $<HTMLInputElement>('biz');
const cta = $<HTMLAnchorElement>('cta');

// tracked point 0 is the client's building; 1–6 are competitors
const COMPS = [
  { n: 'Precision Pros', r: 4.7 },
  { n: 'Bayou City Masters', r: 4.6 },
  { n: 'Gulf Coast Co.', r: 4.5 },
  { n: 'Montrose Service', r: 4.3 },
  { n: 'Midtown Experts', r: 4.2 },
  { n: 'Heights Repair', r: 4.0 },
];

/* story beats (seconds of the 20.5 s clip) */
const DROP0 = 6.2;
const GAP = 0.28;
const YOU_DROP = DROP0 + COMPS.length * GAP + 0.4;
const POWER = 11.6;
const scenes: [number, string, string][] = [
  [0, 'This is Houston on Google', 'Customers call the top 3'],
  [YOU_DROP + 0.9, 'You’re buried at #7', 'Most calls go to someone else'],
  [POWER - 0.5, 'Now add Lead Clickz', ''],
  [POWER + 1, 'Lead Clickz is working', 'Reviews, calls and sales stack up'],
  [18.2, 'You’re #1 in Houston', ''],
];

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x: number) => {
  x = clamp01(x);
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const marker = (fill: string, inner: string) =>
  `<svg class="mk" viewBox="0 0 26 38" aria-hidden="true"><path d="M13 0C5.8 0 0 5.7 0 12.8 0 22.4 13 38 13 38s13-15.6 13-25.2C26 5.7 20.2 0 13 0z" fill="${fill}"/><path d="M13 .9C6.3.9.9 6.2.9 12.8c0 8.6 11 22.3 12.1 23.6 1.1-1.3 12.1-15 12.1-23.6C25.1 6.2 19.7.9 13 .9z" fill="none" stroke="rgba(0,0,0,.18)"/>${inner}</svg>`;
const DOT = '<circle cx="13" cy="13" r="4.6" fill="#7a1310" opacity=".85"/>';
const BOLT = '<path transform="translate(13 13) scale(.17)" d="M 6.3 -45 L -13.5 5.4 L 0 2.7 L -6.3 45 L 13.5 -6.3 L 0 -3.6 Z" fill="#fff"/>';
const RED = marker('#ea4335', DOT);
const BLUE_PLAIN = marker('#5e97f6', '<circle cx="13" cy="13" r="4.6" fill="#fff"/>');
const BLUE_LC = marker('#027bff', BOLT);

type Pin = { el: HTMLDivElement; mk: HTMLDivElement; tag: HTMLDivElement; you: boolean; i: number; lastMk?: string };
const pins: Pin[] = [];
function makePin(you: boolean, i: number): Pin {
  const el = document.createElement('div');
  el.className = 'pin' + (you ? ' you' : '');
  el.innerHTML = `<div class="shadow"></div>${you ? '<div class="pulse"></div><div class="pulse p2"></div><div class="zap"></div>' : ''}<div class="mkw"></div><div class="tag"></div>`;
  pinsEl.appendChild(el);
  return { el, mk: el.querySelector('.mkw') as HTMLDivElement, tag: el.querySelector('.tag') as HTMLDivElement, you, i };
}
pins.push(makePin(true, 0));
COMPS.forEach((_, i) => pins.push(makePin(false, i + 1)));

/* drop: falls 60 px with a small settle; returns [offsetY px, squash] */
function drop(k: number): [number, number] | null {
  if (k < 0) return null;
  const fall = 0.32;
  if (k < fall) return [-60 * (1 - (k / fall) ** 2), 1];
  const b = k - fall;
  return [-Math.abs(Math.sin(b * 14)) * 7 * Math.exp(-b * 9), 1 - 0.14 * Math.exp(-b * 12)];
}

let lastCap = -1;
function setCap(i: number) {
  if (i === lastCap) return;
  lastCap = i;
  cap.style.opacity = '0';
  setTimeout(() => {
    const [, t, s] = scenes[i];
    cap.innerHTML = `${t}${s ? `<small>${s}</small>` : ''}`;
    cap.style.opacity = '1';
  }, 200);
}
const st = {
  rank: document.querySelector('#sRank b') as HTMLElement,
  rev: document.querySelector('#sRev b') as HTMLElement,
  revs: document.querySelector('#sRev span') as HTMLElement,
  calls: document.querySelector('#sCalls b') as HTMLElement,
  cash: document.querySelector('#sCash b') as HTMLElement,
};

let track: Track | null = null;
fetch('/houston-drone-track.json')
  .then((r) => r.json())
  .then((d: Track) => (track = d));

function restart() {
  biz.blur();
  lastCap = -1;
  video.currentTime = 0;
  void video.play().catch(() => ($('tap').style.display = 'grid'));
}
$('go').addEventListener('click', restart);
$('replay').addEventListener('click', restart);
biz.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') restart();
});
video.addEventListener('click', () => biz.blur());
video.addEventListener('ended', () => {
  // hold the #1 moment for a beat, then loop
  setTimeout(() => {
    if (video.ended) restart();
  }, 2500);
});
$('tap').addEventListener('click', () => {
  $('tap').style.display = 'none';
  void video.play();
});
void video.play().catch(() => ($('tap').style.display = 'grid'));

let zapped = false;
function frame() {
  requestAnimationFrame(frame);
  const t = video.currentTime;
  if (t < POWER - 0.2) zapped = false;

  /* video frame → screen mapping for object-fit: cover */
  const vw = video.videoWidth || 1080;
  const vh = video.videoHeight || 1920;
  const W = innerWidth;
  const H = innerHeight;
  const s = Math.max(W / vw, H / vh);
  const ox = (W - vw * s) / 2;
  const oy = (H - vh * s) / 2;

  const grow = ease((t - POWER - 0.3) / 5.6);
  const powered = t >= POWER;
  const rank = Math.round(lerp(7, 1, ease((t - POWER - 0.6) / 5)));
  const rating = lerp(3.9, 4.9, grow);
  const reviews = Math.round(lerp(12, 148, grow));
  const calls = Math.round(lerp(9, 46, ease((t - POWER - 1.2) / 4.8)));
  const cash = lerp(4.8, 27.6, ease((t - POWER - 1.6) / 4.8));

  const name = esc(biz.value.trim() || 'Your Shop');
  const fi = track ? Math.min(track.n - 1, Math.max(0, Math.round(t * track.fps))) : -1;
  pins.forEach((p) => {
    const pt = track && fi >= 0 ? track.pts[fi][p.i] : null;
    const d = drop(t - (p.you ? YOU_DROP : DROP0 + (p.i - 1) * GAP));
    if (!pt || !d) {
      p.el.style.opacity = '0';
      return;
    }
    const x = ox + pt[0] * vw * s;
    const y = oy + pt[1] * vh * s;
    const scale = p.you ? lerp(1, 1.25, grow) : 1;
    const w = p.you ? 34 : 26;
    const h = p.you ? 50 : 38;
    p.el.style.opacity = '1';
    p.el.style.transform = `translate(${x - w / 2}px,${y - h + d[0]}px)`;
    const mkHtml = p.you ? (powered ? BLUE_LC : BLUE_PLAIN) : RED;
    if (p.lastMk !== mkHtml) {
      p.mk.innerHTML = mkHtml;
      p.lastMk = mkHtml;
    }
    const svg = p.mk.firstElementChild as SVGElement | null;
    if (svg) svg.style.transform = `scale(${scale},${scale * d[1]})`;
    if (p.you) {
      p.el.classList.toggle('lc', powered);
      if (powered && !zapped) {
        zapped = true;
        const z = p.el.querySelector('.zap') as HTMLElement;
        z.classList.remove('on');
        void z.offsetWidth;
        z.classList.add('on');
      }
      p.tag.innerHTML = `<span class="r">#${rank}</span><b>${name}</b> <span class="st">${rating.toFixed(1)}★</span> (${reviews})<div class="pw">⚡ Powered by Lead Clickz</div>`;
      p.tag.style.opacity = t > YOU_DROP + 0.5 ? '1' : '0';
    } else {
      const c = COMPS[p.i - 1];
      const r = p.i + (rank <= p.i ? 1 : 0);
      p.tag.innerHTML = `<span class="r">#${r}</span>${c.n} <span class="st">${c.r}★</span>`;
      // only the top 3 carry a tag, and they step back once Lead Clickz takes over
      p.tag.style.opacity = p.i <= 3 && t > DROP0 + (p.i - 1) * GAP + 0.5 && t < POWER + 0.8 ? '1' : '0';
      p.el.classList.toggle('dim', grow > 0.5);
    }
    // keep each tag fully on screen
    const tw = p.tag.offsetWidth;
    const left = x - tw / 2;
    const shift = left < 8 ? 8 - left : left + tw > W - 8 ? W - 8 - (left + tw) : 0;
    p.tag.style.transform = `translateX(calc(-50% + ${shift}px))`;
  });

  st.rank.textContent = `#${rank}`;
  st.rev.textContent = `${rating.toFixed(1)}★`;
  st.revs.textContent = `${reviews} reviews`;
  st.calls.textContent = String(calls);
  st.cash.textContent = `$${cash.toFixed(1)}k`;
  $('sRank').classList.toggle('up', grow > 0.03);
  $('sRev').classList.toggle('up', grow > 0.03);
  $('sCalls').classList.toggle('up', t > POWER + 1.2);
  $('sCash').classList.toggle('up', t > POWER + 1.6);
  cta.classList.toggle('show', t > 18.4);
  let ci = 0;
  scenes.forEach((sc, i) => {
    if (t >= sc[0]) ci = i;
  });
  setCap(ci);
}
requestAnimationFrame(frame);
