import {
  AI,
  AI_LEVELS,
  DEFAULT_AI_LEVEL,
  CHARGE,
  CINEMATIC,
  COURT,
  HIT_FEEDBACK,
  HIT_RADIUS,
  POINT_RESET_DELAY,
  GAME_RESET_DELAY,
  PLAYER_SPEED,
  SERVE_COUNTDOWN_SECONDS,
  SHOT,
  SINGLES,
  SPRINT,
  STRIKE_HEIGHT,
} from "./constants.js";

const SCORE_STEPS = ["0", "15", "30", "40"];
const GAMES_TO_MATCH = 6;
const CHARACTER_NAMES = {
  player: "RYOMA",
  rival: "ATOBE",
};
const ACTION_HOLD = {
  hit: 0.22,
  special: 0.34,
  serve: 0.42,
};
const SERVE_LAYOUT = {
  centerX: 216,
  stanceOffsetX: 72,
  targetOffsetX: 68,
  rivalServerY: 158,
  playerServerY: 694,
  rivalReceiverY: 158,
  playerReceiverY: 628,
  upperServiceY: 270,
  lowerServiceY: 500,
  rivalBallOffsetY: 22,
  playerBallOffsetY: -22,
};

export function createInitialState() {
  const state = {
    pointScore: { player: "0", rival: "0" },
    score: { player: "0", rival: "0" },
    games: { player: 0, rival: 0 },
    gameWinner: null,
    matchWinner: null,
    paused: false,
    pointPause: 0,
    serveCountdown: SERVE_COUNTDOWN_SECONDS,
    hitStopTimer: 0,
    server: "rival",
    rivalLevel: DEFAULT_AI_LEVEL,
    pointNumber: 0,
    gamePointNumber: 0,
    rally: 0,
    message: "READY",
    flash: 0,
    cinematic: createEmptyCinematic(),
    feedback: {
      hitLabel: "",
      hitQuality: 0,
      timer: 0,
      screenShake: 0,
      rallyLabel: "",
      rallyTimer: 0,
    },
    ui: {
      coachVisible: true,
    },
    shotPreview: {
      visible: false,
      targetX: 216,
      targetY: 270,
      danger: false,
      label: "",
    },
    stats: createMatchStats(),
    player: {
      x: 216,
      y: 628,
      characterId: "male-player",
      stamina: 100,
      spirit: 0,
      facing: "up",
      action: "idle",
      actionTimer: 0,
      charge: 0,
      charging: false,
      sprinting: false,
    },
    rival: {
      x: 216,
      y: 158,
      characterId: "male-rival",
      stamina: 100,
      spirit: 40,
      facing: "down",
      action: "idle",
      actionTimer: 0,
      charge: 0,
      charging: false,
      sprinting: false,
    },
    ball: createServeBall(),
  };
  setServeLayout(state);
  setServeAction(state);
  return state;
}

export function movePlayer(state, input, dt) {
  return moveSide(state, "player", input, dt);
}

export function moveSide(state, side = "player", input, dt) {
  if (state.gameWinner || state.matchWinner || state.paused) return;

  const actor = side === "rival" ? state.rival : state.player;
  const length = Math.hypot(input.x, input.y) || 1;
  const moving = Math.abs(input.x) > 0.01 || Math.abs(input.y) > 0.01;
  const canSprint = side === "player"
    && moving
    && input.sprint
    && (actor.stamina ?? 0) > SPRINT.minStartStamina;
  const speed = PLAYER_SPEED * (canSprint ? SPRINT.speedMultiplier : 1);
  const dx = (input.x / length) * speed * dt;
  const dy = (input.y / length) * speed * dt;

  actor.sprinting = canSprint;
  actor.stamina = clamp(
    (actor.stamina ?? 100) + (canSprint ? -SPRINT.drainPerSecond : SPRINT.recoverPerSecond) * dt,
    0,
    100,
  );

  actor.x = clamp(actor.x + dx, COURT.left, COURT.right);
  actor.y = side === "rival"
    ? clamp(actor.y + dy, COURT.top, COURT.netY - 28)
    : clamp(actor.y + dy, COURT.netY + 28, COURT.bottom);

  if (actor.actionTimer > 0) {
    return;
  }

  if (input.x || input.y) {
    actor.action = "run";
    actor.facing = Math.abs(input.x) > Math.abs(input.y)
      ? input.x > 0 ? "right" : "left"
      : input.y > 0 ? "down" : "up";
  } else {
    actor.action = "idle";
  }
}

