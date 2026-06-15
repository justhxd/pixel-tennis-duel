import { getPointLabel } from "./model.js";

const HIT_EVENT_BY_LABEL = {
  WEAK: "hit-weak",
  LATE: "hit-weak",
  GOOD: "hit-good",
  PERFECT: "hit-perfect",
  CHARGE: "hit-charge",
  MAX: "hit-max",
  SPECIAL: "hit-special",
};

const POINT_MESSAGES = new Set([
  "ACE",
  "ADVANTAGE",
  "DEUCE",
  "DOUBLE BOUNCE",
  "MISS",
  "OUT",
  "RIVAL MISS",
]);

export const AUDIO_MIX = {
  masterGain: 0.9,
  musicGain: 0.16,
  musicDuckGain: 0.055,
  duckSeconds: 0.26,
  tempoBpm: 152,
  scheduleAheadSeconds: 0.42,
  schedulerIntervalMs: 90,
};

const MUSIC_PATTERN_LENGTH = 32;
const MUSIC_STEP_SECONDS = 60 / AUDIO_MIX.tempoBpm / 2;
const MUSIC_MELODY = [
  784, null, 880, 988, 1046, null, 988, 880,
  784, null, 659, 784, 880, null, 988, null,
  880, null, 988, 1175, 1319, null, 1175, 988,
  880, 784, 880, 988, 1046, null, 988, null,
];
const MUSIC_BASS = [
  196, null, 196, null, 247, null, 247, null,
  220, null, 220, null, 294, null, 294, null,
  196, null, 196, null, 262, null, 262, null,
  247, null, 220, null, 196, null, 196, null,
];
const MUSIC_PERCUSSION = [
  "kick", "hat", null, "hat", "snare", "hat", null, "hat",
  "kick", "hat", null, "hat", "snare", "hat", null, "hat",
  "kick", "hat", null, "hat", "snare", "hat", null, "hat",
  "kick", "hat", "kick", "hat", "snare", "hat", null, "hat",
];
const MUSIC_DUCK_EVENTS = new Set([
  "ball-bounce",
  "game-win",
  "hit-charge",
  "hit-good",
  "hit-max",
  "hit-perfect",
  "hit-rival",
  "hit-special",
  "hit-weak",
  "match-win",
  "point-score",
  "serve-release",
  "special-impact",
  "special-start",
  "swing-miss",
]);

export function getMusicStep(step) {
  const index = modulo(step, MUSIC_PATTERN_LENGTH);
  return {
    index,
    accent: index % 8 === 0,
    melody: MUSIC_MELODY[index],
    bass: MUSIC_BASS[index],
    percussion: MUSIC_PERCUSSION[index],
  };
}

export function shouldDuckMusic(type) {
  return MUSIC_DUCK_EVENTS.has(type);
}

export function createAudioState() {
  return {
    muted: false,
    unlocked: false,
    lastHitKey: "",
    lastRivalHitKey: "",
    lastBounceKey: "",
    lastChargeBucket: 0,
    lastCinematicKey: "",
    lastPointKey: "",
    lastPointLabel: "",
    lastRallyKey: "",
    lastResultKey: "",
    lastServePhase: "idle",
    lastEvents: [],
    musicEnabled: true,
  };
}

export function collectSoundEvents(state, audioState = createAudioState()) {
  if (!state) return [];

  const events = [];
  collectHitEvent(state, audioState, events);
  collectRivalHitEvent(state, audioState, events);
  collectBounceEvent(state, audioState, events);
  collectChargeEvent(state, audioState, events);
  collectCinematicEvent(state, audioState, events);
  collectPointLabelEvent(state, audioState, events);
  collectRallyEvent(state, audioState, events);
  collectScoreEvent(state, audioState, events);
  collectServeEvent(state, audioState, events);
  audioState.lastEvents = events.map((event) => event.type);
  return events;
}

