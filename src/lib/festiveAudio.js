// Continuous always-on background audio engine (no UI controls or song labels)

const MUTE_KEY = 'ss_sound_muted';
localStorage.removeItem(MUTE_KEY);

let loopIntervalId = null;
let melodyStarted = false;
let resumeWatchdogId = null;

function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!window.__ssAudioCtx) {
    window.__ssAudioCtx = new AudioCtx();
  }
  if (window.__ssAudioCtx.state === 'suspended') {
    window.__ssAudioCtx.resume().catch(() => {});
  }
  return window.__ssAudioCtx;
}

function playBellTone(ctx, freq, startTime, duration = 0.35, gainPeak = 0.14) {
  if (ctx.state !== 'running') return;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  const overtoneGain = ctx.createGain();

  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, startTime);

  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2.41, startTime);

  overtoneGain.gain.setValueAtTime(gainPeak * 0.25, startTime);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.45);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc1.connect(gain);
  osc2.connect(overtoneGain);
  overtoneGain.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + duration + 0.02);
  osc2.stop(startTime + duration + 0.02);
}

export function playJingleBellsMelody() {
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  const now = ctx.currentTime + 0.02;
  const notes = [
    { f: 659.25, t: 0.0, d: 0.18 },
    { f: 659.25, t: 0.22, d: 0.18 },
    { f: 659.25, t: 0.44, d: 0.36 },

    { f: 659.25, t: 0.88, d: 0.18 },
    { f: 659.25, t: 1.1, d: 0.18 },
    { f: 659.25, t: 1.32, d: 0.36 },

    { f: 659.25, t: 1.76, d: 0.18 },
    { f: 783.99, t: 1.98, d: 0.18 },
    { f: 523.25, t: 2.2, d: 0.22 },
    { f: 587.33, t: 2.44, d: 0.18 },
    { f: 659.25, t: 2.68, d: 0.56 },

    { f: 698.46, t: 3.36, d: 0.18 },
    { f: 698.46, t: 3.58, d: 0.18 },
    { f: 698.46, t: 3.8, d: 0.22 },
    { f: 698.46, t: 4.04, d: 0.18 },

    { f: 698.46, t: 4.28, d: 0.18 },
    { f: 659.25, t: 4.5, d: 0.18 },
    { f: 659.25, t: 4.72, d: 0.18 },
    { f: 659.25, t: 4.94, d: 0.18 },

    { f: 783.99, t: 5.18, d: 0.18 },
    { f: 783.99, t: 5.4, d: 0.18 },
    { f: 698.46, t: 5.62, d: 0.18 },
    { f: 587.33, t: 5.84, d: 0.18 },
    { f: 523.25, t: 6.06, d: 0.65 },
  ];

  notes.forEach((n) => playBellTone(ctx, n.f, now + n.t, n.d, 0.13));
}

function tryStartLoopNow() {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'running' && !melodyStarted) {
    melodyStarted = true;
    playJingleBellsMelody();
    if (loopIntervalId) clearInterval(loopIntervalId);
    loopIntervalId = setInterval(() => {
      const c = getAudioContext();
      if (c && c.state === 'running') {
        playJingleBellsMelody();
      }
    }, 7200);
  }
}

export function ensureContinuousSoundStarted() {
  tryStartLoopNow();

  if (!resumeWatchdogId) {
    resumeWatchdogId = setInterval(() => {
      tryStartLoopNow();
    }, 600);
  }

  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().then(() => {
        tryStartLoopNow();
      }).catch(() => {});
    } else {
      tryStartLoopNow();
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('mousedown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

export function playSparkleChime() {
  ensureContinuousSoundStarted();
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime + 0.01;
  playBellTone(ctx, 783.99, now, 0.18, 0.12);
  playBellTone(ctx, 1046.5, now + 0.09, 0.28, 0.14);
}

export function playCountdownTick(isFinal = false) {
  ensureContinuousSoundStarted();
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime + 0.01;
  playBellTone(ctx, isFinal ? 1046.5 : 587.33, now, isFinal ? 0.45 : 0.2, 0.16);
}

export function playRevealFanfare() {
  ensureContinuousSoundStarted();
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime + 0.01;
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  chord.forEach((freq, idx) => {
    playBellTone(ctx, freq, now + idx * 0.08, 0.55, 0.15);
  });
}
