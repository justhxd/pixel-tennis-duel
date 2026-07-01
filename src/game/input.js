export function createInput(canvas) {
  const keys = new Set();
  const pointer = {
    active: false,
    id: null,
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
  };
  const commands = {
    audio: false,
    hit: false,
    special: false,
    pause: false,
    restart: false,
  };
  const hitPointer = {
    active: false,
    id: null,
  };
  const sprintPointer = {
    active: false,
    id: null,
  };
  const blockTouch = (event) => {
    if (event.cancelable) event.preventDefault();
  };

  for (const eventName of ["touchstart", "touchmove", "touchend", "touchcancel"]) {
    canvas.addEventListener(eventName, blockTouch, { passive: false });
  }

  window.addEventListener("keydown", (event) => {
    const key = normalizeKey(event);
    const wasHeld = keys.has(key);
    keys.add(key);
    if (key === "Space") {
      if (!wasHeld && event.repeat) {
        return;
      }
      event.preventDefault();
    }
    if (key === "ShiftLeft" || key === "ShiftRight") {
      commands.special = true;
    }
    if (key === "ControlLeft" || key === "ControlRight") {
      event.preventDefault();
    }
    if (key === "Escape" || key === "KeyP") {
      commands.pause = true;
      event.preventDefault();
    }
    if (key === "KeyR") {
      commands.restart = true;
    }
    if (key === "KeyM") {
      commands.audio = true;
    }
  });

  window.addEventListener("keyup", (event) => {
    const key = normalizeKey(event);
    keys.delete(key);
    if (key === "Space") {
      commands.hit = true;
      event.preventDefault();
    }
  });

  canvas.addEventListener("pointerdown", () => {
    canvas.focus();
  });

  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    const point = canvasPoint(canvas, event);
    if (point.y > 610 && point.x < 180) {
      pointer.active = true;
      pointer.id = event.pointerId;
      pointer.startX = point.x;
      pointer.startY = point.y;
      pointer.x = point.x;
      pointer.y = point.y;
      canvas.setPointerCapture(event.pointerId);
    } else if (point.y > 96 && point.y < 136 && point.x > 360) {
      commands.pause = true;
    } else if (point.y > 96 && point.y < 136 && point.x > 318) {
      commands.restart = true;
    } else if (point.y > 96 && point.y < 136 && point.x > 276) {
      commands.audio = true;
    } else if (point.y > 615 && point.x > 310) {
      hitPointer.active = true;
      hitPointer.id = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
    } else if (point.y > 615 && point.x > 225) {
      commands.special = true;
    } else if (point.y > 615 && point.x > 168) {
      sprintPointer.active = true;
      sprintPointer.id = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    event.preventDefault();
    if (!pointer.active || pointer.id !== event.pointerId) {
      return;
    }
    const point = canvasPoint(canvas, event);
    pointer.x = point.x;
    pointer.y = point.y;
  });

  canvas.addEventListener("pointerup", (event) => {
    event.preventDefault();
    if (pointer.id === event.pointerId) {
      pointer.active = false;
      pointer.id = null;
    }
    if (hitPointer.id === event.pointerId) {
      commands.hit = true;
      hitPointer.active = false;
      hitPointer.id = null;
    }
    if (sprintPointer.id === event.pointerId) {
      sprintPointer.active = false;
      sprintPointer.id = null;
    }
  });

  return {
    update(state, dt) {
      const movement = getMovement(keys, pointer);
      state.controls = {
        movement,
        audioQueued: commands.audio,
        hitHeld: keys.has("Space") || hitPointer.active,
        sprintHeld: isSprintHeld(keys, sprintPointer),
        hitQueued: commands.hit,
        specialQueued: commands.special,
        pauseQueued: commands.pause,
        restartQueued: commands.restart,
      };
      commands.audio = false;
      commands.hit = false;
      commands.special = false;
      commands.pause = false;
      commands.restart = false;
    },
    snapshot() {
      return {
        movement: getMovement(keys, pointer),
        pointer: { ...pointer },
        hitHeld: keys.has("Space") || hitPointer.active,
        sprintHeld: isSprintHeld(keys, sprintPointer),
      };
    },
  };
}

function isSprintHeld(keys, sprintPointer) {
  return keys.has("KeyE")
    || keys.has("ControlLeft")
    || keys.has("ControlRight")
    || sprintPointer.active;
}

function getMovement(keys, pointer) {
  const movement = {
    x: Number(keys.has("ArrowRight") || keys.has("KeyD")) - Number(keys.has("ArrowLeft") || keys.has("KeyA")),
    y: Number(keys.has("ArrowDown") || keys.has("KeyS")) - Number(keys.has("ArrowUp") || keys.has("KeyW")),
  };

  if (pointer.active) {
    movement.x += clamp((pointer.x - pointer.startX) / 46, -1, 1);
    movement.y += clamp((pointer.y - pointer.startY) / 46, -1, 1);
  }

  return movement;
}

function normalizeKey(event) {
  if (event.code === "Space" || event.key === " " || event.key === "Spacebar") return "Space";
  return event.code;
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
