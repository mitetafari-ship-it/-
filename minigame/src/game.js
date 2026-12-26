const config = require('./config.js');
const { Tower } = require('./tower.js');
const { pickItem } = require('./items.js');

const RANKS = [
  [40, '夜市传说'],
  [25, '叠叠大师'],
  [15, '摆摊老手'],
  [8, '夜市熟客'],
  [0, '摆摊新手']
];

const MILESTONES = {
  10: '超过路灯啦！',
  20: '超过居民楼啦！',
  30: '钻进云里啦！',
  50: '伸手摸到月亮！'
};

const TIP_RELEASE_ANGLE = 0.45;
const COLLAPSE_SECONDS = 1.4;
const GROUND_Y = -78;

const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

class Game {
  constructor({ platform, sound, viewHeight, rng }) {
    this.platform = platform;
    this.sound = sound;
    this.rng = rng || Math.random;
    this.viewHeight = viewHeight;
    this.best = Number(platform.load('best')) || 0;
    this.time = 0;
    this.toast = null;
    this.reset();
    this.state = 'home';
  }

  reset() {
    this.tower = new Tower();
    this.layers = 0;
    this.score = 0;
    this.combo = 0;
    this.margin = 1;
    this.newBest = false;
    this.revived = false;
    this.reviving = false;
    this.camX = 0;
    this.camY = 0;
    this.swayK = 0;
    this.shake = 0;
    this.current = null;
    this.previousId = null;
    this.safeItems = [];
    this.tipping = null;
    this.pieces = [];
    this.particles = [];
    this.popups = [];
    this.stateTime = 0;
    this.videoPath = null;
  }

  setState(state) {
    this.state = state;
    this.stateTime = 0;
  }

  start() {
    this.reset();
    this.setState('playing');
    this.spawn();
    this.record();
  }

  record() {
    this.videoPath = null;
    this.platform.startRecording((path) => {
      this.videoPath = path;
    });
  }

  spawn() {
    const type = pickItem(this.rng, this.layers, this.previousId);
    this.previousId = type.id;
    this.current = {
      type,
      mode: 'swing',
      phase: this.rng() < 0.5 ? -Math.PI / 2 : Math.PI / 2,
      x: 0,
      y: 0,
      vy: 0
    };
    this.updateSwing(0);
  }

  get swingSpeed() {
    return Math.min(
      config.swingSpeedMax,
      config.swingSpeed + this.layers * config.swingSpeedPerLayer
    );
  }

  get dropGap() {
    return Math.min(210, this.viewHeight * 0.26);
  }

  get inDanger() {
    return this.state === 'playing' && this.margin < config.dangerMargin;
  }

  get rank() {
    return RANKS.find(([min]) => this.layers >= min)[1];
  }

  swayAt(y) {
    return this.swayK * y * Math.sin(this.time * 1.3);
  }

  updateSwing(dt) {
    const c = this.current;
    c.phase += this.swingSpeed * dt;
    c.x = this.camX + Math.sin(c.phase) * config.swingAmplitude;
    c.y = this.tower.height + this.dropGap;
  }

  tap() {
    if (this.state === 'home') {
      this.start();
    } else if (this.state === 'playing' && this.current && this.current.mode === 'swing') {
      this.current.mode = 'fall';
      this.current.vy = config.dropSpeed;
      this.sound.play('drop');
    }
  }

  update(dt) {
    this.time += dt;
    this.stateTime += dt;
    this.updateEffects(dt);
    this.updateCamera(dt);

    if (this.state === 'playing') {
      this.updateSway(dt);
      if (this.current.mode === 'swing') this.updateSwing(dt);
      else this.updateFall(dt);
    } else if (this.state === 'collapsing') {
      if (this.tipping) this.updateTipping(dt);
      if (this.stateTime > COLLAPSE_SECONDS && !this.tipping) this.finish();
    }
  }

  updateCamera(dt) {
    const items = this.tower.items;
    const top = items[items.length - 1];
    const targetY = Math.max(0, this.tower.height - this.viewHeight * 0.28);
    const targetX = top ? top.x * 0.5 : 0;
    const k = ease(5, dt);
    this.camY += (targetY - this.camY) * k;
    this.camX += (targetX - this.camX) * k;
  }

  updateSway(dt) {
    const over = Math.max(0, this.layers - config.swayStartLayer);
    let amplitude = Math.min(config.swayMax, over * config.swayPerLayer);
    if (this.inDanger) amplitude += 4;
    const target = amplitude / Math.max(200, this.tower.height);
    this.swayK += (target - this.swayK) * ease(2, dt);
  }

  updateFall(dt) {
    const c = this.current;
    c.vy += config.gravity * dt;
    c.y -= c.vy * dt;
    if (c.y <= this.tower.height) this.land();
  }

  land() {
    const c = this.current;
    const y = this.tower.height;
    c.y = y;
    this.safeItems = this.tower.snapshot();
    const outcome = this.tower.place(c.type, c.x - this.swayAt(y));
    this.current = null;

    if (outcome.result === 'miss') {
      this.pieces.push({
        type: c.type,
        x: c.x,
        y: y + c.type.h / 2,
        vx: outcome.dir * 70,
        vy: -c.vy,
        angle: 0,
        spin: outcome.dir * 2.5
      });
      this.beginCollapse();
    } else if (outcome.result === 'collapse') {
      this.startTipping(outcome);
      this.beginCollapse();
    } else {
      this.succeed(outcome, c.x, y);
      this.spawn();
    }
  }

