const config = require('./config.js');
const { roundRect, fillRound, circle, polygon, text } = require('./draw.js');
const { drawFood } = require('./food.js');
const { drawBackground, drawStall, drawDrone } = require('./scene.js');
const { buttons, panelRect } = require('./ui.js');

const W = config.viewWidth;

function outlined(ctx, value, x, y, size, color) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = size / 5;
  ctx.strokeStyle = 'rgba(40,16,24,0.85)';
  text(ctx, value, x, y, size, color);
  ctx.strokeText(value, x, y);
  ctx.fillText(value, x, y);
}

function drawAt(ctx, type, x, y, angle, worried) {
  ctx.save();
  ctx.translate(x, -y);
  if (angle) ctx.rotate(angle);
  drawFood(ctx, type, worried);
  ctx.restore();
}

function drawTower(ctx, game) {
  const bottom = game.camY - config.groundMargin;
  const top = game.camY + game.viewHeight;
  const tilt = game.swayK * Math.sin(game.time * 1.3);
  game.tower.items.forEach((item) => {
    if (item.y + item.type.h < bottom || item.y > top) return;
    const x = item.x + item.slide + game.swayAt(item.y);
    drawAt(ctx, item.type, x, item.y, tilt, game.inDanger);
  });
}

function drawTipping(ctx, tipping) {
  ctx.save();
  ctx.translate(tipping.pivotX, -tipping.pivotY);
  ctx.rotate(tipping.dir * tipping.angle);
  tipping.items.forEach((item) =>
    drawAt(ctx, item.type, item.x - tipping.pivotX, item.y - tipping.pivotY, 0, true)
  );
  ctx.restore();
}

function drawPieces(ctx, pieces) {
  pieces.forEach((p) => {
    ctx.save();
    ctx.translate(p.x, -p.y);
    ctx.rotate(p.angle);
    ctx.translate(0, p.type.h / 2);
    drawFood(ctx, p.type, true);
    ctx.restore();
  });
}

function drawCurrent(ctx, game) {
  const c = game.current;
  if (!c) return;
  if (c.mode === 'swing') {
    ctx.save();
    ctx.translate(c.x, -(c.y + c.type.h));
    ctx.rotate(Math.cos(c.phase) * 0.07);
    drawDrone(ctx, game.time);
    ctx.translate(0, c.type.h);
    drawFood(ctx, c.type, false);
    ctx.restore();
  } else {
    drawAt(ctx, c.type, c.x, c.y, 0, false);
  }
}

function drawWorld(ctx, game) {
  const H = game.viewHeight;
  ctx.save();
  if (game.shake > 0) {
    ctx.translate(Math.sin(game.time * 70) * 6 * game.shake, Math.cos(game.time * 83) * 4 * game.shake);
  }
  ctx.translate(W / 2 - game.camX, H - config.groundMargin + game.camY);
  if (game.camY < config.groundMargin + 60) drawStall(ctx);
  drawTower(ctx, game);
  if (game.tipping) drawTipping(ctx, game.tipping);
  drawPieces(ctx, game.pieces);
  drawCurrent(ctx, game);
  game.particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life) * (p.sparkle ? 1 : 0.4);
    circle(ctx, p.sparkle ? '#ffd75e' : '#ffffff', p.x, -p.y, p.size);
  });
  game.popups.forEach((p) => {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    outlined(ctx, p.text, game.camX + Math.max(-70, Math.min(70, p.x - game.camX)), -p.y, 24, p.color);
  });
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawMute(ctx, b, muted) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  circle(ctx, 'rgba(20,14,34,0.45)', cx, cy, b.w / 2);
  polygon(ctx, '#ffffff', [[cx - 9, cy - 4], [cx - 4, cy - 4], [cx + 2, cy - 9], [cx + 2, cy + 9], [cx - 4, cy + 4], [cx - 9, cy + 4]]);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (muted) {
    ctx.moveTo(cx + 6, cy - 4);
    ctx.lineTo(cx + 13, cy + 4);
    ctx.moveTo(cx + 13, cy - 4);
    ctx.lineTo(cx + 6, cy + 4);
  } else {
    ctx.arc(cx + 3, cy, 7, -0.9, 0.9);
  }
  ctx.stroke();
}

