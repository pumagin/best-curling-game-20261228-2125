// input-aim.js — turning mouse and keys into a called shot: line, weight
// and handle (curl direction), plus the dotted preview of where it will go.
import { SHEET, WEIGHT_PRESETS, simulateShot } from './physics.js';

export const AIM_LIMITS = {
  maxAngle: 0.16,       // radians either side of straight up-sheet
  minSpeed: 150,
  maxSpeed: 460,
  speedStep: 4,
  angleStep: 0.0016,
};

export function createAim() {
  return {
    angle: -0.07,       // aim left of the broom; a right handle curls it back
    speed: 247,
    curl: 1,            // +1 right handle, -1 left handle
    preset: 'button',
    showPreview: true,
  };
}

// Point the broom: the mouse sets the line the stone starts on.
export function aimAtMouse(aim, mouseX, mouseY) {
  const raw = Math.atan2(mouseX - SHEET.hackX, SHEET.hackY - mouseY);
  aim.angle = clamp(raw, -AIM_LIMITS.maxAngle, AIM_LIMITS.maxAngle);
}

export function nudgeAim(aim, angleDelta, speedDelta) {
  aim.angle = clamp(aim.angle + angleDelta, -AIM_LIMITS.maxAngle, AIM_LIMITS.maxAngle);
  aim.speed = clamp(aim.speed + speedDelta, AIM_LIMITS.minSpeed, AIM_LIMITS.maxSpeed);
  aim.preset = nearestPreset(aim.speed);
}

export function applyWeightPreset(aim, presetId) {
  const preset = WEIGHT_PRESETS.find((p) => p.id === presetId);
  if (!preset) return;
  aim.speed = preset.speed;
  aim.preset = preset.id;
}

export function nearestPreset(speed) {
  let best = WEIGHT_PRESETS[0];
  for (const preset of WEIGHT_PRESETS) {
    if (Math.abs(preset.speed - speed) < Math.abs(best.speed - speed)) best = preset;
  }
  return best.id;
}

export function setHandle(aim, curl) {
  aim.curl = curl < 0 ? -1 : 1;
}

// Where the called shot finishes if nobody sweeps: dotted path, the resting
// spot, and whether it makes contact on the way.
export function previewShot(stones, team, aim) {
  const outcome = simulateShot(stones, team, aim, { recordPath: true });
  return {
    path: outcome.path,
    restX: outcome.shooter.x,
    restY: outcome.shooter.y,
    staysInPlay: outcome.shooter.inPlay,
    makesContact: outcome.shooter.touchedStone,
  };
}

export function weightLabel(speed) {
  if (speed < 215) return 'Guard weight';
  if (speed < 285) return 'Draw weight';
  if (speed < 385) return 'Hit weight';
  return 'Peel weight';
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
