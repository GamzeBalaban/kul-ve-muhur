import { useState } from 'react';
import { CHARACTERS } from '../data/rules';
import { CHARACTER_IMAGES } from '../data/mediaManifest';
import { SPECIAL_SCENES, type SpecialScene } from '../data/specialScenes';
import { checkUnlockConditions, SCENES, type GameState } from '../state/reducer';
import { Figure } from './Stage';

const WORDS: Record<string, string> = { guven: 'güven', saygi: 'saygı', yakinlik: 'yakınlık', dostluk: 'dostluk', sadakat: 'sadakat', sevgi: 'sevgi', ozlem: 'özlem', rekabet: 'rekabet', bag: 'bağ', cesaret: 'Cesaret', temkin: 'Temkin', guc_kontrol: 'Güç Kontrolü', muhur_bilgisi: 'Mühür Bilgisi' };
export const LABEL = (id: string) => {
  const [who, ...rest] = id.split('_');
  const word = WORDS[rest.join('_')];
  return who === 'lyra' ? word : `${CHARACTERS[who as keyof typeof CHARACTERS].name} ${word}`;
};
export const tie = (n: number) => (n < 15 ? 'Gergin' : n < 25 ? 'Mesafeli' : n < 45 ? 'Temkinli' : n < 70 ? 'Tanıdık' : 'Yakın');
const Meter = ({ label, value }: { label: string; value: number }) => (
  <label className="meter"><span>{label}</span><span>{value}/100</span><progress max={100} value={value} /></label>
);

export function Bonds({ state }: { state: GameState }) {
  const [open, setOpen] = useState<string | null>(null);
  const [card, setCard] = useState<SpecialScene | null>(null);
  return (
    <>
      {Object.entries(CHARACTERS).map(([k, c]) => {
        const met = c.meet !== null && state.scene >= SCENES.findIndex((s) => s.id === c.meet);
        const bag = state.bonds[`${k}_bag`];
        return (
          <section key={k}>
            <button className="link" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
              {c.name} · {met ? `${bag}/100 · ${tie(bag)}` : 'Henüz karşılaşmadı'} →
            </button>
            {open === k && (
              <div className="profile">
                <Figure src={CHARACTER_IMAGES[c.name] ?? `assets/characters/${k}.webp`} className="portrait" silhouette />
                <p>{c.about}</p>
                {c.axes.filter((a) => !(k === 'vaelen' && a === 'yakinlik')).map((a) => <Meter key={a} label={LABEL(`${k}_${a}`)} value={state.bonds[`${k}_${a}`]} />)}
                {SPECIAL_SCENES.filter((s) => s.owner === k).map((s) =>
                  met && checkUnlockConditions(state, s.requires)
                    ? <button key={s.id} onClick={() => setCard(s)}>Özel sahneye gir</button>
                    : <p key={s.id}><em>Özel sahne kilitli</em></p>)}
              </div>
            )}
          </section>
        );
      })}
      {card && (
        <div className="card" role="dialog"><h2>{card.title}</h2><p>{card.text}</p><button onClick={() => setCard(null)}>Geri dön</button></div>
      )}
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
