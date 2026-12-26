// top / bottom 是上下接触面的宽度，决定支撑范围；weight 影响整塔重心。
const ITEMS = [
  { id: 'steamer', name: '小笼包', w: 120, h: 44, top: 120, bottom: 120, weight: 3 },
  { id: 'pancake', name: '煎饼果子', w: 116, h: 32, top: 108, bottom: 108, weight: 2 },
  { id: 'skewers', name: '烤串', w: 130, h: 28, top: 118, bottom: 104, weight: 2 },
  { id: 'tofu', name: '臭豆腐', w: 106, h: 42, top: 104, bottom: 82, weight: 2 },
  { id: 'takoyaki', name: '小丸子', w: 118, h: 42, top: 104, bottom: 92, weight: 2 },
  { id: 'burger', name: '肉夹馍', w: 98, h: 50, top: 82, bottom: 88, weight: 2.5 },
  { id: 'milktea', name: '奶茶', w: 68, h: 80, top: 66, bottom: 48, weight: 2 }
];

const EASY = ITEMS.filter((item) => item.id !== 'milktea' && item.id !== 'burger');

function pickItem(rng, layers, previousId) {
  const pool = (layers < 3 ? EASY : ITEMS).filter((item) => item.id !== previousId);
  return pool[Math.floor(rng() * pool.length)];
}

module.exports = { ITEMS, pickItem };
