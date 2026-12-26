module.exports = {
  title: '夜市叠叠乐',
  // 在抖音后台「流量主 > 广告管理」创建激励视频广告位后填入；留空时复活免费。
  rewardedAdUnitId: '',
  videoTopics: ['夜市叠叠乐', '你能叠几层'],

  // 逻辑坐标宽度固定，高度按屏幕比例换算。
  viewWidth: 375,
  groundMargin: 150,
  tableWidth: 210,

  swingAmplitude: 115,
  swingSpeed: 1.8,
  swingSpeedPerLayer: 0.045,
  swingSpeedMax: 3.4,

  dropSpeed: 320,
  gravity: 2200,

  perfectTolerance: 7,
  straightenEvery: 3,
  dangerMargin: 0.25,

  swayStartLayer: 6,
  swayPerLayer: 1.1,
  swayMax: 24
};
