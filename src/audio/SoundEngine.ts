export type Channel = 'bgm' | 'sfx' | 'breath';

export class SoundEngine {
  private ctx?: AudioContext;
  private bus = {} as Record<Channel, GainNode>;
  private music?: GainNode;
  private currentSrc?: AudioBufferSourceNode;
  private currentKey = '';
  private wantBgm?: readonly string[];
  private stops: Partial<Record<'fire' | 'breath', () => void>> = {};
  private want = { fire: false, breath: false };
  on: Record<Channel, boolean> = { bgm: true, sfx: true, breath: false };

  unlock(bgm: readonly string[]) {
    this.wantBgm = bgm;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      for (const c of ['bgm', 'sfx', 'breath'] as Channel[]) {
        const g = this.ctx.createGain();
        g.gain.value = this.on[c] ? 1 : 0;
        g.connect(this.ctx.destination);
        this.bus[c] = g;
      }
      this.music = this.ctx.createGain();
      this.music.gain.value = 0.22;
      this.music.connect(this.bus.bgm);
      void this.setBgm(bgm);
      this.ambience(this.want.fire, this.want.breath);
    }
    void this.ctx.resume();
  }

  stop() { this.ambience(false, false); void this.ctx?.suspend(); }
  set(c: Channel, on: boolean) {
    this.on[c] = on;
    if (this.bus[c]) this.bus[c].gain.value = on ? 1 : 0;
  }

  // Konuşma ve efektte müzik alçalır.
  duck(level = 0.08) {
    if (this.music && this.ctx) {
      this.music.gain.setTargetAtTime(level, this.ctx.currentTime, 0.1);
    }
  }

  async setBgm(urls: readonly string[]) {
    const key = urls.join('|');
    this.wantBgm = urls;
    if (!this.ctx || !this.music || this.currentKey === key) return;

    const ctx = this.ctx;
    const music = this.music;
    const prev = this.currentSrc;
    this.currentKey = key;

    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
        if (this.currentKey !== key) return;

        const now = ctx.currentTime;
        const next = ctx.createBufferSource();
        const fade = ctx.createGain();
        next.buffer = buffer;
        next.loop = true;

        fade.gain.setValueAtTime(0.001, now);
        fade.gain.linearRampToValueAtTime(1, now + 0.8);
        next.connect(fade).connect(music);
        next.start(now);

        if (prev) {
          try {
            prev.stop(now + 0.85);
            setTimeout(() => prev.disconnect(), 900);
          } catch { /* zaten durmuş olabilir */ }
        }

        this.currentSrc = next;
        return;
      } catch { /* sıradaki */ }
    }
  }

  private tone(f: number, to: number, len: number, vol: number) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(this.bus.sfx);
    o.start(t);
    o.stop(t + len);
  }

  statUp() { this.tone(1318, 1318, 0.5, 0.07); this.tone(1976, 1976, 0.7, 0.04); }
  statDown() { this.tone(880, 830, 0.45, 0.06); this.tone(659, 622, 0.6, 0.04); }
  bassHit() { this.tone(90, 28, 1.6, 0.7); }

  ambience(fire: boolean, breath: boolean) {
    this.want = { fire, breath };
    for (const kind of ['fire', 'breath'] as const) {
      if (!this.want[kind]) { this.stops[kind]?.(); delete this.stops[kind]; continue; }
      const ctx = this.ctx;
      if (!ctx || this.stops[kind]) continue;
      const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (kind === 'fire' && Math.random() > 0.0006 ? 0.12 : 1);
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      f.type = kind === 'fire' ? 'lowpass' : 'bandpass';
      f.frequency.value = kind === 'fire' ? 2400 : 900;
      g.gain.value = kind === 'fire' ? 0.3 : 0.05;
      lfo.frequency.value = 0.6;
      depth.gain.value = kind === 'fire' ? 0 : 0.05;
      lfo.connect(depth).connect(g.gain);
      src.connect(f).connect(g).connect(this.bus[kind === 'fire' ? 'sfx' : 'breath']);
      src.start();
      lfo.start();
      this.stops[kind] = () => { src.stop(); lfo.stop(); };
    }
  }
}
export const sound = new SoundEngine();