export function stepBall(state, dt) {
  tickActionTimer(state.player, dt);
  tickActionTimer(state.rival, dt);
  tickFeedback(state, dt);
  tickCinematic(state, dt);

  if (state.matchWinner || state.paused) {
    return;
  }

  if (cinematicBlocksPlay(state)) {
    return;
  }

  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
    return;
  }

  if (state.pointPause > 0) {
    state.pointPause = Math.max(0, state.pointPause - dt);
    if (state.pointPause === 0) {
      resetRally(state);
    }
    return;
  }

  if (state.serveCountdown > 0) {
    state.serveCountdown = Math.max(0, state.serveCountdown - dt);
    setServeAction(state);
    return;
  }

  tickLandingTimer(state.ball, dt);
  state.ball.trail.unshift({ x: state.ball.x, y: state.ball.y, height: state.ball.height ?? 0 });
  state.ball.trail = state.ball.trail.slice(0, 8);

  if (state.ball.phase === "flying") {
    state.ball.elapsed = Math.min(state.ball.duration, state.ball.elapsed + dt);
    const t = state.ball.duration === 0 ? 1 : state.ball.elapsed / state.ball.duration;
    state.ball.x = lerp(state.ball.startX, state.ball.targetX, t);
    state.ball.y = lerp(state.ball.startY, state.ball.targetY, t);
    state.ball.height = gravityArcHeight(t, state.ball.arcHeight);

    if (t >= 1) {
      resolveLanding(state);
    }
  } else if (state.ball.phase === "bounced") {
    state.ball.bounceAge += dt;
    const secondDuration = state.ball.secondDuration ?? SHOT.maxSecondBounceDuration;
    state.ball.targetX ??= state.ball.x;
    state.ball.targetY ??= state.ball.y;
    state.ball.secondTargetX ??= state.ball.x;
    state.ball.secondTargetY ??= state.ball.y;
    const t = Math.min(1, state.ball.bounceAge / secondDuration);
    state.ball.x = lerp(state.ball.targetX, state.ball.secondTargetX, t);
    state.ball.y = lerp(state.ball.targetY, state.ball.secondTargetY, t);
    state.ball.height = gravityArcHeight(t, SHOT.bounceHeight);
    if (t >= 1) {
      state.ball.bounces = 2;
      state.ball.height = 0;
      resolveScore(state, state.ball.lastHitBy, "DOUBLE BOUNCE");
    }
  }

  if (state.flash > 0) {
    state.flash = Math.max(0, state.flash - dt * 4);
  }
}

export function canHitBall(state) {
  return isBallInPlayerStrikeZone(state);
}

export function canSideHitBall(state, side = "player") {
  return side === "rival" ? isBallInRivalStrikeZone(state) : isBallInPlayerStrikeZone(state);
}

export function isBallInPlayerStrikeZone(state) {
  if (state.ball.lastHitBy !== "rival" || state.ball.phase === "dead") return false;
  if (state.ball.y < COURT.netY + 20) return false;
  if (state.ball.height > STRIKE_HEIGHT.earlyMax) return false;

  const reach = distance(state.player, state.ball);
  const heightBonus = state.ball.phase === "bounced" ? 10 : 0;
  return reach <= HIT_RADIUS + heightBonus;
}

export function hitBall(state, aim = {}) {
  return hitBallForSide(state, "player", aim);
}

export function hitBallForSide(state, side = "player", aim = {}) {
  if (state.paused) {
    return false;
  }
  if (!canSideHitBall(state, side)) {
    return false;
  }

  const actor = side === "rival" ? state.rival : state.player;
  const special = Boolean(aim.special && actor.spirit >= 100);
  const charge = special ? 0 : clamp(aim.charge ?? actor.charge ?? 0, 0, 1);
  const quality = hitQuality(actor, state.ball);
  const shot = aimShot(state, side, { ...aim, quality, special, charge });
  launchShot(state, side, shot);

  actor.charge = 0;
  actor.charging = false;
  actor.spirit = special ? 0 : clamp(actor.spirit + (quality > 0.65 ? 18 : 14), 0, 100);
  actor.action = special ? "special" : "hit";
  actor.actionTimer = special ? ACTION_HOLD.special : ACTION_HOLD.hit;
  state.feedback = {
    actor: side,
    hitLabel: special ? "SPECIAL" : classifyHitLabel(quality, charge),
    hitQuality: quality,
    timer: HIT_FEEDBACK.displaySeconds,
    screenShake: feedbackShake(quality, special) + Math.round(charge * 2),
  };
  state.hitStopTimer = special ? HIT_FEEDBACK.specialHitStop : HIT_FEEDBACK.hitStop;
  state.shotPreview.visible = false;
  state.rally += 1;
  updateRallyMilestone(state);
  state.flash = special ? 1 : 0.45;
  state.message = special ? "SPECIAL" : charge >= CHARGE.maxLabelLevel ? "MAX" : charge >= CHARGE.minFeedbackLevel ? "CHARGE" : quality > 0.7 ? "NICE" : "WEAK";
  if (special) {
    state.cinematic = createCinematic("special", side, CINEMATIC.specialSeconds);
  }

  return true;
}

