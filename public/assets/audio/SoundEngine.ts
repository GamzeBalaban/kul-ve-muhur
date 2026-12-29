// Tamamı Web Audio ile üretilir; harici dosya yok.
type Loop = 'fire' | 'breath' | null;

export class SoundEngine {
  private ctx?: AudioContext;
  private master?: GainNode;
  private stopLoop?: () => void;
  private wanted: Loop = null;
  enabled = true;

  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 1 : 0;
      this.master.connect(this.ctx.destination);
      this.loop(this.wanted, true);
    }
    void this.ctx.resume();
  }
  setEnabled(on: boolean) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 1 : 0;
  }
  private tone(from: number, to: number, len: number, vol: number) {
    if (!this.ctx || !this.master) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + len);
  }
  statUp() { this.tone(220, 330, 0.16, 0.2); }
  statDown() { this.tone(200, 110, 0.2, 0.22); }
  bassHit() { this.tone(90, 28, 1.6, 0.7); }

  loop(kind: Loop, force = false) {
    if (kind === this.wanted && !force) return;
    this.wanted = kind;
    this.stopLoop?.();
    this.stopLoop = undefined;
    const ctx = this.ctx;
    if (!ctx || !this.master || !kind) return;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      // Yangın: kısık uğultu + seyrek çıtırtı. Nefes: düz gürültü, ritmi LFO verir.
      data[i] = kind === 'fire' ? (Math.random() * 2 - 1) * (Math.random() < 0.0006 ? 1 : 0.12) : Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buffer;
    src.loop = true;
    filter.type = kind === 'fire' ? 'lowpass' : 'bandpass';
    filter.frequency.value = kind === 'fire' ? 2400 : 900;
    g.gain.value = kind === 'fire' ? 0.35 : 0.05;
    src.connect(filter).connect(g).connect(this.master);
    let lfo: OscillatorNode | undefined;
    if (kind === 'breath') {
      lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 0.6;
      depth.gain.value = 0.05;
      lfo.connect(depth).connect(g.gain);
      lfo.start();
    }
    src.start();
    this.stopLoop = () => { src.stop(); lfo?.stop(); };
  }
}
export const sound = new SoundEngine();
