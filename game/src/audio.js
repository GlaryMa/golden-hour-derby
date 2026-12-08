// GOLDEN HOUR DERBY — synthesised sound effects, no audio files.
// Everything is built from oscillators and filtered noise at run time.
// The context is created on the first real user gesture, so loading the
// page (or a headless screenshot run) stays silent.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._noise = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      } catch { /* audio unavailable: stay silent */ }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq0, freq1, dur, type, gain) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  _noiseBurst(dur, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    if (!this._noise) {
      const len = this.ctx.sampleRate * 1.5;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this._noise = buf;
    }
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  click() { this._tone(700, 500, 0.06, 'triangle', 0.12); }

  // A kicked ball: low thump plus a touch of boot noise.
  kick() {
    this._tone(170, 55, 0.1, 'sine', 0.35);
    this._noiseBurst(0.05, 0.12, 900);
  }

  bounce() { this._tone(240, 190, 0.04, 'square', 0.05); }

  // Two whistle blasts over a short crowd swell.
  goal() {
    if (!this.ctx || this.muted) return;
    this._noiseBurst(1.4, 0.16, 1200);
    this._tone(2350, 2350, 0.28, 'square', 0.1);
    setTimeout(() => this._tone(2350, 2350, 0.45, 'square', 0.1), 320);
  }

  // Three blasts for full time.
  fulltime() {
    if (!this.ctx || this.muted) return;
    [0, 350, 700].forEach((delay, i) => {
      setTimeout(() => this._tone(2350, 2350, i === 2 ? 0.7 : 0.3, 'square', 0.1), delay);
    });
  }
}
