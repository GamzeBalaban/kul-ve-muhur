import { useEffect, useReducer, useRef, useState, type MouseEvent } from 'react';
import { preload, resolve } from './media';
import { BEAT_FX, SCENE_TRANSITIONS, type Kind } from './data/transitions';
import { sound, type Channel } from './audio/SoundEngine';
import Stage, { Cinematic, Img, type Cine } from './components/Stage';
import { Bonds, Growth, History, LABEL } from './components/Panels';
import { chapterBg, BACKGROUNDS, CHARACTER_IMAGES, BG_SWITCH, cgImage, chapterInset, AUDIO, INSETS, SPLASH_INTRO, VIDEOS } from './data/mediaManifest';
import { CG } from './data/chapter1Rules';
import { BOND_LINES, THOUGHTS, TIMED } from './data/extras';
import { CHARACTERS } from './data/rules';
import { SimulatedAdProvider } from './economy/AdRewardProvider';
import { beatsOf, checkUnlockConditions, initialState, lockReason, reducer, SCENES, type Action, type Choice, type GameState } from './state/reducer';

const KEY = 'kvm:v7';
const load = (): GameState => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '') as GameState;
    if (s.version !== 4 || !SCENES[s.scene]) return initialState();
    // Bölüm 0'ı bitirmiş kayıt Bölüm 1'den devam eder.
    return s.part === 'end' && s.scene < SCENES.length - 1 ? { ...s, scene: s.scene + 1, part: 'pre', beat: 0, picked: null } : s;
  } catch { return initialState(); }
};
const TABS = ['Bağlar', 'Gelişim', 'Gizemler & Geçmiş', 'Ayarlar'];
const OF: Record<string, string> = { vaelen: 'Vaelen’in', talia: 'Talia’nın', orin: 'Orin’in' };

// Artı/eksiler her zaman görünür; ilişki artışında kısa bir tepki eklenir.
function feedback(before: GameState, after: GameState): string[] {
  const now = { ...after.lyra, ...after.bonds }, old = { ...before.lyra, ...before.bonds };
  const diffs = Object.entries(now).map(([k, v]) => [k, v - old[k]] as const).filter(([k, d]) => d && k !== 'vaelen_yakinlik' && !(k.endsWith('_bag') && Object.keys(now).some((o) => o !== k && o.startsWith(k.slice(0, -3)) && now[o] !== old[o])));
  const liked = new Set(diffs.filter(([k, d]) => d > 0 && OF[k.split('_')[0]]).map(([k]) => k.split('_')[0]));
  return [...diffs.map(([k, d]) => `${LABEL(k)} ${d > 0 ? '+' : ''}${d}`), ...[...liked].map((w) => `${OF[w]} hoşuna gitti`)];
}

const DURATION: Record<string, number> = { fade: 700, drama: 1300, blink: 500, reveal: 350 };
const BACKUP = `${KEY}:ana`;
const chapterKey = (n: number) => `${KEY}:chapter:${n}`;
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* kayıt kapalı */ } };
const bgOf = (s: (typeof SCENES)[number]) => (s.bg ? chapterBg(s.bg) : BACKGROUNDS[s.id] ?? [])[0];
const chapterOf = (id: string) => (/^b(\d)_/.exec(id)?.[1] ?? '0');

