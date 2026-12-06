// scan.js — scanning, discoveries, reef mining and the wake-anomaly
// chain. A scan is a short channel with visible pulse rings; when it
// lands, the log records the haul and a banner names the find.
// Scanning a reef a second time mines ore out of it.
import { distance } from './rng.js';

export const SCAN_DURATION = 1.4;

export function scannerRange(level) {
  return 150 + level * 55;
}

// The nearest unscanned-or-mineable site inside scanner range.
export function nearestScannable(state) {
  const range = scannerRange(state.upgrades.scanner);
  let best = null;
  let bestD = Infinity;
  for (const site of state.world.sites) {
    if (site.discovered && !site.mineable) continue;
    if (site.discovered && site.mineable && site.mined >= 3) continue;
    const d = distance(state.ship.x, state.ship.y, site.x, site.y) - site.radius;
    if (d < range && d < bestD) {
      best = site;
      bestD = d;
    }
  }
  return best;
}

export function startScan(state) {
  if (state.scan || state.docked || state.ship.rescuing) return null;
  const site = nearestScannable(state);
  if (!site) return null;
  state.scan = { site, t: 0, duration: SCAN_DURATION, paused: false };
  state.audio.scanBlip();
  return site;
}

// Advance the scan channel; returns the site when it completes.
export function updateScan(state, dt) {
  if (!state.scan || state.scan.paused) return null;
  const scan = state.scan;
  scan.t += dt;
  if (scan.t < scan.duration) return null;
  state.scan = null;
  return scan.site;
}

// The haul for a completed scan. Mining a reef pays ore each time
// (up to three loads); a first discovery pays its full survey haul.
export function applyScanResult(state, site) {
  const res = state.resources;
  if (!site.discovered) {
    site.discovered = true;
    res.ore += site.ore;
    res.data += site.data;
    res.relics += site.relic || 0;
    res.credits += site.credits;
    state.audio.discoveryChime();
    return { first: true, ore: site.ore, data: site.data, credits: site.credits, relic: site.relic || 0 };
  }
  if (site.mineable && site.mined < 3) {
    site.mined += 1;
    const ore = 4;
    res.ore += ore;
    state.audio.mineClink();
    return { first: false, mined: true, ore, data: 0, credits: 0, relic: 0 };
  }
  return { first: false, mined: false, ore: 0, data: 0, credits: 0, relic: 0 };
}

// An anomaly scan advances the chain: each one lights the beacon to
// the next deep signal, and the third opens the Ember Choir.
export function anomalyChainStep(state, site) {
  if (!site.anomaly) return null;
  const found = state.world.sites.filter((s) => s.anomaly && s.discovered).length;
  if (found === 1) return 'The Wisp folds open — a signal answers from the dark.';
  if (found === 2) return 'The Echo doubles back — one more link in the Wake.';
  if (found >= 3) return 'The Veil lifts. The Ember Choir is singing.';
  return null;
}
