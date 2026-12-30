// Yalnız aktif sahne ve sonraki iki sahnenin görselleri önceden indirilir. Video indirilmez.
import { preload } from './media';
import { BACKGROUNDS, CHARACTER_IMAGES, INSETS, SCENE_PORTRAITS, cgImage, chapterBg, chapterInset } from './data/mediaManifest';
import { CG } from './data/chapter1Rules';
import { SCENES } from './state/reducer';

export function preloadScenes(from: number) {
  for (const s of SCENES.slice(from, from + 3)) {
    preload(s.bg ? chapterBg(s.bg) : BACKGROUNDS[s.id] ?? []);
    if (s.inset) preload(INSETS[s.inset.key]);
    if (s.media?.startsWith('inset_')) preload(chapterInset(s.media));
    if (CG[s.id]) preload(cgImage(CG[s.id].name));
    for (const b of [...s.pre, ...s.post, ...s.choices.flatMap((c) => c.beats)]) {
      if (b.image) preload(cgImage(b.image));
      const image = b.who ? CHARACTER_IMAGES[SCENE_PORTRAITS[s.id]?.[b.who] ?? b.who] : undefined;
      if (image) preload([image]);
    }
  }
}
