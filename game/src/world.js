// world.js — the Ember Wake: the star Kestrel, its ten charted worlds,
// the comet belt, the three wake anomalies, the nebulae and starfield,
// and the deep-space signal chain that opens once the chart is complete.
// Sites are hand-placed, so the map reads the same every flight; only
// the deep signals are dealt from a seeded deck.
import { mulberry32, pick, range } from './rng.js';

export const WORLD_WIDTH = 5600;
export const WORLD_HEIGHT = 4000;

// Kestrel, the bloated orange giant the Wake orbits. Flying close lets
// the cutter scoop fuel from its corona — but the heat builds fast.
export const STAR = { x: -1500, y: -1200, radius: 190, scoopRadius: 330, heatRadius: 520 };
export const STATION = { x: 0, y: 0 };

export const RINGS = [
  { name: 'Near Ring', radius: 720 },
  { name: 'Mid Ring', radius: 1450 },
  { name: 'Far Ring', radius: 2250 },
];

// kind drives how render paints the world: ember, glass, reef, ruin,
// frost, derelict, beacon, heart, giant, anomaly.
const SITE_DEFS = [
  // Near Ring
  { id: 'ashfall', name: 'Ashfall', kind: 'ember', ring: 0, angle: -0.4, radius: 66, color: '#ff6b35', accent: '#ffb347', ore: 12, data: 6, credits: 6, blurb: 'Ash rains sideways here; the lava beds are thick with copper ore.' },
  { id: 'mirrorsea', name: 'Mirrorsea', kind: 'glass', ring: 0, angle: 1.8, radius: 60, color: '#2dd4ff', accent: '#c8f7ff', ore: 0, data: 10, credits: 8, blurb: 'A sea so still it mirrors the stars — every ripple is a record.' },
  { id: 'rookery-reef', name: 'Rookery Reef', kind: 'reef', ring: 0, angle: 3.5, radius: 54, color: '#c98f4e', accent: '#ffd28a', ore: 9, data: 4, credits: 4, mineable: true, blurb: 'A drifting rookery of broken hulls and raw ore, open for mining.' },
  // Mid Ring
  { id: 'hollow-spire', name: 'Hollow Spire', kind: 'ruin', ring: 1, angle: 0.5, radius: 62, color: '#a78bfa', accent: '#e6dcff', ore: 0, data: 9, credits: 10, relic: 1, blurb: 'A hollow tower that hums one low note. Something old sang here.' },
  { id: 'frostbloom', name: 'Frostbloom', kind: 'frost', ring: 1, angle: 2.3, radius: 64, color: '#d9ecff', accent: '#ffffff', ore: 0, data: 12, credits: 10, blurb: 'Frost flowers bloom under a pale sun; every petal holds a record.' },
  { id: 'mute-relay', name: 'The Mute Relay', kind: 'derelict', ring: 1, angle: 4.3, radius: 50, color: '#f5b942', accent: '#ffe9a8', ore: 4, data: 8, credits: 14, relic: 1, blurb: 'A derelict relay, its beacon still blinking its last message.' },
  // Far Ring
  { id: 'bright-solace', name: 'Bright Solace', kind: 'beacon', ring: 2, angle: 1.0, radius: 72, color: '#ffd76a', accent: '#fff3c4', ore: 0, data: 16, credits: 20, blurb: 'The brightest haven in the Wake, lit for ships that never came home.' },
  { id: 'emberheart', name: 'Emberheart', kind: 'heart', ring: 2, angle: 2.8, radius: 68, color: '#8b5cf6', accent: '#d8b4fe', ore: 0, data: 14, credits: 12, relic: 1, blurb: 'A dark world with a warm heart; its core glows through the cracks.' },
  { id: 'vermilion', name: 'Vermilion', kind: 'giant', ring: 2, angle: 4.9, radius: 96, color: '#fb7185', accent: '#fecdd3', ore: 10, data: 10, credits: 10, blurb: 'A banded giant in rose and rust, shepherding a thin bright ring.' },
];

// The three wake anomalies. Each one scanned reveals the next link of
// the deep-space chain, so discovery itself becomes the route.
const ANOMALY_DEFS = [
  { id: 'wisp', name: 'The Wisp', angle: 0.9, radius: 1500, color: '#f472b6', accent: '#fbcfe8', data: 18, credits: 16, blurb: 'A pink wisp that folds light the wrong way round.' },
  { id: 'echo', name: 'The Echo', angle: 2.7, radius: 1900, color: '#60a5fa', accent: '#bfdbfe', data: 22, credits: 20, blurb: 'An echo of a signal that has not been sent yet.' },
  { id: 'veil', name: 'The Veil', angle: 4.6, radius: 2450, color: '#34d399', accent: '#a7f3d0', data: 26, credits: 24, blurb: 'A green veil, thin as breath, humming in three voices.' },
];

// Deep-signal names, dealt in order so the endless map keeps feeling
// named rather than numbered.
const DEEP_NAMES = [
  'Quiet Anchorage', 'Wreck of the Meridian', 'The Pale Signal', 'Choir of Dust',
  'Lantern Nine', 'The Cold Garden', 'Hollow Star', 'Drift Chapel',
  'The Long Silence', 'Ember Shrine', 'Glasshouse Reef', 'The Last Beacon',
];
const DEEP_KINDS = ['planet', 'ruin', 'reef', 'giant'];