export default function App({ onExit }: { onExit: () => void }) {
  const [veil, setVeil] = useState<{ kind: string; id: number } | null>(null);
  const veilTimer = useRef<number[]>([]);
  const flash = (kind: string, mid?: () => void) => {
    veilTimer.current.forEach(clearTimeout);
    setVeil((v) => ({ kind, id: (v?.id ?? 0) + 1 }));
    veilTimer.current = [window.setTimeout(() => mid?.(), DURATION[kind] * 0.45), window.setTimeout(() => setVeil(null), DURATION[kind])];
  };
  useEffect(() => () => veilTimer.current.forEach(clearTimeout), []);
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const [playingScreen, setPlayingScreen] = useState(false);
  const [tab, setTab] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [offer, setOffer] = useState<Choice | null>(null);
  const [ad, setAd] = useState<number | null>(null);
  const [toast, setToast] = useState<{ id: number; items: string[] }>({ id: 0, items: [] });
  const [, redraw] = useState(0);
  const [ads] = useState(() => new SimulatedAdProvider(setAd));

  const scene = SCENES[state.scene];
  const bgmKey = scene.bgm as keyof typeof AUDIO | undefined;
  const currentBgm = bgmKey ? AUDIO[bgmKey] : AUDIO.bgm;
  const beat = beatsOf(state)[state.beat];
  const swap = BG_SWITCH[scene.id];
  const swapAt = swap ? scene.pre.findIndex((b) => b.who === swap.from || b.text.startsWith(swap.from)) : -1;
  const stageBg = swap && swapAt >= 0 && (state.part !== 'pre' || state.beat >= swapAt) ? swap.bg : scene.bg;
  const playing = playingScreen && state.part !== 'end';

  const inset = scene.inset;
  const media: Cine[] = [];
  if (VIDEOS[scene.id] && state.part === 'pre') media.push({ id: `v-${scene.id}`, video: VIDEOS[scene.id] });
  if (inset && state.part === (inset.timing === 'exit' ? 'post' : 'pre')) media.push({ id: `i-${scene.id}`, images: [...INSETS[inset.key]], spots: inset.key });
  if (beat?.image && state.part !== 'choice') media.push({ id: `b-${scene.id}-${state.part}-${state.beat}`, images: cgImage(beat.image) });
  const cg = CG[scene.id];
  if (cg && (cg.when === 'choice' ? state.part === 'choice' : state.part === 'pre' && state.beat === (cg.when === 'start' ? 0 : scene.pre.length - 1)))
    media.push({ id: `cg-${scene.id}`, images: cgImage(cg.name) });
  if (scene.media?.startsWith('video_') && state.part === 'pre') media.push({ id: `m-${scene.id}`, video: `assets/videos/${scene.media}` });
  // Bütün görseller tam ekran gelir; dokununca hikâye devam eder.
  if (scene.media?.startsWith('inset_') && state.part === 'pre') media.push({ id: `m-${scene.id}`, images: chapterInset(scene.media) });
  // Dosyası olmayan medya hiç açılmaz; akış kesilmez.
  const available = media.filter((c) => resolve(c.video ? [c.video] : c.images ?? [], scene.id));
  const cine = playing ? available.find((c) => !seen.includes(c.id)) : undefined;
  const chapterBreak = playing && /^b\d_s01$/.test(scene.id) && state.part === 'pre' && state.beat === 0 && !seen.includes(`ara-${scene.id}`);
  const paused = !playing || Boolean(cine || tab || offer || chapterBreak || veil);
  const timed = state.part === 'choice' ? TIMED[scene.id] : undefined;
  const bass = playing && !cine && (scene.id === 's10' || scene.id === 'final');
  const has = (line: string) => Boolean(beat?.text.includes(line));
  const previous = beatsOf(state)[state.beat - 1];
  const innerNow = state.part !== 'choice' && beat?.inner ? beat : undefined;
  // İç sesten sonra aynı kişi konuşuyorsa iç ses balonun üstünde kalır.
  const echo = state.part !== 'choice' && beat?.who && !beat.inner && previous?.inner && previous.who === beat.who ? previous : undefined;
  const thought = beat?.who === 'Lyra' ? THOUGHTS.find((t) => t.scene === scene.id && has(t.line)) : undefined;
  const bondLine = state.part !== 'choice' ? BOND_LINES.find((b) => b.scene === scene.id && has(b.line) && checkUnlockConditions(state, b.requires)) : undefined;

  const act = (action: Action) => {
    if (action.type === 'CHOOSE') {
      const items = feedback(state, reducer(state, action));
      if (items.length) { items.every((t) => / -\d/.test(t)) ? sound.statDown() : sound.statUp(); }
      setToast({ id: toast.id + 1, items });
    }
    const next = reducer(state, action);
    if (next.scene === state.scene) return dispatch(action);
    const to = SCENES[next.scene];
    const kind: Kind = SCENE_TRANSITIONS[to.id] ?? (bgOf(to) !== bgOf(scene) ? 'fade' : 'none');
    if (kind === 'none') return dispatch(action);
    flash(kind, () => dispatch(action));
  };

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* kayıt kapalı */ } }, [state]);
  useEffect(() => { sound.ambience(playing && scene.id === 's01', playing && ['s09', 's10', 's11'].includes(scene.id)); }, [playing, scene.id]);
  useEffect(() => { sound.duck(playing && beat?.who ? 0.08 : 0.22); }, [playing, beat]);
  useEffect(() => { if (bass) sound.bassHit(); }, [bass, scene.id]);
  useEffect(() => {
    if (!playing) return;
    void sound.setBgm(currentBgm);
  }, [playing, scene.id, currentBgm]);
  useEffect(() => {
    if (paused || !timed) return;
    const t = setTimeout(() => act({ type: 'CHOOSE', id: timed.fallback }), timed.seconds * 1000);
    return () => clearTimeout(t);
  }, [paused, timed]);

  useEffect(() => {
    const next = SCENES[state.scene + 1];
    for (const s of [scene, next]) {
      if (!s) continue;
      preload(s.bg ? chapterBg(s.bg) : BACKGROUNDS[s.id] ?? []);
      for (const b of s.pre) if (b.who && CHARACTER_IMAGES[b.who]) preload([CHARACTER_IMAGES[b.who]]);
    }
  }, [state.scene]);
  useEffect(() => {
    if (playing && beat && BEAT_FX.some((f) => f.scene === scene.id && beat.text.includes(f.line))) flash('blink');
  }, [state.scene, state.part, state.beat]);
  useEffect(() => { if (chapterBreak) sound.bassHit(); }, [chapterBreak]);
  // Bölüm başlarının fotoğrafı: bölüm seçimi buradan açar.
  useEffect(() => {
    if (state.part === 'pre' && state.beat === 0 && (state.scene === 0 || /^b\d_s01$/.test(scene.id))) put(chapterKey(Number(chapterOf(scene.id))), JSON.stringify(state));
  }, [state.scene, state.part, state.beat]);
  const load_ = (next: GameState) => { dispatch({ type: 'LOAD', state: next }); setSeen([]); setToast({ id: 0, items: [] }); setPlayingScreen(true); };
  const keepMain = () => { if (!get(BACKUP) && (state.scene > 0 || state.beat > 0)) put(BACKUP, JSON.stringify(state)); };
  const openChapter = (n: number) => { keepMain(); const saved = get(chapterKey(n)); load_(saved ? JSON.parse(saved) : initialState()); };
  const backToMain = () => { const saved = get(BACKUP); if (!saved) return; localStorage.removeItem(BACKUP); load_(JSON.parse(saved)); };

  const tap = (e: MouseEvent) => {
    if (paused || (e.target as HTMLElement).closest('button, .choices')) return;
    act({ type: 'NEXT' });
  };
  const restart = () => { dispatch({ type: 'RESET' }); setSeen([]); setToast({ id: 0, items: [] }); setTab(null); };
  const watch = async (c: Choice) => {
    if (await ads.show(c.ad!)) { setOffer(null); act({ type: 'CHOOSE', id: c.id, adWatched: true }); }
  };
  const [strongest] = Object.entries(CHARACTERS).filter(([, c]) => c.meet).sort(([a], [b]) => state.bonds[`${b}_bag`] - state.bonds[`${a}_bag`]);
  const started = state.scene > 0 || state.beat > 0;

  return (
    <main className="phone" onPointerDown={() => sound.unlock(currentBgm)} onClick={tap}>
      <button className="seal" aria-label="Menü" onClick={() => setTab('Bağlar')}>
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M12 9v6" /></svg>
      </button>
      {toast.items.length > 0 && <div key={toast.id} className="toast" role="status">{toast.items.map((t) => <span key={t}>{t}</span>)}</div>}

      {!playing ? (
        <>
          <Img sources={SPLASH_INTRO} className="bg" />
          <div className="menu">
            <h1>KÜL VE MÜHÜR</h1>
            {playingScreen ? (
              <div className="card-end">
                <p>En güçlü bağ: {strongest[1].name}</p>
                <p>Açığa çıkan iz: {state.clues.at(-1) ?? 'İzler henüz soğuk.'}</p>
                {Object.entries(state.lyra).map(([k, v]) => <p key={k}>{LABEL(k)}: {v}</p>)}
                <button onClick={() => setPlayingScreen(false)}>Ana ekran</button>
              </div>
            ) : (
              <>
                {started && state.part !== 'end' && <button onClick={() => setPlayingScreen(true)}>Devam et</button>}
                <button onClick={() => { keepMain(); restart(); setPlayingScreen(true); }}>Yeni oyun</button>
                {get(BACKUP) && <button onClick={backToMain}>Kaldığım yere dön</button>}
                <div className="chapters">
                  {[0, 1, 2, 3].map((n) => <button key={n} disabled={n > 0 && !get(chapterKey(n))} onClick={() => openChapter(n)}>Bölüm {n}</button>)}
                </div>
                <button onClick={onExit}>Kitaplığa dön</button>
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <Stage bg={stageBg} sceneId={scene.id} part={state.part} speaker={state.part === 'choice' ? undefined : beat?.who} />
          <div className="dialog" aria-live="polite">
            {(innerNow ?? echo ?? thought) && <p className="inner-voice" key={(innerNow ?? echo ?? thought)!.text}>{(innerNow ?? echo ?? thought)!.text}</p>}
            {innerNow && state.part !== 'choice' && <div className="inner-space" />}
            {state.part === 'choice' ? (
              <div className="choices">
                {timed && !paused && <div className="qte" style={{ animationDuration: `${timed.seconds}s` }} />}
                {/* Kilitli seçimler hiç görünmez; özel olanlar etiketlenmez. */}
                {scene.choices.filter((c) => !c.ad && !c.hidden && !lockReason(state, c)).map((c) => (
                  <button key={c.id} onClick={() => act({ type: 'CHOOSE', id: c.id })}>{c.text}</button>
                ))}
                {scene.choices.filter((c) => c.ad && !state.choiceHistory.includes(c.id)).map((c) => (
                  <button key={c.id} onClick={() => setOffer(c)}>
                    {c.text}
                    <small>▶ Reklam izleyerek aç</small>
                  </button>
                ))}
              </div>
            ) : innerNow ? null : (
              <div className="beat">
                {beat?.who && <b>{beat.who}</b>}
                <span className={beat?.who ? '' : 'narration'}>{beat?.text}</span>
                {bondLine && <span className={`bond ${bondLine.kind}`}>{bondLine.text}</span>}
              </div>
            )}
          </div>
        </>
      )}

      {cine && <Cinematic key={cine.id} cine={cine} onClose={() => { setSeen((s) => [...s, cine.id]); flash('reveal'); }} onClue={(id) => dispatch({ type: 'CLUE', id })} />}

      {veil && <div key={veil.id} className={`veil ${veil.kind}`} style={{ animationDuration: `${DURATION[veil.kind]}ms` }} />}

      {chapterBreak && (
        <div className="card chapter-end" role="dialog">
          <h2>BÖLÜM {Number(scene.id[1]) - 1} SONU</h2>
          <p>En güçlü bağ: {strongest[1].name}</p>
          <p>Açığa çıkan iz: {state.clues.at(-1) ?? 'İzler henüz soğuk.'}</p>
          <button onClick={() => setSeen((s) => [...s, `ara-${scene.id}`])}>Bölüm {scene.id[1]}’{scene.id[1] === '2' ? 'ye' : 'e'} geç</button>
        </div>
      )}

      {offer && (
        <div className="card" role="dialog">
          <h2>{offer.text}</h2>
          <button disabled={ad !== null} onClick={() => watch(offer)}>{ad === null ? 'Reklam İzle ve Aç' : `Reklam (deneme): ${ad}`}</button>
          <button onClick={() => { ads.cancel(); setOffer(null); }}>Vazgeç</button>
        </div>
      )}

      {tab && (
        <div className="sheet" role="dialog">
          <nav>{TABS.map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</nav>
          <div className="sheet-body">
            {tab === 'Bağlar' && <Bonds state={state} />}
            {tab === 'Gelişim' && <Growth state={state} />}
            {tab === 'Gizemler & Geçmiş' && <History state={state} />}
            {tab === 'Ayarlar' && (
              <>
                {([['bgm', 'BGM'], ['sfx', 'SFX'], ['breath', 'Gerilim sesi']] as [Channel, string][]).map(([c, name]) => (
                  <button key={c} onClick={() => { sound.set(c, !sound.on[c]); redraw((n) => n + 1); }}>{name}: {sound.on[c] ? 'Açık' : 'Kapalı'}</button>
                ))}
                <button onClick={() => { restart(); setPlayingScreen(false); }}>İlerlemeyi sıfırla</button>
              </>
            )}
          </div>
          <button onClick={() => setTab(null)}>Kapat</button>
        </div>
      )}
    </main>
  );
}