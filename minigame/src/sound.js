const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

// 用振荡器合成音效，不占包体；拿不到音频上下文时静默运行。
class Sound {
  constructor(platform) {
    this.platform = platform;
    this.muted = platform.load('muted') === '1';
    this.context = undefined;
  }

  // 浏览器只允许在用户手势里启动音频，所以在首次点击时调用。
  unlock() {
    if (this.context === undefined) this.context = this.platform.createAudioContext();
    if (this.context && this.context.state === 'suspended') this.context.resume();
  }

  toggle() {
    this.muted = !this.muted;
    this.platform.save('muted', this.muted ? '1' : '0');
  }

  tone(type, from, to, seconds, volume, delay) {
    const ctx = this.context;
    const start = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds);
  }

  play(name, level) {
    if (this.muted || !this.context) return;
    if (name === 'drop') {
      this.tone('sine', 620, 300, 0.16, 0.08);
    } else if (name === 'land') {
      this.tone('sine', 190, 80, 0.16, 0.35);
    } else if (name === 'perfect') {
      const note = SCALE[Math.min(level, SCALE.length) - 1];
      this.tone('triangle', note, note, 0.25, 0.22);
      this.tone('triangle', note * 1.5, note * 1.5, 0.35, 0.16, 0.07);
    } else if (name === 'collapse') {
      this.tone('sawtooth', 320, 50, 0.7, 0.16);
      [0.35, 0.5, 0.62].forEach((delay) => this.tone('square', 130, 45, 0.12, 0.1, delay));
    }
  }
}

module.exports = { Sound };
