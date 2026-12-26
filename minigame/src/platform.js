const config = require('./config.js');

const STORAGE_PREFIX = 'night-market-stack:';
// 平台要求录屏至少 3 秒才能分享。
const MIN_VIDEO_MS = 3500;

function createDouyin(tt) {
  const canvas = tt.createCanvas();
  const recorder = tt.getGameRecorderManager ? tt.getGameRecorderManager() : null;
  let onVideo = null;
  let recordStartedAt = 0;
  let ad = null;
  let onAdDone = null;

  function finishAd(completed, message) {
    const done = onAdDone;
    onAdDone = null;
    if (done) done(completed, message);
  }

  if (recorder) {
    recorder.onStart(() => {
      recordStartedAt = Date.now();
    });
    recorder.onStop((res) => {
      const longEnough = Date.now() - recordStartedAt >= MIN_VIDEO_MS;
      if (onVideo && res && res.videoPath && longEnough) onVideo(res.videoPath);
      onVideo = null;
    });
    if (recorder.onError) {
      recorder.onError(() => {
        onVideo = null;
      });
    }
  }

  return {
    canvas,
    metrics() {
      const info = tt.getSystemInfoSync();
      return {
        width: info.windowWidth,
        height: info.windowHeight,
        pixelRatio: info.pixelRatio || 2,
        safeTop: (info.safeArea && info.safeArea.top) || info.statusBarHeight || 0
      };
    },
    onTap(handler) {
      tt.onTouchStart((event) => {
        const touch = event.changedTouches[0] || event.touches[0];
        if (touch) handler(touch.clientX, touch.clientY);
      });
    },
    onResize(handler) {
      if (tt.onWindowResize) tt.onWindowResize(handler);
    },
    createAudioContext() {
      return tt.getAudioContext ? tt.getAudioContext() : null;
    },
    load(key) {
      return tt.getStorageSync(STORAGE_PREFIX + key);
    },
    save(key, value) {
      tt.setStorage({ key: STORAGE_PREFIX + key, data: value });
    },
    vibrate(strength) {
      if (strength === 'heavy') tt.vibrateLong({});
      else tt.vibrateShort({});
    },
    startRecording(callback) {
      if (!recorder) return;
      onVideo = callback;
      recorder.start({ duration: 300 });
    },
    stopRecording() {
      if (recorder) recorder.stop();
    },
    share({ title, videoPath }, notify) {
      const options = { title, desc: title };
      if (videoPath) {
        options.channel = 'video';
        options.extra = { videoPath, videoTopics: config.videoTopics };
      }
      options.success = () => notify('分享成功');
      options.fail = (error) => console.warn('share failed', error);
      tt.shareAppMessage(options);
    },
    showRewardedAd(done) {
      if (!config.rewardedAdUnitId) {
        done(true);
        return;
      }
      onAdDone = done;
      if (!ad) {
        ad = tt.createRewardedVideoAd({ adUnitId: config.rewardedAdUnitId });
        ad.onClose((res) => finishAd(Boolean(res && (res.isEnded || res.count > 0))));
        ad.onError((error) => console.warn('rewarded ad error', error));
      }
      ad.show()
        .catch(() => ad.load().then(() => ad.show()))
        .catch(() => finishAd(false, '暂时没有可看的视频'));
    }
  };
}

function createBrowser() {
  const canvas = document.getElementById('game');
  return {
    canvas,
    metrics() {
      const rect = canvas.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        pixelRatio: window.devicePixelRatio || 1,
        safeTop: 0
      };
    },
    onTap(handler) {
      canvas.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        const rect = canvas.getBoundingClientRect();
        handler(event.clientX - rect.left, event.clientY - rect.top);
      });
    },
    onResize(handler) {
      window.addEventListener('resize', handler);
    },
    createAudioContext() {
      return window.AudioContext ? new window.AudioContext() : null;
    },
    load(key) {
      return localStorage.getItem(STORAGE_PREFIX + key);
    },
    save(key, value) {
      localStorage.setItem(STORAGE_PREFIX + key, String(value));
    },
    vibrate(strength) {
      if (navigator.vibrate) navigator.vibrate(strength === 'heavy' ? 200 : 15);
    },
    startRecording() {},
    stopRecording() {},
    share({ title }, notify) {
      const text = `${title} ${location.href}`;
      if (!navigator.clipboard) {
        notify('当前浏览器不支持复制');
        return;
      }
      navigator.clipboard.writeText(text).then(
        () => notify('分享文案已复制'),
        () => notify('复制失败，请重试')
      );
    },
    showRewardedAd(done) {
      done(true);
    }
  };
}

function createPlatform() {
  return typeof tt !== 'undefined' ? createDouyin(tt) : createBrowser();
}

module.exports = { createPlatform, createDouyin };
