// ai-opponent.js — the opposing skip. She reads the house, tries candidate
// draws, guards and takeouts through the real physics, and plays the line
// that leaves her counting — with honest error that shrinks as difficulty rises.
import { SHEET, simulateShot, distanceToButton, isInHouse } from './physics.js';
import { scoreEnd, rankedHouseStones, otherTeam } from './scoring.js';

export const DIFFICULTY = {
  club: { id: 'club', label: 'Club skip', angleError: 0.011, speedError: 9, sweepSense: 0.45 },
  provincial: { id: 'provincial', label: 'Provincial skip', angleError: 0.006, speedError: 5.5, sweepSense: 0.7 },
  world: { id: 'world', label: 'World skip', angleError: 0.0028, speedError: 3, sweepSense: 0.92 },
};

// How good a resting position is for `team`: counting stones dominate,
// then shot stone, then guards sheltering the house, then closeness.
export function evaluatePosition(stones, team) {
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === team) value += 120 + result.points * 55;
  if (result.team === otherTeam(team)) value -= 120 + result.points * 55;
  for (const stone of stones) {
    if (!stone.inPlay) continue;
    const dist = distanceToButton(stone);
    if (stone.team === team) {
      if (isInHouse(stone)) value += Math.max(0, 42 - dist * 0.28);
      else if (stone.y > SHEET.teeLineY && stone.y < SHEET.hogLineY
        && Math.abs(stone.x - SHEET.centerX) < 120) value += 9; // a working guard
    } else if (isInHouse(stone)) {
      value -= Math.max(0, 42 - dist * 0.28);
    }
  }
  return value;
}

function angleToward(x, y) {
  return Math.atan2(x - SHEET.hackX, SHEET.hackY - y);
}

// Candidate deliveries: draws to spots in the house, guards on the centre
// line, and hits on every opposing stone that matters.
export function candidateShots(stones, team) {
  const shots = [];
  const targets = [
    { x: SHEET.houseX, y: SHEET.houseY, speed: 247, kind: 'draw' },
    { x: SHEET.houseX - 46, y: SHEET.houseY + 30, speed: 242, kind: 'draw' },
    { x: SHEET.houseX + 46, y: SHEET.houseY + 30, speed: 242, kind: 'draw' },
    { x: SHEET.houseX, y: SHEET.houseY + 74, speed: 236, kind: 'draw' },
    { x: SHEET.houseX - 30, y: SHEET.houseY - 52, speed: 254, kind: 'draw' },
    { x: SHEET.houseX + 30, y: SHEET.houseY - 52, speed: 254, kind: 'draw' },
    { x: SHEET.centerX, y: SHEET.hogLineY - 130, speed: 192, kind: 'guard' },
    { x: SHEET.centerX - 54, y: SHEET.hogLineY - 96, speed: 200, kind: 'guard' },
    { x: SHEET.centerX + 54, y: SHEET.hogLineY - 96, speed: 200, kind: 'guard' },
  ];
  for (const t of targets) {
    for (const curl of [-1, 1]) {
      // Aim off the target by roughly the curl the ice will give back.
      const aimX = t.x - curl * (t.kind === 'guard' ? 26 : 44);
      shots.push({ angle: angleToward(aimX, t.y), speed: t.speed, curl, kind: t.kind });
    }
  }
  const opponents = stones.filter((s) => s.inPlay && s.team !== team);
  for (const target of opponents) {
    if (!isInHouse(target) && target.y > SHEET.teeLineY + 160) continue;
    for (const speed of [330, 372, 420]) {
      for (const curl of [-1, 1]) {
        const aimX = target.x - curl * 30;
        shots.push({ angle: angleToward(aimX, target.y), speed, curl, kind: 'takeout' });
      }
    }
  }
  return shots;
}

// Pick the delivery with the best simulated outcome, then blur it by the
// difficulty's error so a club skip misses lines a world skip makes.
export function chooseAiShot(stones, team, difficultyId, stonesLeft) {
  const level = DIFFICULTY[difficultyId] || DIFFICULTY.provincial;
  const ranked = rankedHouseStones(stones);
  const behind = ranked.length > 0 && ranked[0].team !== team;
  let best = null;
  for (const shot of candidateShots(stones, team)) {
    const outcome = simulateShot(stones, team, shot);
    let value = evaluatePosition(outcome.stones, team);
    if (shot.kind === 'takeout' && behind) value += 14;
    if (shot.kind === 'guard' && !behind && stonesLeft > 2) value += 10;
    if (!best || value > best.value) best = { ...shot, value };
  }
  const wobble = () => (Math.random() * 2 - 1) + (Math.random() * 2 - 1);
  best.angle += wobble() * 0.5 * level.angleError;
  best.speed += wobble() * 0.5 * level.speedError;
  best.sweepSense = level.sweepSense;
  return best;
}

// The skip's sweepers: work hard when the stone looks light or is curling
// away from the called line, ease off when it is heavy.
export function aiWantsSweep(stone, shot) {
  if (!stone || !stone.inPlay) return false;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (shot.kind === 'takeout') return speed < 150 && stone.y > SHEET.houseY + 120;
  const distanceLeft = Math.max(0, stone.y - SHEET.houseY);
  const needed = Math.sqrt(2 * 58 * distanceLeft);
  return speed < needed * (0.72 + shot.sweepSense * 0.3) && stone.y > SHEET.hogLineY - 60;
}
