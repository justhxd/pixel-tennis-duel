export const SPRITES = {
  court: {
    image: "court",
    sx: 18,
    sy: 18,
    sw: 604,
    sh: 958,
  },
  playerIdle: {
    image: "characters",
    sx: 24,
    sy: 28,
    sw: 150,
    sh: 180,
  },
  playerRun: {
    image: "characters",
    sx: 222,
    sy: 20,
    sw: 150,
    sh: 190,
  },
  playerHit: {
    image: "characters",
    sx: 196,
    sy: 398,
    sw: 190,
    sh: 190,
  },
  playerSpecial: {
    image: "characters",
    sx: 304,
    sy: 622,
    sw: 270,
    sh: 180,
  },
  rivalIdle: {
    image: "characters",
    sx: 24,
    sy: 818,
    sw: 150,
    sh: 180,
  },
  rivalRun: {
    image: "characters",
    sx: 222,
    sy: 810,
    sw: 150,
    sh: 190,
  },
  rivalHit: {
    image: "characters",
    sx: 196,
    sy: 1190,
    sw: 190,
    sh: 190,
  },
  rivalSpecial: {
    image: "characters",
    sx: 304,
    sy: 1412,
    sw: 270,
    sh: 122,
  },
  uiTop: {
    image: "ui",
    sx: 20,
    sy: 24,
    sw: 980,
    sh: 170,
  },
  uiDpad: {
    image: "ui",
    sx: 732,
    sy: 720,
    sw: 240,
    sh: 240,
  },
  uiHit: {
    image: "ui",
    sx: 458,
    sy: 730,
    sw: 160,
    sh: 160,
  },
  uiSpecial: {
    image: "ui",
    sx: 302,
    sy: 742,
    sw: 112,
    sh: 128,
  },
  ballNormal: {
    image: "vfx",
    sx: 48,
    sy: 46,
    sw: 62,
    sh: 60,
  },
  ballFast: {
    image: "vfx",
    sx: 58,
    sy: 1260,
    sw: 178,
    sh: 80,
  },
  landingGood: {
    image: "vfx",
    sx: 402,
    sy: 748,
    sw: 118,
    sh: 74,
  },
  landingPerfect: {
    image: "vfx",
    sx: 232,
    sy: 748,
    sw: 120,
    sh: 74,
  },
  hitSpark: {
    image: "vfx",
    sx: 364,
    sy: 470,
    sw: 156,
    sh: 116,
  },
};

const CINEMATIC_ASSET_DIR = "./public/assets/sprites/candidates/cinematic-generated-v1";

export const CHARACTER_ATLAS = {
  sourceWidth: 1024,
  sourceHeight: 2560,
  columns: 4,
  rows: 10,
  displayWidth: 82,
  displayHeight: 82,
  frameWidth: 256,
  frameHeight: 256,
  actions: {
    player: {
      idle: { row: 0, frames: 2, fps: 2 },
      run: { row: 1, frames: 4, fps: 10 },
      hit: { row: 2, frames: 4, fps: 12 },
      special: { row: 3, frames: 4, fps: 14 },
      serve: { row: 4, frames: 4, fps: 4 },
    },
    rival: {
      idle: { row: 5, frames: 2, fps: 2 },
      run: { row: 6, frames: 4, fps: 10 },
      ready: { row: 6, frames: 4, fps: 8 },
      hit: { row: 7, frames: 4, fps: 12 },
      special: { row: 8, frames: 4, fps: 14 },
      serve: { row: 9, frames: 4, fps: 4 },
    },
  },
};

