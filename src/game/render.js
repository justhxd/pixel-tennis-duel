import { canHitBall, getPointLabel } from "./model.js";
import { BALL_VISUAL, CHARGE, COURT, GAME_HEIGHT, GAME_WIDTH, SERVE_COUNTDOWN_SECONDS, SHOT, SINGLES, SPRINT } from "./constants.js";
import { drawSprite, getCharacterFrame, getCinematicAssetKey, SPRITES } from "./assets.js";

const RESULT_CHARACTER = {
  player: { name: "我方", sideLabel: "我方", accent: "#7ee7ff", focusX: 124 },
  rival: { name: "对手", sideLabel: "对手", accent: "#ff9aa4", focusX: 308 },
};

const RESULT_CONTENT_BOX = {
  game: { x: 46, y: 348, width: 340, height: 286 },
  match: { x: 16, y: 568, width: 400, height: 188 },
};

const RESULT_TEXT_LAYOUT = {
  game: { layout: "nativeGamePanel", titleY: 390, scoreY: 416, statsY: 474, statGap: 28, promptY: 582 },
  match: { layout: "nativeMatchPanel", titleY: 616, scoreY: 646, statsY: 673, statGap: 24, promptY: 734 },
};

export function renderGame(ctx, state, input, assets, clock = 0) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawBackdrop(ctx);
  const shake = state.feedback?.screenShake ?? 0;
  const shakeX = shake > 0 ? Math.round(Math.sin(clock * 90) * shake) : 0;
  const shakeY = shake > 0 ? Math.round(Math.cos(clock * 74) * shake * 0.45) : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawCourt(ctx, assets, clock);
  drawShotPreview(ctx, state);
  drawBallTrail(ctx, state);
  drawLandingMarker(ctx, state, assets);
  drawPlayer(ctx, state, state.rival, "#d94854", "top", assets, clock);
  drawPlayer(ctx, state, state.player, "#e8f4ff", "bottom", assets, clock);
  drawBall(ctx, state, assets);
  drawHitFeedback(ctx, state);
  drawRallyMilestone(ctx, state);
  ctx.restore();

  drawHud(ctx, state, assets);
  drawUtilityControls(ctx, state);
  drawServeState(ctx, state);
  drawControls(ctx, state, input, assets, clock);
  drawMessage(ctx, state);
  drawMatchSummary(ctx, state);
  drawPauseOverlay(ctx, state);
  drawCoachOverlay(ctx, state);
  drawCinematicOverlay(ctx, state, assets, clock);
}

export function renderLoadingScreen(ctx, message = "加载资源中") {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawBackdrop(ctx);
  panel(ctx, 86, 330, 260, 78, "rgba(9, 15, 23, 0.82)");
  text(ctx, translateMessage(message), 216, 360, 18, "#d4e4ee", "center");
  drawBar(ctx, 136, 384, 160, 5, 68, "#65dcff");
}

function drawBackdrop(ctx) {
  ctx.fillStyle = "#20272b";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  for (let y = 0; y < GAME_HEIGHT; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? "#1a2025" : "#242b30";
    ctx.fillRect(0, y, GAME_WIDTH, 4);
  }
}

function drawCourt(ctx, assets, clock = 0) {
  if (drawSprite(ctx, assets, SPRITES.court, 0, 0, GAME_WIDTH, GAME_HEIGHT)) {
    ctx.fillStyle = "rgba(6, 16, 22, 0.12)";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    drawBenchSpectators(ctx, assets, clock);
    drawChairSpectator(ctx, assets, clock);
    return;
  }

  ctx.fillStyle = "#2c956f";
  ctx.fillRect(COURT.left - 18, COURT.top - 18, COURT.right - COURT.left + 36, COURT.bottom - COURT.top + 36);
  ctx.fillStyle = "#2f83b7";
  ctx.fillRect(COURT.left, COURT.top, COURT.right - COURT.left, COURT.bottom - COURT.top);
  ctx.fillStyle = "#3c9ac8";
  ctx.fillRect(COURT.left + 12, COURT.top + 12, COURT.right - COURT.left - 24, COURT.bottom - COURT.top - 24);

  ctx.strokeStyle = "#edf7ee";
  ctx.lineWidth = 4;
  ctx.strokeRect(COURT.left, COURT.top, COURT.right - COURT.left, COURT.bottom - COURT.top);
  line(ctx, COURT.left, COURT.netY, COURT.right, COURT.netY);
  line(ctx, 216, COURT.top, 216, COURT.bottom);
  line(ctx, COURT.left, 238, COURT.right, 238);
  line(ctx, COURT.left, 530, COURT.right, 530);
  line(ctx, COURT.left + 54, COURT.top, COURT.left + 54, COURT.bottom);
  line(ctx, COURT.right - 54, COURT.top, COURT.right - 54, COURT.bottom);
  drawBenchSpectators(ctx, assets, clock);
  drawChairSpectator(ctx, assets, clock);
}

function drawBenchSpectators(ctx, assets, clock) {
  drawSeatedPlayerSprite(ctx, assets, 372, 248, "left", {
    side: "bottom",
    action: "run",
    poseClock: 0,
    phase: 0,
    footMode: "tap",
  }, clock);
  drawSeatedPlayerSprite(ctx, assets, 388, 273, "left", {
    side: "top",
    action: "run",
    poseClock: 0,
    phase: 1.4,
    footMode: "swing",
  }, clock);
}

function drawChairSpectator(ctx, assets, clock) {
  drawSeatedPlayerSprite(ctx, assets, 36, 343, "right", {
    side: "bottom",
    action: "run",
    poseClock: 0,
    phase: 0.7,
    footMode: "still",
  }, clock);
}

function drawSeatedPlayerSprite(ctx, assets, x, y, direction, variant, clock) {
  const tick = Math.floor((clock + variant.phase) * 5);
  const bob = tick % 2;
  const footOffset = getSpectatorFootOffset(tick, variant.footMode);
  const sprite = getCharacterFrame(variant.side, variant.action, "right", variant.poseClock);
  const image = assets?.[sprite.image];

  if (!image) {
    return;
  }

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  ctx.fillStyle = "rgba(8, 18, 24, 0.32)";
  ctx.fillRect(-12, 17, 24, 3);

  drawSpectatorPart(ctx, image, direction, {
    sx: sprite.sx + 72,
    sy: sprite.sy + 116,
    sw: 88,
    sh: 54,
    dx: -8,
    dy: 0,
    dw: 17,
    dh: 11,
  });
  drawSpectatorPart(ctx, image, direction, {
    sx: sprite.sx + 82,
    sy: sprite.sy + 146,
    sw: 86,
    sh: 54,
    dx: 0,
    dy: 8 + footOffset,
    dw: 19,
    dh: 10,
  });
  drawSpectatorPart(ctx, image, direction, {
    sx: sprite.sx + 58,
    sy: sprite.sy + 164,
    sw: 64,
    sh: 44,
    dx: -2,
    dy: 12,
    dw: 13,
    dh: 9,
  });
  drawSpectatorPart(ctx, image, direction, {
    sx: sprite.sx + 42,
    sy: sprite.sy + 30,
    sw: 154,
    sh: 134,
    dx: -14,
    dy: -21,
    dw: 28,
    dh: 26,
  });

  ctx.restore();
}

function getSpectatorFootOffset(tick, mode) {
  if (mode === "still") {
    return 0;
  }
  if (mode === "swing") {
    return tick % 6 < 3 ? 2 : 0;
  }
  return tick % 4 < 2 ? 1 : 0;
}

