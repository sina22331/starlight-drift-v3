// ui.js — the HUD: the star chart and its site list, the ship's hold
// with fuel and heat, the discovery log, the contract board, the
// discovery banner, the dock panel at Ember Anchorage, and the title
// overlay. All DOM, so the numbers stay crisp at any zoom.
import { chartProgress } from './world.js';
import { tankCapacity } from './ship.js';

export function createUI() {
  const $ = (id) => document.getElementById(id);
  return {
    chartFill: $('chartFill'),
    chartText: $('chartText'),
    chartList: $('chartList'),
    solClock: $('solClock'),
    fuelFill: $('fuelFill'),
    fuelText: $('fuelText'),
    heatFill: $('heatFill'),
    heatText: $('heatText'),
    resOre: $('resOre'),
    resDust: $('resDust'),
    resRelic: $('resRelic'),
    resData: $('resData'),
    resCredits: $('resCredits'),
    musicBtn: $('musicBtn'),
    logList: $('logList'),
    contractList: $('contractList'),
    banner: $('banner'),
    bannerTitle: $('bannerTitle'),
    bannerSub: $('bannerSub'),
    deepBtn: $('deepBtn'),
    dockHint: $('dockHint'),
    dockPanel: $('dockPanel'),
    dockClose: $('dockClose'),
    refuelBtn: $('refuelBtn'),
    refuelCost: $('refuelCost'),
    sellBtn: $('sellBtn'),
    sellInfo: $('sellInfo'),
    dustSellBtn: $('dustSellBtn'),
    dustSellInfo: $('dustSellInfo'),
    upEngine: $('upEngine'),
    upTank: $('upTank'),
    upScanner: $('upScanner'),
    upScoop: $('upScoop'),
    titleOverlay: $('titleOverlay'),
    beginButton: $('beginButton'),
    hideTitle() { this.titleOverlay.classList.add('hidden'); },
    showBanner(title, sub, ms) {
      this.bannerTitle.textContent = title;
      this.bannerSub.textContent = sub;
      this.banner.classList.remove('hidden');
      this.banner.classList.remove('banner-pop');
      void this.banner.offsetWidth;
      this.banner.classList.add('banner-pop');
      window.clearTimeout(this._bannerTimer);
      this._bannerTimer = window.setTimeout(() => this.banner.classList.add('hidden'), ms || 4200);
    },
    showDock() { this.dockPanel.classList.remove('hidden'); },
    hideDock() { this.dockPanel.classList.add('hidden'); },
  };
}

export function renderChart(ui, state) {
  const c = chartProgress(state.world);
  ui.chartFill.style.width = `${(c.found / c.total) * 100}%`;
  ui.chartText.textContent = `CHART ${c.found} / ${c.total}${state.world.deep ? ' · DEEP SPACE OPEN' : ''}`;
  ui.solClock.textContent = `SOL ${state.sol.toFixed(1)}${state.world.deep ? ' · DEEP' : ''}`;
  // Rebuild the rows only when the roster changes (a discovery, a
  // beacon, a new signal); distances update in place every frame, so
  // a click on a row never lands on a detached element.
  const signature = state.world.sites.map((s) => `${s.id}:${s.discovered ? 1 : 0}`).join('|')
    + `#${state.beacon}#${state.world.sites.length}`;
  if (ui._chartSig !== signature) {
    ui._chartSig = signature;
    const rows = [];
    for (const site of state.world.sites) {
      const mark = site.discovered ? '✓' : '○';
      const cls = `chart-row${state.beacon === site.id ? ' active' : ''}${site.deep ? ' deep' : ''}`;
      rows.push(`<div class="${cls}" data-site="${site.id}"><span class="chart-mark">${mark}</span><span class="chart-name">${site.name}</span><span class="chart-dist"></span></div>`);
    }
    ui.chartList.innerHTML = rows.join('');
  }
  const rows = ui.chartList.children;
  for (let i = 0; i < state.world.sites.length; i++) {
    const site = state.world.sites[i];
    const row = rows[i];
    if (!row) continue;
    const d = Math.round(Math.hypot(site.x - state.ship.x, site.y - state.ship.y));
    // Short fade suffix: the full "fades 6.0 SOL" pushed long names
    // like The Ember Choir into an ellipsis at panel width.
    const fade = site.deep && site.expiresSol !== null ? ` · ${Math.max(0, site.expiresSol - state.sol).toFixed(1)} SOL` : '';
    const distEl = row.querySelector('.chart-dist');
    const text = `${d}u${fade}`;
    if (distEl.textContent !== text) distEl.textContent = text;
    row.classList.toggle('active', state.beacon === site.id);
  }
}