export function cinematicBlocksPlay(state) {
  return state.cinematic?.kind === "special" && state.cinematic.timer > 0;
}

export function stepCharge(state, held, dt) {
  return stepSideCharge(state, "player", held, dt);
}

export function stepSideCharge(state, side = "player", held, dt) {
  const actor = side === "rival" ? state.rival : state.player;
  if (state.paused || state.matchWinner || state.gameWinner || state.pointPause > 0) {
    actor.charging = false;
    return actor.charge ?? 0;
  }

  const incomingFrom = side === "rival" ? "player" : "rival";
  const canCharge = held && (state.serveCountdown > 0 || state.ball.lastHitBy === incomingFrom);
  actor.charging = Boolean(canCharge);
  if (canCharge) {
    actor.charge = clamp((actor.charge ?? 0) + dt / CHARGE.secondsToMax, 0, 1);
  }
  return actor.charge ?? 0;
}

export function tryChargeHit(state, movement = { x: 0, y: 0 }, held = false) {
  return trySideChargeHit(state, "player", movement, held);
}

export function trySideChargeHit(state, side = "player", movement = { x: 0, y: 0 }, held = false) {
  const actor = side === "rival" ? state.rival : state.player;
  if (!held) {
    return false;
  }
  if ((actor.charge ?? 0) < CHARGE.autoSwingLevel) {
    return false;
  }
  return hitBallForSide(state, side, {
    x: movement.x,
    y: movement.y,
    special: false,
    charge: actor.charge,
  });
}

export function classifyHitQuality(quality) {
  if (quality >= HIT_FEEDBACK.perfect) return "PERFECT";
  if (quality >= HIT_FEEDBACK.good) return "GOOD";
  if (quality >= HIT_FEEDBACK.late) return "LATE";
  return "WEAK";
}

export function updateShotPreview(state, movement = { x: 0, y: 0 }) {
  if (state.paused || !canHitBall(state) || state.pointPause > 0 || state.matchWinner) {
    state.shotPreview.visible = false;
    return state.shotPreview;
  }

  const quality = hitQuality(state.player, state.ball);
  const shot = aimShot(state, "player", { ...movement, quality, special: false, charge: state.player.charge });
  state.shotPreview = {
    visible: true,
    targetX: shot.targetX,
    targetY: shot.targetY,
    danger: shot.out,
    label: classifyHitQuality(quality),
  };
  return state.shotPreview;
}