function drawSpectatorPart(ctx, image, direction, part) {
  ctx.save();
  if (direction === "left") {
    ctx.translate(-part.dx, part.dy);
    ctx.scale(-1, 1);
    ctx.drawImage(image, part.sx, part.sy, part.sw, part.sh, 0, 0, part.dw, part.dh);
  } else {
    ctx.drawImage(image, part.sx, part.sy, part.sw, part.sh, part.dx, part.dy, part.dw, part.dh);
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  panel(ctx, 22, 18, 388, 70, "rgba(8, 14, 22, 0.86)");
  ctx.fillStyle = "rgba(69, 182, 226, 0.12)";
  ctx.fillRect(30, 26, 178, 54);
  ctx.fillStyle = "rgba(239, 72, 84, 0.12)";
  ctx.fillRect(224, 26, 178, 54);

  text(ctx, fitLabel(state.names?.player || "我", 8), 42, 38, 10, "#86d8ff", "left");
  text(ctx, fitLabel(state.names?.rival || "对手", 8), 390, 38, 10, "#ff9aa4", "right");
  text(ctx, `${state.games?.player ?? 0}`, 54, 64, 24, "#f7fbff", "center");
  text(ctx, `${state.games?.rival ?? 0}`, 378, 64, 24, "#f7fbff", "center");
  text(ctx, `${state.pointScore?.player ?? state.score.player}`, 146, 62, 22, "#f7fbff", "center");
  text(ctx, `${state.pointScore?.rival ?? state.score.rival}`, 286, 62, 22, "#f7fbff", "center");
  text(ctx, "局", 54, 42, 9, "#8fa4b5", "center");
  text(ctx, "局", 378, 42, 9, "#8fa4b5", "center");
  drawHudPointLabel(ctx, getPointLabel(state));

  drawBar(ctx, 84, 74, 92, 5, state.player.spirit, "#e8e25f");
  drawBar(ctx, 256, 74, 92, 5, state.rival.spirit, "#e8e25f");
}

function drawPlayer(ctx, state, player, color, side, assets, clock) {
  const shadowW = side === "bottom" ? 34 : 28;
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.fillRect(player.x - shadowW / 2, player.y + 17, shadowW, 8);
  drawSprintWake(ctx, player, side);

  const spriteClock = getPlayerSpriteClock(state, player, clock);
  const spriteSide = player.spriteSide ?? side;
  const sprite = getCharacterFrame(spriteSide, player.action, player.facing, spriteClock, player.characterId);
  const spriteW = sprite.dw * sprite.scale;
  const spriteH = sprite.dh * sprite.scale;
  const spriteX = player.x - spriteW / 2;
  const spriteY = player.y - spriteH + 24 + sprite.offsetY;
  const didDraw = sprite.mirror
    ? drawMirroredSprite(ctx, assets, sprite, spriteX, spriteY, spriteW, spriteH)
    : drawSprite(ctx, assets, sprite, spriteX, spriteY, spriteW, spriteH);
  if (didDraw) {
    return;
  }

  ctx.fillStyle = side === "bottom" ? "#10233a" : "#351921";
  ctx.fillRect(player.x - 9, player.y - 19, 18, 23);
  ctx.fillStyle = color;
  ctx.fillRect(player.x - 7, player.y - 17, 14, 17);
  ctx.fillStyle = "#ffd3a1";
  ctx.fillRect(player.x - 6, player.y - 29, 12, 11);
  ctx.fillStyle = side === "bottom" ? "#122447" : "#4c1218";
  ctx.fillRect(player.x - 8, player.y - 34, 16, 7);

  const racketX = side === "bottom" ? player.x + 18 : player.x - 22;
  const racketY = player.y - 12;
  ctx.strokeStyle = "#f3f1d0";
  ctx.lineWidth = 3;
  line(ctx, player.x + (side === "bottom" ? 8 : -8), player.y - 12, racketX, racketY);
  ctx.strokeRect(racketX - 6, racketY - 8, 12, 16);

  if (player.action === "hit" || player.action === "special") {
    ctx.fillStyle = player.action === "special" ? "#ffe65d" : "#b8f4ff";
    ctx.fillRect(racketX - 13, racketY - 13, 26, 4);
    ctx.fillRect(racketX - 4, racketY - 22, 8, 26);
  }
}

function drawSprintWake(ctx, player, side) {
  if (!player.sprinting) {
    return;
  }

  const color = side === "bottom" ? "#ffe65d" : "#ff9aa4";
  ctx.save();
  ctx.globalAlpha = 0.36;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y + 8, 24, Math.PI * 0.08, Math.PI * 0.92);
  ctx.stroke();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = color;
  ctx.fillRect(player.x - 20, player.y + 18, 40, 3);
  ctx.restore();
}

function getPlayerSpriteClock(state, player, clock) {
  if (player.action !== "serve") {
    return clock;
  }
  if (state.serveCountdown > 0) {
    return SERVE_COUNTDOWN_SECONDS - state.serveCountdown;
  }
  return SERVE_COUNTDOWN_SECONDS;
}

function drawBallTrail(ctx, state) {
  if (state.ball.trail.length < 2) {
    return;
  }

  const charge = state.ball.charge ?? 0;
  const slice = state.ball.spin === "slice";
  const chargeTier = getChargeTier(charge);
  const points = state.ball.trail.slice(0, charge > 0 || slice ? 8 : 5);
  ctx.strokeStyle = state.ball.special
    ? "rgba(255, 230, 93, 0.48)"
    : slice
      ? "rgba(79, 255, 196, 0.58)"
      : chargeTier === 2
        ? "rgba(255, 230, 93, 0.78)"
        : chargeTier === 1
          ? "rgba(255, 206, 82, 0.64)"
          : charge > 0
            ? "rgba(255, 230, 93, 0.42)"
            : "rgba(184, 244, 255, 0.34)";
  ctx.lineWidth = state.ball.special ? 4 : chargeTier === 2 ? 5 : charge > 0 ? 4 : slice ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(state.ball.x, ballScreenY(state.ball));
  points.forEach((point) => ctx.lineTo(point.x, ballScreenY(point)));
  ctx.stroke();

  if (charge > 0) {
    drawChargeTrailAccents(ctx, state.ball, points, chargeTier);
  }
  if (slice) {
    drawSliceTrail(ctx, state.ball, points);
  }
}

