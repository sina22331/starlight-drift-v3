// contracts.js — the expedition contract board at Ember Anchorage.
// Four standing contracts, each a focused reason to fly somewhere:
// chart a ring, recover relics, follow the wake anomalies, haul
// stardust. Completing one pays credits and deals a fresh contract
// in its place, so the board never runs dry.
import { anomalyProgress, chartProgress } from './world.js';

const CONTRACT_DEFS = [
  {
    id: 'near-ring',
    title: 'Chart the Near Ring',
    desc: 'Scan all 3 Near Ring sites.',
    reward: 40,
    progress(state) {
      const near = state.world.sites.filter((s) => !s.deep && !s.anomaly && s.ring === 0);
      return { done: near.filter((s) => s.discovered).length, total: near.length };
    },
  },
  {
    id: 'relics',
    title: 'Relic Recovery',
    desc: 'Recover 2 relics from the Wake.',
    reward: 60,
    progress(state) {
      return { done: Math.min(2, state.resources.relics), total: 2 };
    },
  },
  {
    id: 'wake',
    title: 'Follow the Wake',
    desc: 'Scan all 3 wake anomalies.',
    reward: 80,
    progress(state) {
      const a = anomalyProgress(state.world);
      return { done: a.found, total: a.total };
    },
  },
  {
    id: 'dust',
    title: 'Stardust Haul',
    desc: 'Gather 20 stardust from comet tails.',
    reward: 50,
    progress(state) {
      return { done: Math.min(20, state.resources.dust), total: 20 };
    },
  },
  {
    id: 'full-chart',
    title: 'Chart the Whole Wake',
    desc: 'Scan every site in the Ember Wake.',
    reward: 120,
    progress(state) {
      const c = chartProgress(state.world);
      return { done: c.found, total: c.total };
    },
  },
  {
    id: 'ore-run',
    title: 'Ore Run',
    desc: 'Hold 30 ore in the cutter at once.',
    reward: 45,
    progress(state) {
      return { done: Math.min(30, state.resources.ore), total: 30 };
    },
  },
];

export function buildContracts() {
  const first = CONTRACT_DEFS.slice(0, 4);
  return {
    list: first.map((d) => ({ def: d, progress: 0, paid: false })),
    // The deck, dealt once: a contract that has been paid never comes
    // back, so the board can never pay the same job twice.
    used: new Set(first.map((d) => d.id)),
  };
}

// Check every open contract; pay out the finished ones and deal a
// replacement from the deck. Returns the contracts that just paid.
// When the deck is empty, the finished contract stays on the board
// marked done, so the board never empties and never pays twice.
export function checkContracts(state) {
  const paid = [];
  for (const entry of state.contracts.list) {
    if (entry.paid) continue;
    const p = entry.def.progress(state);
    entry.progress = p.done;
    if (p.done >= p.total) {
      entry.paid = true;
      state.resources.credits += entry.def.reward;
      paid.push(entry.def);
      const next = CONTRACT_DEFS.find((d) => !state.contracts.used.has(d.id));
      if (next) {
        state.contracts.used.add(next.id);
        entry.def = next;
        entry.progress = 0;
        entry.paid = false;
      }
    }
  }
  return paid;
}
