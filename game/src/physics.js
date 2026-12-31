// physics.js — sheet geometry, stone motion, curl, collisions and shot simulation.
// All units are canvas pixels and seconds. The sheet runs vertically:
// stones are delivered from the hack at the bottom toward the house at the top.

export const SHEET = {
  centerX: 640,
  left: 408,
  right: 872,
  top: 34,
  bottom: 782,
  houseX: 640,
  houseY: 218,
  houseRadius: 122,
  buttonRadius: 22,
  stoneRadius: 21,
  hackX: 640,
  hackY: 724,
  hogLineY: 566,
  teeLineY: 218,
  backLineY: 82,
};

export const ICE = {
  friction: 58,          // px/s^2 of deceleration on unswept pebble ice
  sweptFrictionRatio: 0.58,
  curlStrength: 15.5,    // peak lateral acceleration, reached as a stone slows
  sweptCurlRatio: 0.35,
  restitution: 0.92,     // stone-on-stone energy kept in a hit
  stopSpeed: 4,          // below this a stone is at rest
  maxStep: 1 / 240,      // fixed physics sub-step, so hits never tunnel
};

let nextStoneId = 1;

export function createStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,                 // 'red' (you) or 'yellow' (the skip across the sheet)
    x, y,
    vx: 0, vy: 0,
    curl: 0,              // -1 curls left, +1 curls right, 0 while at rest
    angle: Math.random() * Math.PI * 2,
    spin: 0,
    inPlay: true,
    delivered: false,     // true for the stone currently being thrown
    touchedStone: false,  // contact before the hog line keeps a short stone alive
    crossedHog: false,
    trail: [],
    seed: Math.floor(Math.random() * 100000),
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s, trail: [] }));
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
}

export function isInHouse(stone) {
  return stone.inPlay && distanceToButton(stone) <= SHEET.houseRadius + SHEET.stoneRadius;
}

// Free guard zone: between the hog line and the tee line, outside the house.
export function isFreeGuard(stone) {
  return stone.inPlay
    && stone.y < SHEET.hogLineY
    && stone.y > SHEET.teeLineY
    && !isInHouse(stone);
}

// Weight (release speed) that stops a stone after travelling `distance` px.
export function weightForDistance(distance, swept = false) {
  const a = ICE.friction * (swept ? ICE.sweptFrictionRatio : 1);
  return Math.sqrt(2 * a * Math.max(0, distance));
}

export const WEIGHT_PRESETS = [
  { id: 'guard', label: 'Guard', speed: 198, hint: 'stops in front of the house' },
  { id: 'draw', label: 'Draw', speed: 240, hint: 'slides into the rings' },
  { id: 'button', label: 'Button', speed: 247, hint: 'draw weight to the pin' },
  { id: 'hit', label: 'Hit', speed: 342, hint: 'firm takeout weight' },
  { id: 'peel', label: 'Peel', speed: 428, hint: 'removes stone and shooter' },
];

// Advance every moving stone by dt seconds. `sweeping` applies to the delivered
// stone only, the way two sweepers work one rock. Returns collision events.
export function stepStones(stones, dt, sweeping = false) {
  const events = [];
  let remaining = dt;
  while (remaining > 0) {
    const h = Math.min(ICE.maxStep, remaining);
    remaining -= h;
    for (const stone of stones) {
      if (!stone.inPlay) continue;
      const speed = stoneSpeed(stone);
      if (speed <= 0) continue;
      const swept = sweeping && stone.delivered;
      const friction = ICE.friction * (swept ? ICE.sweptFrictionRatio : 1);
      const ux = stone.vx / speed;
      const uy = stone.vy / speed;
      // Curl: lateral acceleration perpendicular to travel, growing as the
      // stone slows — the late break that makes a draw bend around a guard.
      const slowFactor = Math.max(0, 1 - speed / 430);
      const curlAccel = stone.curl * ICE.curlStrength * slowFactor
        * (swept ? ICE.sweptCurlRatio : 1);
      stone.vx += (-uy * curlAccel - ux * friction) * h;
      stone.vy += (ux * curlAccel - uy * friction) * h;
      if (stoneSpeed(stone) < ICE.stopSpeed && speed < 26) {
        stone.vx = 0; stone.vy = 0; stone.curl = 0; stone.spin = 0;
        continue;
      }
      stone.x += stone.vx * h;
      stone.y += stone.vy * h;
      stone.angle += stone.spin * h;
      if (stone.delivered && stone.y < SHEET.hogLineY) stone.crossedHog = true;
      removeStoneOutOfBounds(stone, events);
    }
    resolveStoneCollisions(stones, events);
  }
  return events;
}

function removeStoneOutOfBounds(stone, events) {
  const r = SHEET.stoneRadius;
  const pastBack = stone.y + r < SHEET.backLineY;
  const offSide = stone.x - r < SHEET.left || stone.x + r > SHEET.right;
  const backDown = stone.y - r > SHEET.bottom + 30;
  if (pastBack || offSide || backDown) {
    stone.inPlay = false;
    stone.vx = 0; stone.vy = 0;
    events.push({ type: 'out', stone });
  }
}

// Equal-mass elastic collisions with a little energy lost to the granite click.
export function resolveStoneCollisions(stones, events = []) {
  const diameter = SHEET.stoneRadius * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.inPlay) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0 || dist >= diameter) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (diameter - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing <= 0) continue;
      const impulse = closing * (1 + ICE.restitution) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // A struck stone takes a whisper of the shooter's curl and spin.
      if (stoneSpeed(b) > 1 && b.curl === 0) b.curl = a.curl * 0.35;
      if (stoneSpeed(a) > 1 && a.curl === 0) a.curl = b.curl * 0.35;
      a.touchedStone = true;
      b.touchedStone = true;
      events.push({ type: 'hit', a, b, strength: closing });
    }
  }
  return events;
}

export function allStonesAtRest(stones) {
  return stones.every((s) => !s.inPlay || stoneSpeed(s) === 0);
}

// Run a whole delivery on cloned stones; used for the aim preview and the AI.
// shot: { angle (radians from straight up-sheet), speed, curl }
export function simulateShot(stones, team, shot, options = {}) {
  const sim = cloneStones(stones.filter((s) => s.inPlay));
  for (const s of sim) { s.delivered = false; s.touchedStone = false; }
  const shooter = createStone(team, SHEET.hackX, SHEET.hackY);
  shooter.delivered = true;
  shooter.curl = shot.curl;
  shooter.vx = Math.sin(shot.angle) * shot.speed;
  shooter.vy = -Math.cos(shot.angle) * shot.speed;
  sim.push(shooter);
  const path = [];
  let guard = 0;
  while (!allStonesAtRest(sim) && guard++ < 60 * 30) {
    stepStones(sim, 1 / 60, options.sweeping === true);
    if (options.recordPath && guard % 3 === 0 && shooter.inPlay) {
      path.push({ x: shooter.x, y: shooter.y });
    }
    if (options.stopAtFirstHit && shooter.touchedStone) break;
  }
  // Hog-line rule: a delivery that never crossed and touched nothing is pulled.
  if (shooter.inPlay && !shooter.crossedHog && !shooter.touchedStone) {
    shooter.inPlay = false;
  }
  return { stones: sim, shooter, path };
}
