// Procedural cockpit audio: twin-prop hum, scoop spray, drop splash, alarm.
export class CockpitAudio {
  constructor() { this.ctx = null; this.muted = false; }
  wake() {
    if (this.ctx || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
      this.engine = this.ctx.createOscillator(); this.engine.type = "sawtooth";
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0.0;
      const filter = this.ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 520;
      this.engine.connect(filter); filter.connect(this.engineGain); this.engineGain.connect(this.master);
      this.engine.start();
    } catch { this.ctx = null; }
  }
  setEngine(speedKt, playing) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(58 + speedKt * 0.55, t, 0.08);
    this.engineGain.gain.setTargetAtTime(playing && !this.muted ? 0.055 : 0.0, t, 0.12);
  }
  burst(seconds, freq, gain) {
    if (!this.ctx || this.muted) return;
    const n = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(this.master); src.start();
  }
  splash() { this.burst(0.55, 900, 0.5); }
  spray() { this.burst(0.18, 2400, 0.16); }
  chime() {
    if (!this.ctx || this.muted) return;
    [660, 880, 1320].forEach((f, i) => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      const t = this.ctx.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.36);
    });
  }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.16; return this.muted; }
}