function drawButton(ctx, b) {
  if (b.color) {
    fillRound(ctx, 'rgba(90,30,20,0.25)', b.x, b.y + 4, b.w, b.h, b.h / 2);
    fillRound(ctx, b.color, b.x, b.y, b.w, b.h, b.h / 2);
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19, '#ffffff');
  } else {
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 17, '#b0522d');
  }
}

function drawHome(ctx, game, safeTop) {
  const y = Math.max(safeTop + 110, game.viewHeight * 0.2);
  outlined(ctx, '夜市', W / 2, y, 42, '#ffe9b0');
  outlined(ctx, '叠叠乐', W / 2, y + 62, 62, '#ff8a3d');
  if (game.best) text(ctx, `最高 ${game.best} 层`, W / 2, y + 116, 17, '#ffe9b0');
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(game.time * 4);
  outlined(ctx, '点击屏幕开始', W / 2, game.viewHeight * 0.56, 22, '#ffffff');
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game, safeTop) {
  const y = safeTop + 78;
  text(ctx, String(game.layers), W / 2, y, 66, 'rgba(255,255,255,0.92)');
  text(ctx, `层 · ${game.score} 分`, W / 2, y + 44, 15, 'rgba(255,255,255,0.75)');
}

function drawHint(ctx, game) {
  if (game.state !== 'playing' || game.layers > 0) return;
  outlined(ctx, '对准了，点一下放下小吃', W / 2, game.viewHeight - 34, 18, '#ffffff');
}

function drawPanel(ctx, game, safeTop) {
  const enter = Math.min(1, game.stateTime / 0.25);
  ctx.globalAlpha = enter;
  ctx.fillStyle = 'rgba(12,8,24,0.55)';
  ctx.fillRect(0, 0, W, game.viewHeight);
  ctx.translate(0, (1 - enter) * 30);

  const p = panelRect(game);
  fillRound(ctx, '#fff4df', p.x, p.y, p.w, p.h, 24);
  ctx.save();
  roundRect(ctx, p.x, p.y, p.w, p.h, 24);
  ctx.clip();
  const stripe = p.w / 10;
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#ffe3bf' : '#e2483d';
    ctx.fillRect(p.x + i * stripe, p.y, stripe + 0.5, 20);
  }
  ctx.restore();

  const cx = W / 2;
  text(ctx, game.rank, cx, p.y + 48, 20, '#b0522d');
  text(ctx, `${game.layers} 层`, cx, p.y + 102, 58, '#4a2a1a');
  text(ctx, `得分 ${game.score}`, cx, p.y + 150, 16, '#8a6248', 'center', 'normal');
  const record = game.newBest ? '新纪录！' : `最高 ${game.best} 层`;
  text(ctx, record, cx, p.y + 178, 16, game.newBest ? '#e2483d' : '#8a6248');
  buttons(game, safeTop).filter((b) => b.label).forEach((b) => drawButton(ctx, b));
  ctx.globalAlpha = 1;
}

function drawToast(ctx, game) {
  const { text: value, life } = game.toast;
  const y = game.viewHeight * 0.3;
  ctx.globalAlpha = Math.min(1, life * 3);
  const w = value.length * 18 + 40;
  fillRound(ctx, 'rgba(20,14,34,0.85)', (W - w) / 2, y - 20, w, 40, 20);
  text(ctx, value, W / 2, y, 17, '#ffe9b0');
  ctx.globalAlpha = 1;
}

function render(ctx, game, safeTop) {
  drawBackground(ctx, game.viewHeight, game.camY, game.time);
  if (game.state === 'playing' || game.state === 'collapsing') drawHud(ctx, game, safeTop);
  drawWorld(ctx, game);
  drawHint(ctx, game);
  if (game.state === 'home') drawHome(ctx, game, safeTop);
  if (game.state === 'over') {
    ctx.save();
    drawPanel(ctx, game, safeTop);
    ctx.restore();
  }
  drawMute(ctx, buttons(game, safeTop)[0], game.sound.muted);
  if (game.toast) drawToast(ctx, game);
}

module.exports = { render };
