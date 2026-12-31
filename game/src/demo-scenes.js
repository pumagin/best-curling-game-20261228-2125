// demo-scenes.js — staged positions built with the game's own stones and
// state, opened with ?scene=cover|aim|sweep|score so screenshots (and curious
// players) can see a mid-end house, an aim, a sweep and a scored end.
import { SHEET, createStone } from './physics.js';

function placedStone(team, x, y, angle) {
  const stone = createStone(team, x, y);
  stone.angle = angle;
  return stone;
}

// A believable sixth-stone house: red shot on the button, yellow counting
// second, guards up, and a red draw on its way in under the brushes.
export function buildCoverScene(game) {
  game.end = 3;
  game.totalEnds = 4;
  game.hammer = 'red';
  game.turn = 'red';
  game.endScores = [
    { red: 2, yellow: 0 },
    { red: 0, yellow: 3 },
    { red: 0, yellow: 0 },
    { red: 0, yellow: 0 },
  ];
  game.totals = { red: 2, yellow: 3 };
  game.stonesLeft = { red: 3, yellow: 2 };
  game.stones = [
    placedStone('red', SHEET.houseX + 14, SHEET.houseY + 10, 0.4),
    placedStone('yellow', SHEET.houseX - 52, SHEET.houseY + 34, 2.2),
    placedStone('red', SHEET.houseX + 66, SHEET.houseY - 40, 1.1),
    placedStone('yellow', SHEET.houseX - 18, SHEET.houseY - 78, 5.0),
    placedStone('red', SHEET.houseX - 96, SHEET.houseY + 58, 3.3),
    placedStone('yellow', SHEET.centerX + 8, 392, 0.9),   // centre guard
    placedStone('red', SHEET.centerX - 104, 448, 2.7),    // corner guard
    placedStone('yellow', SHEET.centerX + 118, 318, 4.4),
  ];
  const shooter = placedStone('red', SHEET.centerX - 26, 500, 1.9);
  shooter.delivered = true;
  shooter.vx = 14;
  shooter.vy = -168;
  shooter.curl = 1;
  game.stones.push(shooter);
  game.deliveredStone = shooter;
  game.brushTrail = brushPath(SHEET.centerX - 30, 700, shooter.x, shooter.y + 26);
  game.sweepingNow = true;
  game.sweepLevel = 0.86;
  game.state = 'sliding';
  game.demoFrozen = true;
  game.message = 'HARD! Draw to the button';
  game.messageSub = 'End 3 · You hold the hammer · You 2 — 3 Skip';
}

export function buildAimScene(game) {
  buildCoverScene(game);
  game.stones = game.stones.filter((s) => !s.delivered);
  game.deliveredStone = null;
  game.brushTrail = [];
  game.sweepingNow = false;
  game.sweepLevel = 0;
  game.state = 'aiming';
  game.aim.angle = -0.088;
  game.aim.speed = 244;
  game.aim.curl = 1;
  game.aim.preset = 'draw';
  game.message = '';
  game.messageSub = '';
}

export function buildSweepScene(game) {
  buildCoverScene(game);
  const shooter = game.deliveredStone;
  shooter.x = SHEET.centerX - 44;
  shooter.y = 478;
  shooter.vx = 9;
  shooter.vy = -142;
  game.brushTrail = brushPath(SHEET.centerX - 24, 712, shooter.x, shooter.y + 24);
  game.sweepLevel = 0.97;
  game.message = 'SWEEP! Hold the line!';
  game.messageSub = 'Brushes carry it farther and straighten the curl';
}

export function buildScoreScene(game) {
  buildCoverScene(game);
  game.stones = game.stones.filter((s) => !s.delivered);
  game.deliveredStone = null;
  game.brushTrail = [];
  game.sweepingNow = false;
  game.sweepLevel = 0;
  game.endScores[2] = { red: 3, yellow: 0 };
  game.totals = { red: 5, yellow: 3 };
  game.stonesLeft = { red: 0, yellow: 0 };
  game.lastEndResult = { team: 'red', points: 3 };
  game.nextHammerTeam = 'yellow';
  game.state = 'endOver';
  game.message = '';
  game.messageSub = '';
}

function brushPath(fromX, fromY, toX, toY) {
  const points = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const bend = Math.sin(t * Math.PI) * 34;
    points.push({
      x: fromX + (toX - fromX) * t + bend * (1 - t),
      y: fromY + (toY - fromY) * t,
    });
  }
  return points;
}

export const DEMO_SCENES = {
  cover: buildCoverScene,
  aim: buildAimScene,
  sweep: buildSweepScene,
  score: buildScoreScene,
};
