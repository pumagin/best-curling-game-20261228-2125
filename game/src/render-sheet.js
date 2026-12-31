// render-sheet.js — drawing the rink from above: pebble ice, the house,
// granite stones with team handles, brush trails, sweepers and ice spray.
import { SHEET, stoneSpeed } from './physics.js';
import { TEAMS } from './scoring.js';

export const VIEW = { width: 1280, height: 800 };

// Deterministic speckle so the ice and granite look the same every frame.
function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

let iceCanvas = null;

export function buildIceTexture() {
  if (iceCanvas) return iceCanvas;
  iceCanvas = document.createElement('canvas');
  iceCanvas.width = VIEW.width;
  iceCanvas.height = VIEW.height;
  const ctx = iceCanvas.getContext('2d');
  const rand = seededRandom(20261228);

  // Rink surround: dark boards and a walkway with a worn rubber mat.
  const surround = ctx.createLinearGradient(0, 0, VIEW.width, 0);
  surround.addColorStop(0, '#12222e');
  surround.addColorStop(0.5, '#1b3446');
  surround.addColorStop(1, '#12222e');
  ctx.fillStyle = surround;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 900; i++) {
    ctx.fillRect(rand() * VIEW.width, rand() * VIEW.height, 2, 2);
  }

  // The sheet itself: pale blue-white ice, brighter down the middle.
  const ice = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  ice.addColorStop(0, '#cfe6f2');
  ice.addColorStop(0.18, '#e8f4fa');
  ice.addColorStop(0.5, '#f4fafc');
  ice.addColorStop(0.82, '#e8f4fa');
  ice.addColorStop(1, '#cfe6f2');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.left - 14, 14, SHEET.right - SHEET.left + 28, VIEW.height - 28, 18);
  ctx.fill();
  ctx.strokeStyle = '#7fb3cc';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Pebble: thousands of tiny frozen droplets catching the light.
  for (let i = 0; i < 5200; i++) {
    const x = SHEET.left - 8 + rand() * (SHEET.right - SHEET.left + 16);
    const y = 20 + rand() * (VIEW.height - 40);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(140,180,205,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + rand() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Faint skate and slider scuffs along the delivery path.
  ctx.strokeStyle = 'rgba(150,190,215,0.20)';
  ctx.lineWidth = 7;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    const x = SHEET.centerX + (rand() - 0.5) * 190;
    ctx.moveTo(x, SHEET.bottom - 30);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 90, 430, x + (rand() - 0.5) * 60, 120);
    ctx.stroke();
  }
  return iceCanvas;
}

export function drawSheet(ctx) {
  ctx.drawImage(buildIceTexture(), 0, 0);
  drawHouse(ctx);
  drawLines(ctx);
  drawHack(ctx);
}