export const ASSET_PATHS = {
  court: "./public/assets/concepts/court-sheet.png",
  characterAtlas: "./public/assets/sprites/character-atlas-v4.png",
  characterAtlasFemaleA: "./public/assets/sprites/character-atlas-female-a-draft.png",
  characterAtlasFemaleB: "./public/assets/sprites/character-atlas-female-b-draft.png",
  characterAtlasChineseFemale: "./public/assets/sprites/character-atlas-chinese-female-draft-v2.png",
  ui: "./public/assets/concepts/ui-sheet.png",
  vfx: "./public/assets/concepts/vfx-sheet.png",
  tennisBall: "./public/assets/sprites/tennis-ball-v3.png",
  hitSpark: "./public/assets/sprites/hit-spark.png",
  specialTrail: "./public/assets/sprites/special-trail-v2.png",
  landingRing: "./public/assets/sprites/landing-ring.png",
  hitButton: "./public/assets/sprites/hit-button.png",
  sprintButton: "./public/assets/sprites/sprint-button-winged-v1.png",
  specialButton: "./public/assets/sprites/special-button.png",
  chargeMeter: "./public/assets/sprites/charge-meter-vertical.png",
  specialCutin: "./public/assets/sprites/manga-special-cutin-imagegen-v1.png",
  maleRivalSpecialCutin: `${CINEMATIC_ASSET_DIR}/male-rival-special-cutin-v1.png`,
  gameResult: "./public/assets/sprites/manga-game-result-imagegen-v1.png",
  matchResult: "./public/assets/sprites/manga-match-result-imagegen-v1.png",
  femaleASpecialCutin: `${CINEMATIC_ASSET_DIR}/female-a-special-cutin-v1.png`,
  femaleAGameResult: `${CINEMATIC_ASSET_DIR}/female-a-game-result-v1.png`,
  femaleAMatchResult: `${CINEMATIC_ASSET_DIR}/female-a-match-result-v1.png`,
  femaleBSpecialCutin: `${CINEMATIC_ASSET_DIR}/female-b-special-cutin-v1.png`,
  femaleBGameResult: `${CINEMATIC_ASSET_DIR}/female-b-game-result-v1.png`,
  femaleBMatchResult: `${CINEMATIC_ASSET_DIR}/female-b-match-result-v1.png`,
  chineseFemaleSpecialCutin: `${CINEMATIC_ASSET_DIR}/chinese-female-special-cutin-v1.png`,
  chineseFemaleGameResult: `${CINEMATIC_ASSET_DIR}/chinese-female-game-result-v1.png`,
  chineseFemaleMatchResult: `${CINEMATIC_ASSET_DIR}/chinese-female-match-result-v1.png`,
};

const DEFAULT_CINEMATIC_ASSET_KEYS = {
  special: "specialCutin",
  game: "gameResult",
  match: "matchResult",
};

export const CHARACTER_OPTIONS = [
  {
    id: "male-player",
    name: "默认男角色",
    description: "白蓝队服，当前主角",
    atlasKey: "characterAtlas",
    atlasSide: "player",
  },
  {
    id: "male-rival",
    name: "红队男角色",
    description: "红色队服，当前对手",
    atlasKey: "characterAtlas",
    atlasSide: "rival",
    cinematicAssetKeys: {
      special: "maleRivalSpecialCutin",
    },
  },
  {
    id: "female-a",
    name: "青蓝女角色",
    description: "活力型，白蓝队服",
    atlasKey: "characterAtlasFemaleA",
    atlasSide: "player",
    thumbMirror: true,
    visualScale: 0.78,
    visualOffsetY: -6,
    thumbOffsetY: -4,
    cinematicAssetKeys: {
      special: "femaleASpecialCutin",
      game: "femaleAGameResult",
      match: "femaleAMatchResult",
    },
  },
  {
    id: "female-b",
    name: "紫发女角色",
    description: "冷静型，黑红队服",
    atlasKey: "characterAtlasFemaleB",
    atlasSide: "player",
    visualScale: 0.74,
    visualOffsetY: -3,
    thumbOffsetY: -2,
    cinematicAssetKeys: {
      special: "femaleBSpecialCutin",
      game: "femaleBGameResult",
      match: "femaleBMatchResult",
    },
  },
  {
    id: "chinese-female",
    name: "梅影女角色",
    description: "盘扣梅纹，青黑队服",
    atlasKey: "characterAtlasChineseFemale",
    atlasSide: "player",
    visualScale: 1.08,
    cinematicAssetKeys: {
      special: "chineseFemaleSpecialCutin",
      game: "chineseFemaleGameResult",
      match: "chineseFemaleMatchResult",
    },
  },
];

