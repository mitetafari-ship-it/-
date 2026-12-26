const { fillRound, circle, polygon } = require('./draw.js');

function face(ctx, x, y, worried, ink) {
  const color = ink || '#4a2a1a';
  circle(ctx, color, x - 9, y, 2.4);
  circle(ctx, color, x + 9, y, 2.4);
  circle(ctx, 'rgba(255,110,90,0.45)', x - 16, y + 5, 3.2);
  circle(ctx, 'rgba(255,110,90,0.45)', x + 16, y + 5, 3.2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (worried) ctx.arc(x, y + 8, 3.5, Math.PI * 1.1, Math.PI * 1.9);
  else ctx.arc(x, y + 2.5, 4, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

// 原点在底边中点，向上为负 y。
const PAINTERS = {
  steamer(ctx, w, h, worried) {
    fillRound(ctx, '#c98a45', -w / 2, -h, w, h, 7);
    fillRound(ctx, '#e9b872', -w / 2 + 3, -h + 9, w - 6, h - 18, 4);
    ctx.strokeStyle = 'rgba(150,90,40,0.28)';
    ctx.lineWidth = 1.2;
    for (let x = -w / 2 + 14; x < w / 2 - 8; x += 11) {
      ctx.beginPath();
      ctx.moveTo(x, -h + 10);
      ctx.lineTo(x, -10);
      ctx.stroke();
    }
    fillRound(ctx, '#a96b30', -w / 2, -h, w, 5, 3);
    fillRound(ctx, '#a96b30', -w / 2, -5, w, 5, 3);
    fillRound(ctx, '#f7ddb0', -26, -h + 11, 52, h - 21, 10);
    face(ctx, 0, -h / 2 - 2, worried);
  },
  pancake(ctx, w, h, worried) {
    fillRound(ctx, '#d98f36', -w / 2, -13, w, 13, 6);
    fillRound(ctx, '#7cb342', -w / 2 - 1, -17, w + 2, 6, 3);
    fillRound(ctx, '#f0b04c', -w / 2, -h, w, 18, 8);
    fillRound(ctx, '#ffd37a', -w / 2 + 6, -h + 2, w - 12, 4, 2);
    [[-44, -23], [-34, -19], [33, -24], [43, -19]].forEach(([x, y]) => {
      fillRound(ctx, '#5b9a35', x, y, 5, 2.6, 1);
    });
    face(ctx, 0, -h + 9, worried);
  },
  skewers(ctx, w, h, worried) {
    polygon(ctx, '#e8eef2', [[-w / 2, -11], [w / 2, -11], [w / 2 - 13, 0], [-w / 2 + 13, 0]]);
    fillRound(ctx, '#ffffff', -w / 2, -13, w, 5, 2.5);
    fillRound(ctx, '#d8b27a', -w / 2 + 3, -22, w - 6, 3, 1.5);
    const colors = ['#b5532a', '#7cb342', '#b5532a', '#c8602f', '#b5532a', '#e2483d', '#b5532a'];
    colors.forEach((color, i) => fillRound(ctx, color, -52 + i * 15, -h, 14, 16, 4));
    fillRound(ctx, '#c8602f', -22, -h, 44, 16, 6);
    face(ctx, 0, -h + 6, worried, '#3a160a');
  },
  tofu(ctx, w, h, worried) {
    for (let i = 0; i < 4; i++) {
      fillRound(ctx, i % 2 ? '#3d3a38' : '#4b4744', -47 + i * 24, -h, 22, 22, 4);
      circle(ctx, '#e2483d', -38 + i * 24, -h + 5, 2);
      fillRound(ctx, '#7cb342', -34 + i * 24, -h + 7, 5, 2.4, 1);
    }
    polygon(ctx, '#f2efe6', [[-w / 2, -29], [w / 2, -29], [41, 0], [-41, 0]]);
    polygon(ctx, '#d64535', [[-w / 2 + 1.5, -25], [w / 2 - 1.5, -25], [w / 2 - 3.5, -20], [-w / 2 + 3.5, -20]]);
    face(ctx, 0, -12, worried);
  },
  takoyaki(ctx, w, h, worried) {
    for (let i = 0; i < 4; i++) {
      const x = -39 + i * 26;
      circle(ctx, '#d9893a', x, -h + 14, 14);
      ctx.strokeStyle = '#6b3114';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 8, -h + 8);
      ctx.lineTo(x - 2, -h + 5);
      ctx.lineTo(x + 3, -h + 9);
      ctx.lineTo(x + 8, -h + 6);
      ctx.stroke();
    }
    polygon(ctx, '#f0cf96', [[-w / 2, -22], [w / 2, -22], [46, 0], [-46, 0]]);
    polygon(ctx, '#dcb271', [[-w / 2, -22], [w / 2, -22], [w / 2 - 3, -17], [-w / 2 + 3, -17]]);
    face(ctx, 0, -10, worried);
  },
  burger(ctx, w, h, worried) {
    fillRound(ctx, '#dfa65b', -w / 2 + 3, -17, w - 6, 17, 8);
    fillRound(ctx, '#7cb342', -w / 2, -22, w, 7, 3.5);
    fillRound(ctx, '#7a3b1e', -w / 2 + 2, -28, w - 4, 9, 4);
    circle(ctx, '#98502a', -30, -24, 4);
    circle(ctx, '#98502a', 24, -23, 4);
    fillRound(ctx, '#f0c27a', -w / 2, -h, w, 25, 12);
    fillRound(ctx, '#d99a4a', -w / 2 + 14, -h + 2, w - 28, 3, 1.5);
    face(ctx, 0, -h + 12, worried);
  },
  milktea(ctx, w, h, worried) {
    polygon(ctx, '#d9a878', [[-31, -h + 8], [31, -h + 8], [24, 0], [-24, 0]]);
    polygon(ctx, '#f3e0c8', [[-31, -h + 8], [31, -h + 8], [29.5, -h + 20], [-29.5, -h + 20]]);
    [[-16, -6], [-6, -5], [5, -6], [15, -5], [-11, -13], [0, -13], [11, -13]].forEach(([x, y]) =>
      circle(ctx, '#3b2116', x, y, 4)
    );
    fillRound(ctx, '#fff6e6', -20, -50, 40, 29, 8);
    fillRound(ctx, '#e2483d', -w / 2, -h, w, 9, 4);
    face(ctx, 0, -38, worried);
  }
};

function drawFood(ctx, type, worried) {
  PAINTERS[type.id](ctx, type.w, type.h, worried);
}

module.exports = { drawFood };