export function buildWorld() {
  const sites = SITE_DEFS.map((def) => {
    const ring = RINGS[def.ring];
    return {
      ...def,
      x: Math.cos(def.angle) * ring.radius,
      y: Math.sin(def.angle) * ring.radius,
      discovered: false,
      mined: 0,
      deep: false,
      anomaly: false,
      expiresSol: null,
    };
  });
  for (const def of ANOMALY_DEFS) {
    sites.push({
      ...def,
      kind: 'anomaly',
      ring: 3,
      x: Math.cos(def.angle) * def.radius,
      y: Math.sin(def.angle) * def.radius,
      radius: 40,
      ore: 0,
      relic: 0,
      discovered: false,
      mined: 0,
      deep: false,
      anomaly: true,
      expiresSol: null,
      blurb: def.blurb,
    });
  }

  // Five saturated nebula clouds that tint whole regions of the map.
  const nebulae = [
    { x: -1700, y: -1300, r: 1500, color: '255, 110, 60' },
    { x: 1600, y: 1200, r: 1700, color: '150, 70, 220' },
    { x: 500, y: -1500, r: 1300, color: '230, 90, 140' },
    { x: -400, y: 1600, r: 1400, color: '40, 180, 190' },
    { x: 1900, y: -600, r: 1200, color: '240, 170, 60' },
  ];

  // Three parallax star layers, denser near the middle of the map.
  const rng = mulberry32(20261206);
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = 300 - layer * 80;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: range(rng, -WORLD_WIDTH / 2, WORLD_WIDTH / 2),
        y: range(rng, -WORLD_HEIGHT / 2, WORLD_HEIGHT / 2),
        layer,
        size: range(rng, 0.6, 1.5 + (2 - layer) * 0.5),
        twinkle: range(rng, 0, Math.PI * 2),
        warm: rng() < 0.3,
        bright: rng() < 0.06,
      });
    }
  }

  // The comet belt: five comets on slow straight crossings of the map.
  // Flying through a tail gathers stardust.
  const comets = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.35;
    const head = rng();
    comets.push({
      x: Math.cos(angle) * 900 - 600 + head * 1200,
      y: Math.sin(angle) * 900 - 400 + head * 900,
      vx: range(rng, 14, 26) * (rng() < 0.5 ? 1 : -1),
      vy: range(rng, 8, 18) * (rng() < 0.5 ? 1 : -1),
      hue: pick(rng, ['#a5f3fc', '#fde68a', '#fbcfe8', '#c4b5fd', '#a7f3d0']),
      size: range(rng, 7, 12),
    });
  }

  return {
    sites,
    nebulae,
    stars,
    comets,
    rings: RINGS,
    deep: false,
    deepSignals: [],
    deepIndex: 0,
    chainStep: 0,
    station: { ...STATION, radius: 56 },
    star: { ...STAR },
  };
}

export function chartProgress(world) {
  const charted = world.sites.filter((s) => !s.deep);
  const found = charted.filter((s) => s.discovered).length;
  return { found, total: charted.length, done: found === charted.length };
}

export function anomalyProgress(world) {
  const list = world.sites.filter((s) => s.anomaly);
  return { found: list.filter((s) => s.discovered).length, total: list.length };
}

// Spawn one deep-space signal far from the station. It fades after six
// SOL, so the pilot must choose: chase it now, or let it go.
export function spawnDeepSignal(world, nowSol) {
  const rng = mulberry32(12000 + world.deepIndex * 7919);
  const name = DEEP_NAMES[world.deepIndex % DEEP_NAMES.length];
  const angle = rng() * Math.PI * 2;
  const dist = range(rng, 2700, 3500);
  const kind = pick(rng, DEEP_KINDS);
  const palette = pick(rng, [
    ['#f472b6', '#fbcfe8'], ['#60a5fa', '#bfdbfe'], ['#fbbf24', '#fde68a'],
    ['#34d399', '#a7f3d0'], ['#c084fc', '#e9d5ff'], ['#fb7185', '#fecdd3'],
  ]);
  const signal = {
    id: `deep-${world.deepIndex}`,
    name,
    kind,
    ring: 4,
    angle,
    radius: range(rng, 48, 74),
    color: palette[0],
    accent: palette[1],
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    discovered: false,
    mined: 0,
    deep: true,
    anomaly: false,
    expiresSol: nowSol + 6,
    ore: kind === 'reef' ? 10 : 4,
    data: 22,
    credits: 26,
    relic: kind === 'ruin' ? 1 : 0,
    mineable: kind === 'reef',
    blurb: `A deep signal, ${name.toLowerCase()}, answering from beyond the chart.`,
  };
  world.deepIndex++;
  world.deepSignals.push(signal);
  world.sites.push(signal);
  return signal;
}

// The finale of the chain: after three deep signals, the Ember Choir
// itself answers — one bright site, worth a fortune in data.
export function spawnEmberChoir(world, nowSol) {
  const signal = {
    id: 'ember-choir',
    name: 'The Ember Choir',
    kind: 'beacon',
    ring: 4,
    angle: 0.8,
    radius: 110,
    color: '#fbbf24',
    accent: '#fef3c7',
    x: 2900,
    y: -1900,
    discovered: false,
    mined: 0,
    deep: true,
    anomaly: false,
    expiresSol: nowSol + 9,
    ore: 0,
    data: 60,
    credits: 80,
    relic: 2,
    mineable: false,
    blurb: 'The Ember Choir — every signal in the Wake, singing at once.',
  };
  world.deepSignals.push(signal);
  world.sites.push(signal);
  return signal;
}

// Remove signals whose SOL has passed; returns the ones that faded.
export function pruneDeepSignals(world, nowSol) {
  const faded = [];
  world.sites = world.sites.filter((site) => {
    if (site.deep && !site.discovered && site.expiresSol !== null && nowSol >= site.expiresSol) {
      faded.push(site);
      return false;
    }
    return true;
  });
  world.deepSignals = world.deepSignals.filter((s) => world.sites.includes(s));
  return faded;
}