export function createGameAudio(options = {}) {
  const audioState = createAudioState();
  const env = options.window ?? globalThis;
  const volume = options.volume ?? AUDIO_MIX.masterGain;
  let context = null;
  let master = null;
  let sfxBus = null;
  let musicBus = null;
  let musicTimer = null;
  let musicStep = 0;
  let nextMusicTime = 0;

  function ensureContext() {
    if (audioState.muted) return null;
    if (context) return context;
    const AudioContextClass = options.AudioContext ?? env.AudioContext ?? env.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    master = context.createGain();
    sfxBus = context.createGain();
    musicBus = context.createGain();
    master.gain.setValueAtTime(volume, context.currentTime);
    sfxBus.gain.setValueAtTime(1, context.currentTime);
    musicBus.gain.setValueAtTime(AUDIO_MIX.musicGain, context.currentTime);
    sfxBus.connect(master);
    musicBus.connect(master);
    master.connect(context.destination);
    return context;
  }

  function unlock() {
    const current = ensureContext();
    if (!current) return false;
    const wasUnlocked = audioState.unlocked;
    audioState.unlocked = true;
    if (current.state === "suspended" && current.resume) {
      current.resume()
        .then(() => {
          if (!wasUnlocked && !audioState.muted) {
            playSound(current, sfxBus, "audio-on", { intensity: 0.65 });
          }
          startMusic();
        })
        .catch(() => {});
    } else if (!wasUnlocked && !audioState.muted) {
      playSound(current, sfxBus, "audio-on", { intensity: 0.65 });
      startMusic();
    }
    return true;
  }

  function play(type, event = {}) {
    if (audioState.muted) return false;
    const current = ensureContext();
    if (!current || !sfxBus) return false;
    if (current.state === "suspended" && audioState.unlocked && current.resume) {
      current.resume()
        .then(() => {
          playSound(current, sfxBus, type, event);
          duckMusicFor(type);
          startMusic();
        })
        .catch(() => {});
      return true;
    }
    playSound(current, sfxBus, type, event);
    duckMusicFor(type);
    return true;
  }

  function sync(state) {
    if (!audioState.unlocked) return [];
    const events = collectSoundEvents(state, audioState);
    if (audioState.muted) return events;
    for (const event of events) {
      play(event.type, event);
    }
    return events;
  }

  function setMuted(muted) {
    audioState.muted = Boolean(muted);
    if (master && context) {
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(audioState.muted ? 0 : volume, context.currentTime, 0.02);
    }
    if (audioState.muted) {
      stopMusic();
    } else if (audioState.unlocked) {
      startMusic();
    }
    return audioState.muted;
  }

  function startMusic() {
    const current = ensureContext();
    if (!current || !musicBus || audioState.muted || !audioState.musicEnabled) return false;
    if (musicTimer) return true;
    nextMusicTime = Math.max(nextMusicTime, current.currentTime + 0.04);
    scheduleMusic();
    return true;
  }

  function stopMusic() {
    if (musicTimer && typeof env.clearTimeout === "function") {
      env.clearTimeout(musicTimer);
    }
    musicTimer = null;
    nextMusicTime = 0;
  }

  function scheduleMusic() {
    if (!context || !musicBus || audioState.muted || !audioState.musicEnabled) {
      musicTimer = null;
      return;
    }

    const horizon = context.currentTime + AUDIO_MIX.scheduleAheadSeconds;
    while (nextMusicTime < horizon) {
      scheduleMusicStep(context, musicBus, nextMusicTime, musicStep);
      nextMusicTime += MUSIC_STEP_SECONDS;
      musicStep += 1;
    }

    if (typeof env.setTimeout === "function") {
      musicTimer = env.setTimeout(() => {
        musicTimer = null;
        scheduleMusic();
      }, AUDIO_MIX.schedulerIntervalMs);
    }
  }

  function duckMusicFor(type) {
    if (!shouldDuckMusic(type) || !context || !musicBus || audioState.muted) return;
    const now = context.currentTime;
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setTargetAtTime(AUDIO_MIX.musicDuckGain, now, 0.012);
    musicBus.gain.setTargetAtTime(AUDIO_MIX.musicGain, now + AUDIO_MIX.duckSeconds, 0.14);
  }

  return {
    get muted() {
      return audioState.muted;
    },
    get unlocked() {
      return audioState.unlocked;
    },
    state: audioState,
    sync,
    unlock,
    play,
    setMuted,
    startMusic,
    toggleMuted() {
      return setMuted(!audioState.muted);
    },
  };
}

