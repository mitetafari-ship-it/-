const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../minigame/src/config.js');
const { createDouyin } = require('../minigame/src/platform.js');

function fakeTT() {
  const handlers = {};
  const calls = { share: [], show: 0 };
  return {
    handlers,
    calls,
    createCanvas: () => ({}),
    getGameRecorderManager: () => ({
      onStart: (fn) => { handlers.recordStart = fn; },
      onStop: (fn) => { handlers.recordStop = fn; },
      onError: () => {},
      start: () => handlers.recordStart(),
      stop: () => handlers.recordStop({ videoPath: 'ttfile://temp/a.mp4' })
    }),
    shareAppMessage: (options) => calls.share.push(options),
    createRewardedVideoAd: () => ({
      onClose: (fn) => { handlers.adClose = fn; },
      onError: () => {},
      load: () => Promise.reject(new Error('no fill')),
      show: () => {
        calls.show++;
        return handlers.adFails ? Promise.reject(new Error('no fill')) : Promise.resolve();
      }
    })
  };
}

test('录屏够长才返回视频，并以 video 渠道分享', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const tt = fakeTT();
  const platform = createDouyin(tt);
  const videos = [];
  platform.startRecording((path) => videos.push(path));
  t.mock.timers.tick(1000);
  platform.stopRecording();
  assert.deepEqual(videos, []);

  platform.startRecording((path) => videos.push(path));
  t.mock.timers.tick(5000);
  platform.stopRecording();
  assert.deepEqual(videos, ['ttfile://temp/a.mp4']);

  platform.share({ title: 't', videoPath: videos[0] }, () => {});
  assert.equal(tt.calls.share[0].channel, 'video');
  assert.equal(tt.calls.share[0].extra.videoPath, videos[0]);
  platform.share({ title: 't', videoPath: null }, () => {});
  assert.equal(tt.calls.share[1].channel, undefined);
});

test('激励视频：看完、中途关闭、无填充', async (t) => {
  config.rewardedAdUnitId = 'unit';
  t.after(() => { config.rewardedAdUnitId = ''; });
  const tt = fakeTT();
  const platform = createDouyin(tt);
  const results = [];
  const done = (completed) => results.push(completed);

  platform.showRewardedAd(done);
  tt.handlers.adClose({ isEnded: true, count: 1 });
  platform.showRewardedAd(done);
  tt.handlers.adClose({ isEnded: false, count: 0 });
  assert.deepEqual(results, [true, false]);

  tt.handlers.adFails = true;
  await new Promise((resolve) => platform.showRewardedAd((completed) => { done(completed); resolve(); }));
  assert.deepEqual(results, [true, false, false]);
});

test('在模拟的抖音环境里能启动、投放、结算和绘制', (t) => {
  const context = new Proxy({}, {
    get: (target, key) => {
      if (key in target) return target[key];
      if (key === 'createLinearGradient') return () => ({ addColorStop() {} });
      return () => {};
    }
  });
  let touch;
  let frame;
  const storage = {};
  global.tt = Object.assign(fakeTT(), {
    createCanvas: () => ({ getContext: () => context }),
    getSystemInfoSync: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 3, safeArea: { top: 47 } }),
    onTouchStart: (fn) => { touch = fn; },
    getStorageSync: (key) => storage[key] || '',
    setStorage: ({ key, data }) => { storage[key] = data; },
    vibrateShort() {},
    vibrateLong() {}
  });
  global.requestAnimationFrame = (fn) => { frame = fn; };
  t.after(() => {
    delete global.tt;
    delete global.requestAnimationFrame;
  });

  const game = require('../minigame/game.js');
  const tap = () => touch({ touches: [], changedTouches: [{ clientX: 195, clientY: 600 }] });
  let now = 1;
  const advance = (seconds) => {
    for (let i = 0; i < seconds * 60; i++) frame((now += 1000 / 60));
  };

  advance(0.2);
  assert.equal(game.state, 'home');
  tap();
  assert.equal(game.state, 'playing');
  for (let i = 0; i < 200 && game.state === 'playing'; i++) {
    tap();
    advance(0.7);
  }
  advance(4);
  assert.equal(game.state, 'over');
  assert.equal(Number(storage['night-market-stack:best']) || 0, game.layers);
});
