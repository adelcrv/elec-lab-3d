/**
 * Capacitor Native Haptics Engine ported from C:\eleclab\src\haptics\hapticEngine.ts
 * Maps mechanical breaker snaps, screw ratchet ticks, trip shocks, and blocked knocks
 * to @capacitor/haptics (and degrades to safe no-op in desktop browsers).
 */

function getHapticsPlugin() {
  return window.Capacitor?.Plugins?.Haptics ?? null;
}

let lastRatchetTs = 0;

export function playBreakerFlip() {
  const h = getHapticsPlugin();
  if (!h) return;
  h.impact({ style: 'HEAVY' }).catch(() => {});
  setTimeout(() => {
    h.impact({ style: 'MEDIUM' }).catch(() => {});
  }, 55);
}

export function playSnapClip() {
  const h = getHapticsPlugin();
  if (!h) return;
  h.impact({ style: 'MEDIUM' }).catch(() => {});
}

export function playFaultTrip() {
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
  const h = getHapticsPlugin();
  if (!h) return;
  const now = performance.now();
  if (now - lastRatchetTs < 45) return;
  lastRatchetTs = now;
  const style = tightnessRatio >= 0.72 ? 'MEDIUM' : 'LIGHT';
  h.impact({ style }).catch(() => {});
}

let bellAudioCtx = null;
export function playDoorbellChime() {
  playSnapClip();
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!bellAudioCtx) bellAudioCtx = new AudioCtx();
    if (bellAudioCtx.state === 'suspended') bellAudioCtx.resume().catch(() => {});
    const t0 = bellAudioCtx.currentTime;
    [
      { freq: 659.25, start: 0, dur: 0.34 },
      { freq: 523.25, start: 0.24, dur: 0.52 }
    ].forEach(({ freq, start, dur }) => {
      const osc = bellAudioCtx.createOscillator();
      const gain = bellAudioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0 + start);
      gain.gain.setValueAtTime(0.001, t0 + start);
      gain.gain.exponentialRampToValueAtTime(0.24, t0 + start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + start + dur);
      osc.connect(gain);
      gain.connect(bellAudioCtx.destination);
      osc.start(t0 + start);
      osc.stop(t0 + start + dur + 0.02);
    });
  } catch (_) {}
}
