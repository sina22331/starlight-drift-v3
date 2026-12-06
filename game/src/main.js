// main.js — Starlight Drift III: bootstrap, game state and the loop.
// The cutter Cinderwing surveys the Ember Wake around the star Kestrel:
// scan worlds, mine reefs, catch stardust in comet tails, scoop fuel
// from the corona, take contracts, buy upgrades, and follow the wake
// anomalies out into deep space. One SOL is 90 seconds of flight.
import { buildWorld, chartProgress, spawnDeepSignal, spawnEmberChoir, pruneDeepSignals } from './world.js';
import { createShip, updateShip, catchStardust, startRescue, tankCapacity, TOW_FEE, TOW_FUEL } from './ship.js';
import { startScan, updateScan, applyScanResult, anomalyChainStep } from './scan.js';
import { buildContracts, checkContracts } from './contracts.js';
import { createAudio, startAudio, toggleMusic, wireAudioMethods, dustShimmer, dockThunk } from './audio.js';
import { render, createCamera } from './render.js';
import { createUI, renderChart, renderResources, renderLog, renderContracts, refreshDock, refuelPrice } from './ui.js';
import { createInput, bindInput } from './input.js';
import { applyShotScene } from './shots.js';

const SOL_SECONDS = 90;
const DEEP_SIGNALS_AT_OPEN = 2;

export function createState() {
  const world = buildWorld();
  const audio = wireAudioMethods(createAudio());
  return {
    mode: 'title',
    world,
    ship: createShip(),
    camera: createCamera(),
    input: createInput(),
    audio,
    ui: null,
    resources: { ore: 0, dust: 0, relics: 0, data: 0, credits: 30 },
    upgrades: { engine: 0, tank: 0, scanner: 0, scoop: 0 },
    contracts: buildContracts(),
    log: [],
    scan: null,
    beacon: null,
    docked: false,
    elapsed: 0,
    sol: 1,
    flashes: [],
    shot: null,
    shotAutoThrust: null,
    deepOpened: false,
    choirSpawned: false,
    lastPruneSol: 1,
  };
}

function addLog(state, text) {
  state.log.unshift({ sol: state.sol, text });
  if (state.log.length > 40) state.log.length = 40;
  renderLog(state.ui, state);
}

function flash(state, x, y) {
  state.flashes.push({ x, y, t0: performance.now() / 1000 });
  if (state.flashes.length > 8) state.flashes.shift();
}