export function aimShot(state, hitter, input = {}) {
  const special = Boolean(input.special);
  const charge = special ? 0 : clamp(input.charge ?? 0, 0, 1);
  const quality = clamp(input.quality ?? 0.75, -1, 1);
  const sideAim = clamp(input.x ?? 0, -1, 1);
  const depthAim = clamp(input.y ?? 0, -1, 1);
  const targetHalf = hitter === "player" ? "rival" : "player";
  const yRange = targetHalf === "rival"
    ? [SINGLES.rivalTop, SINGLES.rivalBottom]
    : [SINGLES.playerTop, SINGLES.playerBottom];
  const centerX = (SINGLES.left + SINGLES.right) / 2;

  let targetX = centerX + sideAim * 88;
  const depthT = targetHalf === "rival" ? (1 - depthAim) / 2 : (depthAim + 1) / 2;
  let targetY = targetHalf === "rival"
    ? lerp(yRange[1] - 30, yRange[0] + 24, depthT)
    : lerp(yRange[0] + 30, yRange[1] - 24, depthT);

  if (special) {
    targetX = input.x < 0 ? SINGLES.left + 16 : SINGLES.right - 16;
    targetY = targetHalf === "rival" ? SINGLES.rivalTop + 24 : SINGLES.playerBottom - 34;
  }

  if (charge > 0 && !special) {
    targetY += targetHalf === "rival" ? -CHARGE.deepPush * charge : CHARGE.deepPush * charge;
  }

  if (quality < 0) {
    const timingError = hitter === "player" ? SHOT.ryomaPoorTimingWideError : SHOT.poorTimingWideError;
    targetX += Math.sign(sideAim || (state.ball.x - centerX) || 1) * timingError * Math.abs(quality);
    targetY += targetHalf === "rival" ? 28 * Math.abs(quality) : -28 * Math.abs(quality);
  }

  const baseDuration = special && hitter === "player"
    ? SHOT.ryomaSpecialDuration
    : special ? SHOT.specialDuration : SHOT.normalDuration;
  const out = !isLegalTarget(targetHalf, targetX, targetY);
  const chargedDuration = !special ? baseDuration * CHARGE.maxDurationReduction * charge : 0;
  const duration = Math.max(
    special ? 0.42 : charge > 0 ? CHARGE.minShotDuration : 0.62,
    baseDuration - chargedDuration - state.rally * SHOT.rallySpeedup - Math.max(0, quality) * 0.08,
  );

  return {
    targetX,
    targetY,
    targetHalf,
    duration,
    arcHeight: special && hitter === "player" ? SHOT.ryomaSpecialHeight : special ? SHOT.specialHeight : SHOT.height,
    spin: input.spin ?? (special ? "special" : quality > 0.65 ? "drive" : "float"),
    out,
    special,
    charge,
    pressure: special ? 2.2 : quality > 0.65 ? 1.12 : 0.9,
  };
}

export function resolveLanding(state) {
  if (state.ball.phase === "dead") return null;

  if (state.ball.phase === "bounced") {
    if (state.ball.lastHitBy === "rival" && state.ball.y > SINGLES.playerBottom) {
      resolveScore(state, "rival", "MISS");
      return "rival";
    }
    if (state.ball.lastHitBy === "player" && state.ball.y < SINGLES.rivalTop) {
      resolveScore(state, "player", "ACE");
      return "player";
    }
  }

  const targetHalf = state.ball.lastHitBy === "player" ? "rival" : "player";
  const legal = isLegalTarget(targetHalf, state.ball.x, state.ball.y);
  if (!legal) {
    const winner = state.ball.lastHitBy === "player" ? "rival" : "player";
    resolveScore(state, winner, "OUT");
    return winner;
  }

  state.ball.phase = "bounced";
  state.ball.bounceAge = 0;
  state.ball.bounces = (state.ball.bounces ?? 0) + 1;
  const travelDirection = state.ball.lastHitBy === "rival" ? 1 : -1;
  const dx = state.ball.targetX - state.ball.startX;
  const dy = state.ball.targetY - state.ball.startY;
  const distanceToFirstBounce = Math.max(1, Math.hypot(dx, dy));
  const projectionSpeed = distanceToFirstBounce / Math.max(0.001, state.ball.duration);
  const secondDistance = SHOT.bounceTravel;
  const secondDuration = clamp(secondDistance / projectionSpeed, SHOT.minSecondBounceDuration, SHOT.maxSecondBounceDuration);
  const ux = dx / distanceToFirstBounce;
  const uy = dy / distanceToFirstBounce;
  state.ball.secondTargetX = clamp(state.ball.targetX + ux * secondDistance, COURT.left, COURT.right);
  state.ball.secondTargetY = state.ball.targetY + (Number.isFinite(uy) ? uy * secondDistance : travelDirection * secondDistance);
  state.ball.secondDuration = secondDuration;
  state.ball.projectionSpeed = projectionSpeed;
  state.ball.height = 0;
  state.ball.landingTimer = SHOT.landingFeedbackSeconds;
  state.message = state.ball.special ? "PRESSURE" : "";
  return null;
}

