// Synthétiseur audio léger (Web Audio API) — aucun fichier externe requis
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration = 0.08, type = 'sine', volume = 0.12, slideTo = null) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  move() {
    this.playTone(280, 0.04, 'triangle', 0.06, 320);
  }

  rotate() {
    this.playTone(390, 0.06, 'sine', 0.08, 520);
  }

  permute() {
    this.playTone(520, 0.05, 'triangle', 0.09, 680);
  }

  drop() {
    this.playTone(150, 0.11, 'sine', 0.16, 65);
  }

  lock() {
    this.playTone(200, 0.06, 'triangle', 0.1, 130);
  }

  wordClear(combo = 1, isSquare = false) {
    // Gamme pentatonique ascendante selon le combo
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const baseIdx = Math.min(combo - 1, scale.length - 3);
    const notes = isSquare
      ? [scale[baseIdx], scale[baseIdx + 1], scale[baseIdx + 2], scale[baseIdx + 2] * 1.25]
      : [scale[baseIdx], scale[baseIdx + 1], scale[baseIdx + 2]];

    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 0.18, isSquare ? 'triangle' : 'sine', 0.14);
      }, i * 55);
    });
  }

  fever() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.25, 'triangle', 0.15), i * 70);
    });
  }

  recordWord() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.24, 'triangle', 0.16), i * 55);
    });
  }

  bomb() {
    this.playTone(130, 0.32, 'sawtooth', 0.2, 35);
    setTimeout(() => this.playTone(85, 0.28, 'triangle', 0.18, 28), 40);
  }

  lightning() {
    this.playTone(1200, 0.14, 'sawtooth', 0.12, 320);
    setTimeout(() => this.playTone(1500, 0.16, 'square', 0.08, 440), 50);
  }

  warn() {
    this.playTone(220, 0.09, 'square', 0.08, 180);
  }

  selectLetter(step = 0) {
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0, 987.77];
    const freq = scale[Math.min(step, scale.length - 1)];
    this.playTone(freq, 0.06, 'sine', 0.1, freq * 1.04);
  }

  backtrack() {
    this.playTone(340, 0.05, 'triangle', 0.07, 260);
  }

  iceBreak() {
    this.playTone(1450, 0.09, 'triangle', 0.12, 2200);
    setTimeout(() => this.playTone(1850, 0.08, 'sine', 0.1, 1100), 35);
  }

  stoneBreak() {
    this.playTone(140, 0.14, 'sawtooth', 0.13, 55);
    setTimeout(() => this.playTone(95, 0.12, 'triangle', 0.11, 45), 35);
  }

  shuffle() {
    [330, 440, 554, 659].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.07, 'triangle', 0.08), i * 35);
    });
  }

  invalid() {
    this.playTone(190, 0.12, 'sawtooth', 0.08, 140);
  }

  levelWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.24, 'triangle', 0.15), i * 90);
    });
  }

  gameOver() {
    [340, 290, 240, 170].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.22, 'sawtooth', 0.09), i * 110);
    });
  }
}

export const sound = new SoundEngine();
