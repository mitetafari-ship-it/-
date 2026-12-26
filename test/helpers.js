const { Game } = require('../minigame/src/game.js');

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function createGame(options) {
  const saved = {};
  const calls = [];
  const platform = Object.assign(
    {
      load: (key) => saved[key],
      save: (key, value) => { saved[key] = value; },
      vibrate: () => {},
      startRecording: () => calls.push('record'),
      stopRecording: () => calls.push('stop'),
      share: () => calls.push('share'),
      showRewardedAd: (done) => done(true)
    },
    options && options.platform
  );
  const sound = { play() {}, toggle() {}, muted: false };
  const game = new Game({
    platform, sound, viewHeight: 812, rng: seeded((options && options.seed) || 1)
  });
  return { game, saved, calls };
}

function run(game, seconds, fps = 60) {
  for (let t = 0; t < seconds; t += 1 / fps) game.update(1 / fps);
}

// 跳过摆动，直接在相对塔顶 offset 处落下。
function dropAt(game, offset) {
  const items = game.tower.items;
  const top = items.length ? items[items.length - 1].x : 0;
  game.tap();
  while (game.current && game.current.mode === 'fall') {
    game.current.x = top + offset + game.swayAt(game.tower.height);
    const before = game.current;
    game.update(1 / 60);
    if (game.current !== before) break;
  }
}

module.exports = { createGame, run, dropAt, seeded };
