const config = require('./src/config.js');
const { createPlatform } = require('./src/platform.js');
const { Sound } = require('./src/sound.js');
const { Game } = require('./src/game.js');
const { render } = require('./src/render.js');
const { handleTap } = require('./src/ui.js');

const platform = createPlatform();
const ctx = platform.canvas.getContext('2d');
const sound = new Sound(platform);

let scale = 1;
let pixelRatio = 1;
let safeTop = 0;

function measure() {
  const m = platform.metrics();
  scale = m.width / config.viewWidth;
  pixelRatio = Math.min(m.pixelRatio, 3);
  safeTop = m.safeTop / scale;
  platform.canvas.width = Math.round(m.width * pixelRatio);
  platform.canvas.height = Math.round(m.height * pixelRatio);
  return m.height / scale;
}

const game = new Game({ platform, sound, viewHeight: measure() });

platform.onResize(() => {
  game.viewHeight = measure();
});

platform.onTap((x, y) => {
  sound.unlock();
  handleTap(game, safeTop, x / scale, y / scale);
});

let last = 0;
function frame(now) {
  // 切后台或看广告回来时限制步长，避免物理跳变。
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 0;
  last = now;
  game.update(dt);
  ctx.setTransform(scale * pixelRatio, 0, 0, scale * pixelRatio, 0, 0);
  render(ctx, game, safeTop);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

module.exports = game;