export function stepRival(state, dt, random = Math.random) {
  if (state.gameWinner || state.paused || state.ball.lastHitBy !== "player") return;

  const ai = getRivalAiConfig(state);
  const intercept = predictRivalIntercept(state.ball);
  const targetX = clamp(intercept.x, COURT.left + 28, COURT.right - 28);
  const targetY = clamp(intercept.y, ai.minY, ai.maxY);
  const maxXStep = ai.speed * dt;
  const maxYStep = ai.ySpeed * dt;
  state.rival.x += clamp(targetX - state.rival.x, -maxXStep, maxXStep);
  state.rival.y += clamp(targetY - state.rival.y, -maxYStep, maxYStep);

  if (!isBallInRivalStrikeZone(state)) {
    const bounceAge = state.ball.bounceAge ?? ai.bounceSettleSeconds;
    if (state.ball.special && state.ball.phase === "bounced" && bounceAge >= ai.bounceSettleSeconds && distance(state.rival, state.ball) > ai.reach + 42) {
      resolveScore(state, "player", state.ball.special ? "ACE" : "RIVAL MISS");
    }
    if (state.rival.actionTimer <= 0) {
      state.rival.action = "ready";
    }
    return;
  }

  const reach = distance(state.rival, state.ball);
  const pressure = state.ball.pressure ?? 1;
  const mistakeChance = ai.baseMistake + (state.ball.special ? ai.specialMistake : 0) + Math.max(0, pressure - 1) * ai.pressureMistake;
  if (reach > ai.reach + (state.ball.special ? -10 : 0) || random() < mistakeChance) {
    resolveScore(state, "player", state.ball.special ? "ACE" : "RIVAL MISS");
    return;
  }

  const aim = state.player.x < 216 ? 1 : -1;
  if ((state.rival.spirit ?? 0) >= 100 && random() < ai.specialChance) {
    hitBallForSide(state, "rival", { x: aim, y: 1, special: true });
    return;
  }

  const tacticRoll = random();
  const shortSlice = tacticRoll > ai.shortSliceMin && tacticRoll < ai.shortSliceMax;
  const quality = random() < ai.weakShotChance ? -0.7 : shortSlice ? ai.sliceQuality : ai.solidQuality;
  const shot = aimShot(state, "rival", {
    x: aim,
    y: shortSlice ? -1 : random() > 0.5 ? 0.4 : -0.2,
    quality,
    special: false,
    spin: shortSlice ? "slice" : undefined,
  });
  launchShot(state, "rival", shot);
  state.rival.action = "hit";
  state.rival.actionTimer = ACTION_HOLD.hit;
  state.rival.spirit = clamp(state.rival.spirit + ai.spiritGain, 0, 100);
  state.rally += 1;
  updateRallyMilestone(state);
  state.message = shortSlice ? "INSIGHT" : "";
}

export function resolveScore(state, winner, reason = "POINT") {
  if (state.gameWinner || state.matchWinner) return state.matchWinner ?? state.gameWinner;

  updateStats(state, winner, reason);
  state.pointNumber += 1;
  state.gamePointNumber = (state.gamePointNumber ?? 0) + 1;

  const loser = winner === "player" ? "rival" : "player";
  const wScore = state.pointScore[winner];
  const lScore = state.pointScore[loser];

  if (wScore === "AD" || (wScore === "40" && lScore !== "40" && lScore !== "AD")) {
    state.gameWinner = winner;
    state.games[winner] += 1;
    if (hasWonMatch(state, winner)) {
      state.matchWinner = winner;
      state.message = winner === "player" ? "PLAYER MATCH" : "RIVAL MATCH";
      state.cinematic = createCinematic("match", winner, 0);
      state.pointPause = 0;
    } else {
      state.message = winner === "player" ? "PLAYER GAME" : "RIVAL GAME";
      state.cinematic = createCinematic("game", winner, CINEMATIC.gameResultSeconds);
      state.pointPause = GAME_RESET_DELAY;
    }
  } else if (wScore === "40" && lScore === "40") {
    state.pointScore[winner] = "AD";
    state.message = "ADVANTAGE";
    state.pointPause = POINT_RESET_DELAY;
  } else if (wScore === "40" && lScore === "AD") {
    state.pointScore[loser] = "40";
    state.message = "DEUCE";
    state.pointPause = POINT_RESET_DELAY;
  } else {
    const index = SCORE_STEPS.indexOf(wScore);
    state.pointScore[winner] = SCORE_STEPS[Math.min(index + 1, SCORE_STEPS.length - 1)];
    state.message = reason;
    state.pointPause = POINT_RESET_DELAY;
  }

  state.score.player = state.pointScore.player;
  state.score.rival = state.pointScore.rival;
  state.ball.phase = "dead";
  state.ball.trail = [];
  return winner;
}

