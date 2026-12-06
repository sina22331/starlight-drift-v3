// render.js — every pixel of the Ember Wake, painted on one canvas:
// the star Kestrel and its corona, five saturated nebulae, a twinkling
// parallax starfield, ten hand-painted worlds with day sides turned
// toward the star, the ring station, the cutter Cinderwing with its
// engine flame and drift trail, comets, scan rings and beacons.
// No images: everything is procedural canvas painting.
import { mulberry32, range } from './rng.js';

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createCamera() {
  return { x: 0, y: 0, zoom: 0.55 };
}

export function render(state, ctx, width, height, time) {
  const cam = state.camera;
  // Deep plum sky, warm near the star.
  const sky = ctx.createLinearGradient(0, 0, width, height);
  sky.addColorStop(0, '#160a24');
  sky.addColorStop(0.55, '#0a0618');
  sky.addColorStop(1, '#120a1e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  drawNebulae(state, ctx);
  drawStars(state, ctx, time);
  drawOrbitRings(state, ctx);
  drawStar(state, ctx, time);
  drawComets(state, ctx, time);
  drawSites(state, ctx, time);
  drawStation(state, ctx, time);
  drawBeacon(state, ctx);
  drawTrail(state, ctx);
  drawShip(state, ctx, time);
  drawScan(state, ctx, time);
  drawFlashes(state, ctx, time);
  ctx.restore();

  drawHeatVignette(state, ctx, width, height);
}

function drawNebulae(state, ctx) {
  for (const n of state.world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `rgba(${n.color}, 0.34)`);
    g.addColorStop(0.55, `rgba(${n.color}, 0.16)`);
    g.addColorStop(1, `rgba(${n.color}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
    // A brighter core knot so each cloud reads as a place.
    const core = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 0.35);
    core.addColorStop(0, `rgba(${n.color}, 0.22)`);
    core.addColorStop(1, `rgba(${n.color}, 0)`);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(state, ctx, time) {
  const cam = state.camera;
  for (const s of state.world.stars) {
    const par = 1 - s.layer * 0.22;
    const x = s.x * par + cam.x * (1 - par);
    const y = s.y * par + cam.y * (1 - par);
    const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + s.twinkle);
    ctx.globalAlpha = tw * (0.5 + s.layer * 0.2);
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#dbeafe';
    ctx.beginPath();
    ctx.arc(x, y, s.size, 0, Math.PI * 2);
    ctx.fill();
    if (s.bright) {
      // Cross sparkle on the brightest stars.
      ctx.globalAlpha = tw * 0.8;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      const l = s.size * 5;
      ctx.beginPath();
      ctx.moveTo(x - l, y);
      ctx.lineTo(x + l, y);
      ctx.moveTo(x, y - l);
      ctx.lineTo(x, y + l);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawOrbitRings(state, ctx) {
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.10)';
  ctx.lineWidth = 1.5;
  for (const ring of state.world.rings || []) {
    ctx.beginPath();
    ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStar(state, ctx, time) {
  const star = state.world.star;
  // Outer corona.
  const corona = ctx.createRadialGradient(star.x, star.y, star.radius * 0.4, star.x, star.y, star.radius * 4.2);
  corona.addColorStop(0, 'rgba(255, 170, 60, 0.55)');
  corona.addColorStop(0.35, 'rgba(255, 120, 40, 0.22)');
  corona.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius * 4.2, 0, Math.PI * 2);
  ctx.fill();
  // Rotating rays.
  ctx.save();
  ctx.translate(star.x, star.y);
  ctx.rotate(time * 0.05);
  ctx.strokeStyle = 'rgba(255, 200, 110, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const len = star.radius * (1.5 + (i % 2) * 0.7);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * star.radius * 1.05, Math.sin(a) * star.radius * 1.05);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
  // Body: white-hot core to deep orange limb.
  const body = ctx.createRadialGradient(star.x - star.radius * 0.25, star.y - star.radius * 0.25, 0, star.x, star.y, star.radius);
  body.addColorStop(0, '#fff7d6');
  body.addColorStop(0.45, '#ffd166');
  body.addColorStop(0.8, '#ff8c42');
  body.addColorStop(1, '#e85d2a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
  ctx.fill();
  // Granulation: a few slow bright blotches on the surface.
  const rng = mulberry32(77);
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * star.radius * 0.75;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(star.x + Math.cos(a) * r, star.y + Math.sin(a) * r, 12 + rng() * 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Heat zone: a faint ring where the scoop starts to burn.
  ctx.strokeStyle = 'rgba(255, 120, 60, 0.28)';
  ctx.setLineDash([10, 14]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius + star.heatRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 220, 160, 0.9)';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL', star.x, star.y - star.radius - 24);
}

function drawComets(state, ctx, time) {
  for (const comet of state.world.comets) {
    const mag = Math.hypot(comet.vx, comet.vy) || 1;
    const ux = comet.vx / mag;
    const uy = comet.vy / mag;
    const tailLen = 190;
    const grad = ctx.createLinearGradient(
      comet.x, comet.y,
      comet.x - ux * tailLen, comet.y - uy * tailLen,
    );
    grad.addColorStop(0, comet.hue);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = grad;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(comet.x, comet.y);
    ctx.lineTo(comet.x - ux * tailLen, comet.y - uy * tailLen);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(comet.x, comet.y, 0, comet.x, comet.y, 34);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.3, comet.hue);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(comet.x, comet.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(comet.x, comet.y, comet.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- worlds -----------------------------------------------------------

function lightAngle(state, site) {
  // The day side faces Kestrel.
  return Math.atan2(state.world.star.y - site.y, state.world.star.x - site.x);
}

function drawSites(state, ctx, time) {
  for (const site of state.world.sites) {
    if (site.deep && !site.discovered) {
      drawDeepMarker(state, ctx, site, time);
      continue;
    }
    drawWorldBody(state, ctx, site, time);
    drawWorldLabel(state, ctx, site);
  }
}

function drawDeepMarker(state, ctx, site, time) {
  // Undiscovered deep signals are real worlds, not UI icons: paint
  // the solid body like any other planet, then ring it with a pulsing
  // dashed circle so it still reads as a signal worth chasing.
  drawWorldBody(state, ctx, site, time);
  const zoom = state.camera.zoom;
  const pulse = 1 + 0.12 * Math.sin(time * 2.4);
  ctx.save();
  ctx.strokeStyle = hexA(site.color, 0.8);
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(site.x, site.y, (site.radius + 16) * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = site.accent;
  ctx.font = `bold ${Math.round(Math.max(14, 12 / zoom * 0.55))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`◇ ${site.name.toUpperCase()} — SIGNAL`, site.x, site.y - site.radius - 26);
  if (site.expiresSol !== null) {
    ctx.fillStyle = 'rgba(253, 164, 175, 0.9)';
    ctx.font = `${Math.round(Math.max(12, 10 / zoom * 0.55))}px system-ui, sans-serif`;
    ctx.fillText(`fades SOL ${site.expiresSol.toFixed(1)}`, site.x, site.y + site.radius + 26);
  }
}

function drawWorldBody(state, ctx, site, time) {
  const r = site.radius;
  // Halo glow.
  const glow = ctx.createRadialGradient(site.x, site.y, r * 0.5, site.x, site.y, r * 2.6);
  glow.addColorStop(0, hexA(site.color, 0.4));
  glow.addColorStop(1, hexA(site.color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(site.x, site.y, r, 0, Math.PI * 2);
  ctx.clip();
  paintSurface(state, ctx, site, time);
  // Terminator: the night side falls away from Kestrel.
  const la = lightAngle(state, site);
  const night = ctx.createLinearGradient(
    site.x + Math.cos(la) * r, site.y + Math.sin(la) * r,
    site.x - Math.cos(la) * r, site.y - Math.sin(la) * r,
  );
  night.addColorStop(0, 'rgba(0,0,0,0)');
  night.addColorStop(0.55, 'rgba(0,0,0,0.12)');
  night.addColorStop(1, 'rgba(2,4,12,0.72)');
  ctx.fillStyle = night;
  ctx.fillRect(site.x - r, site.y - r, r * 2, r * 2);
  ctx.restore();

  // Atmosphere rim on the lit side.
  ctx.strokeStyle = hexA(site.accent, 0.75);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r, la - 1.2, la + 1.2);
  ctx.stroke();

  if (site.kind === 'giant') drawRing(state, ctx, site);
  if (site.kind === 'anomaly') drawAnomalySwirl(state, ctx, site, time);
  if (site.discovered) {
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('✓', site.x - r - 4, site.y - r - 8);
  }
}

function paintSurface(state, ctx, site, time) {
  const { x, y, radius: r } = site;
  const rng = mulberry32(hashSeed(site.id));
  ctx.fillStyle = site.color;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  switch (site.kind) {
    case 'giant':
    case 'planet': {
      // Bands of rose, rust and cream.
      const bands = ['#fb7185', '#fda4af', '#e11d48', '#fecdd3', '#be123c', '#fda4af'];
      let by = y - r;
      for (let i = 0; by < y + r; i++) {
        const h = r * (0.22 + rng() * 0.22);
        ctx.fillStyle = bands[i % bands.length];
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x - r, by, r * 2, h);
        by += h;
      }
      ctx.globalAlpha = 1;
      // The Great Ember Spot.
      ctx.fillStyle = 'rgba(190, 18, 60, 0.8)';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.3, y + r * 0.25, r * 0.34, r * 0.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ember': {
      ctx.fillStyle = '#3f1d12';
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = '#ff8c42';
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        ctx.globalAlpha = 0.5 + rng() * 0.5;
        ctx.beginPath();
        let px = x - r + rng() * r * 2;
        let py = y - r + rng() * r * 0.5;
        ctx.moveTo(px, py);
        for (let s = 0; s < 4; s++) {
          px += (rng() - 0.5) * r * 0.5;
          py += r * 0.3;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'glass': {
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      g.addColorStop(0, '#e0f7ff');
      g.addColorStop(0.5, site.color);
      g.addColorStop(1, '#0e7490');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(x, y - r * 0.5 + i * r * 0.35, r * 0.8, r * 0.1, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'reef': {
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = i % 3 === 0 ? site.accent : '#8a6a42';
        ctx.beginPath();
        ctx.arc(x - r + rng() * r * 2, y - r + rng() * r * 2, 4 + rng() * 9, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'ruin':
    case 'derelict': {
      ctx.fillStyle = '#2c2440';
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = site.accent;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const ax = x - r * 0.6 + i * r * 0.55;
        ctx.beginPath();
        ctx.arc(ax, y + r * 0.1, r * 0.28, Math.PI, 0);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const blink = Math.sin(time * 2 + hashSeed(site.id)) > 0 ? 1 : 0.15;
      ctx.globalAlpha = blink;
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.arc(x + r * 0.45, y - r * 0.4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case 'frost': {
      ctx.fillStyle = '#e8f4ff';
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = rng() * Math.PI * 2;
        const d = rng() * r * 0.7;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
        ctx.lineTo(x + Math.cos(a) * (d + 14), y + Math.sin(a) * (d + 14));
        ctx.stroke();
      }
      break;
    }
    case 'beacon': {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, '#fffbe8');
      g.addColorStop(0.6, site.color);
      g.addColorStop(1, '#b45309');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + time * 0.1;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4);
        ctx.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
        ctx.stroke();
      }
      break;
    }
    case 'heart': {
      ctx.fillStyle = '#1e1040';
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x - r + rng() * r, y - r + rng() * r);
        ctx.lineTo(x - r + rng() * r * 2, y - r + rng() * r * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const core = ctx.createRadialGradient(x, y, 0, x, y, r * 0.5);
      core.addColorStop(0, 'rgba(251, 191, 36, 0.8)');
      core.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = core;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      break;
    }
    case 'anomaly': {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, site.color);
      g.addColorStop(1, '#1e1040');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      break;
    }
    default: {
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.arc(x - r + rng() * r * 2, y - r + rng() * r * 2, 3 + rng() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawRing(state, ctx, site) {
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(-0.35);
  ctx.strokeStyle = 'rgba(254, 205, 211, 0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, site.radius * 1.9, site.radius * 0.55, 0, Math.PI * 0.08, Math.PI * 0.92);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(254, 205, 211, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, site.radius * 2.15, site.radius * 0.66, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.restore();
}

function drawAnomalySwirl(state, ctx, site, time) {
  ctx.save();
  ctx.translate(site.x, site.y);
  for (let i = 0; i < 3; i++) {
    const rr = site.radius * (1.3 + i * 0.45 + 0.12 * Math.sin(time * 1.6 + i));
    ctx.strokeStyle = hexA(site.color, 0.55 - i * 0.14);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, rr, time * 0.4 + i, time * 0.4 + i + Math.PI * 1.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWorldLabel(state, ctx, site) {
  ctx.fillStyle = site.discovered ? '#fde68a' : 'rgba(232, 242, 255, 0.85)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const mark = site.discovered ? '✓ ' : '';
  ctx.fillText(`${mark}${site.name.toUpperCase()}`, site.x, site.y + site.radius + 20);
}

function drawStation(state, ctx, time) {
  const st = state.world.station;
  const r = st.radius;
  const glow = ctx.createRadialGradient(st.x, st.y, r * 0.4, st.x, st.y, r * 3);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(st.x, st.y, r * 3, 0, Math.PI * 2);
  ctx.fill();
  // Ring hull.
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
  ctx.stroke();
  // Spokes and hub.
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + time * 0.02;
    ctx.beginPath();
    ctx.moveTo(st.x + Math.cos(a) * r * 0.3, st.y + Math.sin(a) * r * 0.3);
    ctx.lineTo(st.x + Math.cos(a) * r, st.y + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(st.x, st.y, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.arc(st.x, st.y, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  // Warm windows around the ring.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#bae6fd';
    ctx.beginPath();
    ctx.arc(st.x + Math.cos(a) * r, st.y + Math.sin(a) * r, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Docking lights.
  const blink = Math.sin(time * 3) > 0;
  ctx.fillStyle = blink ? '#34d399' : '#065f46';
  ctx.beginPath();
  ctx.arc(st.x - r - 14, st.y, 4, 0, Math.PI * 2);
  ctx.arc(st.x + r + 14, st.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚓ EMBER ANCHORAGE', st.x, st.y + r + 22);
}

function drawBeacon(state, ctx) {
  if (!state.beacon) return;
  const site = state.world.sites.find((s) => s.id === state.beacon);
  if (!site) return;
  const ship = state.ship;
  ctx.save();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(site.x, site.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Pulsing target ring.
  const pulse = 1 + 0.1 * Math.sin(performance.now() / 300);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(site.x, site.y, (site.radius + 14) * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const d = Math.round(Math.hypot(site.x - ship.x, site.y - ship.y));
  const mx = (ship.x + site.x) / 2;
  const my = (ship.y + site.y) / 2;
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${site.name} — ${d}u`, mx, my - 12);
}

function drawTrail(state, ctx) {
  const trail = state.ship.trail;
  if (trail.length < 2) return;
  ctx.save();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    ctx.globalAlpha = trail[i].life * 0.55;
    ctx.lineWidth = 1 + trail[i].life * 5;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShip(state, ctx, time) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // The cutter reads too small at the zooms the game plays at, so the
  // hull is drawn 2x: 44u of hull becomes ~33px on the cover frame
  // instead of a 15px white speck. Visual only; physics never sees it.
  ctx.scale(2, 2);
  // Engine flame, flickering.
  if (ship.thrusting) {
    const flick = 1 + 0.25 * Math.sin(time * 42) + 0.12 * Math.sin(time * 97);
    const flame = ctx.createLinearGradient(-14, 0, -14 - 44 * flick, 0);
    flame.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
    flame.addColorStop(0.4, 'rgba(255, 160, 60, 0.9)');
    flame.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-14 - 44 * flick, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Scoop glow when drinking the corona.
  if (ship.scooping) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 46);
    g.addColorStop(0, 'rgba(255, 170, 60, 0.5)');
    g.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hull: a swept-wing dart, white with an amber spine.
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-18, -20);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-14, 4);
  ctx.lineTo(-18, 20);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-16, 0);
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.ellipse(10, 0, 6, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Rescue tug light.
  if (ship.rescuing) {
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('— TUG TOWING YOU HOME —', ship.x, ship.y - 34);
  }
}

function drawScan(state, ctx, time) {
  const scan = state.scan;
  if (!scan) return;
  const p = scan.t / scan.duration;
  const site = scan.site;
  const maxR = site.radius + 190;
  for (let i = 0; i < 3; i++) {
    const rr = ((p * 2.2 + i * 0.33) % 1) * maxR;
    ctx.strokeStyle = `rgba(125, 211, 252, ${0.85 * (1 - rr / maxR)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(site.x, site.y, Math.max(4, rr), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Progress arc around the site.
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 10, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCANNING…', site.x, site.y - site.radius - 16);
}

function drawFlashes(state, ctx, time) {
  for (const f of state.flashes) {
    const p = Math.min(1, (time - f.t0) / 0.9);
    if (p >= 1) continue;
    ctx.strokeStyle = `rgba(253, 230, 138, ${0.9 * (1 - p)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 20 + p * 130, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHeatVignette(state, ctx, width, height) {
  const heat = state.ship.heat;
  if (heat < 55) return;
  const a = Math.min(0.5, (heat - 55) / 90);
  const g = ctx.createRadialGradient(width / 2, height / 2, height * 0.32, width / 2, height / 2, height * 0.75);
  g.addColorStop(0, 'rgba(255, 80, 30, 0)');
  g.addColorStop(1, `rgba(255, 80, 30, ${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  if (heat >= 85) {
    ctx.fillStyle = 'rgba(255, 220, 180, 0.95)';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ HEAT CRITICAL — VENTING SOON', width / 2, 108);
  }
}

// '#rrggbb' + alpha → 'rgba(r, g, b, a)'.
export function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
