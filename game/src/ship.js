// ship.js — the survey cutter Cinderwing: thrust and drift physics,
// fuel, the solar scoop and its heat, the comet-tail stardust catch,
// and the gentle rescue tow. There is no death here: running dry
// only means a tug tows you home, for a small fee.
import { clamp, distance } from './rng.js';

export const TOW_FEE = 15;
export const TOW_FUEL = 30;

export function createShip() {
  return {
    x: 90,
    y: 150,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: 100,
    heat: 0,
    thrusting: false,
    scooping: false,
    venting: false,
    rescuing: false,
    rescueT: 0,
    trail: [],
    dustTimer: 0,
  };
}

// Engine and tank levels come from the upgrade shop; the scoop array
// from its own upgrade. Levels are 0-3 for engine/tank/scanner, 0-2
// for the scoop.
export function engineThrust(level) {
  return 210 + level * 55;
}

export function tankCapacity(level) {
  return 100 + level * 40;
}

export function scoopRate(level) {
  return 9 + level * 7;
}

export function heatTolerance(level) {
  return 100 + level * 45;
}

export function updateShip(ship, input, dt, upgrades, world) {
  if (ship.rescuing) {
    // The tug is hauling us home: drift gently toward the station.
    ship.rescueT += dt;
    const dx = world.station.x - ship.x;
    const dy = world.station.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      ship.x += (dx / d) * 260 * dt;
      ship.y += (dy / d) * 260 * dt;
    }
    ship.vx = 0;
    ship.vy = 0;
    // The tug hauls until the cutter is home: ending the tow early
    // strands the ship mid-void with a "TOWED HOME" banner and a
    // fresh tow fee every time it runs dry again.
    if (d <= 4) {
      ship.rescuing = false;
      ship.rescueT = 0;
    }
    return;
  }

  const thrust = engineThrust(upgrades.engine);
  ship.thrusting = false;
  if (input.left) ship.angle -= 3.4 * dt;
  if (input.right) ship.angle += 3.4 * dt;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * thrust * dt;
    ship.vy += Math.sin(ship.angle) * thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - 7.5 * dt);
    ship.thrusting = true;
  }
  if (input.brake) {
    ship.vx *= Math.pow(0.12, dt);
    ship.vy *= Math.pow(0.12, dt);
  }
  // Drift: a whisper of drag so the cutter never slides forever.
  ship.vx *= Math.pow(0.995, dt * 60);
  ship.vy *= Math.pow(0.995, dt * 60);
  const speed = Math.hypot(ship.vx, ship.vy);
  const maxSpeed = 340 + upgrades.engine * 40;
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft walls at the edge of the charted map.
  const bx = 2900;
  const by = 2100;
  if (ship.x < -bx) { ship.x = -bx; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > bx) { ship.x = bx; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < -by) { ship.y = -by; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > by) { ship.y = by; ship.vy = -Math.abs(ship.vy) * 0.4; }

  // Engine trail: a fading ribbon that shows the drift.
  if (ship.thrusting) {
    ship.trail.push({ x: ship.x, y: ship.y, life: 1 });
  }
  for (const p of ship.trail) p.life -= dt * 1.4;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  if (ship.trail.length > 90) ship.trail.splice(0, ship.trail.length - 90);

  updateScoop(ship, dt, upgrades, world);
}

// Kestrel's corona refills the tank — slowly, and the heat climbs.
// Overheat vents the cutter: a hard shove away from the star, no damage,
// just a lost afternoon.
function updateScoop(ship, dt, upgrades, world) {
  const star = world.star;
  const d = distance(ship.x, ship.y, star.x, star.y);
  const cap = tankCapacity(upgrades.tank);
  ship.scooping = false;
  if (d < star.scoopRadius + star.radius && ship.fuel < cap) {
    ship.scooping = true;
    ship.fuel = Math.min(cap, ship.fuel + scoopRate(upgrades.scoop) * dt);
    ship.heat += 26 * dt;
  } else if (d < star.heatRadius + star.radius) {
    ship.heat += 10 * dt;
  } else {
    ship.heat = Math.max(0, ship.heat - 14 * dt);
  }
  if (ship.heat >= heatTolerance(upgrades.scoop)) {
    ship.venting = true;
    ship.heat = 0;
    const away = Math.atan2(ship.y - star.y, ship.x - star.x);
    ship.vx += Math.cos(away) * 420;
    ship.vy += Math.sin(away) * 420;
  } else {
    ship.venting = false;
  }
}

// Comet tails: drift through one and stardust gathers in the hold.
// Returns how much stardust was caught this tick.
export function catchStardust(ship, world, dt) {
  let caught = 0;
  ship.dustTimer -= dt;
  for (const comet of world.comets) {
    // Tail streams behind the comet's motion, about 160u long.
    const tailLen = 170;
    const mag = Math.hypot(comet.vx, comet.vy) || 1;
    const tx = comet.x - (comet.vx / mag) * tailLen * 0.5;
    const ty = comet.y - (comet.vy / mag) * tailLen * 0.5;
    const d = distance(ship.x, ship.y, tx, ty);
    if (d < 95 && ship.dustTimer <= 0) {
      caught += 1;
      ship.dustTimer = 0.45;
    }
  }
  return caught;
}

export function startRescue(ship) {
  ship.rescuing = true;
  ship.rescueT = 0;
}
