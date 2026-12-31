// render-hud.js — scoreboard in the sport's own spirit, shot controls,
// message banner, and the start / help / end-of-end / match-over panels.
import { SHEET, WEIGHT_PRESETS } from './physics.js';
import { TEAMS, liveCount } from './scoring.js';
import { roundRect } from './render-sheet.js';
import { weightLabel } from './input-aim.js';

const PANEL = 'rgba(13,32,44,0.92)';
const PANEL_EDGE = 'rgba(140,200,230,0.45)';
const INK = '#eef7fb';
const FAINT = '#9fc3d6';

export function drawSidePanels(ctx, game) {
  drawScoreboard(ctx, game);
  drawShotPanel(ctx, game);
  if (game.message) drawMessageBanner(ctx, game.message, game.messageSub);
}

// Left panel: title, END, HAMMER, the end-by-end scoreboard, stones left.
export function drawScoreboard(ctx, game) {
  panel(ctx, 18, 18, 356, 764);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd75e';
  ctx.font = '900 27px Georgia, serif';
  ctx.fillText('HAMMER & HOUSE', 38, 58);
  ctx.fillStyle = FAINT;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('PEBBLE ICE CURLING', 39, 80);

  // End and hammer, big enough to read across the rink.
  ctx.fillStyle = INK;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`END ${game.end} / ${game.totalEnds}`, 38, 130);
  drawHammerIcon(ctx, 52, 168, TEAMS[game.hammer].color);
  ctx.font = '900 23px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[game.hammer].light;
  ctx.fillText(`HAMMER: ${game.hammer === 'red' ? 'YOU' : 'SKIP'}`, 86, 178);
  ctx.fillStyle = FAINT;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(game.hammer === 'red' ? 'You throw the last stone' : 'Skip throws the last stone', 86, 200);

  drawScoreTable(ctx, game, 38, 224);

  // Stones remaining this end, as little handles.
  ctx.fillStyle = INK;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('STONES LEFT', 38, 486);
  drawStonePips(ctx, 'red', game.stonesLeft.red, 38, 512);
  drawStonePips(ctx, 'yellow', game.stonesLeft.yellow, 38, 548);
  ctx.fillStyle = FAINT;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('You (red)', 238, 517);
  ctx.fillText('Skip (yellow)', 238, 553);

  ctx.fillStyle = '#ffd75e';
  ctx.font = '800 17px system-ui, sans-serif';
  wrapText(ctx, liveCount(game.stones), 38, 596, 316, 22);

  ctx.fillStyle = FAINT;
  ctx.font = '600 14px system-ui, sans-serif';
  const lines = [
    'Mouse — set the line',
    '1–5 / ↑ ↓ — weight    A / D — handle',
    'Space or click — deliver',
    'Hold Space / S — sweep hard!',
    'H help · M sound · R restart end',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 38, 656 + i * 24));
}

// Classic curling scoreboard: one column per end, totals at the right.
export function drawScoreTable(ctx, game, x, y) {
  const colW = game.totalEnds > 4 ? 30 : 40;
  const labelW = 74;
  const rowH = 34;
  ctx.save();
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = FAINT;
  ctx.fillText('END', x + labelW / 2, y + 20);
  for (let e = 0; e < game.totalEnds; e++) {
    const cx = x + labelW + e * colW + colW / 2;
    ctx.fillStyle = e + 1 === game.end ? '#ffd75e' : FAINT;
    ctx.fillText(String(e + 1), cx, y + 20);
  }
  ctx.fillStyle = INK;
  ctx.fillText('TOTAL', x + labelW + game.totalEnds * colW + 30, y + 20);
  for (const [row, team] of ['red', 'yellow'].entries()) {
    const ry = y + 30 + row * rowH;
    ctx.fillStyle = TEAMS[team].color;
    roundRect(ctx, x, ry, labelW - 6, rowH - 5, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText(TEAMS[team].short, x + (labelW - 6) / 2, ry + 20);
    ctx.font = '800 17px system-ui, sans-serif';
    for (let e = 0; e < game.totalEnds; e++) {
      const cx = x + labelW + e * colW + colW / 2;
      const score = game.endScores[e] ? game.endScores[e][team] : null;
      ctx.fillStyle = e + 1 === game.end ? 'rgba(255,215,94,0.16)' : 'rgba(255,255,255,0.06)';
      roundRect(ctx, x + labelW + e * colW + 2, ry, colW - 4, rowH - 5, 5);
      ctx.fill();
      ctx.fillStyle = score ? INK : 'rgba(159,195,214,0.55)';
      ctx.fillText(score === null ? '·' : String(score), cx, ry + 20);
    }
    ctx.fillStyle = '#ffd75e';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(String(game.totals[team]), x + labelW + game.totalEnds * colW + 30, ry + 22);
  }
  ctx.restore();
}

function drawStonePips(ctx, team, left, x, y) {
  for (let i = 0; i < 8; i++) {
    const cx = x + i * 24;
    ctx.beginPath();
    ctx.arc(cx, y, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = i < left ? '#7d929f' : 'rgba(125,146,159,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,25,35,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (i < left) {
      ctx.fillStyle = TEAMS[team].color;
      roundRect(ctx, cx - 7, y - 2.6, 14, 5.2, 2.6);
      ctx.fill();
    }
  }
}

// A little hammer glyph so the hammer reads at a glance, even shrunk.
export function drawHammerIcon(ctx, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#c98f4e';
  roundRect(ctx, -3.5, -2, 7, 30, 3);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, -17, -16, 34, 15, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, -17, -16, 34, 5, 2.5);
  ctx.fill();
  ctx.restore();
}