function collectHitEvent(state, audioState, events) {
  const label = state.feedback?.timer > 0 ? state.feedback.hitLabel : "";
  const type = HIT_EVENT_BY_LABEL[label];
  if (!type) return;
  const key = [
    state.pointNumber ?? 0,
    state.rally ?? 0,
    label,
    state.ball?.lastHitBy ?? "",
    round(state.ball?.targetX ?? state.ball?.x),
    round(state.ball?.targetY ?? state.ball?.y),
  ].join(":");
  if (key === audioState.lastHitKey) return;
  audioState.lastHitKey = key;
  events.push({ type, label, actor: state.ball?.lastHitBy ?? "player", intensity: hitIntensity(label) });
}

function collectRivalHitEvent(state, audioState, events) {
  const ball = state.ball ?? {};
  if ((state.rally ?? 0) <= 0) return;
  if (state.cinematic?.kind === "special") return;
  if (ball.lastHitBy !== "rival" || ball.phase !== "flying" || ball.spin === "serve") return;
  const key = [
    state.pointNumber ?? 0,
    state.rally ?? 0,
    round(ball.startX ?? ball.x),
    round(ball.startY ?? ball.y),
    round(ball.targetX ?? ball.x),
    round(ball.targetY ?? ball.y),
    ball.spin ?? "",
  ].join(":");
  if (key === audioState.lastRivalHitKey) return;
  audioState.lastRivalHitKey = key;
  events.push({ type: "hit-rival", actor: "rival", intensity: 0.74 });
}

function collectBounceEvent(state, audioState, events) {
  const ball = state.ball ?? {};
  if (ball.phase !== "bounced" || (ball.bounces ?? 0) <= 0) return;
  const key = [
    state.pointNumber ?? 0,
    state.rally ?? 0,
    ball.lastHitBy ?? "",
    ball.bounces ?? 0,
    round(ball.targetX ?? ball.x),
    round(ball.targetY ?? ball.y),
    Boolean(ball.special),
  ].join(":");
  if (key === audioState.lastBounceKey) return;
  audioState.lastBounceKey = key;
  events.push({
    type: ball.special ? "special-impact" : "ball-bounce",
    actor: ball.lastHitBy ?? "player",
    intensity: ball.special ? 1.2 : Math.max(0.45, Math.min(1, (ball.pressure ?? 1) * 0.6)),
  });
}

function collectChargeEvent(state, audioState, events) {
  const charging = Boolean(state.player?.charging);
  const charge = clamp(state.player?.charge ?? 0, 0, 1);
  const bucket = charging ? Math.floor(charge * 4 + 0.0001) : 0;
  if (bucket > audioState.lastChargeBucket) {
    events.push({ type: "charge-tick", bucket, charge, intensity: 0.5 + bucket * 0.16 });
  }
  audioState.lastChargeBucket = bucket;
}

function collectCinematicEvent(state, audioState, events) {
  const cinematic = state.cinematic;
  if (!cinematic?.kind) return;
  const key = [
    cinematic.kind,
    cinematic.winner ?? "",
    state.pointNumber ?? 0,
    state.rally ?? 0,
    state.games?.player ?? 0,
    state.games?.rival ?? 0,
  ].join(":");
  if (key === audioState.lastCinematicKey) return;
  audioState.lastCinematicKey = key;
  if (cinematic.kind === "special") {
    events.push({ type: "special-start", actor: cinematic.winner ?? "player", intensity: 1 });
  }
}

function collectPointLabelEvent(state, audioState, events) {
  if (state.gameWinner || state.matchWinner) {
    audioState.lastPointLabel = "";
    return;
  }
  const label = getPointLabel(state);
  if (label === audioState.lastPointLabel) return;
  audioState.lastPointLabel = label;
  if (!label) return;
  if (label.includes("MATCH POINT")) {
    events.push({ type: "match-point", label, intensity: 1 });
  } else if (label.includes("GAME POINT")) {
    events.push({ type: "game-point", label, intensity: 0.85 });
  }
}

