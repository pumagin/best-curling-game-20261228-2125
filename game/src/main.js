// main.js — Hammer & House: match flow, input and the render loop.
// You throw red against the skip's yellow: 8 stones an end, hammer to the
// team that did not score, free guards protected early, sweeping bends lines.
import {
  SHEET, createStone, stepStones, allStonesAtRest, stoneSpeed, isFreeGuard,
} from './physics.js';
import {
  scoreEnd, nextHammer, firstThrower, describeShot, rankedHouseStones,
} from './scoring.js';
import { chooseAiShot, aiWantsSweep } from './ai-opponent.js';
import {
  createAim, aimAtMouse, nudgeAim, applyWeightPreset, setHandle, previewShot,
} from './input-aim.js';
import { RinkAudio } from './audio.js';
import {
  drawSheet, drawStone, drawStoneTrail, drawBrushTrail, drawSweepers,
  drawImpactSpray, VIEW,
} from './render-sheet.js';
import {
  drawSidePanels, drawAimPreview, drawMenuPanel, drawHelpPanel, drawEndPanel,
} from './render-hud.js';
import { DEMO_SCENES } from './demo-scenes.js';

const STONES_PER_END = 8;

export class CurlingGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = new RinkAudio();
    this.state = 'menu'; // menu | aiming | aiThinking | sliding | endOver | matchOver
    this.showHelp = false;
    this.totalEnds = 4;
    this.difficulty = 'provincial';
    this.end = 1;
    this.hammer = 'red';
    this.turn = 'yellow';
    this.stones = [];
    this.stonesLeft = { red: STONES_PER_END, yellow: STONES_PER_END };
    this.endScores = [];
    this.totals = { red: 0, yellow: 0 };
    this.aim = createAim();
    this.deliveredStone = null;
    this.aiShot = null;
    this.aiTimer = 0;
    this.sweepingNow = false;
    this.sweepLevel = 0;
    this.brushTrail = [];
    this.particles = [];
    this.message = '';
    this.messageSub = '';
    this.messageTimer = 0;
    this.lastEndResult = null;
    this.nextHammerTeam = 'yellow';
    this.menuButtons = [];
    this.keys = new Set();
    this.mouse = { x: 640, y: 300, lastX: 640, scrub: 0 };
    this.time = 0;
    this.demoFrozen = false;
    this.preShotStones = [];
    this.thrownThisEnd = 0;
    this.bindInput();
  }

  phaseText() {
    if (this.state === 'aiming') return 'Set line, weight and handle';
    if (this.state === 'aiThinking') return 'The skip is reading the house…';
    if (this.state === 'sliding') return this.turn === 'red' ? 'Sweep it home!' : 'Her sweepers are working';
    if (this.state === 'endOver') return 'End scored';
    if (this.state === 'matchOver') return 'Match decided';
    return 'Welcome to the rink';
  }

  startMatch() {
    this.end = 1;
    this.hammer = 'red';
    this.totals = { red: 0, yellow: 0 };
    this.endScores = Array.from({ length: this.totalEnds }, () => ({ red: 0, yellow: 0 }));
    this.startEnd();
    this.say('End 1 — you hold the hammer', 'Skip throws first; your last stone is the hammer');
  }

  startEnd() {
    this.stones = [];
    this.stonesLeft = { red: STONES_PER_END, yellow: STONES_PER_END };
    this.thrownThisEnd = 0;
    this.turn = firstThrower(this.hammer);
    this.deliveredStone = null;
    this.brushTrail = [];
    this.sweepLevel = 0;
    this.beginTurn();
  }

  beginTurn() {
    if (this.stonesLeft.red === 0 && this.stonesLeft.yellow === 0) {
      this.finishEnd();
      return;
    }
    if (this.turn === 'red') {
      this.state = 'aiming';
    } else {
      this.state = 'aiThinking';
      this.aiTimer = 1.15;
      this.aiShot = chooseAiShot(this.stones, 'yellow', this.difficulty, this.stonesLeft.yellow);
    }
  }

  deliver(team, shot) {
    this.preShotStones = this.stones
      .filter((s) => s.inPlay)
      .map((s) => ({ id: s.id, team: s.team, x: s.x, y: s.y, wasFreeGuard: isFreeGuard(s) }));
    const stone = createStone(team, SHEET.hackX, SHEET.hackY);
    stone.delivered = true;
    stone.curl = shot.curl;
    stone.spin = shot.curl * 0.55;
    stone.vx = Math.sin(shot.angle) * shot.speed;
    stone.vy = -Math.cos(shot.angle) * shot.speed;
    this.stones.push(stone);
    this.deliveredStone = stone;
    this.stonesLeft[team] -= 1;
    this.thrownThisEnd += 1;
    this.brushTrail = [];
    this.sweepLevel = 0;
    this.state = 'sliding';
    this.audio.ensureContext();
    this.audio.playRelease();
    this.audio.startSlide();
  }

  update(dt) {
    this.time += dt;
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0 && this.state !== 'sliding') {
        this.message = '';
        this.messageSub = '';
      }
    }
    this.updateParticles(dt);
    if (this.demoFrozen) return;
    if (this.state === 'aiThinking') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        const kind = this.aiShot.kind;
        this.say(kind === 'takeout' ? 'Skip calls the takeout' : kind === 'guard' ? 'Skip puts up a guard' : 'Skip draws to the house', '');
        this.deliver('yellow', this.aiShot);
      }
      return;
    }
    if (this.state !== 'sliding') return;
    const stone = this.deliveredStone;
    const wantSweep = this.turn === 'red'
      ? this.playerWantsSweep()
      : aiWantsSweep(stone, this.aiShot || { kind: 'draw', sweepSense: 0.7 });
    this.sweepLevel += ((wantSweep ? 1 : 0) - this.sweepLevel) * Math.min(1, dt * 7);
    this.sweepingNow = wantSweep && stone && stone.inPlay && stoneSpeed(stone) > 30;
    if (this.sweepingNow && Math.random() < dt * 9) this.audio.playBrushStroke();

    const events = stepStones(this.stones, dt, this.sweepingNow);
    for (const event of events) {
      if (event.type === 'hit') {
        this.audio.playStoneClick(event.strength);
        this.spawnImpactSpray(event.b.x, event.b.y, event.strength);
        if (event.strength > 190) this.say('Takeout weight!', '');
      }
    }
    if (stone && stone.inPlay) {
      stone.trail.push({ x: stone.x, y: stone.y });
      if (stone.trail.length > 46) stone.trail.shift();
      if (this.sweepingNow) {
        this.brushTrail.push({ x: stone.x, y: stone.y - 26 });
        if (this.brushTrail.length > 90) this.brushTrail.shift();
      }
      this.audio.updateSlide(stoneSpeed(stone), this.sweepingNow);
    }
    if (allStonesAtRest(this.stones)) this.settleShot();
  }

  playerWantsSweep() {
    if (this.keys.has(' ') || this.keys.has('s')) return true;
    return this.mouse.scrub > 26;
  }

  settleShot() {
    this.audio.stopSlide();
    this.sweepingNow = false;
    const stone = this.deliveredStone;
    // Hog-line rule.
    if (stone && stone.inPlay && !stone.crossedHog && !stone.touchedStone) {
      stone.inPlay = false;
      this.say('Pulled — never crossed the hog line', '');
    }
    this.enforceFreeGuardRule();
    const after = this.stones.map((s) => ({ ...s }));
    const before = this.preShotStones.map((s) => ({ ...s, inPlay: true }));
    if (!this.message || this.messageTimer <= 0) {
      this.say(describeShot(before, after, this.turn), '');
    }
    if (stone) stone.delivered = false;
    this.deliveredStone = null;
    this.turn = this.turn === 'red' ? 'yellow' : 'red';
    this.beginTurn();
  }

  // First five stones: an opponent free guard cannot be removed. Restore it
  // where it lay and pull the delivered stone, as the rulebook says.
  enforceFreeGuardRule() {
    if (this.thrownThisEnd > 5) return;
    const removedGuards = this.preShotStones.filter((pre) => {
      if (!pre.wasFreeGuard || pre.team === this.turn) return false;
      const now = this.stones.find((s) => s.id === pre.id);
      return !now || !now.inPlay;
    });
    if (removedGuards.length === 0) return;
    for (const pre of removedGuards) {
      const stone = this.stones.find((s) => s.id === pre.id);
      if (stone) {
        stone.inPlay = true;
        stone.x = pre.x; stone.y = pre.y;
        stone.vx = 0; stone.vy = 0;
      }
    }
    if (this.deliveredStone) this.deliveredStone.inPlay = false;
    this.say('Free guard restored — stone pulled', 'Guards are protected for the first five stones');
  }

  finishEnd() {
    const result = scoreEnd(this.stones);
    this.lastEndResult = result;
    if (result.team) {
      this.endScores[this.end - 1][result.team] = result.points;
      this.totals[result.team] += result.points;
      this.audio.playScoreChime(result.points);
    }
    this.nextHammerTeam = nextHammer(this.hammer, result);
    this.state = this.end >= this.totalEnds ? 'matchOver' : 'endOver';
    this.message = '';
    this.messageSub = '';
  }

  advanceFromEndPanel() {
    if (this.state === 'matchOver') {
      this.state = 'menu';
      return;
    }
    this.end += 1;
    this.hammer = this.nextHammerTeam;
    this.startEnd();
    this.say(`End ${this.end} — hammer: ${this.hammer === 'red' ? 'YOU' : 'SKIP'}`,
      `${this.hammer === 'red' ? 'Skip' : 'You'} throw${this.hammer === 'red' ? 's' : ''} first`);
  }

  say(text, sub) {
    this.message = text;
    this.messageSub = sub || '';
    this.messageTimer = 3.4;
  }

  spawnImpactSpray(x, y, strength) {
    const count = Math.min(26, 6 + Math.floor(strength / 14));
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * strength * 0.55;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 26,
        life: 0.85,
        size: 1.4 + Math.random() * 2.4,
      });
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 190 * dt;
      p.life -= dt * 1.5;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  render() {
    const ctx = this.ctx;
    drawSheet(ctx);
    drawBrushTrail(ctx, this.brushTrail);
    for (const stone of this.stones) {
      if (stone.inPlay) drawStoneTrail(ctx, stone);
    }
    if (this.state === 'aiming' && this.aim.showPreview) {
      drawAimPreview(ctx, previewShot(this.stones, 'red', this.aim), 'red');
      const ghost = createStone('red', SHEET.hackX, SHEET.hackY);
      ghost.angle = this.aim.curl * 0.5;
      drawStone(ctx, ghost);
    }
    const ranked = rankedHouseStones(this.stones);
    const counting = new Set(scoreEnd(this.stones).counting.map((s) => s.id));
    const sorted = [...this.stones].filter((s) => s.inPlay)
      .sort((a, b) => a.y - b.y);
    for (const stone of sorted) {
      drawStone(ctx, stone, {
        counting: counting.has(stone.id),
        shotStone: ranked.length > 0 && ranked[0].id === stone.id,
      });
    }
    if (this.sweepingNow && this.deliveredStone) {
      drawSweepers(ctx, this.deliveredStone, this.demoFrozen ? 2.35 : this.time,
        Math.max(0.35, this.sweepLevel));
    }
    drawImpactSpray(ctx, this.particles);
    drawSidePanels(ctx, this);
    if (this.state === 'menu') drawMenuPanel(ctx, this);
    if (this.state === 'endOver' || this.state === 'matchOver') drawEndPanel(ctx, this);
    if (this.showHelp) drawHelpPanel(ctx);
  }

  bindInput() {
    const toGameCoords = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
        y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
      };
    };
    this.canvas.addEventListener('mousemove', (event) => {
      const pos = toGameCoords(event);
      this.mouse.scrub = this.mouse.scrub * 0.72 + Math.abs(pos.x - this.mouse.lastX);
      this.mouse.lastX = pos.x;
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      if (this.state === 'aiming' && pos.x > 390 && pos.x < 890) {
        aimAtMouse(this.aim, pos.x, Math.min(pos.y, SHEET.hackY - 60));
      }
    });
    this.canvas.addEventListener('mousedown', (event) => {
      const pos = toGameCoords(event);
      this.audio.ensureContext();
      if (this.showHelp) { this.showHelp = false; return; }
      if (this.state === 'menu') {
        for (const button of this.menuButtons) {
          if (pos.x >= button.x && pos.x <= button.x + button.width
            && pos.y >= button.y && pos.y <= button.y + button.height) {
            this.audio.playButton();
            button.onClick();
            return;
          }
        }
        return;
      }
      if (this.state === 'endOver' || this.state === 'matchOver') {
        this.advanceFromEndPanel();
        return;
      }
      if (this.state === 'aiming') {
        if (this.handlePanelClick(pos)) return;
        if (pos.x > 390 && pos.x < 890) this.deliver('red', this.aim);
      }
    });
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      this.keys.add(key);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        event.preventDefault();
      }
      this.audio.ensureContext();
      if (key === 'h') this.showHelp = !this.showHelp;
      if (key === 'm') this.say(this.audio.toggleMute() ? 'Sound off' : 'Sound on', '');
      if (key === 'p') this.aim.showPreview = !this.aim.showPreview;
      if (key === 'r' && this.state !== 'menu') {
        this.audio.stopSlide();
        this.startEnd();
        this.say(`End ${this.end} restarted`, '');
      }
      if ((this.state === 'endOver' || this.state === 'matchOver') && key === ' ') {
        this.advanceFromEndPanel();
        return;
      }
      if (this.state === 'menu' && (key === ' ' || key === 'enter')) {
        this.startMatch();
        return;
      }
      if (this.state !== 'aiming') return;
      if (key === 'a') setHandle(this.aim, -1);
      if (key === 'd') setHandle(this.aim, 1);
      if (key === 'arrowleft') nudgeAim(this.aim, -0.0016, 0);
      if (key === 'arrowright') nudgeAim(this.aim, 0.0016, 0);
      if (key === 'arrowup') nudgeAim(this.aim, 0, 4);
      if (key === 'arrowdown') nudgeAim(this.aim, 0, -4);
      const presetIds = ['guard', 'draw', 'button', 'hit', 'peel'];
      if (['1', '2', '3', '4', '5'].includes(key)) {
        applyWeightPreset(this.aim, presetIds[Number(key) - 1]);
      }
      if (key === ' ' || key === 'enter') this.deliver('red', this.aim);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
  }

  // Clicks on the right-hand controls: handle picker and called shots.
  handlePanelClick(pos) {
    if (pos.x < 906) return false;
    if (pos.y >= 250 && pos.y <= 302) {
      setHandle(this.aim, pos.x < 1088 ? -1 : 1);
      this.audio.playButton();
      return true;
    }
    const presetIds = ['guard', 'draw', 'button', 'hit', 'peel'];
    for (let i = 0; i < presetIds.length; i++) {
      const by = 342 + i * 38;
      if (pos.y >= by && pos.y <= by + 32) {
        applyWeightPreset(this.aim, presetIds[i]);
        this.audio.playButton();
        return true;
      }
    }
    return true; // clicks on the panel never deliver by accident
  }
}

export function bootCurlingGame() {
  const canvas = document.getElementById('rink');
  const game = new CurlingGame(canvas);
  const scene = new URLSearchParams(window.location.search).get('scene');
  if (scene && DEMO_SCENES[scene]) DEMO_SCENES[scene](game);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    game.mouse.scrub *= 0.86;
    game.update(dt);
    game.render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return game;
}

bootCurlingGame();