export const PLAYER_CHARACTER_OPTIONS = CHARACTER_OPTIONS.filter((option) => option.id !== "male-rival");

export const DEFAULT_CHARACTER_ID = "male-player";

export async function loadGameAssets() {
  const assets = Object.fromEntries(
    await Promise.all(
      Object.entries(ASSET_PATHS).map(async ([key, path]) => [key, await loadImage(path)]),
    ),
  );

  return {
    ...assets,
    vfx: removeColorKey(assets.vfx),
  };
}

export function getCinematicAssetKey(kind, characterId = "") {
  const option = getCharacterOption(characterId);
  return option?.cinematicAssetKeys?.[kind] ?? DEFAULT_CINEMATIC_ASSET_KEYS[kind] ?? null;
}

export function getCharacterFrame(side, action = "idle", facing = "up", clock = 0, characterId = "") {
  const option = getCharacterOption(characterId);
  const atlasSide = option?.atlasSide ?? (side === "bottom" ? "player" : "rival");
  const actionMap = CHARACTER_ATLAS.actions[atlasSide];
  const actionKey = actionMap[action] ? action : "idle";
  const config = actionMap[actionKey];
  const frameClock = Math.floor(Math.max(0, clock) * config.fps);
  const frame = actionKey === "serve" ? Math.min(config.frames - 1, frameClock) : frameClock % config.frames;
  const rect = getAtlasCellRect(frame, config.row);
  return {
    image: option?.atlasKey ?? "characterAtlas",
    sx: rect.sx,
    sy: rect.sy,
    sw: rect.sw,
    sh: rect.sh,
    dw: rect.dw,
    dh: CHARACTER_ATLAS.displayHeight,
    scale: option?.visualScale ?? 1,
    offsetY: option?.visualOffsetY ?? 0,
    mirror: side === "bottom" && facing === "left",
    frame,
    frames: config.frames,
    row: config.row,
  };
}

function getCharacterOption(characterId = "") {
  return characterId ? CHARACTER_OPTIONS.find((item) => item.id === characterId) : null;
}

function getAtlasCellRect(column, row) {
  const sx = column * CHARACTER_ATLAS.frameWidth;
  const sy = row * CHARACTER_ATLAS.frameHeight;

  return {
    sx,
    sy,
    sw: CHARACTER_ATLAS.frameWidth,
    sh: CHARACTER_ATLAS.frameHeight,
    dw: CHARACTER_ATLAS.displayWidth,
  };
}

export function drawSprite(ctx, assets, sprite, dx, dy, dw, dh) {
  const image = assets?.[sprite.image];
  if (!image) {
    return false;
  }

  ctx.drawImage(image, sprite.sx, sprite.sy, sprite.sw, sprite.sh, dx, dy, dw, dh);
  return true;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    image.src = src;
  });
}

export function isChromaKeyPixel(r, g, b) {
  const magentaDistance = Math.abs(r - 255) + Math.abs(g - 0) + Math.abs(b - 255);
  return r > 220 && b > 220 && g < 48 && magentaDistance < 94;
}

function removeColorKey(image) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);

  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const r = pixels.data[index];
    const g = pixels.data[index + 1];
    const b = pixels.data[index + 2];
    if (isChromaKeyPixel(r, g, b)) {
      pixels.data[index + 3] = 0;
      pixels.data[index] = 0;
      pixels.data[index + 1] = 0;
      pixels.data[index + 2] = 0;
    }
  }
  ctx.putImageData(pixels, 0, 0);

  return canvas;
}