export function renderResources(ui, state) {
  const cap = tankCapacity(state.upgrades.tank);
  const fuel = state.ship.fuel;
  ui.fuelFill.style.width = `${(fuel / cap) * 100}%`;
  ui.fuelFill.classList.toggle('low', fuel < cap * 0.3);
  ui.fuelText.textContent = `FUEL ${Math.round(fuel)} / ${cap} (${Math.round((fuel / cap) * 100)}%)`;
  const heat = Math.round(state.ship.heat);
  ui.heatFill.style.width = `${Math.min(100, heat)}%`;
  ui.heatText.textContent = state.ship.scooping
    ? `SCOOPING ☀ ${heat}° HEAT`
    : `HEAT ${heat}°`;
  ui.resOre.textContent = state.resources.ore;
  ui.resDust.textContent = state.resources.dust;
  ui.resRelic.textContent = state.resources.relics;
  ui.resData.textContent = state.resources.data;
  ui.resCredits.textContent = state.resources.credits;
  ui.musicBtn.textContent = state.audio.enabled ? '♪ MUSIC ON' : '♪ MUSIC OFF';
}

export function renderLog(ui, state) {
  const html = state.log.slice(0, 6).map((e) => (
    `<div class="log-row"><span class="log-sol">SOL ${e.sol.toFixed(1)}</span><span>${e.text}</span></div>`
  )).join('');
  if (ui._logHtml !== html) {
    ui._logHtml = html;
    ui.logList.innerHTML = html;
  }
}

export function renderContracts(ui, state) {
  const html = state.contracts.list.map((entry) => {
    const p = entry.def.progress(state);
    const pct = Math.min(100, (p.done / p.total) * 100);
    const head = entry.paid
      ? `<span>✓ ${entry.def.title}</span><span class="contract-reward">DONE</span>`
      : `<span>${entry.def.title}</span><span class="contract-reward">+${entry.def.reward} CR</span>`;
    return `<div class="contract-row">
      <div class="contract-head">${head}</div>
      <div class="contract-desc">${entry.def.desc}</div>
      <div class="contract-bar"><div style="width:${pct}%"></div></div>
      <div class="contract-prog">${p.done} / ${p.total}</div>
    </div>`;
  }).join('');
  if (ui._contractsHtml !== html) {
    ui._contractsHtml = html;
    ui.contractList.innerHTML = html;
  }
}

// Refuel price: 4 credits per 10 fuel, rounded up; ore sells at 2 CR,
// stardust at 5 CR.
export function refuelPrice(state) {
  const cap = tankCapacity(state.upgrades.tank);
  const missing = cap - state.ship.fuel;
  return Math.ceil(missing / 10) * 4;
}

export function refreshDock(ui, state) {
  const price = refuelPrice(state);
  ui.refuelCost.textContent = price > 0
    ? `Refuel (${Math.round(state.ship.fuel)} → ${tankCapacity(state.upgrades.tank)}) — ${price} CR`
    : 'Tank is full';
  ui.refuelBtn.disabled = price <= 0 || state.resources.credits < price;
  ui.sellInfo.textContent = state.resources.ore > 0
    ? `${state.resources.ore} ore in the hold — ${state.resources.ore * 2} CR`
    : 'No ore in the hold';
  ui.sellBtn.disabled = state.resources.ore <= 0;
  ui.dustSellInfo.textContent = state.resources.dust > 0
    ? `${state.resources.dust} stardust in the hold — ${state.resources.dust * 5} CR`
    : 'No stardust in the hold';
  ui.dustSellBtn.disabled = state.resources.dust <= 0;

  const ups = [
    { el: ui.upEngine, key: 'engine', name: 'Ion Engine', max: 3, cost: (l) => 40 + l * 40, effect: (l) => `Thrust ${210 + l * 55} → ${210 + (l + 1) * 55}` },
    { el: ui.upTank, key: 'tank', name: 'Fuel Tank', max: 3, cost: (l) => 35 + l * 35, effect: (l) => `Capacity ${100 + l * 40} → ${100 + (l + 1) * 40}` },
    { el: ui.upScanner, key: 'scanner', name: 'Deep Scanner', max: 3, cost: (l) => 30 + l * 30, effect: (l) => `Scan range ${150 + l * 55}u → ${150 + (l + 1) * 55}u` },
    { el: ui.upScoop, key: 'scoop', name: 'Scoop Array', max: 2, cost: (l) => 50 + l * 50, effect: (l) => `Scoop ${9 + l * 7}/s, heat +${45 * (l + 1)}° tolerance` },
  ];
  for (const u of ups) {
    const level = state.upgrades[u.key];
    const maxed = level >= u.max;
    u.el.querySelector('.up-level').textContent = maxed ? 'MAX' : `${u.cost(level)} CR`;
    u.el.querySelector('.up-effect').textContent = maxed ? 'Fully upgraded' : u.effect(level);
    u.el.disabled = maxed || state.resources.credits < u.cost(level);
  }
}