function collectRallyEvent(state, audioState, events) {
  const label = state.feedback?.rallyTimer > 0 ? state.feedback.rallyLabel : "";
  if (!label) return;
  const key = `${state.pointNumber ?? 0}:${label}`;
  if (key === audioState.lastRallyKey) return;
  audioState.lastRallyKey = key;
  events.push({ type: "rally-milestone", label, intensity: 0.8 });
}

function collectScoreEvent(state, audioState, events) {
  if (state.matchWinner) {
    const key = `match:${state.matchWinner}:${state.games?.player ?? 0}:${state.games?.rival ?? 0}`;
    if (key !== audioState.lastResultKey) {
      audioState.lastResultKey = key;
      events.push({ type: "match-win", actor: state.matchWinner, intensity: 1.2 });
    }
    return;
  }

  if (state.gameWinner) {
    const key = `game:${state.gameWinner}:${state.games?.player ?? 0}:${state.games?.rival ?? 0}`;
    if (key !== audioState.lastResultKey) {
      audioState.lastResultKey = key;
      events.push({ type: "game-win", actor: state.gameWinner, intensity: 1 });
    }
    return;
  }

  const message = state.message ?? "";
  if (state.pointPause > 0 && POINT_MESSAGES.has(message)) {
    const key = `${state.pointNumber ?? 0}:${message}:${state.pointScore?.player ?? ""}:${state.pointScore?.rival ?? ""}`;
    if (key !== audioState.lastPointKey) {
      audioState.lastPointKey = key;
      events.push({ type: "point-score", reason: message, intensity: message === "ACE" ? 1 : 0.72 });
    }
  }
}

function collectServeEvent(state, audioState, events) {
  const serveCountdown = state.serveCountdown ?? 0;
  const ball = state.ball ?? {};
  const phase = serveCountdown > 0
    ? "counting"
    : ball.spin === "serve" && ball.phase === "flying" ? "released" : "idle";
  if (phase === audioState.lastServePhase) return;
  if (phase === "counting") {
    events.push({ type: "serve-ready", actor: state.server ?? "rival", intensity: 0.5 });
  } else if (phase === "released" && audioState.lastServePhase === "counting") {
    events.push({ type: "serve-release", actor: state.server ?? ball.lastHitBy ?? "rival", intensity: 0.75 });
  }
  audioState.lastServePhase = phase;
}

function playSound(context, master, type, event) {
  const now = context.currentTime + 0.004;
  switch (type) {
    case "audio-on":
      audioOn(context, master, now);
      break;
    case "swing-miss":
      swingMiss(context, master, now);
      break;
    case "hit-weak":
      racketSnap(context, master, now, 150, 0.09, 0.64);
      break;
    case "hit-rival":
      racketSnap(context, master, now, 185, 0.095, event.intensity ?? 0.74);
      break;
    case "hit-good":
      racketSnap(context, master, now, 225, 0.11, 0.82);
      tone(context, master, now + 0.014, 430, 0.065, { gain: 0.07, type: "triangle" });
      break;
    case "hit-perfect":
      racketSnap(context, master, now, 310, 0.13, 1.02);
      sparkle(context, master, now + 0.026, 720, 0.17, 0.12);
      break;
    case "hit-charge":
      racketSnap(context, master, now, 265, 0.14, 1.04);
      sweep(context, master, now, 310, 560, 0.15, 0.12);
      break;
    case "hit-max":
      racketSnap(context, master, now, 335, 0.16, 1.18);
      sweep(context, master, now, 360, 850, 0.22, 0.15);
      break;
    case "hit-special":
      specialImpact(context, master, now, event.intensity ?? 1);
      break;
    case "ball-bounce":
      courtBounce(context, master, now, event.intensity ?? 0.7);
      break;
    case "special-impact":
      specialImpact(context, master, now, event.intensity ?? 1.1);
      break;
    case "charge-tick":
      chargeTick(context, master, now, event.bucket ?? 1);
      break;
    case "special-start":
      specialStart(context, master, now, event.actor);
      break;
    case "game-point":
      warningChime(context, master, now, 0.85);
      break;
    case "match-point":
      warningChime(context, master, now, 1.08);
      break;
    case "rally-milestone":
      rallyChime(context, master, now);
      break;
    case "point-score":
      pointChime(context, master, now, event.reason);
      break;
    case "game-win":
      resultStinger(context, master, now, event.actor, false);
      break;
    case "match-win":
      resultStinger(context, master, now, event.actor, true);
      break;
    case "serve-ready":
      serveReady(context, master, now);
      break;
    case "serve-release":
      racketSnap(context, master, now, 205, 0.095, 0.5);
      break;
    default:
      tone(context, master, now, 360, 0.08, { gain: 0.04, type: "triangle" });
  }
}

