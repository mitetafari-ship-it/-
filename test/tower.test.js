const test = require('node:test');
const assert = require('node:assert/strict');
const { Tower } = require('../minigame/src/tower.js');
const { ITEMS } = require('../minigame/src/items.js');
const { seeded } = require('./helpers.js');

const steamer = ITEMS.find((item) => item.id === 'steamer');

test('偏差在容差内会吸附到正中', () => {
  const tower = new Tower();
  tower.place(steamer, 0);
  assert.equal(tower.place(steamer, 6).result, 'perfect');
  assert.equal(tower.items[1].x, 0);
  assert.equal(tower.height, steamer.h * 2);
});

test('完全没碰到会落空且塔不变', () => {
  const tower = new Tower();
  tower.place(steamer, 0);
  assert.deepEqual(tower.place(steamer, -130), { result: 'miss', dir: -1 });
  assert.equal(tower.layers, 1);
});

test('重心超出支撑面会从该处倒塌', () => {
  const tower = new Tower();
  tower.place(steamer, 0);
  const outcome = tower.place(steamer, 70);
  assert.equal(outcome.result, 'collapse');
  assert.equal(outcome.joint, 1);
  assert.equal(outcome.dir, 1);
  assert.equal(outcome.pivotX, 60);
});

test('每层都压得住，累积偏移仍会让下方倒塌', () => {
  const tower = new Tower();
  tower.place(steamer, 0);
  assert.equal(tower.place(steamer, 35).result, 'good');
  assert.equal(tower.place(steamer, 70).result, 'good');
  const outcome = tower.place(steamer, 105);
  assert.equal(outcome.result, 'collapse');
  assert.equal(outcome.joint, 1);
});

test('回正不会让稳定的塔变得更不稳', () => {
  const rng = seeded(7);
  for (let round = 0; round < 300; round++) {
    const tower = new Tower();
    let x = 0;
    for (let i = 0; i < 12; i++) {
      const before = tower.snapshot();
      x += (rng() - 0.5) * 60;
      const { result } = tower.place(ITEMS[Math.floor(rng() * ITEMS.length)], x);
      if (result === 'miss' || result === 'collapse') {
        tower.items = before;
        break;
      }
    }
    if (!tower.layers) continue;
    for (const scale of [0.5, 0.3]) {
      tower.straighten(scale);
      assert.ok(tower.stability().margin > 0);
    }
  }
});