// Concentric rings: blue twelve-foot, white eight-foot, red four-foot, button.
export function drawHouse(ctx) {
  const { houseX: x, houseY: y, houseRadius: r } = SHEET;
  const rings = [
    { radius: r, fill: '#1d6fb8' },
    { radius: r * 0.67, fill: '#f7fbfd' },
    { radius: r * 0.4, fill: '#d7263d' },
    { radius: SHEET.buttonRadius, fill: '#f7fbfd' },
  ];
  ctx.save();
  ctx.shadowColor = 'rgba(30,80,110,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;
  for (const ring of rings) {
    ctx.fillStyle = ring.fill;
    ctx.beginPath();
    ctx.arc(x, y, ring.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (const ring of rings) {
    ctx.strokeStyle = 'rgba(20,60,90,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#d7263d';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  // Ring labels, the way a televised sheet is annotated.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('12', x, y - r + 20);
  ctx.fillStyle = '#1d6fb8';
  ctx.fillText('8', x, y - r * 0.67 + 19);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillText('4', x, y - r * 0.4 + 18);
}

export function drawLines(ctx) {
  const label = (text, y, color) => {
    ctx.fillStyle = color;
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(text, SHEET.left + 8, y - 6);
    ctx.textAlign = 'right';
    ctx.fillText(text, SHEET.right - 8, y - 6);
  };
  const line = (y, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(SHEET.left - 6, y);
    ctx.lineTo(SHEET.right + 6, y);
    ctx.stroke();
  };
  line(SHEET.backLineY, '#33566b', 3);
  label('BACK LINE', SHEET.backLineY, '#33566b');
  line(SHEET.teeLineY, 'rgba(51,86,107,0.55)', 2);
  label('TEE LINE', SHEET.teeLineY, 'rgba(51,86,107,0.8)');
  line(SHEET.hogLineY, '#d7263d', 7);
  label('HOG LINE', SHEET.hogLineY, '#b81c30');
  // Centre line, dashed, from hack to house.
  ctx.strokeStyle = 'rgba(51,86,107,0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 9]);
  ctx.beginPath();
  ctx.moveTo(SHEET.centerX, SHEET.bottom - 24);
  ctx.lineTo(SHEET.centerX, SHEET.top + 12);
  ctx.stroke();
  ctx.setLineDash([]);
  // Free guard zone shading between hog and tee.
  ctx.fillStyle = 'rgba(29,111,184,0.055)';
  ctx.fillRect(SHEET.left, SHEET.teeLineY, SHEET.right - SHEET.left, SHEET.hogLineY - SHEET.teeLineY);
  ctx.fillStyle = 'rgba(29,111,184,0.55)';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FREE GUARD ZONE', SHEET.left + 8, SHEET.hogLineY - 26);
}

export function drawHack(ctx) {
  ctx.save();
  ctx.translate(SHEET.hackX, SHEET.hackY);
  ctx.fillStyle = '#22303a';
  roundRect(ctx, -34, 8, 68, 13, 5);
  ctx.fill();
  ctx.fillStyle = '#3d5566';
  roundRect(ctx, -34, 8, 22, 13, 5);
  ctx.fill();
  roundRect(ctx, 12, 8, 22, 13, 5);
  ctx.fill();
  ctx.fillStyle = '#33566b';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HACK', 0, 42);
  ctx.restore();
}

// Fading ribbon a sliding stone leaves on the pebble.
export function drawStoneTrail(ctx, stone) {
  if (stone.trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < stone.trail.length; i++) {
    const a = stone.trail[i - 1];
    const b = stone.trail[i];
    ctx.strokeStyle = `rgba(120,170,200,${0.05 + 0.16 * (i / stone.trail.length)})`;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

// The polished band sweepers leave: brighter, wider, with bristle streaks.
export function drawBrushTrail(ctx, brushTrail) {
  if (!brushTrail || brushTrail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < brushTrail.length; i++) {
    const a = brushTrail[i - 1];
    const b = brushTrail[i];
    const fade = i / brushTrail.length;
    ctx.strokeStyle = `rgba(255,255,255,${0.16 + 0.4 * fade})`;
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = `rgba(150,205,235,${0.25 + 0.45 * fade})`;
    ctx.lineWidth = 3;
    for (const offset of [-13, -5, 4, 12]) {
      ctx.beginPath();
      ctx.moveTo(a.x + offset, a.y);
      ctx.lineTo(b.x + offset, b.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// A granite stone seen from above: speckled body, running band, team handle.
export function drawStone(ctx, stone, options = {}) {
  const r = SHEET.stoneRadius;
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  // Soft shadow, offset like arena light from the upper left.
  ctx.fillStyle = 'rgba(25,60,85,0.30)';
  ctx.beginPath();
  ctx.ellipse(4, 6, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  // Granite body.
  const body = ctx.createRadialGradient(-7, -8, 3, 0, 0, r);
  body.addColorStop(0, '#9fb2bd');
  body.addColorStop(0.55, '#677985');
  body.addColorStop(1, '#3c4a54');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#26333c';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Speckles in the granite.
  const rand = seededRandom(stone.seed);
  for (let i = 0; i < 42; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * (r - 4);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(230,240,245,0.55)' : 'rgba(25,38,48,0.5)';
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 0.9 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Polished top inset and the handle the skip calls the turn on.
  ctx.fillStyle = '#8496a2';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,45,56,0.6)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.rotate(stone.angle);
  ctx.fillStyle = team.dark;
  roundRect(ctx, -r * 0.58, -4.5, r * 1.16, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = team.color;
  roundRect(ctx, -r * 0.58, -4.5, r * 1.16, 6, 3);
  ctx.fill();
  ctx.fillStyle = team.light;
  ctx.beginPath();
  ctx.arc(r * 0.42, -1.5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(-stone.angle);
  if (options.counting) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (options.shotStone) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(20,50,70,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -r - 11, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#17384d';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1', 0, -r - 7);
  }
  ctx.restore();
}

// Two sweepers working the stone: brush heads scrubbing just ahead of it,
// handles angled back, spray of ice crystals kicked up by the bristles.
export function drawSweepers(ctx, stone, time, intensity) {
  if (!stone || !stone.inPlay) return;
  const speed = stoneSpeed(stone);
  const heading = speed > 1
    ? Math.atan2(stone.vy, stone.vx)
    : -Math.PI / 2;
  ctx.save();
  for (const side of [-1, 1]) {
    const scrub = Math.sin(time * 26 + side * 1.7) * 13 * intensity;
    const ahead = SHEET.stoneRadius + 20;
    const bx = stone.x + Math.cos(heading) * ahead
      + Math.cos(heading + Math.PI / 2) * (side * 17 + scrub * 0.4);
    const by = stone.y + Math.sin(heading) * ahead
      + Math.sin(heading + Math.PI / 2) * (side * 17 + scrub * 0.4);
    // Handle trailing back toward where a sweeper's hands would be.
    const hx = bx - Math.cos(heading) * 58 + side * 34;
    const hy = by - Math.sin(heading) * 58 + 26;
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.strokeStyle = '#8a6238';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    // Brush head with synthetic pad, angled across the line of travel.
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(heading + Math.PI / 2 + Math.sin(time * 26 + side) * 0.16);
    ctx.fillStyle = 'rgba(25,60,85,0.28)';
    roundRect(ctx, -26, -5, 52, 17, 6);
    ctx.fill();
    ctx.fillStyle = side < 0 ? '#d7263d' : '#f4b400';
    roundRect(ctx, -27, -10, 54, 17, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = -23; i <= 23; i += 6) ctx.fillRect(i, 5, 3.4, 6);
    ctx.restore();
    // Ice spray.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const rand = seededRandom(Math.floor(time * 18) * 31 + side * 7 + 500);
    for (let i = 0; i < 9; i++) {
      const px = bx + (rand() - 0.5) * 52;
      const py = by + (rand() - 0.5) * 30;
      ctx.beginPath();
      ctx.arc(px, py, 1 + rand() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// A burst of ice crystals where two stones met.
export function drawImpactSpray(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, p.life)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
