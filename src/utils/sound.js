class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  tone(freq, duration = 0.1, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.init();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // ignore
    }
  }

  playPourTick(levelPercent) { this.tone(240 + levelPercent * 3.5, 0.06, 'sine', 0.05); }
  playPump() { this.tone(420, 0.05, 'triangle', 0.08, 0); this.tone(280, 0.06, 'sine', 0.06, 0.04); }
  playIce() { this.tone(1100, 0.06, 'triangle', 0.08, 0); this.tone(1450, 0.05, 'triangle', 0.06, 0.05); }
  playTopping() { this.tone(360, 0.07, 'sine', 0.08, 0); this.tone(520, 0.08, 'sine', 0.07, 0.05); }
  playSeal() { this.tone(220, 0.08, 'square', 0.06, 0); this.tone(620, 0.12, 'sine', 0.06, 0.07); }
  playTorch() { this.tone(160, 0.2, 'sawtooth', 0.05, 0); this.tone(210, 0.18, 'triangle', 0.05, 0.08); }
  playTingTing() { this.tone(1046.5, 0.14, 'sine', 0.1, 0); this.tone(1318.5, 0.24, 'sine', 0.11, 0.11); }
  playFail() { this.tone(240, 0.16, 'sawtooth', 0.09, 0); this.tone(160, 0.28, 'sawtooth', 0.09, 0.14); }
  playSiren() { this.tone(680, 0.18, 'square', 0.06, 0); this.tone(920, 0.18, 'square', 0.06, 0.18); this.tone(680, 0.18, 'square', 0.06, 0.36); }
  playCard() { this.tone(520, 0.04, 'triangle', 0.07, 0); this.tone(760, 0.05, 'triangle', 0.05, 0.03); }
  playWin() {
    this.tone(523.25, 0.1, 'triangle', 0.1, 0);
    this.tone(659.25, 0.1, 'triangle', 0.1, 0.1);
    this.tone(783.99, 0.12, 'triangle', 0.1, 0.2);
    this.tone(1046.5, 0.28, 'triangle', 0.12, 0.32);
  }
}

export const sound = new SoundManager();