function drawLandingMarker(ctx, state, assets) {
  if (state.ball.phase === "dead") {
    return;
  }
  const targetX = state.ball.phase === "bounced" ? state.ball.x : state.ball.targetX ?? state.ball.x;
  const targetY = state.ball.phase === "bounced" ? state.ball.y : state.ball.targetY ?? state.ball.y;
  const targetHalf = state.ball.lastHitBy === "player" ? "rival" : "player";
  const danger = !isLegalTarget(targetHalf, targetX, targetY);
  const good = canHitBall(state);
  if (assets?.landingRing) {
    ctx.save();
    ctx.globalAlpha = danger ? 0.72 : good ? 0.96 : state.ball.phase === "bounced" ? 0.68 : 0.52;
    if (danger) {
      ctx.filter = "hue-rotate(145deg) saturate(1.8)";
    }
    const width = danger ? 62 : good ? 62 : state.ball.phase === "bounced" ? 54 : 46;
    const height = danger ? 30 : good ? 30 : state.ball.phase === "bounced" ? 26 : 22;
    ctx.drawImage(assets.landingRing, targetX - width / 2, targetY + 18, width, height);
    ctx.filter = "none";
    ctx.restore();
    return;
  }

  ctx.strokeStyle = danger ? "#ff5b5b" : good ? "#ffe65d" : "#ffffff";
  ctx.globalAlpha = good ? 0.95 : 0.55;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(targetX, targetY + 34, danger ? 30 : good ? 28 : 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawShotPreview(ctx, state) {
  if (!state.shotPreview?.visible) {
    return;
  }
  const { targetX, targetY, danger, label } = state.shotPreview;
  ctx.save();
  ctx.globalAlpha = danger ? 0.72 : 0.55;
  ctx.strokeStyle = danger ? "#ff5b5b" : "#7ee7ff";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(state.player.x, state.player.y - 22);
  ctx.quadraticCurveTo((state.player.x + targetX) / 2, (state.player.y + targetY) / 2 - 90, targetX, targetY + 28);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(targetX, targetY + 28, danger ? 24 : 18, 0, Math.PI * 2);
  ctx.stroke();
  if (label) {
    text(ctx, label, targetX, targetY + 58, 10, danger ? "#ff9aa4" : "#7ee7ff", "center");
  }
  ctx.restore();
}

function drawBall(ctx, state, assets) {
  if (state.ball.phase === "dead") {
    return;
  }
  const visual = getBallVisualMetrics(state.ball);
  const drawY = visual.screenY;
  const charge = state.ball.charge ?? 0;
  drawBallShadow(ctx, visual);
  drawLandingImpact(ctx, visual);
  if (state.ball.special) {
    drawSpecialLandingBurst(ctx, state.ball, visual);
  }
  if (charge > 0) {
    drawChargeLandingPulse(ctx, state.ball, visual);
  }

  if (assets?.tennisBall) {
    if (state.ball.special || charge > 0) {
      drawSpecialTrail(ctx, assets, state.ball);
    }
    if (charge > 0) {
      drawChargeBallAura(ctx, state.ball, visual);
    }
    if (state.ball.spin === "slice") {
      drawSliceBallAura(ctx, state.ball, visual);
    }
    if (state.flash > 0.05) {
      drawHitFlash(ctx, assets, state.ball.x, drawY, state.flash);
    }
    const baseSize = state.ball.special ? 22 : charge > 0 ? 20 + Math.round(charge * 4) : 16;
    const size = baseSize * BALL_VISUAL.sizeScale;
    if (charge > 0) {
      ctx.save();
      ctx.globalAlpha = 0.28 + charge * 0.24;
      ctx.fillStyle = charge >= CHARGE.maxLabelLevel ? "#fff1a8" : "#ffe65d";
      ctx.beginPath();
      ctx.arc(state.ball.x, drawY, size * (0.78 + charge * 0.28) * visual.squashX, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const drawWidth = size * visual.squashX;
    const drawHeight = size * visual.squashY;
    ctx.drawImage(assets.tennisBall, state.ball.x - drawWidth / 2, drawY - drawHeight / 2, drawWidth, drawHeight);
    return;
  }

  const fallbackHalf = 5 * BALL_VISUAL.sizeScale;
  const fallbackHighlight = 2 * BALL_VISUAL.sizeScale;
  ctx.fillStyle = state.ball.special ? "#ffe65d" : "#ccff54";
  ctx.fillRect(state.ball.x - fallbackHalf, drawY - fallbackHalf, fallbackHalf * 2, fallbackHalf * 2);
  ctx.fillStyle = "#f7ffc4";
  ctx.fillRect(state.ball.x - fallbackHighlight, drawY - fallbackHalf - 1, fallbackHighlight * 2, 2);
}

function drawBallShadow(ctx, visual) {
  ctx.save();
  ctx.globalAlpha = visual.shadowAlpha;
  ctx.fillStyle = "#031019";
  ctx.beginPath();
  ctx.ellipse(visual.x, visual.shadowY, visual.shadowWidth / 2, visual.shadowHeight / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLandingImpact(ctx, visual) {
  if (visual.impactProgress <= 0) {
    return;
  }
  ctx.save();
  ctx.globalAlpha = 0.48 * visual.impactProgress;
  ctx.strokeStyle = "#ffe65d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(visual.x, visual.impactY, visual.impactRadius, visual.impactRadius * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.36 * visual.impactProgress;
  ctx.fillStyle = "#7ee7ff";
  ctx.fillRect(visual.x - 2, visual.impactY - 1, 4, 2);
  ctx.restore();
}

function drawSpecialLandingBurst(ctx, ball, visual) {
  if (visual.impactProgress <= 0) {
    return;
  }

  const progress = clamp(1 - visual.impactProgress, 0, 1);
  const alpha = visual.impactProgress;
  const palette = ball.lastHitBy === "rival"
    ? { core: "#ff5d6c", accent: "#ffe65d", spark: "#fff1a8" }
    : { core: "#7ee7ff", accent: "#ffe65d", spark: "#f7fbff" };
  const baseRadius = 24 + progress * 54;

  ctx.save();
  ctx.translate(visual.x, visual.impactY);
  ctx.lineCap = "round";

  ctx.globalAlpha = 0.58 * alpha;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, baseRadius, baseRadius * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.42 * alpha;
  ctx.strokeStyle = palette.core;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, baseRadius * 0.64, baseRadius * 0.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.26 * alpha;
  ctx.strokeStyle = palette.spark;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, baseRadius * 1.28, baseRadius * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();

  const rayCount = 10;
  for (let i = 0; i < rayCount; i += 1) {
    const angle = (i / rayCount) * Math.PI * 2 + progress * 0.65;
    const flatY = Math.sin(angle) * 0.36;
    const inner = 10 + progress * 12;
    const outer = 34 + progress * (i % 2 === 0 ? 42 : 28);
    ctx.globalAlpha = (0.28 + (i % 3 === 0 ? 0.18 : 0)) * alpha;
    ctx.strokeStyle = i % 2 === 0 ? palette.accent : palette.core;
    ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, flatY * inner);
    ctx.lineTo(Math.cos(angle) * outer, flatY * outer);
    ctx.stroke();
  }

  const shardCount = 8;
  for (let i = 0; i < shardCount; i += 1) {
    const angle = (i / shardCount) * Math.PI * 2 - progress * 1.1;
    const distance = 18 + progress * (26 + (i % 3) * 8);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance * 0.3;
    const size = 2 + (i % 2) + progress * 2;
    ctx.globalAlpha = (0.36 + (i % 2) * 0.18) * alpha;
    ctx.fillStyle = i % 2 === 0 ? palette.spark : palette.accent;
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }

  ctx.restore();
}

function getChargeTier(charge) {
  if (charge >= CHARGE.maxLabelLevel) return 2;
  if (charge >= CHARGE.minFeedbackLevel) return 1;
  return charge > 0 ? 0 : -1;
}

function drawChargeTrailAccents(ctx, ball, points, tier) {
  const charge = clamp(ball.charge ?? 0, 0, 1);
  const visiblePoints = points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (visiblePoints.length < 2) {
    return;
  }

  const current = { x: ball.x, y: ballScreenY(ball) };
  const previous = visiblePoints[Math.min(3, visiblePoints.length - 1)];
  const dx = current.x - previous.x;
  const dy = current.y - ballScreenY(previous);
  const angle = Math.atan2(dy, dx);
  const particleCount = tier === 2 ? 7 : tier === 1 ? 5 : 3;
  const phase = ((ball.elapsed ?? ball.bounceAge ?? 0) * 24) + charge * 3;

  ctx.save();
  ctx.translate(current.x, current.y);
  ctx.rotate(angle);
  ctx.lineCap = "round";
  if (tier >= 1) {
    ctx.globalAlpha = tier === 2 ? 0.46 : 0.28;
    ctx.strokeStyle = tier === 2 ? "#fff1a8" : "#ffe65d";
    ctx.lineWidth = tier === 2 ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(-72 - charge * 14, -7);
    ctx.quadraticCurveTo(-42, -15 - charge * 5, -12, -5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-64 - charge * 12, 8);
    ctx.quadraticCurveTo(-38, 16 + charge * 4, -9, 5);
    ctx.stroke();
  }

  for (let i = 0; i < particleCount; i += 1) {
    const t = (i + 1) / (particleCount + 1);
    const flicker = Math.sin(phase + i * 1.7);
    const x = -10 - t * (54 + charge * 30);
    const y = flicker * (5 + tier * 2) + (i % 2 === 0 ? -5 : 5);
    const size = (1.2 + charge * 2.1) * (tier === 2 && i % 3 === 0 ? 1.45 : 1);
    ctx.globalAlpha = 0.36 + charge * 0.38 - t * 0.16;
    ctx.fillStyle = tier === 2 && i % 2 === 0 ? "#fff7c8" : "#ffe65d";
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }
  ctx.restore();
}

function drawChargeBallAura(ctx, ball, visual) {
  const charge = clamp(ball.charge ?? 0, 0, 1);
  const tier = getChargeTier(charge);
  const phase = ((ball.elapsed ?? ball.bounceAge ?? 0) * 14) % (Math.PI * 2);
  const radius = (10 + charge * 10) * BALL_VISUAL.sizeScale;

  ctx.save();
  ctx.translate(ball.x, visual.screenY);
  ctx.rotate(phase);
  ctx.globalAlpha = 0.24 + charge * 0.34;
  ctx.strokeStyle = tier === 2 ? "#fff1a8" : "#ffe65d";
  ctx.lineWidth = tier === 2 ? 2 : 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, -0.18 * Math.PI, 0.7 * Math.PI);
  ctx.stroke();
  if (tier >= 1) {
    ctx.globalAlpha *= 0.72;
    ctx.strokeStyle = "#ffb84f";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.42, 0.95 * Math.PI, 1.62 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

function drawChargeLandingPulse(ctx, ball, visual) {
  if ((visual.impactProgress <= 0) || (ball.charge ?? 0) <= 0) {
    return;
  }

  const charge = clamp(ball.charge ?? 0, 0, 1);
  const tier = getChargeTier(charge);
  const radius = visual.impactRadius + 8 + charge * 22;
  ctx.save();
  ctx.globalAlpha = visual.impactProgress * (0.18 + charge * 0.28);
  ctx.strokeStyle = tier === 2 ? "#fff1a8" : "#ffe65d";
  ctx.lineWidth = tier === 2 ? 3 : 2;
  ctx.beginPath();
  ctx.ellipse(visual.x, visual.impactY, radius, radius * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (tier === 2) {
    ctx.globalAlpha *= 0.7;
    ctx.fillStyle = "#fff7c8";
    ctx.fillRect(visual.x - 2, visual.impactY - 2, 4, 4);
  }
  ctx.restore();
}

function drawSliceTrail(ctx, ball, points) {
  const visiblePoints = points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (visiblePoints.length < 2) {
    return;
  }

  const current = { x: ball.x, y: ballScreenY(ball) };
  const previous = visiblePoints[Math.min(3, visiblePoints.length - 1)];
  const dx = current.x - previous.x;
  const dy = current.y - ballScreenY(previous);
  const angle = Math.atan2(dy, dx);
  const speedScale = clamp(Math.hypot(dx, dy) / 42, 0.45, 1);
  const phase = (ball.elapsed ?? ball.bounceAge ?? 0) * 18;

  ctx.save();
  ctx.translate(current.x, current.y);
  ctx.rotate(angle);
  ctx.lineCap = "round";
  for (let i = 0; i < 2; i += 1) {
    const offset = i === 0 ? -8 : 8;
    const wave = Math.sin(phase + i * Math.PI) * 4;
    ctx.globalAlpha = (0.42 - i * 0.1) * speedScale;
    ctx.strokeStyle = i === 0 ? "#4fffc4" : "#b8fff3";
    ctx.lineWidth = i === 0 ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(-54 * speedScale, offset + wave);
    ctx.quadraticCurveTo(-30 * speedScale, offset * 0.25 - wave, -7, -offset * 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSliceBallAura(ctx, ball, visual) {
  const phase = ((ball.elapsed ?? ball.bounceAge ?? 0) * 16) % (Math.PI * 2);
  const radius = (ball.phase === "bounced" ? 10 : 12) * BALL_VISUAL.sizeScale;

  ctx.save();
  ctx.translate(ball.x, visual.screenY);
  ctx.rotate(phase);
  ctx.globalAlpha = ball.phase === "bounced" ? 0.52 : 0.68;
  ctx.strokeStyle = "#4fffc4";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, -0.15 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  ctx.globalAlpha *= 0.7;
  ctx.strokeStyle = "#eafffb";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.35, 0.95 * Math.PI, 1.48 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawSpecialTrail(ctx, assets, ball) {
  const transform = getBallTrailTransform(ball);
  const { x, y, angle, length, height, alpha } = transform;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  if (assets?.specialTrail) {
    ctx.drawImage(assets.specialTrail, transform.drawX, transform.drawY, length, height);
    ctx.restore();
    return;
  }

  ctx.fillStyle = "rgba(255, 230, 93, 0.62)";
  ctx.fillRect(transform.drawX + length * 0.18, -5, length * 0.7, 7);
  ctx.fillStyle = "rgba(122, 238, 255, 0.5)";
  ctx.fillRect(transform.drawX + length * 0.36, 5, length * 0.45, 4);
  ctx.restore();
}

export function getBallTrailTransform(ball) {
  const x = ball.x;
  const y = ballScreenY(ball);
  const charge = ball.charge ?? 0;
  let dx = 0;
  let dy = 0;

  if (ball.phase === "bounced" && Number.isFinite(ball.secondTargetX) && Number.isFinite(ball.targetX)) {
    dx = ball.secondTargetX - ball.targetX;
    dy = ball.secondTargetY - ball.targetY;
  }

  if (Math.hypot(dx, dy) < 0.5 && Number.isFinite(ball.startX) && Number.isFinite(ball.targetX)) {
    dx = ball.targetX - ball.startX;
    dy = ball.targetY - ball.startY;
  }

  const previous = ball.trail?.[0];
  if (Math.hypot(dx, dy) < 0.5 && previous && Number.isFinite(previous.x) && Number.isFinite(previous.y)) {
    dx = x - previous.x;
    dy = y - ballScreenY(previous);
  }

  if (Math.hypot(dx, dy) < 0.5) {
    dy = ball.lastHitBy === "player" ? -1 : 1;
  }

  const length = ball.special ? 88 : 58 + charge * 34;
  const height = ball.special ? 32 : 22 + charge * 8;

  return {
    x,
    y,
    angle: Math.atan2(dy, dx),
    length,
    height,
    drawX: -length + 4,
    drawY: -height / 2,
    alpha: ball.special ? 0.9 : 0.66 + charge * 0.22,
  };
}

function drawHitFlash(ctx, assets, x, y, flash) {
  const alpha = Math.min(0.85, flash);
  if (assets?.hitSpark) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(assets.hitSpark, x - 18, y - 18, 36, 36);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "#f8fbff";
  ctx.lineWidth = 2;
  line(ctx, x - 16, y, x - 7, y);
  line(ctx, x + 7, y, x + 16, y);
  line(ctx, x, y - 16, x, y - 7);
  line(ctx, x, y + 7, x, y + 16);
  ctx.strokeStyle = "#ffe65d";
  line(ctx, x - 11, y - 11, x - 5, y - 5);
  line(ctx, x + 5, y + 5, x + 11, y + 11);
  line(ctx, x + 11, y - 11, x + 5, y - 5);
  line(ctx, x - 5, y + 5, x - 11, y + 11);
  ctx.restore();
}

function ballScreenY(ball) {
  return getBallVisualMetrics(ball).screenY;
}

export function getBallVisualMetrics(ball) {
  const height = Math.max(0, ball.height ?? 0);
  const lift = height * BALL_VISUAL.heightScale;
  const impactProgress = SHOT.landingFeedbackSeconds
    ? clamp((ball.landingTimer ?? 0) / SHOT.landingFeedbackSeconds, 0, 1)
    : 0;
  const shadowScale = clamp(1 - height / 135, 0.34, 1);
  const shadowWidth = (13 * shadowScale + impactProgress * 12) * BALL_VISUAL.sizeScale;
  const shadowHeight = (5 * shadowScale + impactProgress * 3) * BALL_VISUAL.sizeScale;

  return {
    x: ball.x,
    y: ball.y,
    sizeScale: BALL_VISUAL.sizeScale,
    screenY: ball.y - lift,
    lift,
    shadowY: ball.y + BALL_VISUAL.shadowOffsetY,
    shadowWidth,
    shadowHeight,
    shadowAlpha: clamp(0.14 + shadowScale * 0.18 + impactProgress * 0.16, 0.12, 0.5),
    impactY: ball.y + BALL_VISUAL.shadowOffsetY,
    impactProgress,
    impactRadius: impactProgress > 0 ? 10 + (1 - impactProgress) * 20 : 0,
    squashX: 1 + impactProgress * 0.18,
    squashY: 1 - impactProgress * 0.14,
  };
}

function drawControls(ctx, state, input, assets, clock = 0) {
  if (state.matchWinner) {
    return;
  }
  ctx.globalAlpha = 0.88;
  drawDpad(ctx, input);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  const knobX = 88 + input.movement.x * 18;
  const knobY = 682 + input.movement.y * 18;
  ctx.fillRect(knobX - 12, knobY - 12, 24, 24);

  const chargeDisplay = input.hitHeld ? Math.max(0.08, state.player.charge) : state.player.charge;
  const sprintReady = (state.player.spirit ?? 0) >= SPRINT.minStartSpirit;
  drawSprintButton(ctx, assets?.sprintButton, 198, 688, 52, sprintReady, Boolean(input.sprintHeld && sprintReady));
  drawImageButton(ctx, assets?.hitButton, 340, 680, 88, true, input.hitHeld ? "#ffe65d" : "#ffc75a", input.hitHeld);
  drawChargeSlotImage(ctx, assets, 392, 622, 30, 116, chargeDisplay);
  drawSpecialButtonProgress(ctx, assets?.specialButton, 258, 688, 64, (state.player.spirit ?? 0) / 100, clock);
  ctx.globalAlpha = 1;
}

function drawHitFeedback(ctx, state) {
  if (!state.feedback?.timer || !state.feedback.hitLabel) {
    return;
  }
  const alpha = Math.min(1, state.feedback.timer / 0.28);
  const rawLabel = state.feedback.hitLabel;
  const label = translateMessage(rawLabel);
  const color = rawLabel === "PERFECT" || rawLabel === "SPECIAL" || rawLabel === "MAX"
    ? "#ffe65d"
    : rawLabel === "GOOD" || rawLabel === "CHARGE"
      ? "#7ee7ff"
      : "#f4f7ff";
  const actor = state.feedback.actor === "rival" ? state.rival : state.player;
  ctx.save();
  ctx.globalAlpha = alpha;
  text(ctx, label, actor.x, actor.y - 72, rawLabel === "SPECIAL" ? 18 : 16, color, "center");
  ctx.restore();
}

function drawChargeSlotImage(ctx, assets, x, y, width, height, charge) {
  if (charge <= 0.01) {
    return;
  }

  const image = assets?.chargeMeter;
  if (!image) {
    drawBar(ctx, x, y + height * 0.36, width, Math.max(4, height * 0.22), charge * 100, charge >= CHARGE.maxLabelLevel ? "#ffe65d" : "#7ee7ff");
    return;
  }

  const frameWidth = Math.floor((image.naturalWidth ?? image.width) / 3);
  const frameHeight = image.naturalHeight ?? image.height;
  const fillFrame = charge >= CHARGE.maxLabelLevel ? 2 : 1;
  ctx.save();
  ctx.drawImage(image, 0, 0, frameWidth, frameHeight, x, y, width, height);
  ctx.beginPath();
  const fillHeight = height * Math.max(0.08, Math.min(1, charge));
  ctx.rect(x, y + height - fillHeight, width, fillHeight);
  ctx.clip();
  ctx.drawImage(image, fillFrame * frameWidth, 0, frameWidth, frameHeight, x, y, width, height);
  ctx.restore();
}

function drawRallyMilestone(ctx, state) {
  if (!state.feedback?.rallyTimer || !state.feedback.rallyLabel) {
    return;
  }

  const alpha = Math.min(1, state.feedback.rallyTimer / 0.28);
  ctx.save();
  ctx.globalAlpha = alpha;
  text(ctx, translateMessage(state.feedback.rallyLabel), 216, 236, 20, "#ffe65d", "center");
  ctx.strokeStyle = `rgba(126, 231, 255, ${0.42 * alpha})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(216, 246, 58 + (1 - alpha) * 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawServeState(ctx, state) {
  if (state.ui?.coachVisible || state.paused || state.rally > 0 || state.pointPause > 0 || state.matchWinner) {
    return;
  }
  const label = state.server === "player"
    ? `${state.names?.player || "我方"}发球`
    : `${state.names?.rival || "对手"}发球`;
  panel(ctx, 142, 96, 148, 28, "rgba(8, 14, 22, 0.68)");
  text(ctx, label, 216, 108, 11, "#d4e4ee", "center");
  if (state.serveCountdown > 0) {
    text(ctx, `${Math.ceil(state.serveCountdown)}`, 216, 132, 20, "#ffe65d", "center");
  }
}

function drawUtilityControls(ctx, state) {
  if (state.ui?.coachVisible || state.matchWinner) {
    return;
  }

  const pauseLabel = state.paused ? ">" : "II";
  drawSoundControl(ctx, 298, 104, Boolean(state.audioMuted));
  smallControl(ctx, 340, 104, "重");
  smallControl(ctx, 382, 104, pauseLabel);
}

function drawPauseOverlay(ctx, state) {
  if (!state.paused || state.ui?.coachVisible || state.matchWinner) {
    return;
  }

  panel(ctx, 72, 286, 288, 126, "rgba(9, 15, 23, 0.9)");
  text(ctx, "已暂停", 216, 318, 24, "#ffe65d", "center");
  text(ctx, "按 P / ESC 继续", 216, 352, 12, "#d4e4ee", "center");
  text(ctx, "按 R 重新开始", 216, 378, 12, "#8fa4b5", "center");
}

function drawCoachOverlay(ctx, state) {
  if (!state.ui?.coachVisible) {
    return;
  }

  ctx.save();
  ctx.fillStyle = "rgba(5, 10, 15, 0.54)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  panel(ctx, 48, 204, 336, 252, "rgba(9, 15, 23, 0.93)");
  text(ctx, "准备好了吗", 216, 240, 24, "#ffe65d", "center");
  text(ctx, "移动  WASD / 摇杆", 216, 282, 13, "#d4e4ee", "center");
  text(ctx, "冲刺  E / CTRL / 翼鞋键", 216, 310, 13, "#d4e4ee", "center");
  text(ctx, "击球  空格 / 金色键", 216, 338, 13, "#d4e4ee", "center");
  text(ctx, "必杀  SHIFT / 蓝色键", 216, 366, 13, "#d4e4ee", "center");
  text(ctx, "先到 6 局，领先 2 局获胜", 216, 394, 12, "#8fa4b5", "center");
  text(ctx, "击球开始", 216, 428, 13, "#7ee7ff", "center");
  ctx.restore();
}

function drawMatchSummary(ctx, state) {
  if (!state.matchWinner || state.cinematic?.kind === "match") {
    return;
  }
  panel(ctx, 64, 258, 304, 182, "rgba(9, 15, 23, 0.9)");
  const title = state.matchWinner === "player"
    ? `${state.names?.player || "我方"}获胜`
    : `${state.names?.rival || "对手"}获胜`;
  text(ctx, title, 216, 292, 22, "#ffe65d", "center");
  text(ctx, `局分 ${state.games.player} - ${state.games.rival}`, 216, 326, 15, "#f7fbff", "center");
  text(ctx, `最长回合 ${state.stats.longestRally}`, 216, 354, 13, "#d4e4ee", "center");
  text(ctx, `发球得分 ${state.stats.aces.player} - ${state.stats.aces.rival}`, 216, 380, 13, "#d4e4ee", "center");
  text(ctx, `必杀得分 ${state.stats.specialWinners.player} - ${state.stats.specialWinners.rival}`, 216, 406, 13, "#d4e4ee", "center");
  text(ctx, "击球重新开始", 216, 430, 10, "#8fa4b5", "center");
}

function drawCinematicOverlay(ctx, state, assets, clock) {
  const spec = getCinematicOverlaySpec(state);
  if (!spec) {
    return;
  }

  ctx.save();
  ctx.fillStyle = spec.kind === "special" ? "rgba(2, 5, 10, 0.34)" : "rgba(2, 5, 10, 0.62)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  const image = assets?.[spec.assetKey];
  if (image) {
    if (spec.kind === "special") {
      drawAnimatedSpecialCutin(ctx, image, getSpecialCutinMotionSpec(state.cinematic, clock), clock);
    } else {
      drawCoverImage(ctx, image, 0, 0, GAME_WIDTH, GAME_HEIGHT);
    }
  } else {
    drawFallbackMangaBackdrop(ctx, spec.kind);
  }

  if (spec.kind === "special") {
    const pulse = 1 + Math.sin(clock * 18) * 0.04;
    panel(ctx, 28, 42, 248, 94, "rgba(6, 12, 22, 0.78)");
    text(ctx, spec.title, 152, 78, Math.round(23 * pulse), "#ffe65d", "center");
    text(ctx, spec.subtitle, 152, 112, 12, "#7ee7ff", "center");
    panel(ctx, 48, 642, 336, 62, "rgba(6, 12, 22, 0.72)");
    text(ctx, spec.prompt, 216, 670, 14, "#f7fbff", "center");
    text(ctx, "必杀动画", 216, 694, 10, "#8fa4b5", "center");
    ctx.restore();
    return;
  }

  drawWinnerFocus(ctx, spec);
  drawResultContent(ctx, spec);
  ctx.restore();
}

export function getCinematicOverlaySpec(state) {
  const cinematic = state.cinematic;
  if (!cinematic?.kind) {
    return null;
  }

  const winner = cinematic.winner === "player" ? "player" : "rival";
  const winnerProfile = {
    ...RESULT_CHARACTER[winner],
    name: state.names?.[winner] || RESULT_CHARACTER[winner].name,
    sideLabel: winner === "player" ? "我方" : "对手",
  };
  const games = state.games ?? { player: 0, rival: 0 };
  const stats = state.stats ?? {
    longestRally: 0,
    aces: { player: 0, rival: 0 },
    specialWinners: { player: 0, rival: 0 },
  };
  const winnerActor = state[winner] ?? {};
  const assetKey = getCinematicAssetKey(cinematic.kind, winnerActor.characterId);

  if (cinematic.kind === "special") {
    return {
      kind: "special",
      assetKey,
      title: "必杀球",
      subtitle: `${winnerProfile.name} 爆发`,
      prompt: "压制回击",
      blocking: true,
    };
  }

  if (cinematic.kind === "game") {
    const resultLayout = RESULT_TEXT_LAYOUT.game;
    return {
      kind: "game",
      assetKey,
      winner,
      winnerName: winnerProfile.name,
      sideLabel: winnerProfile.sideLabel,
      accent: winnerProfile.accent,
      focusX: winnerProfile.focusX,
      layout: resultLayout.layout,
      usesNativePanel: true,
      contentBox: RESULT_CONTENT_BOX.game,
      titleY: resultLayout.titleY,
      scoreY: resultLayout.scoreY,
      statsY: resultLayout.statsY,
      statGap: resultLayout.statGap,
      promptY: resultLayout.promptY,
      title: `${winnerProfile.name}拿下本局`,
      scoreLine: `局分 ${games.player} - ${games.rival}`,
      longestRally: stats.longestRally,
      acesLine: `${stats.aces.player} - ${stats.aces.rival}`,
      specialsLine: `${stats.specialWinners.player} - ${stats.specialWinners.rival}`,
      prompt: "下一局",
      blocking: false,
    };
  }

  if (cinematic.kind === "match") {
    const resultLayout = RESULT_TEXT_LAYOUT.match;
    return {
      kind: "match",
      assetKey,
      winner,
      winnerName: winnerProfile.name,
      sideLabel: winnerProfile.sideLabel,
      accent: winnerProfile.accent,
      focusX: winnerProfile.focusX,
      layout: resultLayout.layout,
      usesNativePanel: true,
      contentBox: RESULT_CONTENT_BOX.match,
      titleY: resultLayout.titleY,
      scoreY: resultLayout.scoreY,
      statsY: resultLayout.statsY,
      statGap: resultLayout.statGap,
      promptY: resultLayout.promptY,
      title: `${winnerProfile.name}赢得比赛`,
      scoreLine: `局分 ${games.player} - ${games.rival}`,
      longestRally: stats.longestRally,
      acesLine: `${stats.aces.player} - ${stats.aces.rival}`,
      specialsLine: `${stats.specialWinners.player} - ${stats.specialWinners.rival}`,
      prompt: "击球重新开始",
      blocking: true,
    };
  }

  return null;
}

export function getHudPointLabelSpec(label) {
  if (!label) {
    return { lines: [] };
  }

  label = translateMessage(label);

  return {
    lines: [
      { text: label, x: 216, y: 40, size: label.length > 13 ? 8 : 11, color: "#ffe65d" },
    ],
  };
}

function drawHudPointLabel(ctx, label) {
  const spec = getHudPointLabelSpec(label);
  spec.lines.forEach((line) => {
    text(ctx, line.text, line.x, line.y, line.size, line.color, "center");
  });
}

function drawWinnerFocus(ctx, spec) {
  const gradient = ctx.createLinearGradient(0, 0, GAME_WIDTH, 0);
  if (spec.winner === "player") {
    gradient.addColorStop(0, "rgba(126, 231, 255, 0.18)");
    gradient.addColorStop(0.42, "rgba(126, 231, 255, 0.04)");
    gradient.addColorStop(0.64, "rgba(2, 5, 10, 0.18)");
    gradient.addColorStop(1, "rgba(2, 5, 10, 0.36)");
  } else {
    gradient.addColorStop(0, "rgba(2, 5, 10, 0.34)");
    gradient.addColorStop(0.36, "rgba(2, 5, 10, 0.16)");
    gradient.addColorStop(0.58, "rgba(255, 154, 164, 0.04)");
    gradient.addColorStop(1, "rgba(255, 154, 164, 0.18)");
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(spec.focusX, spec.kind === "match" ? 268 : 198, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawResultContent(ctx, spec) {
  const box = spec.contentBox;
  const centerX = box.x + box.width / 2;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2;

  text(ctx, spec.sideLabel, centerX, spec.titleY - 24, 11, spec.accent, "center");
  text(ctx, spec.title, centerX, spec.titleY, spec.kind === "match" ? 24 : 25, "#ffe65d", "center");
  text(ctx, spec.scoreLine, centerX, spec.scoreY, 13, "#f7fbff", "center");

  text(ctx, `最长回合 ${spec.longestRally}`, centerX, spec.statsY, 11, "#d4e4ee", "center");
  text(ctx, `发球得分 ${spec.acesLine}`, centerX, spec.statsY + spec.statGap, 11, "#d4e4ee", "center");
  text(ctx, `必杀得分 ${spec.specialsLine}`, centerX, spec.statsY + spec.statGap * 2, 11, "#d4e4ee", "center");
  text(ctx, spec.prompt, centerX, spec.promptY, 10, spec.kind === "match" ? "#7ee7ff" : "#8fa4b5", "center");
  ctx.restore();
}

export function getSpecialCutinMotionSpec(cinematic, clock = 0) {
  const duration = Math.max(0.001, cinematic?.duration || 1);
  const remaining = clamp((cinematic?.timer ?? 0) / duration, 0, 1);
  const progress = clamp(1 - remaining, 0, 1);
  const openingImpact = Math.max(0, 1 - progress / 0.24);
  const pulse = (Math.sin(clock * 34) + 1) / 2;
  const sliceOffsets = Array.from({ length: 12 }, (_, index) => {
    const direction = index % 2 === 0 ? 1 : -1;
    const ripple = Math.sin(clock * 22 + index * 1.35) * (3 + remaining * 9);
    return Math.round(direction * openingImpact * 20 + ripple);
  });

  return {
    progress,
    remaining,
    imageScale: 1.04 + openingImpact * 0.07 + Math.sin(progress * Math.PI) * 0.035,
    imageOffsetX: Math.round(Math.sin(clock * 44) * (1.5 + openingImpact * 2.5)),
    imageOffsetY: Math.round(-12 * progress + Math.cos(clock * 30) * 2),
    sliceOffsets,
    sliceAlpha: clamp(0.2 + remaining * 0.42 + openingImpact * 0.2, 0, 0.82),
    flashAlpha: clamp(openingImpact * 0.72 + Math.max(0, Math.sin(progress * Math.PI * 5)) * 0.08, 0, 0.82),
    energyAlpha: clamp(0.44 + pulse * 0.36 + openingImpact * 0.16, 0, 0.92),
    scanlineAlpha: clamp(0.12 + pulse * 0.12, 0, 0.28),
  };
}

function drawMessage(ctx, state) {
  if (!state.message) {
    return;
  }
  const message = translateMessage(state.message);
  const isGameMessage = message.includes("赢");
  const isMatchMessage = message.includes("比赛");
  if (isGameMessage || isMatchMessage) {
    panel(ctx, 86, 326, 260, 72, "rgba(9, 15, 23, 0.82)");
  }
  ctx.globalAlpha = isGameMessage || isMatchMessage ? 1 : 0.78;
  text(ctx, message, 216, isGameMessage || isMatchMessage ? 362 : 116, isMatchMessage ? 24 : isGameMessage ? 22 : 18, state.flash > 0.1 || isGameMessage || isMatchMessage ? "#ffe65d" : "#d4e4ee", "center");
  ctx.globalAlpha = 1;
}

function button(ctx, x, y, r, color, label, textColor) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, label, x, y + 5, 13, textColor, "center");
}

function smallControl(ctx, x, y, label) {
  panel(ctx, x - 15, y - 15, 30, 30, "rgba(9, 15, 23, 0.72)");
  text(ctx, label, x, y + 1, 11, "#d4e4ee", "center");
}

function drawSoundControl(ctx, x, y, muted) {
  panel(ctx, x - 15, y - 15, 30, 30, "rgba(9, 15, 23, 0.72)");
  ctx.save();
  ctx.fillStyle = muted ? "#8fa4b5" : "#d4e4ee";
  ctx.strokeStyle = muted ? "#ff9aa4" : "#7ee7ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 4);
  ctx.lineTo(x - 3, y - 4);
  ctx.lineTo(x + 3, y - 9);
  ctx.lineTo(x + 3, y + 9);
  ctx.lineTo(x - 3, y + 4);
  ctx.lineTo(x - 8, y + 4);
  ctx.closePath();
  ctx.fill();
  if (muted) {
    line(ctx, x + 8, y - 7, x + 14, y + 7);
    line(ctx, x + 14, y - 7, x + 8, y + 7);
  } else {
    ctx.beginPath();
    ctx.arc(x + 3, y, 8, -0.65, 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 3, y, 12, -0.55, 0.55);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMirroredSprite(ctx, assets, sprite, dx, dy, dw, dh) {
  const image = assets?.[sprite.image];
  if (!image) {
    return false;
  }

  ctx.save();
  ctx.translate(dx + dw, dy);
  ctx.scale(-1, 1);
  ctx.drawImage(image, sprite.sx, sprite.sy, sprite.sw, sprite.sh, 0, 0, dw, dh);
  ctx.restore();
  return true;
}

function drawDpad(ctx, input) {
  panel(ctx, 38, 632, 100, 100, "rgba(15, 24, 35, 0.76)");
  ctx.strokeStyle = "#8fb1c6";
  ctx.lineWidth = 2;
  ctx.strokeRect(38.5, 632.5, 99, 99);
  ctx.fillStyle = "rgba(116, 154, 180, 0.28)";
  ctx.fillRect(78, 642, 20, 80);
  ctx.fillRect(48, 672, 80, 20);
  ctx.fillStyle = "#d6ebf5";
  triangle(ctx, 88, 650, 78, 664, 98, 664);
  triangle(ctx, 88, 716, 78, 702, 98, 702);
  triangle(ctx, 56, 682, 70, 672, 70, 692);
  triangle(ctx, 120, 682, 106, 672, 106, 692);
  ctx.fillStyle = "rgba(19, 34, 46, 0.88)";
  ctx.beginPath();
  ctx.arc(88 + input.movement.x * 18, 682 + input.movement.y * 18, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#79d6ff";
  ctx.stroke();
}

function drawControlButtonShadow(ctx, x, y, size, pressed = false, enabled = true) {
  const squash = pressed ? 0.82 : 1;
  ctx.save();
  ctx.globalAlpha = enabled ? pressed ? 0.42 : 0.34 : 0.2;
  ctx.fillStyle = "rgba(4, 8, 12, 0.78)";
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.56 + (pressed ? 2 : 6), size * 0.35 * squash, size * 0.105 * squash, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSprintButton(ctx, image, x, y, size, enabled, pressed) {
  const buttonSize = pressed ? size * 0.92 : size;
  const offsetY = pressed ? 3 : 0;
  const radius = buttonSize / 2;

  drawControlButtonShadow(ctx, x, y, size, pressed, enabled);

  ctx.save();
  ctx.globalAlpha = enabled ? 0.96 : 0.46;
  ctx.translate(0, offsetY);
  if (image) {
    ctx.drawImage(image, x - buttonSize / 2, y - buttonSize / 2, buttonSize, buttonSize);
  } else {
    ctx.fillStyle = pressed ? "rgba(47, 38, 11, 0.9)" : "rgba(9, 15, 23, 0.78)";
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pressed ? "#fff1a8" : enabled ? "#ffe65d" : "#6b7780";
    ctx.lineWidth = pressed ? 3 : 2;
    ctx.beginPath();
    ctx.arc(x, y, radius - 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = enabled ? "#fff7c8" : "#8fa4b5";
    triangle(ctx, x - 12, y - 10, x - 2, y, x - 12, y + 10);
    triangle(ctx, x + 2, y - 10, x + 12, y, x + 2, y + 10);
  }

  if (pressed) {
    ctx.beginPath();
    ctx.arc(x, y, radius - 3, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "rgba(255, 241, 168, 0.16)";
    ctx.fillRect(x - radius, y - radius, buttonSize, buttonSize * 0.5);
  }
  ctx.restore();
}

function drawImageButton(ctx, image, x, y, size, enabled, ringColor, pressed = false) {
  const buttonSize = pressed ? size * 0.92 : size;
  const offsetY = pressed ? 4 : 0;
  const radius = buttonSize / 2;

  drawControlButtonShadow(ctx, x, y, size, pressed, enabled);

  ctx.save();
  ctx.globalAlpha = enabled ? 0.96 : 0.5;
  ctx.translate(0, offsetY);
  if (image) {
    ctx.drawImage(image, x - buttonSize / 2, y - buttonSize / 2, buttonSize, buttonSize);
  } else {
    ctx.fillStyle = enabled ? "#e9f8ff" : "#74828b";
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (pressed) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "rgba(4, 8, 12, 0.24)";
    ctx.fillRect(x - radius, y - radius, buttonSize, buttonSize * 0.42);
    ctx.strokeStyle = "rgba(255, 246, 169, 0.32)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius - 8, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = enabled ? ringColor : "#7f8a93";
  ctx.lineWidth = pressed ? 3 : 2;
  ctx.beginPath();
  ctx.arc(x, y + offsetY, radius - 3, 0, Math.PI * 2);
  ctx.stroke();

  if (!pressed) {
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = "rgba(255, 255, 220, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, size / 2 - 9, Math.PI * 1.08, Math.PI * 1.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpecialButtonProgress(ctx, image, x, y, size, progress, pulseSeed = 0) {
  const fill = clamp(progress, 0, 1);
  const ready = fill >= 1;
  const radius = size / 2;
  const iconX = x - radius;
  const iconY = y - radius;
  const pulse = ready ? 1 + Math.sin(pulseSeed * 34) * 0.04 : 1;

  drawControlButtonShadow(ctx, x, y, size, false, true);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.translate(-x, -y);

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius - 1, 0, Math.PI * 2);
  ctx.clip();

  if (image) {
    ctx.save();
    ctx.filter = "brightness(0.32) saturate(0.55)";
    ctx.globalAlpha = 0.92;
    ctx.drawImage(image, iconX, iconY, size, size);
    ctx.restore();

    if (fill > 0) {
      const fillHeight = Math.max(2, size * fill);
      const fillY = iconY + size - fillHeight;
      ctx.save();
      ctx.beginPath();
      ctx.rect(iconX, fillY, size, fillHeight);
      ctx.clip();
      ctx.globalAlpha = ready ? 1 : 0.9;
      ctx.filter = ready ? "brightness(1.22) saturate(1.18)" : "brightness(0.95) saturate(1.08)";
      ctx.drawImage(image, iconX, iconY, size, size);
      ctx.restore();

      if (!ready) {
        ctx.fillStyle = "rgba(126, 231, 255, 0.5)";
        ctx.fillRect(iconX + 8, fillY - 1, size - 16, 2);
      }
    }
  } else {
    ctx.fillStyle = "#142534";
    ctx.fillRect(iconX, iconY, size, size);
    ctx.fillStyle = ready ? "#65dcff" : "#2b8bb9";
    ctx.fillRect(iconX, iconY + size * (1 - fill), size, size * fill);
  }

  ctx.fillStyle = ready ? "rgba(115, 232, 255, 0.16)" : "rgba(0, 0, 0, 0.2)";
  ctx.fillRect(iconX, iconY, size, size);
  ctx.restore();

  ctx.strokeStyle = ready ? "#9af3ff" : "#517b91";
  ctx.lineWidth = ready ? 3 : 2;
  ctx.beginPath();
  ctx.arc(x, y, radius - 3, 0, Math.PI * 2);
  ctx.stroke();

  if (ready) {
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = "#65dcff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius + 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawAnimatedSpecialCutin(ctx, image, motion, clock) {
  drawCoverImage(ctx, image, 0, 0, GAME_WIDTH, GAME_HEIGHT, {
    scale: motion.imageScale,
    offsetX: motion.imageOffsetX,
    offsetY: motion.imageOffsetY,
  });

  const bandHeight = Math.ceil(GAME_HEIGHT / motion.sliceOffsets.length);
  motion.sliceOffsets.forEach((offset, index) => {
    const y = index * bandHeight;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, GAME_WIDTH, bandHeight);
    ctx.clip();
    ctx.globalAlpha = motion.sliceAlpha * (index % 2 === 0 ? 0.72 : 0.48);
    drawCoverImage(ctx, image, 0, 0, GAME_WIDTH, GAME_HEIGHT, {
      scale: motion.imageScale + 0.018,
      offsetX: offset,
      offsetY: motion.imageOffsetY,
    });
    ctx.restore();
  });

  drawSpecialCutinEnergy(ctx, motion, clock);
}

function drawSpecialCutinEnergy(ctx, motion, clock) {
  ctx.save();
  ctx.globalAlpha = motion.energyAlpha;
  ctx.strokeStyle = "#eaff4d";
  ctx.lineWidth = 3;
  const coreX = 244 + Math.sin(clock * 18) * 4;
  const coreY = 356 + Math.cos(clock * 20) * 5;
  for (let ring = 0; ring < 3; ring += 1) {
    ctx.beginPath();
    ctx.ellipse(coreX, coreY, 28 + ring * 18 + motion.progress * 16, 84 + ring * 20, -0.04, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = "#f7fbff";
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const startX = side < 0 ? -20 : GAME_WIDTH + 20;
    const startY = 64 + i * 38;
    const endX = 216 + Math.sin(clock * 12 + i) * 68;
    const endY = 310 + Math.cos(clock * 9 + i) * 180;
    line(ctx, startX, startY, endX, endY);
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = motion.scanlineAlpha;
  ctx.fillStyle = "#ffffff";
  for (let y = 0; y < GAME_HEIGHT; y += 8) {
    ctx.fillRect(0, y, GAME_WIDTH, 2);
  }
  ctx.restore();

  if (motion.flashAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = motion.flashAlpha;
    ctx.fillStyle = "#f7fbff";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ctx.restore();
  }
}

function drawCoverImage(ctx, image, x, y, width, height, options = {}) {
  const sourceWidth = image.naturalWidth ?? image.width;
  const sourceHeight = image.naturalHeight ?? image.height;
  const scale = Math.max(width / sourceWidth, height / sourceHeight) * (options.scale ?? 1);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  ctx.drawImage(
    image,
    x + (width - drawWidth) / 2 + (options.offsetX ?? 0),
    y + (height - drawHeight) / 2 + (options.offsetY ?? 0),
    drawWidth,
    drawHeight,
  );
}

function drawFallbackMangaBackdrop(ctx, kind) {
  ctx.fillStyle = kind === "special" ? "#102e5c" : "#111827";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.strokeStyle = kind === "special" ? "#ffe65d" : "#7ee7ff";
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i += 1) {
    line(ctx, i * 28, 0, GAME_WIDTH - i * 12, GAME_HEIGHT);
  }
}

function triangle(ctx, x1, y1, x2, y2, x3, y3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function isLegalTarget(half, x, y) {
  const yRange = half === "rival"
    ? [SINGLES.rivalTop, SINGLES.rivalBottom]
    : [SINGLES.playerTop, SINGLES.playerBottom];
  return x >= SINGLES.left && x <= SINGLES.right && y >= yRange[0] && y <= yRange[1];
}

function panel(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
}

function drawBar(ctx, x, y, width, height, value, color) {
  ctx.fillStyle = "#26323a";
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, value / 100)) * width, height);
}

function translateMessage(value) {
  const textValue = String(value || "");
  const direct = {
    "LOADING ASSETS": "加载资源中",
    "ASSET LOAD FAILED": "资源加载失败",
    READY: "准备",
    PLAY: "开始",
    "ASSETS READY": "资源就绪",
    WAITING: "等待玩家",
    ONLINE: "在线模式",
    MATCHING: "匹配中",
    NICE: "漂亮",
    WEAK: "偏弱",
    GOOD: "良好",
    PERFECT: "完美",
    LATE: "偏晚",
    CHARGE: "蓄力",
    MAX: "满蓄力",
    SPECIAL: "必杀",
    PRESSURE: "压制",
    INSIGHT: "预判",
    ACE: "发球得分",
    ADVANTAGE: "占先",
    DEUCE: "平分",
    MISS: "漏接",
    OUT: "出界",
    "RIVAL MISS": "对手漏接",
    "DOUBLE BOUNCE": "两跳",
    "PLAYER GAME": "我方拿下本局",
    "RIVAL GAME": "对手拿下本局",
    "PLAYER MATCH": "我方赢得比赛",
    "RIVAL MATCH": "对手赢得比赛",
    "NEW MATCH": "新比赛",
    "NEXT GAME": "下一局",
    "TRY AGAIN": "继续追分",
    "POINT": "得分",
  };
  if (direct[textValue]) return direct[textValue];
  if (textValue.startsWith("ROOM ")) return `房间 ${textValue.slice(5)}`;
  if (textValue.startsWith("RALLY ")) return `回合 ${textValue.slice(6)}`;
  return textValue
    .replace("GAME POINT", "局点")
    .replace("MATCH POINT", "赛点")
    .replace("RYOMA", "我方")
    .replace("ATOBE", "对手")
    .replace("PLAYER", "我方")
    .replace("RIVAL", "对手");
}

function fitLabel(value, maxLength) {
  const textValue = String(value || "");
  return textValue.length > maxLength ? `${textValue.slice(0, maxLength - 1)}.` : textValue;
}

function text(ctx, value, x, y, size, color, align) {
  ctx.fillStyle = color;
  ctx.font = `${size}px "Microsoft YaHei", "Noto Sans SC", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
