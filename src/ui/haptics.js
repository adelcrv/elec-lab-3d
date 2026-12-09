/**
 * Capacitor Native Haptics + Zero-Asset Web Audio Electrical SFX Engine.
 * Synthesizes breaker snaps, RoverKit-style 2300Hz lowpass continuity beeps,
 * arc-fault alarms, and 50Hz mains/motor hums with zero external MP3/WAV files.
 */

function getHapticsPlugin() {
  return window.Capacitor?.Plugins?.Haptics ?? null;
}

const SOUND_PREF_KEY = 'eleclab_sound_enabled';
let soundEnabled = (() => {
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    return raw === null ? true : raw === '1';
  } catch (_) {
    return true;
  }
})();

let sharedAudioCtx = null;
function ensureAudioCtx() {
  if (!soundEnabled) return null;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(() => {});
    return sharedAudioCtx;
  } catch (_) {
    return null;
  }
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(enabled) {
  soundEnabled = Boolean(enabled);
  try { localStorage.setItem(SOUND_PREF_KEY, soundEnabled ? '1' : '0'); } catch (_) {}
  if (!soundEnabled) {
    setContinuityBeep(false);
    setMainsHum(false);
  }
  return soundEnabled;
}

function playBreakerSnapAudio() {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, t0);
    osc.frequency.exponentialRampToValueAtTime(52, t0 + 0.045);
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(0.16, t0 + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.055);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.065);
  } catch (_) {}
}

function playFaultArcAudio() {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1950;
    bp.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, t0);
    nGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
    noise.connect(bp).connect(nGain).connect(ctx.destination);
    noise.start(t0);

    // Dual-pulse safety trip beep
    [0.06, 0.20].forEach((offset) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, t0 + offset);
      g.gain.setValueAtTime(0.001, t0 + offset);
      g.gain.linearRampToValueAtTime(0.055, t0 + offset + 0.01);
      g.gain.linearRampToValueAtTime(0.0005, t0 + offset + 0.09);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0 + offset);
      osc.stop(t0 + offset + 0.10);
    });
  } catch (_) {}
}

// RoverKit ir() continuous 2300Hz lowpass continuity/voltage probe oscillator
let contOsc = null;
let contGain = null;
let contActive = false;

export function setContinuityBeep(active, pitchHz = 2300) {
  const want = Boolean(active) && soundEnabled;
  if (want === contActive && !want) return;
  contActive = want;
  const ctx = sharedAudioCtx || (want ? ensureAudioCtx() : null);
  if (!ctx) return;

  if (want) {
    if (!contOsc) {
      try {
        contGain = ctx.createGain();
        contGain.gain.setValueAtTime(0, ctx.currentTime);
        contGain.gain.linearRampToValueAtTime(0.032, ctx.currentTime + 0.02);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 5000;
        contOsc = ctx.createOscillator();
        contOsc.type = 'square';
        contOsc.frequency.value = pitchHz;
        contOsc.connect(filter).connect(contGain).connect(ctx.destination);
        contOsc.start();
      } catch (_) {
        contOsc = null;
        contGain = null;
      }
    } else {
      contOsc.frequency.setTargetAtTime(pitchHz, ctx.currentTime, 0.015);
    }
  } else if (contOsc) {
    const osc = contOsc;
    const gain = contGain;
    contOsc = null;
    contGain = null;
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.03);
      osc.stop(ctx.currentTime + 0.05);
    } catch (_) {}
  }
}

// Soft 50Hz European mains / motor hum during live motor load
let humOsc = null;
let humGain = null;

export function setMainsHum(active) {
  const want = Boolean(active) && soundEnabled;
  const ctx = sharedAudioCtx || (want ? ensureAudioCtx() : null);
  if (!ctx) return;
  if (want && !humOsc) {
    try {
      humGain = ctx.createGain();
      humGain.gain.setValueAtTime(0, ctx.currentTime);
      humGain.gain.linearRampToValueAtTime(0.018, ctx.currentTime + 0.12);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 180;
      humOsc = ctx.createOscillator();
      humOsc.type = 'sawtooth';
      humOsc.frequency.value = 50;
      humOsc.connect(lp).connect(humGain).connect(ctx.destination);
      humOsc.start();
    } catch (_) {
      humOsc = null;
      humGain = null;
    }
  } else if (!want && humOsc) {
    const osc = humOsc;
    const gain = humGain;
    humOsc = null;
    humGain = null;
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.08);
      osc.stop(ctx.currentTime + 0.1);
    } catch (_) {}
  }
}

let lastRatchetTs = 0;

export function playBreakerFlip() {
  playBreakerSnapAudio();
  const h = getHapticsPlugin();
  if (!h) return;
  h.impact({ style: 'HEAVY' }).catch(() => {});
  setTimeout(() => {
    h.impact({ style: 'MEDIUM' }).catch(() => {});
  }, 55);
}

export function playSnapClip() {
  const ctx = ensureAudioCtx();
  if (ctx) {
    try {
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, t0);
      osc.frequency.exponentialRampToValueAtTime(240, t0 + 0.03);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.06, t0 + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.035);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.04);
    } catch (_) {}
  }
  const h = getHapticsPlugin();
  if (!h) return;
  h.impact({ style: 'MEDIUM' }).catch(() => {});
}

export function playFaultTrip() {
  playFaultArcAudio();
  const h = getHapticsPlugin();
  if (!h) return;
  h.notification({ type: 'ERROR' }).catch(() => {});
  setTimeout(() => h.impact({ style: 'HEAVY' }).catch(() => {}), 65);
  setTimeout(() => h.impact({ style: 'LIGHT' }).catch(() => {}), 140);
}

export function playBlocked() {
  const h = getHapticsPlugin();
  if (!h) return;
  h.notification({ type: 'WARNING' }).catch(() => {});
}

export function playRatchetTick(tightnessRatio = 0.5) {
  const now = performance.now();
  if (now - lastRatchetTs < 45) return;
  lastRatchetTs = now;
  const ctx = ensureAudioCtx();
  if (ctx) {
    try {
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(900 + tightnessRatio * 550, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.03, t0 + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.018);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.022);
    } catch (_) {}
  }
  const h = getHapticsPlugin();
  if (!h) return;
  const style = tightnessRatio >= 0.72 ? 'MEDIUM' : 'LIGHT';
  h.impact({ style }).catch(() => {});
}

export function playDoorbellChime() {
  playSnapClip();
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime;
    [
      { freq: 659.25, start: 0, dur: 0.34 },
      { freq: 523.25, start: 0.24, dur: 0.52 }
    ].forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0 + start);
      gain.gain.setValueAtTime(0.001, t0 + start);
      gain.gain.exponentialRampToValueAtTime(0.24, t0 + start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + start);
      osc.stop(t0 + start + dur + 0.02);
    });
  } catch (_) {}
}
