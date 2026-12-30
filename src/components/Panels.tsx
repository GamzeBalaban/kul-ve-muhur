import { useState } from 'react';
import { CHARACTERS } from '../data/rules';
import { CHARACTER_IMAGES } from '../data/mediaManifest';
import { SCENES, type GameState } from '../state/reducer';
import { Figure } from './Stage';

const WORDS: Record<string, string> = { guven: 'güven', saygi: 'saygı', yakinlik: 'yakınlık', dostluk: 'dostluk', sadakat: 'sadakat', sevgi: 'sevgi', ozlem: 'özlem', rekabet: 'rekabet', bag: 'bağ', cesaret: 'Cesaret', temkin: 'Temkin', guc_kontrolu: 'Güç Kontrolü', muhur_bilgisi: 'Mühür Bilgisi' };
export const LABEL = (id: string) => {
  const [who, ...rest] = id.split('_');
  const word = WORDS[rest.join('_')];
  return who === 'lyra' ? word : `${CHARACTERS[who as keyof typeof CHARACTERS].name} ${word}`;
};
const Meter = ({ label, value }: { label: string; value: number }) => (
  <label className="meter"><span>{label}</span><span>{value}</span><progress max={10} value={Math.max(0, value)} /></label>
);
// Karakter, hikâyede ilk konuştuğu sahneye gelinince tanışılmış sayılır.
const meets = (name: string) => SCENES.findIndex((s) => [...s.pre, ...s.post].some((b) => b.who === name));

export function Bonds({ state }: { state: GameState }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      {Object.entries(CHARACTERS).map(([k, c]) => {
        const met = state.scene >= meets(c.name);
        return (
          <section key={k}>
            <button className="link" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
              {c.name}{met ? '' : ' · Henüz karşılaşmadı'} →
            </button>
            {open === k && met && (
              <div className="profile">
                <Figure src={CHARACTER_IMAGES[c.name]} className="portrait" silhouette />
                <p>{c.about}</p>
                {c.axes.map((a) => <Meter key={a} label={LABEL(`${k}_${a}`)} value={state.bonds[`${k}_${a}`]} />)}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
export const Growth = ({ state }: { state: GameState }) => <>{Object.entries(state.lyra).map(([k, v]) => <Meter key={k} label={LABEL(k)} value={v} />)}</>;

export function History({ state }: { state: GameState }) {
  const all = SCENES.flatMap((s) => s.choices);
  return (
    <>
      <p>Kül Limanı yangını <em>Çözümlenmedi</em></p>
      <p>İlk Mühür <em>Gizemli</em></p>
      <p>Kül Borsası <em>İzleniyor</em></p>
      <h2>SEÇİMLER</h2>
      <ol>{state.choiceHistory.map((id) => <li key={id}>{all.find((c) => c.id === id)?.text}</li>)}</ol>
      <h2>KANIT VE NOTLAR</h2>
      <ul>{state.clues.map((c) => <li key={c}>{c}</li>)}</ul>
    </>
  );
}
