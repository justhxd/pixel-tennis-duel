export const GAME_WIDTH = 432;
export const GAME_HEIGHT = 768;

export const COURT = {
  left: 40,
  right: 392,
  top: 72,
  bottom: 704,
  netY: 384,
};

export const PLAYER_SPEED = 250;
export const SPRINT = {
  speedMultiplier: 1.58,
  drainPerSecond: 34,
  recoverPerSecond: 18,
  minStartStamina: 8,
};
export const HIT_RADIUS = 64;
export const STRIKE_HEIGHT = {
  min: 0,
  max: 48,
  earlyMax: 74,
};
export const INPUT_BUFFER_SECONDS = 0.18;
export const FIXED_TIMESTEP_SECONDS = 1 / 60;
export const NORMAL_SHOT_SPEED = 420;
export const SPECIAL_SHOT_SPEED = 610;

export const SINGLES = {
  left: 88,
  right: 344,
  rivalTop: 110,
  rivalBottom: 358,
  playerTop: 410,
  playerBottom: 682,
};

export const SHOT = {
  normalDuration: 1.03,
  specialDuration: 0.66,
  ryomaSpecialDuration: 0.54,
  poorTimingWideError: 118,
  ryomaPoorTimingWideError: 76,
  rallySpeedup: 0.012,
  bounceTravel: 150,
  minSecondBounceDuration: 0.24,
  maxSecondBounceDuration: 1.05,
  bounceHeight: 28,
  height: 76,
  specialHeight: 44,
  ryomaSpecialHeight: 34,
  landingFeedbackSeconds: 0.18,
};

export const BALL_VISUAL = {
  sizeScale: 0.5,
  heightScale: 0.68,
  shadowOffsetY: 14,
};

export const HIT_FEEDBACK = {
  perfect: 0.85,
  good: 0.55,
  late: 0.1,
  displaySeconds: 0.52,
  shakePerfect: 5,
  shakeGood: 3,
  shakeWeak: 2,
  hitStop: 0.045,
  specialHitStop: 0.075,
};

export const CHARGE = {
  secondsToMax: 1,
  maxDurationReduction: 0.65,
  minShotDuration: 0.42,
  autoSwingLevel: 0.25,
  deepPush: 26,
  minFeedbackLevel: 0.35,
  maxLabelLevel: 0.95,
};

export const SERVE_COUNTDOWN_SECONDS = 0.9;

export const CINEMATIC = {
  specialSeconds: 1.08,
  gameResultSeconds: 1.8,
};

export const DEFAULT_AI_LEVEL = "easy";

export const AI_LEVEL_OPTIONS = [
  { id: "easy", name: "简单" },
  { id: "normal", name: "普通" },
  { id: "hard", name: "困难" },
];

export const AI_LEVELS = {
  easy: {
    speed: 235,
    ySpeed: 190,
    minY: SINGLES.rivalTop + 14,
    maxY: SINGLES.rivalBottom - 14,
    reach: 82,
    verticalReach: 56,
    bounceSettleSeconds: 0.08,
    baseMistake: 0.025,
    specialMistake: 0.24,
    pressureMistake: 0.12,
    weakShotChance: 0.14,
    shortSliceMin: 0.22,
    shortSliceMax: 0.42,
    solidQuality: 0.55,
    sliceQuality: 0.72,
    spiritGain: 8,
    specialChance: 0.35,
  },
  normal: {
    speed: 258,
    ySpeed: 214,
    minY: SINGLES.rivalTop + 12,
    maxY: SINGLES.rivalBottom - 12,
    reach: 82,
    verticalReach: 56,
    bounceSettleSeconds: 0.06,
    baseMistake: 0.018,
    specialMistake: 0.18,
    pressureMistake: 0.09,
    weakShotChance: 0.09,
    shortSliceMin: 0.18,
    shortSliceMax: 0.43,
    solidQuality: 0.64,
    sliceQuality: 0.78,
    spiritGain: 10,
    specialChance: 0.65,
  },
  hard: {
    speed: 286,
    ySpeed: 242,
    minY: SINGLES.rivalTop + 10,
    maxY: SINGLES.rivalBottom - 10,
    reach: 82,
    verticalReach: 56,
    bounceSettleSeconds: 0.045,
    baseMistake: 0.011,
    specialMistake: 0.13,
    pressureMistake: 0.07,
    weakShotChance: 0.05,
    shortSliceMin: 0.14,
    shortSliceMax: 0.46,
    solidQuality: 0.72,
    sliceQuality: 0.84,
    spiritGain: 12,
    specialChance: 1,
  },
};

export const AI = AI_LEVELS[DEFAULT_AI_LEVEL];

export const POINT_RESET_DELAY = 0.8;
export const GAME_RESET_DELAY = 1.8;
