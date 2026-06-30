import { createInitialState } from "./game/model.js";
import { createInput } from "./game/input.js";
import { renderGame, renderLoadingScreen } from "./game/render.js";
import { AI_LEVEL_OPTIONS, DEFAULT_AI_LEVEL, FIXED_TIMESTEP_SECONDS, GAME_HEIGHT, GAME_WIDTH, INPUT_BUFFER_SECONDS } from "./game/constants.js";
import { canHitBall, cinematicBlocksPlay, dismissCoach, hitBall, movePlayer, restartMatch, stepBall, stepCharge, stepRival, togglePause, tryChargeHit, updateShotPreview } from "./game/model.js";
import { DEFAULT_CHARACTER_ID, loadGameAssets, PLAYER_CHARACTER_OPTIONS } from "./game/assets.js";
import { createGameAudio } from "./game/audio.js";

const canvas = document.querySelector("#game");
const context = canvas.getContext("2d");
const startScreen = document.querySelector("#startScreen");
const gameScreen = document.querySelector("#gameScreen");
const startButton = document.querySelector("#startGame");
const startStatus = document.querySelector("#startStatus");
const characterChoices = document.querySelector("#characterChoices");
const selectedCharacterName = document.querySelector("#selectedCharacterName");
const rivalLevelChoices = document.querySelector("#rivalLevelChoices");
const selectedRivalLevelName = document.querySelector("#selectedRivalLevelName");
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const state = createInitialState();
const input = createInput(canvas);
const audio = createGameAudio();
state.audioMuted = audio.muted;
window.__tennisDebug = { state, audio };
let assets = null;
let assetError = null;

loadGameAssets()
  .then((loadedAssets) => {
    assets = loadedAssets;
    state.message = "ASSETS READY";
    if (startButton) {
      startButton.disabled = false;
    }
    if (startStatus) {
      startStatus.textContent = "准备开始";
    }
    renderCharacterChoices();
    renderRivalLevelChoices();
  })
  .catch((error) => {
    console.error(error);
    assetError = error;
    if (startStatus) {
      startStatus.textContent = "资源加载失败";
    }
  });

let previousTime = performance.now();
let accumulator = 0;
let hitBuffer = 0;
let specialBuffer = 0;
let lastSnapshot = input.snapshot();
let renderClock = 0;
let gameStarted = false;
let selectedCharacterId = DEFAULT_CHARACTER_ID;
let selectedRivalLevel = DEFAULT_AI_LEVEL;

startButton?.addEventListener("click", () => {
  if (!assets) return;
  state.player.characterId = selectedCharacterId;
  state.rivalLevel = selectedRivalLevel;
  gameStarted = true;
  previousTime = performance.now();
  accumulator = 0;
  startScreen?.classList.add("is-hidden");
  gameScreen?.classList.remove("is-hidden");
  canvas.focus();
  audio.unlock();
  state.message = "PLAY";
});

function renderCharacterChoices() {
  if (!characterChoices || !assets) return;
  characterChoices.textContent = "";

  for (const option of PLAYER_CHARACTER_OPTIONS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `character-card${option.id === selectedCharacterId ? " is-selected" : ""}`;
    button.dataset.characterId = option.id;
    button.setAttribute("aria-pressed", option.id === selectedCharacterId ? "true" : "false");

    const thumb = document.createElement("canvas");
    thumb.className = "character-thumb";
    thumb.width = 108;
    thumb.height = 108;
    drawCharacterThumb(thumb, option);

    const textWrap = document.createElement("span");
    textWrap.className = "character-card-text";
    const name = document.createElement("strong");
    name.textContent = option.name;
    const description = document.createElement("span");
    description.textContent = option.description;
    textWrap.append(name, description);

    button.append(thumb, textWrap);
    button.addEventListener("click", () => {
      selectedCharacterId = option.id;
      state.player.characterId = selectedCharacterId;
      updateSelectedCharacterLabel();
      renderCharacterChoices();
    });
    characterChoices.append(button);
  }

  updateSelectedCharacterLabel();
}

function drawCharacterThumb(canvas, option) {
  const image = assets?.[option.atlasKey];
  if (!image) return;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const row = option.atlasSide === "rival" ? 5 : 0;
  const scale = option.thumbScale ?? option.visualScale ?? 1;
  const dw = canvas.width * scale;
  const dh = canvas.height * scale;
  const dx = (canvas.width - dw) / 2;
  const dy = canvas.height - dh + (option.thumbOffsetY ?? 0);
  if (option.thumbMirror) {
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(image, 0, row * 256, 256, 256, dx, dy, dw, dh);
    ctx.restore();
    return;
  }
  ctx.drawImage(image, 0, row * 256, 256, 256, dx, dy, dw, dh);
}

function updateSelectedCharacterLabel() {
  const option = PLAYER_CHARACTER_OPTIONS.find((item) => item.id === selectedCharacterId) ?? PLAYER_CHARACTER_OPTIONS[0];
  if (selectedCharacterName && option) {
    selectedCharacterName.textContent = option.name;
  }
}

function renderRivalLevelChoices() {
  if (!rivalLevelChoices) return;
  rivalLevelChoices.textContent = "";

  for (const option of AI_LEVEL_OPTIONS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `level-card${option.id === selectedRivalLevel ? " is-selected" : ""}`;
    button.dataset.rivalLevel = option.id;
    button.setAttribute("aria-pressed", option.id === selectedRivalLevel ? "true" : "false");

    const name = document.createElement("strong");
    name.textContent = option.name;
    const description = document.createElement("span");
    description.textContent = option.description;
    button.append(name, description);
    button.addEventListener("click", () => {
      selectedRivalLevel = option.id;
      state.rivalLevel = selectedRivalLevel;
      updateSelectedRivalLevelLabel();
      renderRivalLevelChoices();
    });
    rivalLevelChoices.append(button);
  }

  updateSelectedRivalLevelLabel();
}