  succeed(outcome, x, y) {
    this.layers = this.tower.layers;
    this.margin = outcome.margin;
    this.combo = outcome.result === 'perfect' ? this.combo + 1 : 0;
    this.score += 10 + this.combo * 10;
    this.puff(x, y, this.combo > 0);

    if (this.combo > 0) {
      this.sound.play('perfect', this.combo);
      this.platform.vibrate('light');
      let text = this.combo > 1 ? `完美 x${this.combo}` : '完美！';
      if (this.combo % config.straightenEvery === 0) {
        this.tower.straighten(0.5);
        this.margin = this.tower.stability().margin;
        text += ' 塔身回正';
      }
      this.popup(text, x, y, '#ffd75e');
    } else {
      this.sound.play('land');
      if (this.inDanger) this.popup('要倒了！', x, y, '#ff7a5c');
    }
    if (MILESTONES[this.layers]) this.showToast(MILESTONES[this.layers]);
  }

  startTipping({ joint, dir, pivotX }) {
    const items = this.tower.items.splice(joint);
    items.forEach((item) => {
      item.x += item.slide + this.swayAt(item.y);
    });
    this.tipping = {
      items,
      pivotX: pivotX + this.swayAt(items[0].y),
      pivotY: items[0].y,
      dir,
      angle: 0,
      speed: 0.5
    };
  }

  beginCollapse() {
    this.combo = 0;
    this.shake = 1;
    this.sound.play('collapse');
    this.platform.vibrate('heavy');
    this.setState('collapsing');
  }

  updateTipping(dt) {
    const t = this.tipping;
    t.speed += 4.5 * dt;
    t.angle += t.speed * dt;
    if (t.angle < TIP_RELEASE_ANGLE) return;

    const cos = Math.cos(t.angle);
    const sin = Math.sin(t.angle) * t.dir;
    t.items.forEach((item) => {
      const dx = item.x - t.pivotX;
      const dy = item.y + item.type.h / 2 - t.pivotY;
      const rx = dx * cos + dy * sin;
      const ry = dy * cos - dx * sin;
      this.pieces.push({
        type: item.type,
        x: t.pivotX + rx,
        y: t.pivotY + ry,
        vx: t.dir * t.speed * ry + (this.rng() - 0.5) * 50,
        vy: -t.dir * t.speed * rx,
        angle: t.dir * t.angle,
        spin: t.dir * t.speed * (0.7 + this.rng() * 0.9)
      });
    });
    this.tipping = null;
    this.stateTime = 0;
  }

  finish() {
    if (this.layers > this.best) {
      this.best = this.layers;
      this.newBest = true;
      this.platform.save('best', this.best);
    }
    this.platform.stopRecording();
    this.setState('over');
  }

  requestRevive() {
    if (this.revived || this.reviving) return;
    this.reviving = true;
    this.platform.showRewardedAd((completed, message) => {
      this.reviving = false;
      if (this.state !== 'over') return;
      if (completed) this.revive();
      else this.showToast(message || '看完视频才能复活哦');
    });
  }

  revive() {
    this.revived = true;
    this.tower.items = this.safeItems.map((item) => Object.assign({}, item));
    this.tower.straighten(0.3);
    this.margin = this.tower.layers ? this.tower.stability().margin : 1;
    this.pieces = [];
    this.setState('playing');
    this.spawn();
    this.record();
  }

  share() {
    const title = this.layers
      ? `我在夜市叠了 ${this.layers} 层，你能叠几层？`
      : '夜市小吃叠叠乐，你能叠几层？';
    this.platform.share({ title, videoPath: this.videoPath }, (message) => this.showToast(message));
  }

  showToast(text) {
    this.toast = { text, life: 1.8 };
  }

  popup(text, x, y, color) {
    this.popups.push({ text, x, y: y + 60, color, life: 1 });
  }

  puff(x, y, sparkle) {
    const count = sparkle ? 18 : 8;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      this.particles.push({
        x: x + side * (30 + this.rng() * 25),
        y,
        vx: side * (40 + this.rng() * 110),
        vy: 30 + this.rng() * (sparkle ? 190 : 60),
        size: sparkle ? 2 + this.rng() * 3 : 4 + this.rng() * 5,
        life: 1,
        sparkle
      });
    }
  }

  updateEffects(dt) {
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.tower.items.forEach((item) => {
      item.slide -= item.slide * ease(8, dt);
    });
    this.particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= (p.sparkle ? 320 : 60) * dt;
      p.life -= dt * 1.7;
    });
    this.particles = this.particles.filter((p) => p.life > 0);
    this.popups.forEach((p) => {
      p.y += 45 * dt;
      p.life -= dt;
    });
    this.popups = this.popups.filter((p) => p.life > 0);
    this.pieces.forEach((p) => {
      p.vy -= 1500 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      const floor = GROUND_Y + p.type.h / 2;
      if (p.y < floor && p.vy < 0) {
        p.y = floor;
        p.vy *= -0.3;
        p.vx *= 0.6;
        p.spin *= 0.4;
      }
    });
    if (this.toast) {
      this.toast.life -= dt;
      if (this.toast.life <= 0) this.toast = null;
    }
  }
}

module.exports = { Game };