export function getPointLabel(state) {
  const leader = pointLeader(state);
  if (!leader) return state.rally > 0 ? `RALLY ${state.rally}` : "";
  const name = CHARACTER_NAMES[leader];
  if (isPointForMatch(state, leader)) return `${name} MATCH POINT`;
  if (isPointForGame(state, leader)) return `${name} GAME POINT`;
  return state.rally > 0 ? `RALLY ${state.rally}` : "";
}

export function resolvePoint(state) {
  return resolveLanding(state);
}

export function restartMatch(state) {
  state.pointScore = { player: "0", rival: "0" };
  state.score = { player: "0", rival: "0" };
  state.games = { player: 0, rival: 0 };
  state.gameWinner = null;
  state.matchWinner = null;
  state.paused = false;
  state.pointPause = 0;
  state.serveCountdown = SERVE_COUNTDOWN_SECONDS;
  state.hitStopTimer = 0;
  state.server = "rival";
  state.pointNumber = 0;
  state.gamePointNumber = 0;
  state.rally = 0;
  state.message = "NEW MATCH";
  state.flash = 0;
  state.cinematic = createEmptyCinematic();
  state.feedback = {
    hitLabel: "",
    hitQuality: 0,
    timer: 0,
    screenShake: 0,
    rallyLabel: "",
    rallyTimer: 0,
  };
  state.ui = {
    coachVisible: false,
  };
  state.shotPreview = {
    visible: false,
    targetX: 216,
    targetY: 270,
    danger: false,
    label: "",
  };
  state.stats = createMatchStats();
  state.player.x = 216;
  state.player.y = SERVE_LAYOUT.playerReceiverY;
  state.rival.x = 216;
  state.rival.y = SERVE_LAYOUT.rivalReceiverY;
  state.player.action = "idle";
  state.player.actionTimer = 0;
  state.player.charge = 0;
  state.player.charging = false;
  state.player.sprinting = false;
  state.player.stamina = 100;
  state.rival.action = "idle";
  state.rival.actionTimer = 0;
  state.rival.charge = 0;
  state.rival.charging = false;
  setServeLayout(state);
  setServeAction(state);
}

export function togglePause(state) {
  if (state.matchWinner) return state.paused;
  state.paused = !state.paused;
  return state.paused;
}

export function dismissCoach(state) {
  if (!state.ui.coachVisible) return false;
  state.ui.coachVisible = false;
  return true;
}

function launchShot(state, hitter, shot) {
  state.ball = {
    ...state.ball,
    phase: "flying",
    startX: state.ball.x,
    startY: state.ball.y,
    targetX: shot.targetX,
    targetY: shot.targetY,
    x: state.ball.x,
    y: state.ball.y,
    elapsed: 0,
    duration: shot.duration,
    height: 0,
    arcHeight: shot.arcHeight,
    spin: shot.spin,
    out: shot.out,
    pressure: shot.pressure,
    landingTimer: 0,
    bounceAge: 0,
    bounces: 0,
    lastHitBy: hitter,
    special: shot.special,
    charge: shot.charge ?? 0,
    trail: [],
  };
}

function resetRally(state) {
  if (state.gameWinner) {
    const previousWinner = state.gameWinner;
    state.pointScore = { player: "0", rival: "0" };
    state.score = { player: "0", rival: "0" };
    state.gameWinner = null;
    state.server = state.server === "rival" ? "player" : "rival";
    state.gamePointNumber = 0;
    state.message = previousWinner === "player" ? "NEXT GAME" : "TRY AGAIN";
    state.cinematic = createEmptyCinematic();
  }

  state.rally = 0;
  state.paused = false;
  state.serveCountdown = SERVE_COUNTDOWN_SECONDS;
  state.hitStopTimer = 0;
  state.shotPreview.visible = false;
  state.player.x = clamp(state.player.x, COURT.left, COURT.right);
  state.player.y = SERVE_LAYOUT.playerReceiverY;
  state.rival.x = 216;
  state.rival.y = SERVE_LAYOUT.rivalReceiverY;
  state.player.action = "idle";
  state.player.actionTimer = 0;
  state.player.charge = 0;
  state.player.charging = false;
  state.player.sprinting = false;
  state.player.stamina = 100;
  state.rival.action = "idle";
  state.rival.actionTimer = 0;
  state.rival.charge = 0;
  state.rival.charging = false;
  setServeLayout(state);
  setServeAction(state);
}

