import list from 'virtual:assets';

const files = new Set<string>(list);
const reported = new Set<string>();
const cache = new Map<string, HTMLImageElement>();

// Liste 'assets/…' biçimindedir; '/assets/…', './assets/…', 'public/assets/…' de aynı dosyayı gösterir.
const normalize = (path: string) => path.replace(/\\/g, '/').replace(/^(\.?\/)+/, '').replace(/^public\//, '');
const IMAGE = /\.(jpe?g|png|webp)$/i;
const stem = (path: string) => path.replace(IMAGE, '').toLowerCase();

// Önce birebir yol; hiçbiri yoksa aynı adlı görselin başka uzantısı (.jpg/.jpeg/.png/.webp).
function find(sources: readonly string[]): string | undefined {
  const wanted = sources.map(normalize);
  const exact = wanted.find((s) => files.has(s));
  if (exact) return exact;
  for (const w of wanted.filter((s) => IMAGE.test(s))) {
    const hit = list.find((f) => IMAGE.test(f) && stem(f) === stem(w));
    if (hit) return hit;
  }
  return undefined;
}

// Adaylardan var olanın kesin yolu; yoksa bir kez konsola yazar.
export function resolve(sources: readonly string[], where = ''): string | undefined {
  const hit = find(sources);
  if (!hit && sources.length) report(sources[0], where);
  return hit;
}
export function report(file: string, where: string) {
  if (reported.has(file)) return;
  reported.add(file);
  const path = normalize(file);
  const folder = path.slice(0, path.lastIndexOf('/') + 1);
  const found = list.filter((f) => f.startsWith(folder));
  console.warn(`[eksik görsel] sahne ${where || '?'}: public/${path} | klasördeki dosyalar: ${found.join(', ') || '(yok)'}`);
}
export function preload(sources: readonly string[]) {
  const src = find(sources);
  if (!src || cache.has(src)) return;
  const img = new Image();
  img.src = src;
  cache.set(src, img);
}