function scheduleMusicStep(context, destination, start, stepIndex) {
  const step = getMusicStep(stepIndex);
  if (step.bass) {
    tone(context, destination, start, step.bass, MUSIC_STEP_SECONDS * 1.6, {
      type: "triangle",
      gain: step.accent ? 0.065 : 0.044,
      endFrequency: step.bass * 0.98,
    });
  }

  if (step.melody) {
    const melodyDelay = step.index % 2 === 0 ? 0.018 : 0;
    tone(context, destination, start + melodyDelay, step.melody, MUSIC_STEP_SECONDS * 0.82, {
      type: "square",
      gain: step.accent ? 0.062 : 0.046,
      endFrequency: step.melody * 1.005,
    });
  }

  if (step.percussion === "kick") {
    tone(context, destination, start, 92, 0.075, {
      type: "triangle",
      gain: 0.075,
      endFrequency: 48,
    });
  } else if (step.percussion === "snare") {
    noise(context, destination, start, 0.05, 0.045, 1600, "bandpass");
  } else if (step.percussion === "hat") {
    noise(context, destination, start, 0.025, 0.025, 4200, "highpass");
  }
}

function racketSnap(context, destination, start, pitch, duration, intensity) {
  noise(context, destination, start, duration * 0.66, 0.14 * intensity, 1900, "bandpass");
  tone(context, destination, start, pitch, duration, {
    type: "square",
    gain: 0.09 * intensity,
    endFrequency: pitch * 0.55,
  });
}

function courtBounce(context, destination, start, intensity) {
  tone(context, destination, start, 105, 0.075, {
    type: "triangle",
    gain: 0.12 * intensity,
    endFrequency: 68,
  });
  noise(context, destination, start, 0.045, 0.065 * intensity, 520, "lowpass");
}

function audioOn(context, destination, start) {
  tone(context, destination, start, 520, 0.06, { type: "triangle", gain: 0.045, endFrequency: 620 });
  tone(context, destination, start + 0.055, 780, 0.08, { type: "triangle", gain: 0.04 });
}

function swingMiss(context, destination, start) {
  noise(context, destination, start, 0.055, 0.045, 1200, "bandpass");
  tone(context, destination, start + 0.01, 260, 0.065, { type: "triangle", gain: 0.026, endFrequency: 180 });
}

function chargeTick(context, destination, start, bucket) {
  const pitch = 380 + bucket * 118;
  tone(context, destination, start, pitch, 0.06, { type: "square", gain: 0.045, endFrequency: pitch * 1.18 });
  tone(context, destination, start + 0.025, pitch * 1.5, 0.052, { type: "triangle", gain: 0.025 });
}

function specialStart(context, destination, start, actor) {
  voiceBark(context, destination, start, actor, 0.9);
  sweep(context, destination, start + 0.05, 190, 980, 0.46, 0.1);
  sparkle(context, destination, start + 0.2, 940, 0.32, 0.08);
  noise(context, destination, start + 0.08, 0.3, 0.08, 1400, "bandpass");
}