function updateSelectedRivalLevelLabel() {
  const option = AI_LEVEL_OPTIONS.find((item) => item.id === selectedRivalLevel) ?? AI_LEVEL_OPTIONS[0];
  if (selectedRivalLevelName && option) {
    selectedRivalLevelName.textContent = option.name;
  }
}

function frame(time) {
  if (!assets) {
    renderLoadingScreen(context, assetError ? "ASSET LOAD FAILED" : "LOADING ASSETS");
    previousTime = time;
    requestAnimationFrame(frame);
    return;
  }

  if (!gameStarted) {
    previousTime = time;
    renderGame(context, state, lastSnapshot, assets, renderClock);
    requestAnimationFrame(frame);
    return;
  }

  const dt = Math.min((time - previousTime) / 1000, 0.033);
  previousTime = time;
  accumulator += dt;
  renderClock += dt;

  input.update(state, dt);
  const controls = state.controls;
  handleAudioControls(controls);
  if (state.ui?.coachVisible) {
    if (controls.hitHeld || controls.hitQueued || controls.specialQueued || controls.pauseQueued || controls.restartQueued) {
      audio.unlock();
      dismissCoach(state);
      state.player.charge = 0;
      state.player.charging = false;
      controls.hitQueued = false;
      controls.specialQueued = false;
      controls.pauseQueued = false;
      controls.restartQueued = false;
      state.message = "PLAY";
    }
    accumulator = 0;
    updateShotPreview(state, controls.movement);
    lastSnapshot = input.snapshot();
    renderGame(context, state, lastSnapshot, assets, renderClock);
    syncAudio();
    requestAnimationFrame(frame);
    return;
  }

  if (controls.restartQueued) {
    restartMatch(state);
    hitBuffer = 0;
    specialBuffer = 0;
    controls.restartQueued = false;
  }
  if (controls.pauseQueued) {
    togglePause(state);
    if (state.paused) {
      hitBuffer = 0;
      specialBuffer = 0;
    }
    controls.pauseQueued = false;
  }
  if (state.matchWinner && controls.hitQueued) {
    restartMatch(state);
    hitBuffer = 0;
    specialBuffer = 0;
    controls.hitQueued = false;
  }
  if (cinematicBlocksPlay(state)) {
    while (accumulator >= FIXED_TIMESTEP_SECONDS) {
      stepBall(state, FIXED_TIMESTEP_SECONDS);
      accumulator -= FIXED_TIMESTEP_SECONDS;
    }
    controls.hitQueued = false;
    controls.specialQueued = false;
    lastSnapshot = input.snapshot();
    renderGame(context, state, lastSnapshot, assets, renderClock);
    syncAudio();
    requestAnimationFrame(frame);
    return;
  }
  if (controls.hitQueued) {
    if (!canHitBall(state)) {
      audio.play("swing-miss", { intensity: 0.5 });
    }
    hitBuffer = INPUT_BUFFER_SECONDS;
  }
  if (controls.specialQueued) specialBuffer = INPUT_BUFFER_SECONDS;
  updateShotPreview(state, controls.movement);

  if (state.paused) {
    accumulator = 0;
    lastSnapshot = input.snapshot();
    renderGame(context, state, lastSnapshot, assets, renderClock);
    syncAudio();
    requestAnimationFrame(frame);
    return;
  }

  while (accumulator >= FIXED_TIMESTEP_SECONDS) {
    const step = FIXED_TIMESTEP_SECONDS;
    movePlayer(state, controls.movement, step);
    stepCharge(state, controls.hitHeld, step);
    if (specialBuffer > 0 && hitBall(state, { x: controls.movement.x, y: controls.movement.y, special: true })) {
      specialBuffer = 0;
      hitBuffer = 0;
    } else if (tryChargeHit(state, controls.movement, controls.hitHeld)) {
      hitBuffer = 0;
    } else if (hitBuffer > 0 && hitBall(state, { x: controls.movement.x, y: controls.movement.y, special: false, charge: state.player.charge })) {
      hitBuffer = 0;
    }
    const hitStopActive = state.hitStopTimer > 0;
    stepBall(state, step);
    if (!hitStopActive) {
      stepRival(state, step);
    }
    hitBuffer = Math.max(0, hitBuffer - step);
    specialBuffer = Math.max(0, specialBuffer - step);
    accumulator -= step;
  }

  lastSnapshot = input.snapshot();
  renderGame(context, state, lastSnapshot, assets, renderClock);
  syncAudio();
  requestAnimationFrame(frame);
}

function handleAudioControls(controls) {
  if (controls.audioQueued) {
    state.audioMuted = audio.toggleMuted();
    if (!state.audioMuted) {
      audio.unlock();
    }
    controls.audioQueued = false;
    return;
  }
  if (controls.hitHeld || controls.hitQueued || controls.specialQueued || controls.pauseQueued || controls.restartQueued) {
    audio.unlock();
  }
  state.audioMuted = audio.muted;
}

function syncAudio() {
  state.audioMuted = audio.muted;
  audio.sync(state);
}

requestAnimationFrame(frame);