export function startGame(state) {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  state.ui = createUI();
  bindInput(state.input, state, canvas);
  wireButtons(state);
  resizeCanvas(state, canvas);

  window.addEventListener('resize', () => resizeCanvas(state, canvas));

  // Test and screenshot hook: the driver stages scenes and reads state.
  window.__drift = { state, enterDeepSpace: () => enterDeepSpace(state) };

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShotScene(state, shot);
  } else {
    state.mode = 'title';
    addLog(state, 'Cinderwing ready at Ember Anchorage. The Wake is open.');
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state.mode === 'playing') update(state, dt);
    render(state, ctx, canvas.width, canvas.height, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function resizeCanvas(state, canvas) {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function wireButtons(state) {
  const ui = state.ui;
  ui.beginButton.addEventListener('click', () => {
    ui.hideTitle();
    state.mode = 'playing';
    startAudio(state.audio);
    addLog(state, 'Cinderwing away from Ember Anchorage. The Wake is open.');
    ui.showBanner('THE EMBER WAKE', 'Scan the nine worlds — then follow the anomalies out.', 5200);
  });
  ui.musicBtn.addEventListener('click', () => {
    state.toggleMusic();
    renderResources(ui, state);
  });
  ui.dockClose.addEventListener('click', () => undock(state));
  ui.refuelBtn.addEventListener('click', () => {
    const price = refuelPrice(state);
    if (price <= 0 || state.resources.credits < price) return;
    state.resources.credits -= price;
    state.ship.fuel = tankCapacity(state.upgrades.tank);
    dockThunk(state.audio);
    addLog(state, `Refuelled at Ember Anchorage — ${price} CR.`);
    refreshDock(ui, state);
    renderResources(ui, state);
  });
  ui.sellBtn.addEventListener('click', () => {
    const gain = state.resources.ore * 2;
    if (gain <= 0) return;
    state.resources.credits += gain;
    addLog(state, `Sold ${state.resources.ore} ore at Ember Anchorage — +${gain} CR.`);
    state.resources.ore = 0;
    refreshDock(ui, state);
    renderResources(ui, state);
  });
  ui.dustSellBtn.addEventListener('click', () => {
    const gain = state.resources.dust * 5;
    if (gain <= 0) return;
    state.resources.credits += gain;
    addLog(state, `Sold ${state.resources.dust} stardust — +${gain} CR.`);
    state.resources.dust = 0;
    refreshDock(ui, state);
    renderResources(ui, state);
  });
  const buy = (key) => {
    const costs = { engine: [40, 80, 120], tank: [35, 70, 105], scanner: [30, 60, 90], scoop: [50, 100] };
    const level = state.upgrades[key];
    const price = costs[key][level];
    if (price === undefined || state.resources.credits < price) return;
    state.resources.credits -= price;
    state.upgrades[key] += 1;
    if (key === 'tank') state.ship.fuel = tankCapacity(state.upgrades.tank);
    addLog(state, `Upgrade fitted: ${key} → level ${state.upgrades[key]}.`);
    refreshDock(ui, state);
    renderResources(ui, state);
  };
  ui.upEngine.addEventListener('click', () => buy('engine'));
  ui.upTank.addEventListener('click', () => buy('tank'));
  ui.upScanner.addEventListener('click', () => buy('scanner'));
  ui.upScoop.addEventListener('click', () => buy('scoop'));
  ui.deepBtn.addEventListener('click', () => enterDeepSpace(state));
  ui.dockHint.addEventListener('click', () => state.tryDock());
}

function update(state, dt) {
  state.elapsed += dt;
  state.sol = 1 + state.elapsed / SOL_SECONDS;

  // Deep signals fade with the SOL clock.
  if (Math.floor(state.sol) !== Math.floor(state.lastPruneSol)) {
    state.lastPruneSol = state.sol;
    for (const faded of pruneDeepSignals(state.world, state.sol)) {
      addLog(state, `${faded.name} faded back into the dark.`);
    }
  }

  // The staged screenshot scenes can hold the throttle open.
  if (state.shotAutoThrust !== null && state.ship.fuel > 0) {
    state.ship.angle = state.shotAutoThrust;
    state.input.thrust = true;
  }

  updateShip(state.ship, state.input, dt, state.upgrades, state.world);

  // Comet tails: stardust gathers while the cutter crosses one.
  const caught = catchStardust(state.ship, state.world, dt);
  if (caught > 0) {
    state.resources.dust += caught;
    dustShimmer(state.audio);
    flash(state, state.ship.x, state.ship.y);
  }

  // Comets drift on, wrapping around the charted map.
  for (const comet of state.world.comets) {
    comet.x += comet.vx * dt;
    comet.y += comet.vy * dt;
    if (comet.x < -2900) comet.x = 2900;
    if (comet.x > 2900) comet.x = -2900;
    if (comet.y < -2100) comet.y = 2100;
    if (comet.y > 2100) comet.y = -2100;
  }

  // The scan channel.
  const done = updateScan(state, dt);
  if (done) finishScan(state, done);

  // Fuel empty, far from home: the tug comes, gently.
  if (state.ship.fuel <= 0 && !state.ship.rescuing && !state.docked) {
    const d = Math.hypot(state.ship.x, state.ship.y);
    if (d > state.world.station.radius + 60) {
      startRescue(state.ship);
      state.resources.credits = Math.max(0, state.resources.credits - TOW_FEE);
      state.ship.fuel = TOW_FUEL;
      addLog(state, `Out of fuel — the tug towed you home (−${TOW_FEE} CR).`);
      state.ui.showBanner('TOWED HOME', 'The tug brought Cinderwing back to Ember Anchorage. No harm done.', 4200);
    }
  }

  // Venting shove: the corona threw us clear.
  if (state.ship.venting) {
    addLog(state, 'Heat vented — Kestrel threw Cinderwing clear of the corona.');
  }

  // Contracts pay out as they complete. (Staged screenshot scenes
  // skip the banner: it would cover the middle of the frame.)
  for (const def of checkContracts(state)) {
    addLog(state, `Contract complete: ${def.title} — +${def.reward} CR.`);
    if (!state.shot) state.ui.showBanner('CONTRACT COMPLETE', `${def.title} — +${def.reward} CR`, 3600);
  }

  // Camera follows the cutter, zoomed out a little when far from home.
  // The render centres on the camera, so the camera IS the ship's spot.
  const cam = state.camera;
  const distHome = Math.hypot(state.ship.x, state.ship.y);
  if (!state.shot) {
    const targetZoom = distHome > 2600 ? 0.34 : distHome > 1700 ? 0.44 : 0.55;
    cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 1.2);
  }
  const tx = state.ship.x;
  const ty = state.ship.y;
  cam.x += (tx - cam.x) * Math.min(1, dt * 3.2);
  cam.y += (ty - cam.y) * Math.min(1, dt * 3.2);

  // Dock hint and deep-space button.
  const nearStation = Math.hypot(state.ship.x, state.ship.y) < state.world.station.radius + 120;
  state.ui.dockHint.classList.toggle('hidden', !nearStation || state.docked);
  const chart = chartProgress(state.world);
  state.ui.deepBtn.classList.toggle('hidden', !chart.done || state.world.deep || state.docked);

  renderChart(state.ui, state);
  renderResources(state.ui, state);
  renderContracts(state.ui, state);
  renderLog(state.ui, state);
}

function finishScan(state, site) {
  const result = applyScanResult(state, site);
  flash(state, site.x, site.y);
  if (result.first) {
    addLog(state, `✦ ${site.name} — ${site.blurb}`);
    addLog(state, `  Survey haul: +${result.ore} ore, +${result.data} data, +${result.credits} CR${result.relic ? `, +${result.relic} relic` : ''}`);
    state.ui.showBanner(`${site.name.toUpperCase()} DISCOVERED`, site.blurb);
    const chain = anomalyChainStep(state, site);
    if (chain) {
      addLog(state, chain);
      // Each anomaly lights the next deep signal.
      if (state.world.deep) spawnDeepSignal(state.world, state.sol);
    }
    const chart = chartProgress(state.world);
    if (chart.done && !state.world.deep) {
      state.ui.showBanner('CHART COMPLETE', 'All twelve sites of the Ember Wake — deep space is open. Press ENTER.', 6000);
      addLog(state, 'Chart complete — all twelve sites of the Ember Wake.');
    }
  } else if (result.mined) {
    addLog(state, `Mined +${result.ore} ore from ${site.name} (load ${site.mined} of 3).`);
    state.ui.showBanner('ORE MINED', `+${result.ore} ore from ${site.name}`);
  }
  // A discovered deep signal advances the chain toward the Ember Choir.
  if (site.deep && site.discovered) onDeepSignalDiscovered(state, site);
  renderChart(state.ui, state);
  renderResources(state.ui, state);
}

function enterDeepSpace(state) {
  if (state.world.deep) return;
  const chart = chartProgress(state.world);
  if (!chart.done) return;
  state.world.deep = true;
  state.deepOpened = true;
  spawnDeepSignal(state.world, state.sol);
  spawnDeepSignal(state.world, state.sol);
  addLog(state, 'Deep space opens — two signals answer from beyond the chart.');
  state.ui.showBanner('DEEP SPACE', 'Signals keep answering, further and further out.', 5200);
  renderChart(state.ui, state);
}

function undock(state) {
  state.docked = false;
  state.ui.hideDock();
  addLog(state, 'Undocked from Ember Anchorage. The Wake is open.');
}

// Deep-space chain: a discovered signal reveals the next one, and the
// third opens the Ember Choir finale.
export function onDeepSignalDiscovered(state, site) {
  state.world.chainStep += 1;
  if (state.world.chainStep >= 3 && !state.choirSpawned) {
    state.choirSpawned = true;
    const choir = spawnEmberChoir(state.world, state.sol);
    state.beacon = choir.id;
    addLog(state, 'The Ember Choir answers — a fortune in data, far out in the dark.');
  } else if (state.world.chainStep < 3) {
    const next = spawnDeepSignal(state.world, state.sol);
    state.beacon = next.id;
    addLog(state, `The Wake answers — a new signal: ${next.name}.`);
  }
}

// ---- actions called from input and buttons ----

export function makeActions(state) {
  return {
    tryScan() {
      if (state.mode !== 'playing' || state.docked) return;
      const site = startScan(state);
      if (site) addLog(state, `Scanning ${site.name}…`);
    },
    tryDock() {
      if (state.mode !== 'playing') return;
      const d = Math.hypot(state.ship.x, state.ship.y);
      if (d < state.world.station.radius + 120) {
        state.docked = true;
        state.ship.vx = 0;
        state.ship.vy = 0;
        state.ship.fuel = Math.min(state.ship.fuel, tankCapacity(state.upgrades.tank));
        state.ui.showDock();
        refreshDock(state.ui, state);
        dockThunk(state.audio);
        addLog(state, 'Docked at Ember Anchorage. The crew waves you in.');
      }
    },
    toggleMusic() {
      toggleMusic(state.audio);
    },
    tryDeepSpace() {
      enterDeepSpace(state);
    },
    setBeacon(id) {
      state.beacon = id;
      const site = state.world.sites.find((s) => s.id === id);
      if (site) addLog(state, `Beacon set: ${site.name}.`);
    },
    pickSiteAt(clientX, clientY) {
      const cam = state.camera;
      const wx = cam.x + (clientX - window.innerWidth / 2) / cam.zoom;
      const wy = cam.y + (clientY - window.innerHeight / 2) / cam.zoom;
      let best = null;
      let bestD = Infinity;
      for (const site of state.world.sites) {
        const d = Math.hypot(site.x - wx, site.y - wy);
        if (d < site.radius + 30 && d < bestD) {
          best = site;
          bestD = d;
        }
      }
      return best;
    },
  };
}

const state = createState();
Object.assign(state, makeActions(state));

startGame(state);
