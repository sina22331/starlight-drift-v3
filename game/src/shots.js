// shots.js — deterministic scenes for the screenshots, chosen with
// ?shot=cover|scoop|dock|deep. Each one stages a real mid-game moment:
// the ship, the HUD, the log and the contracts are all live state, so
// the screenshot is a render of the game itself, never a mock-up.
import { spawnDeepSignal, spawnEmberChoir } from './world.js';
import { startAudio } from './audio.js';
import { refreshDock } from './ui.js';

function siteById(state, id) {
  return state.world.sites.find((s) => s.id === id);
}

function discover(state, id) {
  const site = siteById(state, id);
  if (site) site.discovered = true;
}

function logAs(state, sol, text) {
  state.log.unshift({ sol, text });
}

// Start the camera on its settled target so the staged frame is the one
// the screenshot takes: otherwise the camera is still lerping in from
// (0, 0) when the driver shoots 900 ms after load. The render centres
// on the camera, so the camera sits right on the ship.
function snapCamera(state) {
  state.camera.x = state.ship.x;
  state.camera.y = state.ship.y;
}

export function applyShotScene(state, name) {
  state.shot = name;
  state.mode = 'playing';
  state.ui.hideTitle();
  startAudio(state.audio);

  if (name === 'cover') {
    // The money frame: the cutter burning toward Vermilion, the great
    // ringed giant, with Kestrel's corona glowing at the lower left
    // and the Mute Relay in the same frame. Ship starts at
    // (-322, -1417) and burns ~85u toward Vermilion in the 900 ms
    // before the shot, ending near (-264, -1479) at zoom 0.38: the
    // hull (drawn 2x) reads ~33px, Vermilion sits upper-right clear
    // of the resources panel, Kestrel's body clears the chart panel
    // above and the log panel below, and the beacon line crosses the
    // middle of the frame. Only four sites are charted, so no
    // contract completes and no banner covers the middle of the frame.
    discover(state, 'ashfall');
    discover(state, 'mirrorsea');
    discover(state, 'hollow-spire');
    discover(state, 'frostbloom');
    state.ship.x = -322;
    state.ship.y = -1417;
    state.ship.fuel = 68;
    state.ship.heat = 12;
    state.resources.ore = 14;
    state.resources.dust = 12;
    state.resources.relics = 1;
    state.resources.data = 48;
    state.resources.credits = 86;
    state.elapsed = (3.2 - 1) * 90;
    state.sol = 3.2;
    const target = siteById(state, 'vermilion');
    state.ship.angle = Math.atan2(target.y - state.ship.y, target.x - state.ship.x);
    state.shotAutoThrust = state.ship.angle;
    state.camera.zoom = 0.38;
    snapCamera(state);
    state.beacon = 'vermilion';
    logAs(state, 3.2, '✦ Frostbloom — Frost flowers bloom under a pale sun.');
    logAs(state, 3.1, '  Survey haul: +0 ore, +12 data, +10 CR');
    logAs(state, 2.6, '✦ Mirrorsea — A sea so still it mirrors the stars.');
    logAs(state, 2.5, '  Survey haul: +0 ore, +10 data, +8 CR');
    logAs(state, 1.8, '✦ Ashfall — Ash rains sideways; the lava beds are thick with ore.');
    logAs(state, 1.8, '  Survey haul: +12 ore, +6 data, +6 CR');
    logAs(state, 1.0, 'Cinderwing away from Ember Anchorage. The Wake is open.');
    return;
  }

  if (name === 'scoop') {
    // Drinking the corona: the cutter inside Kestrel's heat ring,
    // heat climbing, a comet crossing just ahead with its tail full
    // of stardust.
    discover(state, 'ashfall');
    discover(state, 'mirrorsea');
    discover(state, 'mute-relay');
    state.ship.x = -1120;
    state.ship.y = -1080;
    state.ship.angle = -2.2;
    state.ship.fuel = 55;
    state.ship.heat = 30;
    state.resources.ore = 8;
    state.resources.dust = 12;
    state.resources.relics = 0;
    state.resources.data = 26;
    state.resources.credits = 44;
    state.elapsed = (2.1 - 1) * 90;
    state.sol = 2.1;
    state.world.comets[0].x = -880;
    state.world.comets[0].y = -920;
    state.world.comets[0].vx = 18;
    state.world.comets[0].vy = 10;
    state.camera.zoom = 0.5;
    snapCamera(state);
    state.beacon = 'mute-relay';
    logAs(state, 2.1, 'Scooping the corona — fuel rising, heat climbing.');
    logAs(state, 1.9, 'Caught +1 stardust in a comet tail.');
    logAs(state, 1.6, '✦ The Mute Relay — Its beacon still blinking.');
    logAs(state, 1.2, '✦ Mirrorsea — A sea so still it mirrors the stars.');
    logAs(state, 1.0, 'Cinderwing away from Ember Anchorage. The Wake is open.');
    return;
  }

  if (name === 'dock') {
    // Berthed at Ember Anchorage with a full hold and the upgrade
    // panel open. Framing (1280x800, zoom 0.5): the dock panel is
    // staged off-centre (left, slightly low) so the station ring and
    // the cutter stay visible in the empty space to its right, and
    // Ashfall clears the resources panel. The chart panel is hidden
    // for this shot: at its staged position the dock panel covers
    // most of it, leaving only three chart rows visible. Screenshot
    // staging only; the CSS default is untouched.
    discover(state, 'ashfall');
    discover(state, 'mirrorsea');
    discover(state, 'rookery-reef');
    discover(state, 'hollow-spire');
    discover(state, 'frostbloom');
    discover(state, 'mute-relay');
    // Ship at (-70, 120): Hollow Spire then clears the right edge
    // entirely instead of showing through the contracts panel as a
    // dark disc, and Ashfall stays clear of the resources panel.
    state.ship.x = -70;
    state.ship.y = 120;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.fuel = 22;
    state.resources.ore = 26;
    state.resources.dust = 18;
    state.resources.relics = 2;
    state.resources.data = 44;
    state.resources.credits = 120;
    state.elapsed = (4.6 - 1) * 90;
    state.sol = 4.6;
    state.camera.zoom = 0.5;
    snapCamera(state);
    state.docked = true;
    state.ui.showDock();
    document.getElementById('chartPanel').style.display = 'none';
    const dockPanel = document.getElementById('dockPanel');
    dockPanel.style.left = '24px';
    dockPanel.style.top = '48%';
    dockPanel.style.transform = 'translateY(-50%)';
    refreshDock(state.ui, state);
    logAs(state, 4.6, 'Docked at Ember Anchorage. The crew waves you in.');
    logAs(state, 4.4, '✦ The Mute Relay — Its beacon still blinking.');
    logAs(state, 4.0, 'Sold 12 ore at Ember Anchorage — +24 CR.');
    logAs(state, 3.5, '✦ Frostbloom — Frost flowers bloom under a pale sun.');
    logAs(state, 3.1, 'Mined +4 ore from Rookery Reef (load 1 of 3).');
    return;
  }

  if (name === 'deep') {
    // Endless mode: the chart complete, the deep-signal chain answering
    // far out, the Ember Choir waiting at the end of it. The three
    // signals sit in a loose cluster to the right, so at zoom 0.32 the
    // frame holds them, the cutter and its beacon line, with the
    // charted rings filling what was empty dark.
    for (const site of state.world.sites) site.discovered = true;
    state.world.deep = true;
    state.elapsed = (12.4 - 1) * 90;
    state.sol = 12.4;
    const first = spawnDeepSignal(state.world, state.sol);
    const second = spawnDeepSignal(state.world, state.sol);
    const choir = spawnEmberChoir(state.world, state.sol);
    // Clustered near the cutter so they read at deep-space zoom.
    // The signals are staged big (r 95 / 85 / 110) so their solid
    // bodies read as worlds at zoom 0.32 instead of specks. The
    // choir sits at (2400, -1400), clear of the contracts panel.
    // At zoom 0.32 the Mute Relay falls fully off the left edge
    // instead of peeking out from behind the chart panel as a
    // half-planet.
    first.x = 2100;
    first.y = -1500;
    first.radius = 95;
    second.x = 2400;
    second.y = -700;
    second.radius = 85;
    choir.x = 2400;
    choir.y = -1400;
    first.name = 'Quiet Anchor';
    second.name = 'Meridian';
    // The cutter starts at (1374, -1135) and burns ~85u toward the
    // first signal in the 900 ms before the shot, ending near
    // (1450, -1173): Vermilion then sits fully in frame at the top
    // instead of being cropped by the top edge.
    state.ship.x = 1374;
    state.ship.y = -1135;
    state.ship.angle = Math.atan2(first.y - state.ship.y, first.x - state.ship.x);
    state.shotAutoThrust = state.ship.angle;
    state.ship.fuel = 71;
    // Rich, but not so rich that every contract completes at once and
    // the log fills with payout spam.
    state.resources.ore = 20;
    state.resources.dust = 15;
    state.resources.relics = 1;
    state.resources.data = 96;
    state.resources.credits = 210;
    state.beacon = first.id;
    state.camera.zoom = 0.32;
    snapCamera(state);
    logAs(state, 12.4, `Deep signal: ${first.name} answers from beyond the chart.`);
    logAs(state, 12.1, `Deep signal: ${second.name} answers from beyond the chart.`);
    logAs(state, 11.8, '✦ Vermilion — A banded giant in rose and rust.');
    logAs(state, 11.2, 'Chart complete — all twelve sites of the Ember Wake.');
    logAs(state, 10.6, 'The Ember Choir is singing, far out in the dark.');
    return;
  }
}
