// audio.js — the Ember Wake's music and sounds, all synthesized live
// with WebAudio: no audio files, no network. A slow warm pad cycles
// through four chords while sparse plucks drift over it in D minor;
// discoveries answer with a soft chime, scans with a rising blip.
export function createAudio() {
  return {
    ctx: null,
    started: false,
    enabled: true,
    padTimer: null,
    pluckTimer: null,
    master: null,
    chordStep: 0,
  };
}

// Four warm chords, each a slow swell of detuned triangle waves.
const CHORDS = [
  [146.83, 220.0, 293.66, 349.23], // Dm
  [116.54, 174.61, 233.08, 293.66], // Bbmaj7
  [174.61, 220.0, 261.63, 349.23], // F
  [130.81, 196.0, 261.63, 329.63], // C
];
// Pentatonic plucks that drift over the pad.
const PLUCK_NOTES = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46];

// Attach the sound methods to the audio object, so the game code
// calls them as state.audio.scanBlip() and friends.
export function wireAudioMethods(audio) {
  audio.scanBlip = () => scanBlip(audio);
  audio.discoveryChime = () => discoveryChime(audio);
  audio.mineClink = () => mineClink(audio);
  audio.dustShimmer = () => dustShimmer(audio);
  audio.dockThunk = () => dockThunk(audio);
  return audio;
}

export function startAudio(audio) {
  if (audio.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
    audio.started = true;
    playChord(audio);
    audio.padTimer = window.setInterval(() => playChord(audio), 9000);
    audio.pluckTimer = window.setInterval(() => maybePluck(audio), 2600);
  } catch {
    audio.started = false;
  }
}

function playChord(audio) {
  if (!audio.ctx || !audio.enabled) return;
  const chord = CHORDS[audio.chordStep % CHORDS.length];
  audio.chordStep++;
  const now = audio.ctx.currentTime;
  for (const freq of chord) {
    for (const detune of [-4, 4]) {
      const osc = audio.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const gain = audio.ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 3.2);
      gain.gain.linearRampToValueAtTime(0.0, now + 9.0);
      osc.connect(gain).connect(audio.master);
      osc.start(now);
      osc.stop(now + 9.2);
    }
  }
}

function maybePluck(audio) {
  if (!audio.ctx || !audio.enabled) return;
  if (Math.random() < 0.35) return;
  const freq = PLUCK_NOTES[Math.floor(Math.random() * PLUCK_NOTES.length)];
  const now = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
  osc.connect(gain).connect(audio.master);
  osc.start(now);
  osc.stop(now + 3);
}

function blip(audio, from, to, dur, vol, type) {
  if (!audio.ctx || !audio.enabled) return;
  const now = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(to, now + dur);
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain).connect(audio.master);
  osc.start(now);
  osc.stop(now + dur + 0.05);
}

export function scanBlip(audio) {
  blip(audio, 420, 940, 0.5, 0.07, 'sine');
}

export function discoveryChime(audio) {
  blip(audio, 523.25, 523.25, 0.9, 0.08, 'sine');
  window.setTimeout(() => blip(audio, 783.99, 783.99, 1.1, 0.06, 'sine'), 140);
  window.setTimeout(() => blip(audio, 1046.5, 1046.5, 1.3, 0.05, 'sine'), 300);
}

export function mineClink(audio) {
  blip(audio, 1180, 720, 0.16, 0.07, 'triangle');
}

export function dustShimmer(audio) {
  blip(audio, 1568, 2093, 0.4, 0.045, 'sine');
}

export function dockThunk(audio) {
  blip(audio, 180, 90, 0.3, 0.1, 'triangle');
}

export function toggleMusic(audio) {
  audio.enabled = !audio.enabled;
  if (!audio.enabled && audio.ctx) {
    audio.master.gain.value = 0;
  } else if (audio.ctx) {
    audio.master.gain.value = 0.5;
  }
  return audio.enabled;
}