function createMatchStats() {
  return {
    longestRally: 0,
    aces: { player: 0, rival: 0 },
    specialWinners: { player: 0, rival: 0 },
  };
}

function createEmptyCinematic() {
  return {
    kind: null,
    winner: null,
    timer: 0,
    duration: 0,
  };
}

function createCinematic(kind, winner, duration) {
  return {
    kind,
    winner,
    timer: duration,
    duration,
  };
}

function updateStats(state, winner, reason) {
  state.stats.longestRally = Math.max(state.stats.longestRally, state.rally);
  if (reason === "ACE") {
    state.stats.aces[winner] += 1;
  }
  if (state.ball.special && state.ball.lastHitBy === winner) {
    state.stats.specialWinners[winner] += 1;
  }
}

function tickFeedback(state, dt) {
  if (!state.feedback) return;
  if (state.feedback.timer) {
    state.feedback.timer = Math.max(0, state.feedback.timer - dt);
  }
  if (state.feedback.rallyTimer) {
    state.feedback.rallyTimer = Math.max(0, state.feedback.rallyTimer - dt);
  }
  state.feedback.screenShake = Math.max(0, state.feedback.screenShake - dt * 14);
}

function tickCinematic(state, dt) {
  if (!state.cinematic?.kind || state.cinematic.timer <= 0) {
    return;
  }

  state.cinematic.timer = Math.max(0, state.cinematic.timer - dt);
  if (state.cinematic.timer === 0 && state.cinematic.kind === "special") {
    state.cinematic = createEmptyCinematic();
  }
}

function updateRallyMilestone(state) {
  if (![5, 10, 20, 30].includes(state.rally)) return;
  state.feedback.rallyLabel = `RALLY ${state.rally}`;
  state.feedback.rallyTimer = 0.85;
  state.feedback.screenShake = Math.max(state.feedback.screenShake, 2);
}

function tickActionTimer(player, dt) {
  if (!player.actionTimer) return;
  player.actionTimer = Math.max(0, player.actionTimer - dt);
  if (player.actionTimer === 0 && (player.action === "hit" || player.action === "special" || player.action === "serve")) {
    player.action = "idle";
  }
}

function setServeAction(state, hold = ACTION_HOLD.serve) {
  const server = state.server === "player" ? state.player : state.rival;
  const receiver = state.server === "player" ? state.rival : state.player;

  server.action = "serve";
  server.actionTimer = Math.max(server.actionTimer ?? 0, hold);
  if (receiver.action === "serve") {
    receiver.action = "idle";
    receiver.actionTimer = 0;
  }
}

function tickLandingTimer(ball, dt) {
  if (!ball.landingTimer) return;
  ball.landingTimer = Math.max(0, ball.landingTimer - dt);
}

function createServeBall() {
  return createServeBallFor("rival");
}

function setServeLayout(state) {
  const layout = getServeLayout(state.server, state.gamePointNumber ?? 0);
  const server = state.server === "player" ? state.player : state.rival;
  const receiver = state.server === "player" ? state.rival : state.player;

  server.x = layout.serverX;
  server.y = layout.serverY;
  receiver.x = SERVE_LAYOUT.centerX;
  receiver.y = state.server === "player" ? SERVE_LAYOUT.rivalReceiverY : SERVE_LAYOUT.playerReceiverY;
  state.ball = createServeBallFor(state.server, state.gamePointNumber ?? 0);
}

function createServeBallFor(server, pointNumber = 0) {
  const spot = getServeLayout(server, pointNumber);
  return {
    phase: "flying",
    x: spot.ballX,
    y: spot.ballY,
    startX: spot.ballX,
    startY: spot.ballY,
    targetX: spot.targetX,
    targetY: spot.targetY,
    elapsed: 0,
    duration: 1.15,
    height: 0,
    arcHeight: SHOT.height,
    spin: "serve",
    out: false,
    pressure: 1,
    landingTimer: 0,
    bounceAge: 0,
    bounces: 0,
    lastHitBy: server,
    special: false,
    trail: [],
  };
}

