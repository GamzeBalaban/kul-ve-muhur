import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { GAMES, type Game } from './games/registry';
import { resolve } from './media';
import { sound } from './audio/SoundEngine';

const FAV = 'lib:v1:favorites';
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const readFav = (): string[] => { try { const v = JSON.parse(read(FAV) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

function Cover({ game }: { game: Game }) {
  const [broken, setBroken] = useState(false);
  const src = game.cover.length ? resolve(game.cover, 'kitaplık') : undefined;
  if (src && !broken) return <img src={src} alt={`${game.title} kapağı`} draggable={false} onError={(e) => { console.error(`[kapak yüklenemedi] ${game.title}: ${e.currentTarget.src}`); setBroken(true); }} />;
  return <div className="nocover"><i /><span>Kapak görseli hazırlanıyor</span></div>;
}

export default function Shell() {
  const [open, setOpen] = useState<string | null>(null);
  const [fav, setFav] = useState<string[]>(readFav);
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const track = useRef<HTMLDivElement | null>(null);
  const drag = useRef({ down: false, x: 0, left: 0, from: 0, moved: false });
  const game = GAMES.find((g) => g.id === open);
  if (game?.Component) return <game.Component onExit={() => { sound.stop(); setIndex(GAMES.indexOf(game)); setOpen(null); }} />;

  const toggle = (id: string) => {
    const next = fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id];
    setFav(next);
    try { localStorage.setItem(FAV, JSON.stringify(next)); } catch { /* kayıt kapalı */ }
  };
  const offset = (el: HTMLElement, i: number) => {
    const card = el.children[i] as HTMLElement;
    return card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;
  };
  const nearest = (el: HTMLElement) => GAMES.reduce((best, _, i) => (Math.abs(offset(el, i) - el.scrollLeft) < Math.abs(offset(el, best) - el.scrollLeft) ? i : best), 0);
  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: offset(el, Math.max(0, Math.min(GAMES.length - 1, i))), behavior: 'smooth' });
  };
  // Oyundan dönünce aynı kartta kalınır.
  const attach = (el: HTMLDivElement | null) => {
    if (el && el !== track.current) el.scrollLeft = offset(el, index);
    track.current = el;
  };

  // Dokunmatikte tarayıcının kendi kaydırması çalışır; bunlar yalnızca fare için.
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { down: true, x: e.clientX, left: e.currentTarget.scrollLeft, from: nearest(e.currentTarget), moved: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current, dx = e.clientX - d.x;
    if (!d.down || (!d.moved && Math.abs(dx) < 6)) return;
    if (!d.moved) { d.moved = true; setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); }
    e.currentTarget.scrollLeft = d.left - dx;
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d.down) return;
    d.down = false;
    if (!d.moved) return;
    const now = nearest(e.currentTarget), dx = e.clientX - d.x;
    go(now === d.from && Math.abs(dx) > 50 ? d.from - Math.sign(dx) : now);
    setTimeout(() => setDragging(false), 450);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
  };

  return (
    <main className="phone library" onKeyDown={keys}>
      <h1>Hikâye Kitaplığı</h1>
      <div
        ref={attach} className={dragging ? 'track dragging' : 'track'} tabIndex={0} aria-label="Hikâyeler"
        onScroll={(e) => setIndex(nearest(e.currentTarget))}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onClickCapture={(e) => { if (drag.current.moved) { e.stopPropagation(); drag.current.moved = false; } }}
      >
        {GAMES.map((g) => {
          const saved = read(g.saveKey);
          const progress = saved ? g.progress?.(saved) : undefined;
          return (
            <article key={g.id} className="book">
              <div className="art">
                <Cover game={g} />
                <button className="star" aria-label={`${g.title} favori`} aria-pressed={fav.includes(g.id)} onClick={() => toggle(g.id)}>{fav.includes(g.id) ? '★' : '☆'}</button>
              </div>
              <div className="info">
                <h2>{g.title}</h2>
                <small>{g.genre}</small>
                <p>{g.blurb}</p>
                <div className="progress">
                  {!g.Component ? 'Yakında' : progress?.label ?? (saved ? 'Kayıtlı oyun var' : 'Henüz başlanmadı')}
                  <span><b style={{ width: `${(progress?.ratio ?? 0) * 100}%` }} /></span>
                </div>
                <button className="play" disabled={!g.Component} onClick={() => setOpen(g.id)}>{!g.Component ? 'Hazırlanıyor' : saved ? 'Devam et' : 'Hikâyeye başla'}</button>
              </div>
            </article>
          );
        })}
      </div>
      <nav>
        <button aria-label="Önceki hikâye" disabled={index === 0} onClick={() => go(index - 1)}>‹</button>
        {GAMES.map((g, i) => <button key={g.id} className="dot" aria-label={g.title} aria-current={i === index} onClick={() => go(i)} />)}
        <button aria-label="Sonraki hikâye" disabled={index === GAMES.length - 1} onClick={() => go(index + 1)}>›</button>
      </nav>
    </main>
  );
}
