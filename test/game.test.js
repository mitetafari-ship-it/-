const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, run, dropAt } = require('./helpers.js');
const { handleTap, buttons } = require('../minigame/src/ui.js');

function loseWithLayers(game, layers) {
  game.tap();
  for (let i = 0; i < layers; i++) dropAt(game, 0);
  dropAt(game, 300);
  run(game, 2);
}

test('完美连击加分，倒塌后结算并保存最高纪录', () => {
  const { game, saved, calls } = createGame();
  loseWithLayers(game, 4);
  assert.equal(game.state, 'over');
  assert.equal(game.layers, 4);
  assert.equal(game.score, 20 + 30 + 40 + 50);
  assert.equal(saved.best, 4);
  assert.deepEqual(calls, ['record', 'stop']);
});

test('重心失衡的倒塌也会进入结算，不计入倒下的那层', () => {
  const { game } = createGame();
  game.tap();
  dropAt(game, 0);
  dropAt(game, 75);
  assert.equal(game.state, 'collapsing');
  run(game, 4);
  assert.equal(game.state, 'over');
  assert.equal(game.layers, 1);
});

test('下落途中再点不会重复投放', () => {
  const { game } = createGame();
  game.tap();
  game.tap();
  const falling = game.current;
  run(game, 0.05);
  game.tap();
  assert.equal(game.current, falling);
  assert.ok(falling.vy > 320);
});

test('复活恢复到倒塌前的层数，且每局只有一次', () => {
  const { game } = createGame();
  loseWithLayers(game, 3);
  game.requestRevive();
  assert.equal(game.state, 'playing');
  assert.equal(game.tower.layers, 3);
  dropAt(game, 0);
  assert.equal(game.layers, 4);
  dropAt(game, 300);
  run(game, 2);
  game.requestRevive();
  assert.equal(game.state, 'over');
  assert.ok(!buttons(game, 0).some((b) => b.id === 'revive'));
});

test('广告没看完不复活，等待期间重复点击只拉起一次', () => {
  const pending = [];
  const { game } = createGame({ platform: { showRewardedAd: (done) => pending.push(done) } });
  loseWithLayers(game, 1);
  game.requestRevive();
  game.requestRevive();
  assert.equal(pending.length, 1);
  pending[0](false);
  assert.equal(game.state, 'over');
  assert.ok(game.toast);
  game.requestRevive();
  pending[1](true);
  assert.equal(game.state, 'playing');
});

test('结算面板刚出现时忽略误触', () => {
  const { game } = createGame();
  loseWithLayers(game, 1);
  game.stateTime = 0;
  const b = buttons(game, 0).find((item) => item.id === 'restart');
  handleTap(game, 0, b.x + 5, b.y + 5);
  assert.equal(game.state, 'over');
  game.stateTime = 1;
  handleTap(game, 0, b.x + 5, b.y + 5);
  assert.equal(game.state, 'playing');
  assert.equal(game.layers, 0);
});

test('30 帧和 120 帧设备上的落点一致', () => {
  const landing = (fps) => {
    const { game } = createGame({ seed: 5 });
    game.tap();
    run(game, 0.8, fps);
    game.tap();
    run(game, 1, fps);
    return game.tower.items[0].x;
  };
  assert.ok(Math.abs(landing(30) - landing(120)) < 9);
});