function getServeLayout(server, pointNumber = 0) {
  const deuceSide = pointNumber % 2 === 0;
  const direction = server === "rival"
    ? deuceSide ? -1 : 1
    : deuceSide ? 1 : -1;
  const targetDirection = -direction;
  const serverY = server === "rival" ? SERVE_LAYOUT.rivalServerY : SERVE_LAYOUT.playerServerY;
  const ballOffsetY = server === "rival" ? SERVE_LAYOUT.rivalBallOffsetY : SERVE_LAYOUT.playerBallOffsetY;

  return {
    serverX: SERVE_LAYOUT.centerX + direction * SERVE_LAYOUT.stanceOffsetX,
    serverY,
    ballX: SERVE_LAYOUT.centerX + direction * SERVE_LAYOUT.stanceOffsetX,
    ballY: serverY + ballOffsetY,
    targetX: SERVE_LAYOUT.centerX + targetDirection * SERVE_LAYOUT.targetOffsetX,
    targetY: server === "rival" ? SERVE_LAYOUT.lowerServiceY : SERVE_LAYOUT.upperServiceY,
  };
}

function feedbackShake(quality, special) {
  if (special) return HIT_FEEDBACK.shakePerfect + 2;
  if (quality >= HIT_FEEDBACK.perfect) return HIT_FEEDBACK.shakePerfect;
  if (quality >= HIT_FEEDBACK.good) return HIT_FEEDBACK.shakeGood;
  return HIT_FEEDBACK.shakeWeak;
}

function gravityArcHeight(t, arcHeight) {
  const normalized = clamp(t, 0, 1);
  return 4 * arcHeight * normalized * (1 - normalized);
}

function classifyHitLabel(quality, charge) {
  if (charge >= CHARGE.maxLabelLevel) return "MAX";
  if (charge >= CHARGE.minFeedbackLevel) return "CHARGE";
  return classifyHitQuality(quality);
}

function isLegalTarget(half, x, y) {
  const yRange = half === "rival"
    ? [SINGLES.rivalTop, SINGLES.rivalBottom]
    : [SINGLES.playerTop, SINGLES.playerBottom];
  return x >= SINGLES.left && x <= SINGLES.right && y >= yRange[0] && y <= yRange[1];
}

function hasWonMatch(state, winner) {
  const loser = winner === "player" ? "rival" : "player";
  return state.games[winner] >= GAMES_TO_MATCH && state.games[winner] - state.games[loser] >= 2;
}

function pointLeader(state) {
  const p = state.pointScore.player;
  const r = state.pointScore.rival;
  if (p === "AD") return "player";
  if (r === "AD") return "rival";
  if (p === "40" && r !== "40" && r !== "AD") return "player";
  if (r === "40" && p !== "40" && p !== "AD") return "rival";
  return null;
}

function isPointForGame(state, player) {
  const opponent = player === "player" ? "rival" : "player";
  const own = state.pointScore[player];
  const opp = state.pointScore[opponent];
  return own === "AD" || (own === "40" && opp !== "40" && opp !== "AD");
}

function isPointForMatch(state, player) {
  const opponent = player === "player" ? "rival" : "player";
  return isPointForGame(state, player)
    && state.games[player] >= GAMES_TO_MATCH - 1
    && state.games[player] + 1 - state.games[opponent] >= 2;
}

function getRivalAiConfig(state) {
  return AI_LEVELS[state.rivalLevel] ?? AI;
}

function isBallInRivalStrikeZone(state) {
  const ai = getRivalAiConfig(state);
  if (state.ball.lastHitBy !== "player" || state.ball.phase === "dead") return false;
  if (state.ball.y > COURT.netY - 12) return false;
  if (state.ball.height > STRIKE_HEIGHT.earlyMax) return false;
  if (state.ball.phase === "flying") return false;
  if (state.ball.phase === "bounced" && (state.ball.bounceAge ?? ai.bounceSettleSeconds) < ai.bounceSettleSeconds) return false;
  if (Math.abs(state.rival.x - state.ball.x) > ai.reach) return false;
  if (Math.abs(state.rival.y - state.ball.y) > ai.verticalReach) return false;
  return distance(state.rival, state.ball) <= ai.reach;
}

function predictRivalIntercept(ball) {
  if (ball.phase === "flying" && Number.isFinite(ball.targetX) && Number.isFinite(ball.targetY)) {
    return { x: ball.targetX, y: ball.targetY };
  }
  return { x: ball.x, y: ball.y };
}

function hitQuality(player, ball) {
  const d = distance(player, ball);
  return clamp(1 - d / HIT_RADIUS, -1, 1);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}
