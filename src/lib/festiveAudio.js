// Synthesized Christmas sound effects via Web Audio API (respects mute setting)

const MUTE_KEY = 'ss_sound_muted';

export function isSoundMuted() {
  return localStorage.getItem(MUTE_KEY) === 'true';
}

export function setSoundMuted(muted) {
  localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
}

function getAudioContext() {
  if (isSoundMuted()) return null;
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

function playBellTone(ctx, freq, startTime, duration = 0.35, gainPeak = 0.16) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, startTime);

  // Metallic bell overtone
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2.41, startTime);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(gainPeak * 0.28, startTime);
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

// Plays a cheerful "Jingle Bells" phrase ("Jingle bells, jingle bells, jingle all the way!")
export function playJingleBellsMelody() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;
  // E5, E5, E5,  E5, E5, E5,  E5, G5, C5, D5, E5
  const notes = [
    { f: 659.25, t: 0.0, d: 0.18 },
    { f: 659.25, t: 0.2, d: 0.18 },
    { f: 659.25, t: 0.4, d: 0.34 },

    { f: 659.25, t: 0.8, d: 0.18 },
    { f: 659.25, t: 1.0, d: 0.18 },
    { f: 659.25, t: 1.2, d: 0.34 },

    { f: 659.25, t: 1.6, d: 0.18 },
    { f: 783.99, t: 1.8, d: 0.18 },
    { f: 523.25, t: 2.0, d: 0.22 },
    { f: 587.33, t: 2.24, d: 0.18 },
    { f: 659.25, t: 2.46, d: 0.55 },
  ];

  notes.forEach((n) => playBellTone(ctx, n.f, now + n.t, n.d, 0.15));
}

// Quick sparkle chime when clicking a mystery box or submitting
export function playSparkleChime() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  playBellTone(ctx, 783.99, now, 0.18, 0.12);
  playBellTone(ctx, 1046.5, now + 0.09, 0.28, 0.14);
}

// Countdown tick (3, 2, 1)
export function playCountdownTick(isFinal = false) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  playBellTone(ctx, isFinal ? 1046.5 : 587.33, now, isFinal ? 0.45 : 0.2, 0.16);
}

// Joyful Grand Reveal chord arpeggio
export function playRevealFanfare() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  chord.forEach((freq, idx) => {
    playBellTone(ctx, freq, now + idx * 0.08, 0.55, 0.15);
  });
}
