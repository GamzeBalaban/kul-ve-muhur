import { useRef, useState, type ReactNode } from 'react';
import { report, resolve } from '../media';
import { chapterBg, BACKGROUNDS, CHARACTER_IMAGES, FIGURE_BACK, NPC_SILHOUETTE, MAIN_CHARACTERS, SCENE_PORTRAITS, SPLASH_INTRO } from '../data/mediaManifest';
import { HOTSPOTS } from '../data/extras';

export function Img({ sources, className, fallback = null, onFail }: { sources: string[]; className: string; fallback?: ReactNode; onFail?: () => void }) {
  const src = resolve(sources, className);
  const [broken, setBroken] = useState('');
  return src && broken !== src
    ? <img className={className} src={src} alt="" decoding="async" onError={() => { setBroken(src); report(src, 'yüklenemedi'); onFail?.(); }} />
    : <>{fallback}</>;
}
export const Figure = ({ src, className = 'figure', silhouette = false, also = [] }: { src: string; className?: string; silhouette?: boolean; also?: string[] }) => (
  <Img key={src} sources={[src, ...also]} className={className} fallback={silhouette ? (
    <div className={className}><svg viewBox="0 0 200 360" aria-hidden="true">
      <path d="M100 30c-26 0-40 22-38 50 1 14 6 24 10 30-34 14-46 50-52 110l-10 140h180l-10-140c-6-60-18-96-52-110 4-6 9-16 10-30 2-28-12-50-38-50z" />
    </svg></div>
  ) : null} />
);

export interface Cine { id: string; video?: string; images?: string[]; spots?: string }

// Tam ekran: üstünde portre ve metin yok; yalnız dokunma veya "Atla" kapatır.
export function Cinematic({ cine, poster, onClose, onClue }: { poster?: string; cine: Cine; onClose: () => void; onClue: (note: string) => void }) {
  const [note, setNote] = useState('');
  return (
    <div className="cine" onClick={onClose}>
      {cine.video
        ? <video className="bg" src={cine.video} poster={resolve([cine.video.replace(/\.mp4$/, '.webp')]) ?? poster} preload="metadata" autoPlay muted playsInline
            onEnded={onClose} onError={() => { report(cine.video!, 'video açılamadı'); onClose(); }} />
        : <Img sources={cine.images ?? []} className="bg" onFail={onClose} />}
      {(HOTSPOTS[cine.spots ?? ''] ?? []).map((h) => (
        <button key={h.note} className="spot" aria-label="İncele" style={{ left: `${h.x}%`, top: `${h.y}%` }}
          onClick={(e) => { e.stopPropagation(); setNote(h.note); onClue(h.note); }} />
      ))}
      {note && <p className="spot-note">{note}</p>}
      <button className="skip">Atla</button>
    </div>
  );
}

export default function Stage({ sceneId, part, speaker, bg }: { sceneId: string; part: string; speaker?: string; bg?: string }) {
  // Eksik arka planda son geçerli görüntü korunur.
  const lastBg = useRef('');
  lastBg.current = resolve([...(bg ? chapterBg(bg) : BACKGROUNDS[sceneId] ?? []), ...(sceneId === 's01' ? SPLASH_INTRO : [])], sceneId) ?? lastBg.current;
  const key = speaker ? SCENE_PORTRAITS[sceneId]?.[speaker] ?? speaker : '';
  const image = CHARACTER_IMAGES[key];
  const side = speaker === 'Lyra' ? 'figure left' : 'figure right';
  // figure_back yalnız kule sahnesindeki kişi içindir.
  const tower = sceneId === 's13' && part === 'pre' && (!speaker || speaker === 'Bilinmeyen Kişi');
  return (
    <div className={`stage-art tone-${sceneId}`}>
      {lastBg.current && <img className="bg" src={lastBg.current} alt="" />}
      {sceneId === 's01' && <div className="fire" />}
      {tower ? <Figure src={FIGURE_BACK} className="figure shadow" silhouette />
        : !speaker || key === '-' ? null
        : MAIN_CHARACTERS.includes(key) ? <Figure src={image} className={side} />
        : <Figure src={image ?? NPC_SILHOUETTE} also={[NPC_SILHOUETTE]} className={side} silhouette />}
      <div className="vignette" />
    </div>
  );
}
