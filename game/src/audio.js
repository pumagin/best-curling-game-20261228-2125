// audio.js — every sound is synthesized with WebAudio: granite rumble on the
// pebble, the click of a hit, brush strokes and the scoring chime. No files.

export class RinkAudio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.slideNodes = null;
    this.sweepNodes = null;
  }

  ensureContext() {
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      this.context = new AudioCtor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume();
    return this.context;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  noiseBuffer(seconds) {
    const ctx = this.context;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28; // brown-ish rumble
      data[i] = last * 2.4;
    }
    return buffer;
  }

  startSlide() {
    const ctx = this.ensureContext();
    if (!ctx || this.slideNodes) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer(2);
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    this.slideNodes = { source, filter, gain };
  }

  updateSlide(speed, sweeping) {
    if (!this.slideNodes) return;
    const t = this.context.currentTime;
    const level = Math.min(0.32, speed / 1400) * (sweeping ? 1.35 : 1);
    this.slideNodes.gain.gain.setTargetAtTime(level, t, 0.08);
    this.slideNodes.filter.frequency.setTargetAtTime(300 + speed * 1.6, t, 0.1);
  }

  stopSlide() {
    if (!this.slideNodes) return;
    const { source, gain } = this.slideNodes;
    gain.gain.setTargetAtTime(0, this.context.currentTime, 0.06);
    setTimeout(() => { try { source.stop(); } catch { /* already stopped */ } }, 240);
    this.slideNodes = null;
  }

  // The granite click: a short bright knock, louder for a harder hit.
  playStoneClick(strength) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1900 + Math.random() * 500, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.07);
    const gain = ctx.createGain();
    const level = Math.min(0.5, 0.08 + strength / 420);
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  // One brush stroke: a soft swish of bristles on pebble.
  playBrushStroke() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer(0.16);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, t);
    filter.frequency.exponentialRampToValueAtTime(1200, t + 0.14);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t);
  }

  playRelease() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  // A small two-note chime when points go on the board.
  playScoreChime(points) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < Math.min(4, Math.max(1, points)); i++) {
      const t = ctx.currentTime + i * 0.13;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = notes[i];
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.55);
    }
  }

  playButton() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 880;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.09);
  }
}
