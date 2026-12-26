const config = require('./config.js');

class Tower {
  constructor() {
    this.items = [];
  }

  get layers() {
    return this.items.length;
  }

  get height() {
    const top = this.items[this.items.length - 1];
    return top ? top.y + top.type.h : 0;
  }

  supportBelow(index) {
    if (index === 0) return { x: 0, width: config.tableWidth };
    const under = this.items[index - 1];
    return { x: under.x, width: under.type.top };
  }

  contact(index) {
    const under = this.supportBelow(index);
    const item = this.items[index];
    return {
      left: Math.max(under.x - under.width / 2, item.x - item.type.bottom / 2),
      right: Math.min(under.x + under.width / 2, item.x + item.type.bottom / 2)
    };
  }

  // 逐个接触面检查：上方所有物品的合重心必须落在接触面内。
  // margin 为 1 表示重心居中，0 表示临界，负数表示会倒。
  stability() {
    let weight = 0;
    let moment = 0;
    let worst = { margin: 1, joint: -1, dir: 0, pivotX: 0 };
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      weight += item.type.weight;
      moment += item.type.weight * item.x;
      const com = moment / weight;
      const { left, right } = this.contact(i);
      const margin = Math.min(com - left, right - com) / ((right - left) / 2);
      if (margin < worst.margin) {
        const dir = com > (left + right) / 2 ? 1 : -1;
        worst = { margin, joint: i, dir, pivotX: dir > 0 ? right : left };
      }
    }
    return worst;
  }

  // 返回 'miss' 时塔不变；返回 'collapse' 时新物品已入塔，由调用方拆分倒塌部分。
  place(type, x) {
    const under = this.supportBelow(this.items.length);
    const offset = x - under.x;
    if (Math.abs(offset) >= (under.width + type.bottom) / 2) {
      return { result: 'miss', dir: offset > 0 ? 1 : -1 };
    }
    const perfect = Math.abs(offset) <= config.perfectTolerance;
    this.items.push({ type, x: perfect ? under.x : x, y: this.height, slide: 0 });
    const stability = this.stability();
    if (stability.margin <= 0) {
      return Object.assign({ result: 'collapse' }, stability);
    }
    return { result: perfect ? 'perfect' : 'good', margin: stability.margin };
  }

  // 所有偏移按同一比例缩小，因此原本稳定的塔回正后仍然稳定。
  straighten(scale) {
    if (!this.items.length) return;
    const originX = this.items[0].x;
    this.items.forEach((item) => {
      const x = originX + (item.x - originX) * scale;
      item.slide += item.x - x;
      item.x = x;
    });
  }

  snapshot() {
    return this.items.map((item) => Object.assign({}, item));
  }
}

module.exports = { Tower };