// Right panel: whose stone, weight meter, handle, presets, sweep meter.
export function drawShotPanel(ctx, game) {
  panel(ctx, 906, 18, 356, 764);
  ctx.textAlign = 'left';
  const turnTeam = game.turn;
  ctx.fillStyle = TEAMS[turnTeam].light;
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText(turnTeam === 'red' ? 'YOUR STONE' : "SKIP'S STONE", 926, 58);
  ctx.fillStyle = FAINT;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(game.phaseText(), 926, 84);

  drawWeightMeter(ctx, game, 926, 112);
  drawHandlePicker(ctx, game, 926, 238);
  drawPresetButtons(ctx, game, 926, 330);
  drawSweepMeter(ctx, game, 926, 548);

  ctx.fillStyle = FAINT;
  ctx.font = '600 14px system-ui, sans-serif';
  const tips = game.state === 'sliding'
    ? ['SWEEP! Hold Space or S,', 'or scrub the mouse side to side.', 'Sweeping carries the stone', 'farther and holds its line.']
    : ['Aim off the target: the handle', 'curls the stone back as it slows.', 'Sweep to bend the line straighter', 'and add metres of carry.'];
  tips.forEach((line, i) => ctx.fillText(line, 926, 656 + i * 23));
}

export function drawWeightMeter(ctx, game, x, y) {
  ctx.fillStyle = INK;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('WEIGHT', x, y);
  ctx.fillStyle = '#ffd75e';
  ctx.textAlign = 'right';
  ctx.fillText(weightLabel(game.aim.speed), x + 316, y);
  ctx.textAlign = 'left';
  const zones = [
    { to: 215, color: '#3f9db8', label: 'GUARD' },
    { to: 285, color: '#57b26a', label: 'DRAW' },
    { to: 385, color: '#e8a13a', label: 'HIT' },
    { to: 460, color: '#d7263d', label: 'PEEL' },
  ];
  let from = 150;
  for (const zone of zones) {
    const zx = x + ((from - 150) / 310) * 316;
    const zw = ((zone.to - from) / 310) * 316;
    ctx.fillStyle = zone.color;
    roundRect(ctx, zx + 1, y + 12, zw - 2, 26, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(zone.label, zx + zw / 2, y + 29);
    ctx.textAlign = 'left';
    from = zone.to;
  }
  const markerX = x + ((game.aim.speed - 150) / 310) * 316;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#12222e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(markerX, y + 44);
  ctx.lineTo(markerX - 9, y + 60);
  ctx.lineTo(markerX + 9, y + 60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(markerX - 1.6, y + 8, 3.2, 38);
  ctx.fillStyle = FAINT;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`Release speed ${Math.round(game.aim.speed)} · ↑ ↓ fine-tune`, x, y + 84);
}

export function drawHandlePicker(ctx, game, x, y) {
  ctx.fillStyle = INK;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('HANDLE (CURL)', x, y);
  for (const [i, curl] of [-1, 1].entries()) {
    const bx = x + i * 162;
    const active = game.aim.curl === curl;
    ctx.fillStyle = active ? '#1d6fb8' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, bx, y + 12, 154, 52, 9);
    ctx.fill();
    ctx.strokeStyle = active ? '#bfe3f5' : PANEL_EDGE;
    ctx.lineWidth = active ? 2.4 : 1.2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(curl < 0 ? '↩ LEFT  A' : 'RIGHT  D ↪', bx + 77, y + 38);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = active ? '#dff2fb' : FAINT;
    ctx.fillText(curl < 0 ? 'curls to your left' : 'curls to your right', bx + 77, y + 56);
    ctx.textAlign = 'left';
  }
}

