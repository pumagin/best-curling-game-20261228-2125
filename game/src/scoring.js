// scoring.js — counting an end, hammer rotation and shot narration.
import { distanceToButton, isInHouse, SHEET } from './physics.js';

export const TEAMS = {
  red: { id: 'red', name: 'You', short: 'YOU', color: '#d7263d', dark: '#8f1424', light: '#ff8296' },
  yellow: { id: 'yellow', name: 'Skip', short: 'SKIP', color: '#f4b400', dark: '#9a7200', light: '#ffd75e' },
};

export function otherTeam(team) {
  return team === 'red' ? 'yellow' : 'red';
}

// Stones in the house, nearest the button first.
export function rankedHouseStones(stones) {
  return stones
    .filter((s) => isInHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
}

// Only the team with shot stone scores: one point per stone lying closer
// than the opponent's best. A blank end scores nothing for either side.
export function scoreEnd(stones) {
  const ranked = rankedHouseStones(stones);
  if (ranked.length === 0) return { team: null, points: 0, counting: [] };
  const shotTeam = ranked[0].team;
  const counting = [];
  for (const stone of ranked) {
    if (stone.team !== shotTeam) break;
    counting.push(stone);
  }
  return { team: shotTeam, points: counting.length, counting };
}

// The team that scores gives up the hammer; a blank end keeps it where it was.
export function nextHammer(currentHammer, endResult) {
  if (!endResult.team || endResult.points === 0) return currentHammer;
  return otherTeam(endResult.team);
}

// Who throws first in an end: the team without the hammer.
export function firstThrower(hammerTeam) {
  return otherTeam(hammerTeam);
}

// Live read of the house for the HUD: shot stone and how many are counting.
export function liveCount(stones) {
  const result = scoreEnd(stones);
  if (!result.team) return 'House is empty — first draw takes shot';
  const who = result.team === 'red' ? 'You hold shot' : 'Skip holds shot';
  return `${who} · counting ${result.points}`;
}

export function describeShot(before, after, team) {
  const shooter = after.find((s) => s.delivered);
  const removedOpponents = before.filter(
    (s) => s.team !== team && s.inPlay
      && !after.some((t) => t.id === s.id && t.inPlay),
  ).length;
  const dist = shooter && shooter.inPlay ? distanceToButton(shooter) : Infinity;
  if (!shooter || !shooter.inPlay) {
    if (removedOpponents > 0) return 'Peel! Stone and shooter both gone';
    return 'Through the house — no good';
  }
  if (removedOpponents >= 2) return 'Double takeout!';
  if (removedOpponents === 1) {
    return dist <= SHEET.houseRadius ? 'Takeout — and the shooter stays' : 'Takeout!';
  }
  if (dist <= SHEET.buttonRadius + 8) return 'Draw to the button!';
  if (dist <= 52) return 'Buried in the four-foot';
  if (dist <= SHEET.houseRadius) return 'Drawn into the rings';
  if (shooter.y > SHEET.teeLineY && shooter.y < SHEET.hogLineY) return 'Guard is up';
  return 'Lying in play';
}

export function matchWinner(totals) {
  if (totals.red === totals.yellow) return null;
  return totals.red > totals.yellow ? 'red' : 'yellow';
}
