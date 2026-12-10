import soundtrack from './assets/audio/live-glide.ogg';

const loadClip = import.meta.glob('./assets/audio/*.wav', { query: '?inline', import: 'default' });
const preference = 'bito.audio.enabled';
const decoded = new Map();
const activeClips = new Set();
let enabled = true;
let liveRound = false;
let music;
let context;
let output;
let lastCueAt = -Infinity;
let audioRevision = 0;

try { enabled = localStorage.getItem(preference) !== 'off'; } catch { /* Private browsing. */ }

export function updateSoundControls(root = document) {
  for (const button of root.querySelectorAll('[data-sound-toggle]')) {
    button.setAttribute('aria-pressed', String(enabled));
    button.querySelector('[data-sound-label]').textContent = enabled ? 'On' : 'Off';
  }
}

function unlockAudio() {
  if (!enabled) return;
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (AudioContext && !context) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = .32;
    output.connect(context.destination);
  }
  if (context?.state === 'suspended') void context.resume().catch(() => {});
}

export function playSound(cue) {
  if (!enabled || !context || document.hidden) return;
  const now = performance.now();
  if ((cue === 'tap' || cue === 'close') && now - lastCueAt < 80) return;
  lastCueAt = now;
  if (!decoded.has(cue)) {
    const clip = loadClip[`./assets/audio/${cue}.wav`]().then((url) => fetch(url))
      .then((response) => response.arrayBuffer()).then((bytes) => context.decodeAudioData(bytes));
    decoded.set(cue, clip);
  }
  const revision = audioRevision;
  void decoded.get(cue).then((buffer) => {
    if (!enabled || revision !== audioRevision || context.state !== 'running' || document.hidden) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(output);
    if (cue === 'warning' || cue === 'success' || cue === 'failure') {
      for (const playing of activeClips) playing.stop();
    }
    activeClips.add(source);
    source.onended = () => { source.disconnect(); activeClips.delete(source); };
    source.start();
  }).catch(() => decoded.delete(cue));
}

function updateMusic() {
  if (!liveRound || !enabled || document.hidden) {
    music?.pause();
    return;
  }
  if (!music) {
    music = new Audio(soundtrack);
    music.loop = true;
    music.volume = .15;
  }
  if (music.paused) void music.play().catch(() => { /* Retry on the next user interaction. */ });
}

export function setLiveGameAudio(playing) {
  if (playing === liveRound) return;
  liveRound = playing;
  updateMusic();
  if (!playing && music) music.currentTime = 0;
}

function toggleSound() {
  enabled = !enabled;
  audioRevision += 1;
  try { localStorage.setItem(preference, enabled ? 'on' : 'off'); } catch { /* Private browsing. */ }
  updateSoundControls();
  if (enabled) {
    unlockAudio();
    playSound('select');
  } else {
    for (const source of activeClips) source.stop();
  }
  updateMusic();
}

const quiet = 'button:disabled, [aria-disabled="true"], [data-audio-outcome], #check-answer, [data-check-uml], [data-finish-review], [data-week-slot][data-availability]';
const opens = '[data-account-open], [data-reset-progress], [data-week-choose], [data-week-event], [data-action="hint"]';

export function connectAudio() {
  updateSoundControls();
  document.addEventListener('click', (event) => {
    if (!event.isTrusted) return;
    const control = event.target.closest?.('button, a[href], summary, input, select, textarea, [role="button"]');
    if (!control) return;
    if (control.matches('[data-sound-toggle]')) { toggleSound(); return; }
    unlockAudio();
    updateMusic();
    if (control.matches(quiet) || control.closest('form[method="dialog"]') || control.matches('[data-plan-close], input, select, textarea')) return;
    if (control.matches('summary')) {
      playSound(control.parentElement.open ? 'close' : 'open');
    } else if (control.matches(opens)) {
      playSound(control.getAttribute('aria-expanded') === 'true' ? 'close' : 'open');
    } else if (control.matches('[data-review="reveal"]')) {
      playSound('open');
    } else {
      playSound(control.matches('[data-review="known"]') ? 'confirm' : 'tap');
    }
  }, true);
  document.addEventListener('change', (event) => {
    if (!event.isTrusted || !event.target.matches('select, input[type="radio"], input[type="checkbox"], input[type="range"]')) return;
    unlockAudio();
    updateMusic();
    playSound('select');
  }, true);
  document.addEventListener('close', (event) => {
    if (event.target.matches?.('dialog')) playSound('close');
  }, true);
  document.addEventListener('visibilitychange', updateMusic);
  window.addEventListener('pagehide', () => music?.pause());
  window.addEventListener('pageshow', updateMusic);
}