export function drawPresetButtons(ctx, game, x, y) {
  ctx.fillStyle = INK;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('CALLED SHOTS', x, y);
  WEIGHT_PRESETS.forEach((preset, i) => {
    const by = y + 12 + i * 38;
    const active = game.aim.preset === preset.id;
    ctx.fillStyle = active ? 'rgba(255,215,94,0.92)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, x, by, 316, 32, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#3a2c05' : INK;
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText(`${i + 1}  ${preset.label}`, x + 14, by + 21);
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = active ? '#6b5510' : FAINT;
    ctx.textAlign = 'right';
    ctx.fillText(preset.hint, x + 302, by + 21);
    ctx.textAlign = 'left';
  });
}

export function drawSweepMeter(ctx, game, x, y) {
  ctx.fillStyle = INK;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('SWEEP', x, y);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(ctx, x, y + 12, 316, 24, 7);
  ctx.fill();
  const level = Math.max(0, Math.min(1, game.sweepLevel));
  if (level > 0.01) {
    const grad = ctx.createLinearGradient(x, 0, x + 316, 0);
    grad.addColorStop(0, '#57b26a');
    grad.addColorStop(0.7, '#ffd75e');
    grad.addColorStop(1, '#d7263d');
    ctx.fillStyle = grad;
    roundRect(ctx, x, y + 12, 316 * level, 24, 7);
    ctx.fill();
  }
  ctx.fillStyle = game.sweepingNow ? '#ffd75e' : FAINT;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(game.sweepingNow ? 'HARD! HARD! HARD!' : 'Hold Space / S while it slides', x, y + 60);
}

