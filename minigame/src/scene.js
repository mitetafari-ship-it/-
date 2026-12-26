const config = require('./config.js');
const { fillRound, circle } = require('./draw.js');

const W = config.viewWidth;

// 随高度变化的天空：[海拔, 顶部颜色, 底部颜色]
const SKY = [
  [0, [22, 30, 66], [214, 104, 72]],
  [500, [16, 26, 64], [92, 74, 110]],
  [1300, [12, 22, 58], [44, 78, 128]],
  [2600, [5, 8, 24], [18, 26, 66]]
];

// 固定伪随机序列，让星星和楼房每帧位置一致。
function noise(n) {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
}

function mix(a, b, t) {
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
}

function drawSky(ctx, H, altitude) {
  let i = 0;
  while (i < SKY.length - 2 && altitude > SKY[i + 1][0]) i++;
  const [from, topA, bottomA] = SKY[i];
  const [to, topB, bottomB] = SKY[i + 1];
  const t = Math.min(1, (altitude - from) / (to - from));
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, mix(topA, topB, t));
  gradient.addColorStop(1, mix(bottomA, bottomB, t));
  ctx.fillStyle = gradient;
  ctx.fillRect(-20, -20, W + 40, H + 40);
}

function drawStars(ctx, H, altitude, time) {
  const reach = Math.min(1, 0.55 + altitude / 1500);
  for (let i = 0; i < 60; i++) {
    const y = (noise(i + 9) * H + altitude * 0.06) % H;
    if (y > H * reach) continue;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.5 + i);
    circle(ctx, '#fff4d6', noise(i) * W, y, 0.8 + noise(i + 40));
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, altitude) {
  const y = 118 + altitude * 0.05;
  circle(ctx, 'rgba(255,236,180,0.12)', 322, y, 40);
  circle(ctx, '#ffe9b0', 322, y, 27);
  circle(ctx, 'rgba(226,190,120,0.5)', 314, y - 7, 5);
  circle(ctx, 'rgba(226,190,120,0.5)', 330, y + 8, 4);
}

function drawCity(ctx, H, altitude, color, windowColor, parallax, seed, base) {
  const ground = H - 70 + altitude * parallax;
  let x = -20;
  for (let i = 0; x < W + 20; i++) {
    const w = 38 + noise(seed + i) * 34;
    const h = base + noise(seed + i + 50) * base;
    if (ground - h > H) {
      x += w;
      continue;
    }
    ctx.fillStyle = color;
    ctx.fillRect(x, ground - h, w + 1, h + 90);
    ctx.fillStyle = windowColor;
    for (let wy = 12; wy < h - 10; wy += 17) {
      for (let wx = 8; wx < w - 9; wx += 13) {
        if (noise(seed + i * 31 + wy * 3 + wx) > 0.55) ctx.fillRect(x + wx, ground - h + wy, 6, 8);
      }
    }
    x += w;
  }
}

function drawClouds(ctx, H, altitude, time) {
  const spacing = 230;
  const first = Math.max(3, Math.floor((altitude - 200) / spacing));
  for (let i = first; i < first + 6 && i < 16; i++) {
    const y = H - config.groundMargin - (i * spacing - altitude);
    if (y < -50 || y > H + 50) continue;
    const span = W + 160;
    const x = ((noise(i) * span + time * (6 + noise(i + 3) * 8)) % span) - 80;
    ctx.globalAlpha = 0.2;
    fillRound(ctx, '#ffffff', x - 58, y, 116, 24, 12);
    circle(ctx, '#ffffff', x - 18, y, 20);
    circle(ctx, '#ffffff', x + 16, y + 3, 15);
  }
  ctx.globalAlpha = 1;
}

function drawLantern(ctx, x, y, swing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swing);
  circle(ctx, 'rgba(255,140,70,0.16)', 0, 20, 27);
  fillRound(ctx, '#e8472f', -13, 8, 26, 24, 11);
  fillRound(ctx, '#ff7a4d', -5, 8, 10, 24, 5);
  fillRound(ctx, '#ffd166', -7, 5, 14, 4, 2);
  fillRound(ctx, '#ffd166', -7, 31, 14, 4, 2);
  fillRound(ctx, '#ffd166', -1, 35, 2, 9, 1);
  ctx.restore();
}

function drawLanternString(ctx, y, time) {
  ctx.strokeStyle = 'rgba(40,20,30,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, y - 14);
  ctx.quadraticCurveTo(W / 2, y + 40, W + 10, y - 14);
  ctx.stroke();
  [0.1, 0.27, 0.73, 0.9].forEach((t, i) => {
    const sag = 4 * t * (1 - t) * 27;
    drawLantern(ctx, t * W, y - 14 + sag, Math.sin(time * 1.2 + i) * 0.08);
  });
}

function drawBackground(ctx, H, altitude, time) {
  drawSky(ctx, H, altitude);
  drawStars(ctx, H, altitude, time);
  drawMoon(ctx, altitude);
  drawCity(ctx, H, altitude, '#3a2f55', 'rgba(255,205,120,0.35)', 0.35, 1, 150);
  drawCity(ctx, H, altitude, '#241f40', 'rgba(255,200,110,0.6)', 0.6, 70, 85);
  drawClouds(ctx, H, altitude, time);
  drawLanternString(ctx, H - 330 + altitude, time);
}

// 摊位使用世界坐标：调用前已把原点移到桌面中点。
function drawStall(ctx) {
  const half = config.tableWidth / 2;
  ctx.fillStyle = '#1b1730';
  ctx.fillRect(-W, 78, W * 2, 200);
  ctx.fillStyle = 'rgba(255,170,90,0.12)';
  ctx.fillRect(-W, 78, W * 2, 4);
  fillRound(ctx, '#5b3420', -half + 10, 10, 10, 76, 3);
  fillRound(ctx, '#5b3420', half - 20, 10, 10, 76, 3);
  const stripe = (half * 2) / 10;
  for (let i = 0; i < 10; i++) {
    const x = -half + i * stripe;
    const color = i % 2 ? '#fff1dc' : '#d9402f';
    ctx.fillStyle = color;
    ctx.fillRect(x, 8, stripe + 0.5, 30);
    ctx.beginPath();
    ctx.arc(x + stripe / 2, 38, stripe / 2, 0, Math.PI);
    ctx.fill();
  }
  fillRound(ctx, '#a8642f', -half - 5, 0, half * 2 + 10, 11, 4);
  fillRound(ctx, '#c98246', -half - 5, 0, half * 2 + 10, 4, 2);
}

// 原点在被吊物品的顶边中点。
function drawDrone(ctx, time) {
  const blade = 16 * Math.abs(Math.cos(time * 40)) + 5;
  ctx.strokeStyle = '#c9d3e0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-10, -20);
  ctx.lineTo(-22, 0);
  ctx.moveTo(10, -20);
  ctx.lineTo(22, 0);
  ctx.stroke();
  fillRound(ctx, '#8f9db3', -38, -29, 76, 4, 2);
  fillRound(ctx, '#ffd166', -19, -36, 38, 18, 8);
  circle(ctx, '#2b2b3d', 0, -27, 5);
  circle(ctx, '#7fd8ff', 1.5, -28.5, 1.8);
  [-36, 36].forEach((x) => {
    fillRound(ctx, '#8f9db3', x - 2, -36, 4, 9, 1);
    fillRound(ctx, 'rgba(255,255,255,0.75)', x - blade, -38, blade * 2, 2.6, 1.3);
  });
}

module.exports = { drawBackground, drawStall, drawDrone };
