// Tek ses motoru. Müzik <audio> ile akıtılır (tamamı inmeden başlar), efektler Web Audio ile üretilir.
import { report, resolve } from '../media';

export type Channel = 'bgm' | 'sfx' | 'breath';
type Loop = 'fire' | 'breath';
const MUSIC = 0.22;
const warn = (what: string, e: unknown) => console.warn(`[ses] ${what}:`, e);

export class SoundEngine {
  private ctx?: AudioContext;
  private bus = {} as Record<Channel, GainNode>;
  private music?: GainNode;
  private el?: HTMLAudioElement;
  private want: string | null = null; // çalması istenen müzik
  private level = MUSIC;
  private loops: Record<Loop, boolean> = { fire: false, breath: false };
  private stops: Partial<Record<Loop, () => void>> = {};
  on: Record<Channel, boolean> = { bgm: true, sfx: true, breath: false };

  // Uygulama açılırken bir kez çağrılır. Dokunmatikte ses izni pointerdown ile değil, parmak kalkınca verilir.
  install() {
    for (const type of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(type, () => this.unlock(), { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.el?.pause(); void this.ctx?.suspend(); }
      else if (this.ctx) this.unlock();
    });
  }

  private unlock() {
    if (!this.ctx) {
      // iPhone sessiz anahtarı açıkken de müzik duyulsun (destekleyen Safari sürümlerinde).
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'playback';
      this.ctx = new AudioContext();
      for (const c of ['bgm', 'sfx', 'breath'] as Channel[]) {
        this.bus[c] = this.ctx.createGain();
        this.bus[c].gain.value = this.on[c] ? 1 : 0;
        this.bus[c].connect(this.ctx.destination);
      }
      this.music = this.ctx.createGain();
      this.music.gain.value = this.level;
      this.music.connect(this.bus.bgm);
      this.el = new Audio();
      this.el.loop = true;
      this.el.preload = 'auto';
      this.el.addEventListener('error', () => warn(`dosya açılamadı ${this.el?.src}`, this.el?.error?.message));
      this.ctx.createMediaElementSource(this.el).connect(this.music);
      this.ambience(this.loops.fire, this.loops.breath);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch((e) => warn('AudioContext başlatılamadı', e));
    this.play();
  }

  private play() {
    const el = this.el;
    if (!el || !this.want || document.hidden) return;
    const url = new URL(this.want, document.baseURI).href;
    if (el.src !== url) el.src = url;
    if (el.paused) el.play().catch((e) => warn(`çalınamadı ${url}`, e)); // sonraki dokunuşta yeniden denenir
  }

  setBgm(urls: readonly string[]) {
    const src = resolve(urls, 'müzik'); // büyük-küçük harf birebir; yoksa konsola yazar
    if (!src) return report(urls[0], 'müzik');
    this.want = src;
    this.play();
  }

  stop() { this.want = null; this.el?.pause(); this.ambience(false, false); }

  set(c: Channel, on: boolean) {
    this.on[c] = on;
    if (this.bus[c]) this.bus[c].gain.value = on ? 1 : 0;
  }

  // Konuşma ve efektte müzik alçalır.
  duck(level = 0.08) {
    this.level = level;
    if (this.music && this.ctx) this.music.gain.setTargetAtTime(level, this.ctx.currentTime, 0.1);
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
    this.loops = { fire, breath };
    for (const kind of ['fire', 'breath'] as const) {
      if (!this.loops[kind]) { this.stops[kind]?.(); delete this.stops[kind]; continue; }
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
