import type { ComponentType } from 'react';
import App from '../App';
import { SPLASH_INTRO } from '../data/mediaManifest';
import { SCENES } from '../state/reducer';

// Bölüm numarası sahne kimliğinden gelir (b2_s01 → 2; öneksiz sahneler Bölüm 0).
const chapter = (id: string) => Number(/^b(\d+)_/.exec(id)?.[1] ?? 0);
function kvmProgress(raw: string) {
  try {
    const { scene, part } = JSON.parse(raw) as { scene: number; part: string };
    if (!SCENES[scene]) return undefined;
    const last = chapter(SCENES[SCENES.length - 1].id);
    const done = scene === SCENES.length - 1 && part === 'end';
    return { label: `Bölüm ${chapter(SCENES[scene].id)} / ${last}${done ? ' · tamamlandı' : ''}`, ratio: done ? 1 : scene / SCENES.length };
  } catch { return undefined; }
}

// Her oyun kendi bileşeni, verisi, medyası ve kayıt anahtarıyla gelir; birbirine erişmez.
export interface Game { id: string; title: string; genre: string; blurb: string; cover: string[]; saveKey: string; progress?: (save: string) => { label: string; ratio: number } | undefined; Component?: ComponentType<{ onExit: () => void }> }
export const GAMES: Game[] = [
  { id: 'kul-ve-muhur', title: 'Kül ve Mühür', genre: 'Karanlık fantezi · Gizem · Romantizm', blurb: 'Küllerin arasından uyanan bir mühür, Lyra’nın geçmişini ve kalbini sınıyor. Hikâyenin izleri seni takip ediyor.', cover: ['/assets/covers/kul-ve-muhur-kapak.jpg', ...SPLASH_INTRO], saveKey: 'kvm:v8', progress: kvmProgress, Component: App },
  { id: 'okul', title: 'İkinci Hikâye', genre: 'Gençlik · Arkadaşlık · Dram', blurb: 'Okul koridorlarında yeni bir hikâye.', cover: ['/assets/covers/ikinci_hikaye_kapak.jpg'], saveKey: 'lib:v1:okul:save' },
];