function specialImpact(context, destination, start, intensity) {
  tone(context, destination, start, 80, 0.22, { type: "sawtooth", gain: 0.1 * intensity, endFrequency: 45 });
  noise(context, destination, start, 0.12, 0.12 * intensity, 1100, "bandpass");
  sparkle(context, destination, start + 0.035, 780, 0.18, 0.09 * intensity);
}

function warningChime(context, destination, start, intensity) {
  tone(context, destination, start, 480, 0.13, { type: "triangle", gain: 0.055 * intensity });
  tone(context, destination, start + 0.12, 640, 0.16, { type: "triangle", gain: 0.052 * intensity });
}

function rallyChime(context, destination, start) {
  [520, 660, 820].forEach((pitch, index) => {
    tone(context, destination, start + index * 0.055, pitch, 0.08, { type: "triangle", gain: 0.034 });
  });
}

function pointChime(context, destination, start, reason) {
  const wonPitch = reason === "ACE" || reason === "RIVAL MISS" ? 580 : 360;
  tone(context, destination, start, wonPitch, 0.12, { type: "triangle", gain: 0.055 });
  tone(context, destination, start + 0.095, wonPitch * 0.75, 0.12, { type: "square", gain: 0.028 });
}

function resultStinger(context, destination, start, actor, match) {
  const playerWin = actor === "player";
  const pitches = playerWin ? [420, 540, 680, 860] : [360, 300, 420, 260];
  pitches.forEach((pitch, index) => {
    tone(context, destination, start + index * 0.085, pitch, match ? 0.22 : 0.16, {
      type: index % 2 ? "triangle" : "square",
      gain: match ? 0.064 : 0.048,
    });
  });
  if (match) {
    sparkle(context, destination, start + 0.26, playerWin ? 960 : 520, 0.38, 0.075);
  }
}

function serveReady(context, destination, start) {
  tone(context, destination, start, 190, 0.1, { type: "triangle", gain: 0.026, endFrequency: 230 });
  noise(context, destination, start, 0.12, 0.025, 700, "bandpass");
}

function voiceBark(context, destination, start, actor, intensity) {
  const base = actor === "rival" ? 135 : 168;
  const formant = actor === "rival" ? 760 : 920;
  tone(context, destination, start, base, 0.18, { type: "sawtooth", gain: 0.045 * intensity, endFrequency: base * 1.16 });
  tone(context, destination, start + 0.018, base * 2, 0.16, { type: "square", gain: 0.02 * intensity });
  noise(context, destination, start + 0.01, 0.12, 0.045 * intensity, formant, "bandpass");
}

function sparkle(context, destination, start, pitch, duration, gain) {
  tone(context, destination, start, pitch, duration, { type: "triangle", gain, endFrequency: pitch * 1.35 });
  tone(context, destination, start + duration * 0.35, pitch * 1.5, duration * 0.62, { type: "triangle", gain: gain * 0.55 });
}

function sweep(context, destination, start, from, to, duration, gain) {
  tone(context, destination, start, from, duration, { type: "sawtooth", gain, endFrequency: to });
}

function tone(context, destination, start, frequency, duration, options = {}) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = options.type ?? "square";
  oscillator.frequency.setValueAtTime(frequency, start);
  if (options.endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, options.endFrequency), start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(options.gain ?? 0.04, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function noise(context, destination, start, duration, gainValue, frequency, filterType) {
  const frameCount = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, frameCount, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < frameCount; index += 1) {
    const decay = 1 - index / frameCount;
    data[index] = (Math.random() * 2 - 1) * decay;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  filter.type = filterType;
  filter.frequency.setValueAtTime(frequency, start);
  filter.Q.setValueAtTime(filterType === "bandpass" ? 7 : 1.2, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainValue, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.buffer = buffer;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  source.start(start);
  source.stop(start + duration + 0.02);
}

function hitIntensity(label) {
  if (label === "SPECIAL" || label === "MAX") return 1;
  if (label === "PERFECT") return 0.86;
  if (label === "CHARGE") return 0.78;
  if (label === "GOOD") return 0.64;
  return 0.44;
}

function round(value) {
  return Number.isFinite(value) ? Math.round(value) : 0;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function modulo(value, length) {
  return ((value % length) + length) % length;
}