// The dotted line of the called shot and where it comes to rest.
export function drawAimPreview(ctx, preview, team) {
  if (!preview || preview.path.length < 2) return;
  ctx.save();
  for (let i = 0; i < preview.path.length; i += 2) {
    const p = preview.path[i];
    const fade = 1 - i / preview.path.length;
    ctx.fillStyle = `rgba(20,80,120,${0.25 + 0.55 * fade})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * fade})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  if (preview.staysInPlay) {
    ctx.strokeStyle = TEAMS[team].color;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(preview.restX, preview.restY, SHEET.stoneRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = TEAMS[team].color;
    ctx.beginPath();
    ctx.arc(preview.restX, preview.restY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawMessageBanner(ctx, text, sub) {
  ctx.save();
  ctx.font = '900 34px system-ui, sans-serif';
  const width = Math.max(340, ctx.measureText(text).width + 64);
  const x = 640 - width / 2;
  ctx.fillStyle = 'rgba(13,32,44,0.90)';
  roundRect(ctx, x, 648, width, sub ? 86 : 62, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,94,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd75e';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 690);
  if (sub) {
    ctx.fillStyle = INK;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(sub, 640, 716);
  }
  ctx.restore();
}

function panel(ctx, x, y, width, height) {
  ctx.save();
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, width, height, 16);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

// ---- Full-screen panels -------------------------------------------------

export function drawMenuPanel(ctx, game) {
  dimSheet(ctx);
  panel(ctx, 330, 92, 620, 616);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd75e';
  ctx.font = '900 52px Georgia, serif';
  ctx.fillText('HAMMER & HOUSE', 640, 172);
  ctx.fillStyle = FAINT;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('P E B B L E   I C E   C U R L I N G', 640, 202);
  ctx.fillStyle = INK;
  ctx.font = '600 18px system-ui, sans-serif';
  wrapTextCentered(ctx,
    'Eight stones an end against the skip across the sheet. '
    + 'Draw to the button, guard your shot stone, peel hers away — '
    + 'and mind who holds the hammer.', 640, 244, 520, 26);

  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillStyle = FAINT;
  ctx.fillText('MATCH LENGTH', 640, 348);
  game.menuButtons = [];
  [2, 4, 8].forEach((ends, i) => {
    const bx = 452 + i * 132;
    menuButton(ctx, game, bx, 362, 116, 48, `${ends} ends`,
      game.totalEnds === ends, () => { game.totalEnds = ends; });
  });
  ctx.fillStyle = FAINT;
  ctx.fillText('OPPOSING SKIP', 640, 452);
  [['club', 'Club'], ['provincial', 'Provincial'], ['world', 'World']].forEach(([id, label], i) => {
    const bx = 452 + i * 132;
    menuButton(ctx, game, bx, 466, 116, 48, label,
      game.difficulty === id, () => { game.difficulty = id; });
  });
  menuButton(ctx, game, 490, 548, 300, 64, '▶  SLIDE OUT', true,
    () => game.startMatch(), true);
  ctx.fillStyle = FAINT;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('Mouse aims · Space delivers and sweeps · H for the rulebook', 640, 656);
}

function menuButton(ctx, game, x, y, width, height, label, active, onClick, big = false) {
  ctx.fillStyle = active ? '#1d6fb8' : 'rgba(255,255,255,0.08)';
  roundRect(ctx, x, y, width, height, 11);
  ctx.fill();
  ctx.strokeStyle = active ? '#bfe3f5' : PANEL_EDGE;
  ctx.lineWidth = active ? 2.4 : 1.2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = big ? '900 26px system-ui, sans-serif' : '800 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + width / 2, y + height / 2 + (big ? 9 : 6));
  game.menuButtons.push({ x, y, width, height, onClick });
}

export function drawHelpPanel(ctx) {
  dimSheet(ctx);
  panel(ctx, 300, 66, 680, 668);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd75e';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('The rulebook, briefly', 344, 122);
  ctx.fillStyle = INK;
  ctx.font = '600 17px system-ui, sans-serif';
  const lines = [
    '•  Each end, both sides throw 8 stones, alternating.',
    '   The team without the hammer throws first; the',
    '   hammer throws last — that is the advantage.',
    '•  Only the team with the stone nearest the button',
    '   scores: one point for each of its stones lying',
    '   closer than the opponent’s best.',
    '•  Score and you give up the hammer. Blank the end',
    '   (nobody scores) and the hammer stays put.',
    '•  Free guard zone: for the first five stones, a guard',
    '   between hog line and tee line cannot be removed.',
    '   Knock one out and it is restored; your stone is pulled.',
    '•  A delivery that stops short of the hog line without',
    '   touching a stone is removed. Stones past the back',
    '   line or off the side are out.',
    '',
    'Mouse sets the line · 1–5 called shots · ↑↓ weight',
    'A / D handle · Space or click delivers',
    'Hold Space / S, or scrub the mouse, to sweep: the',
    'stone carries farther and curls less. P toggles the',
    'preview line · R restarts the end · M mutes.',
    '',
    'Press H or click to close.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 344, 164 + i * 25));
}

export function drawEndPanel(ctx, game) {
  dimSheet(ctx);
  panel(ctx, 360, 150, 560, 500);
  ctx.textAlign = 'center';
  const result = game.lastEndResult;
  ctx.fillStyle = '#ffd75e';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText(game.state === 'matchOver' ? 'MATCH OVER' : `END ${game.end} SCORED`, 640, 222);
  ctx.fillStyle = INK;
  ctx.font = '700 22px system-ui, sans-serif';
  const headline = result && result.team
    ? `${result.team === 'red' ? 'You score' : 'Skip scores'} ${result.points}`
    : 'Blank end — hammer stays';
  ctx.fillText(headline, 640, 264);
  drawScoreTable(ctx, game, 640 - (74 + game.totalEnds * (game.totalEnds > 4 ? 30 : 40) + 60) / 2, 296);
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.red.light;
  ctx.fillText(`YOU ${game.totals.red}`, 520, 486);
  ctx.fillStyle = TEAMS.yellow.light;
  ctx.fillText(`SKIP ${game.totals.yellow}`, 760, 486);
  ctx.fillStyle = FAINT;
  ctx.font = '600 17px system-ui, sans-serif';
  if (game.state === 'matchOver') {
    const winner = game.totals.red === game.totals.yellow
      ? 'Honours even — shake hands'
      : game.totals.red > game.totals.yellow ? 'You take the match!' : 'The skip takes the match';
    ctx.fillText(winner, 640, 532);
    ctx.fillText('Click or press Space for a new match', 640, 574);
  } else {
    drawHammerIcon(ctx, 520, 528, TEAMS[game.nextHammerTeam].color);
    ctx.fillStyle = INK;
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(`Hammer next end: ${game.nextHammerTeam === 'red' ? 'YOU' : 'SKIP'}`, 668, 540);
    ctx.fillStyle = FAINT;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('Click or press Space for the next end', 640, 588);
  }
}

function dimSheet(ctx) {
  ctx.fillStyle = 'rgba(8,20,30,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
}

function wrapTextCentered(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, cx, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, cx, cy);
}
