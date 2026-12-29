// npm test: seçim yolları bölüm sonuna ulaşıyor mu, hangi görseller eksik? docs/ESLESTIRME_TABLOSU.md yazar.
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';

const entry = `
import fs from 'node:fs';
import { SCENES, reducer, initialState, lockReason } from './src/state/reducer';
import * as M from './src/data/mediaManifest';
import { CG } from './src/data/chapter1Rules';

let ends = 0;
for (let r = 0; r < 500; r++) {
  let s = initialState();
  for (let i = 0; i < 6000 && s.part !== 'end'; i++) {
    if (s.part !== 'choice') { s = reducer(s, { type: 'NEXT' }); continue; }
    const open = SCENES[s.scene].choices.filter((c) => !c.ad && !lockReason(s, c));
    s = reducer(s, { type: 'CHOOSE', id: open[Math.floor(Math.random() * open.length)].id });
  }
  if (s.part === 'end') ends++;
}
const found = (list) => list.find((p) => fs.existsSync('public/' + p));
const missing = [];
const use = (scene, list, when) => { const f = found(list); if (!f) missing.push(scene + ': ' + list[0]); return (f ? 'public/' + f : 'EKSİK ' + list[0]) + (when ? ' (' + when + ')' : ''); };
const rows = SCENES.map((s) => {
  const beats = [...s.pre, ...s.choices.flatMap((c) => c.beats), ...s.post];
  let bg = use(s.id, s.bg ? M.chapterBg(s.bg) : M.BACKGROUNDS[s.id] ?? []);
  const sw = M.BG_SWITCH[s.id];
  if (sw) bg += '; "' + sw.from + '" satırından sonra ' + use(s.id, M.chapterBg(sw.bg));
  const who = [...new Set(beats.map((b) => b.who).filter(Boolean))].map((w) => {
    const key = M.SCENE_PORTRAITS[s.id]?.[w] ?? w;
    if (key === '-') return w + ': portresiz';
    const p = M.CHARACTER_IMAGES[key];
    return w + ': ' + (p && found([p]) ? p.split('/').pop() : 'silhouette_npc.png');
  });
  const media = [];
  if (s.inset) media.push(use(s.id, M.INSETS[s.inset.key], 'sahne başı'));
  if (s.media) media.push(use(s.id, s.media.startsWith('video_') ? ['assets/videos/' + s.media] : M.chapterInset(s.media), 'sahne başı'));
  if (M.VIDEOS[s.id]) media.push(use(s.id, [M.VIDEOS[s.id]], 'sahne başı'));
  if (CG[s.id]) media.push(use(s.id, M.cgImage(CG[s.id].name), { start: 'sahne başı', choice: 'seçimden önce', end: 'son satırda' }[CG[s.id].when]));
  beats.forEach((b) => b.image && media.push(use(s.id, M.cgImage(b.image), 'şu satırla: ' + b.text.slice(0, 40).replace(/\\|/g, ''))));
  return '| ' + [s.id, s.title, bg, who.join('<br>'), media.join('<br>') || '-'].join(' | ') + ' |';
});
export const report = { ends, missing, rows };
`;
const out = await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'error' });
const { report } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
writeFileSync('docs/ESLESTIRME_TABLOSU.md', '# Sahne eşleştirme tablosu\n\nMedya dokununca veya "Atla" ile kapanır. Arka plan sahne boyunca kalır, portre o kişinin satırında görünür.\n\n| Sahne | Ad | Arka plan | Portreler | CG / inset / video (açılış) |\n|---|---|---|---|---|\n' + report.rows.join('\n') + '\n');
console.log(`Seçim yolları: ${report.ends}/500 bölüm sonuna ulaştı.`);
console.log(`Eksik medya: ${report.missing.length}\n  ${report.missing.join('\n  ')}`);
process.exit(report.ends === 500 ? 0 : 1);
