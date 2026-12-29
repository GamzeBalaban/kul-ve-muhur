import { STORY } from '../data/story';
import type { AUDIO, SceneInsetConfig } from '../data/mediaManifest';
import { CHARACTERS, type Requirements } from '../data/rules';

export interface Beat { who?: string; text: string; inner?: boolean; image?: string }
export interface ChoiceEffects {
  stats?: Record<string, number>;
  bonds?: Record<string, Record<string, number | undefined>>;
  hidden?: Record<string, boolean | string | number>; // sayı eklenir
}
export interface Choice {
  requiredStats?: Partial<Record<'cesaret' | 'temkin' | 'guc_kontrol' | 'muhur_bilgisi', number>>;
  requiredBonds?: Record<string, number>; // vaelen_bag, vaelen_guven ...
  ad?: string; clue?: string; extra?: boolean; hidden?: boolean; id: string; text: string; beats: Beat[]; effects?: ChoiceEffects }
export interface Scene { bg?: string; media?: string; bgm?: keyof typeof AUDIO; id: string; title: string; inset?: SceneInsetConfig; pre: Beat[]; choices: Choice[]; post: Beat[] }
export const SCENES: Scene[] = STORY;

export type Part = 'pre' | 'choice' | 'resp' | 'post' | 'end';
export interface GameState {
  version: 4; clues: string[]; unlocks: string[]; scene: number; part: Part; beat: number; picked: string | null;
  bonds: Record<string, number>; lyra: Record<string, number>; hidden: Record<string, number | string>; choiceHistory: string[];
}

export function initialState(): GameState {
  const bonds: Record<string, number> = {};
  for (const [k, c] of Object.entries(CHARACTERS)) if (c.axes.length) for (const axis of ['bag', ...c.axes]) bonds[`${k}_${axis}`] = 20;
  return {
    version: 4, clues: [], unlocks: [], scene: 0, part: 'pre', beat: 0, picked: null, bonds, choiceHistory: [],
    lyra: { lyra_cesaret: 30, lyra_temkin: 30, lyra_guc_kontrol: 30, lyra_muhur_bilgisi: 5 },
    hidden: { yangin_sirri: 0, kan_yagmuru: 1, levha_gizli: 0, kraliyet_sirri: 0, levha_lyra: 0, levha_yeri_biliniyor: 0, hafiza_bedeli: 0, borsa_suphesi: 0, mira_izi: 0, cocukluk_anilari: 0, gizlilik: 0, vaelen_suphe: 0 },
  };
}

export function checkUnlockConditions(state: GameState, req: Requirements): boolean {
  const past = (id: string) => state.choiceHistory.includes(id);
  return Object.entries(req.min ?? {}).every(([k, v]) => (state.bonds[k] ?? state.lyra[k] ?? 0) >= v)
    && (req.history ?? []).every(past)
    && (!req.anyHistory || req.anyHistory.some(past))
    && Object.entries(req.hidden ?? {}).every(([k, v]) => (typeof state.hidden[k] === 'string' ? 1 : Number(state.hidden[k] ?? 0)) >= v);
}

function apply(state: GameState, effects: string): GameState {
  const next = { ...state, bonds: { ...state.bonds }, lyra: { ...state.lyra }, hidden: { ...state.hidden } };
  for (const token of effects.split(' ')) {
    const m = token.match(/^(\w+)([+-]\d+)$/);
    if (!m) continue;
    const [, id, delta] = m;
    const group: Record<string, number | string> = id in next.lyra ? next.lyra : id in next.bonds ? next.bonds : next.hidden;
    const value = Number(group[id] ?? 0) + Number(delta);
    group[id] = group === next.hidden ? value : Math.max(0, Math.min(100, value));
  }
  return next;
}

// scenes.ts içindeki effects, rules.ts tablosundan önceliklidir.
function applyChoice(state: GameState, e: ChoiceEffects): GameState {
  const signed = (id: string, n = 0) => `${id}${n < 0 ? '' : '+'}${n}`;
  const tokens = Object.entries(e.stats ?? {}).map(([k, n]) => signed(k, n));
  for (const [key, axes] of Object.entries(e.bonds ?? {}))
    for (const [axis, n] of Object.entries(axes)) tokens.push(signed(axis === 'total' ? key : key.replace(/bag$/, axis), n));
  const next = apply(state, tokens.join(' '));
  for (const [k, v] of Object.entries(e.hidden ?? {})) next.hidden[k] = typeof v === 'number' ? Number(next.hidden[k] ?? 0) + v : typeof v === 'string' ? v : Number(v);
  return next;
}

export const beatsOf = (s: GameState): Beat[] => {
  const scene = SCENES[s.scene];
  if (s.part === 'pre') return scene.pre;
  if (s.part === 'post') return scene.post;
  if (s.part === 'resp') return scene.choices.find((c) => c.id === s.picked)?.beats ?? [];
  return [];
};

// Bir sonraki bölüme geçer; boş bölümleri atlar.
function nextPart(s: GameState): GameState {
  const scene = SCENES[s.scene];
  let n: GameState;
  // Ek sahne (reklam) bitince asıl seçime dönülür.
  if (s.part === 'resp' && scene.choices.find((c) => c.id === s.picked)?.extra) return { ...s, part: 'choice', beat: 0 };
  if (s.part === 'pre' && scene.choices.length) return { ...s, part: 'choice', beat: 0 };
  if (s.part === 'pre' || s.part === 'choice' || s.part === 'resp') n = { ...s, part: s.part === 'choice' ? 'resp' : 'post', beat: 0 };
  else if (s.scene + 1 < SCENES.length) n = { ...s, scene: s.scene + 1, part: 'pre', beat: 0, picked: null };
  else return { ...s, part: 'end' };
  return beatsOf(n).length ? n : nextPart(n);
}

export type Action = { type: 'NEXT' } | { type: 'CHOOSE'; id: string; adWatched?: boolean } | { type: 'RESET' } | { type: 'LOAD'; state: GameState } | { type: 'CLUE'; id: string };

const REASONS: Record<string, string> = { cesaret: 'Buna cesaretin henüz yetmiyor.', temkin: 'Henüz yeterince tedbirli değilsin.', guc_kontrol: 'Gücün henüz elinde değil.', muhur_bilgisi: 'Mühür hakkında yeterince şey bilmiyorsun.', bag: 'aranızda henüz o bağ yok.', guven: 'sana henüz güvenmiyor.', saygi: 'seni henüz ciddiye almıyor.', yakinlik: 'sana henüz o kadar yakın değil.', sevgi: 'kalbi henüz açık değil.', ozlem: 'henüz seni aramıyor.', sadakat: 'henüz senin tarafında değil.', rekabet: 'seni henüz rakip görmüyor.' };
// Kilitliyse kısa gerekçe (sayısız), açıksa null.
export function lockReason(state: GameState, c: Choice): string | null {
  for (const [k, v] of Object.entries(c.requiredStats ?? {})) if (state.lyra[`lyra_${k}`] < v!) return REASONS[k];
  for (const [id, v] of Object.entries(c.requiredBonds ?? {})) {
    const [who, axis] = id.split('_');
    if ((state.bonds[id] ?? 0) < v) return `${CHARACTERS[who as keyof typeof CHARACTERS].name}: ${REASONS[axis]}`;
  }
  return null;
}

export function reducer(state: GameState, action: Action): GameState {
  if (action.type === 'RESET') return initialState();
  if (action.type === 'LOAD') return action.state;
  if (action.type === 'CLUE') return state.clues.includes(action.id) ? state : { ...state, clues: [...state.clues, action.id] };
  if (action.type === 'NEXT') {
    if (state.part === 'choice' || state.part === 'end') return state;
    return state.beat + 1 < beatsOf(state).length ? { ...state, beat: state.beat + 1 } : nextPart(state);
  }
  if (action.type !== 'CHOOSE' || state.part !== 'choice') return state;
  const picked = SCENES[state.scene].choices.find((c) => c.id === action.id);
  if (!picked || lockReason(state, picked) || (picked.ad && !action.adWatched)) return state;
  const effects = SCENES[state.scene].choices.find((c) => c.id === action.id)?.effects;
  let next = effects ? applyChoice(state, effects) : state;
  if (picked.ad) next = { ...next, unlocks: [...next.unlocks, picked.ad] };
  if (picked.clue) next = { ...next, clues: [...next.clues, picked.clue] };
  return nextPart({ ...next, picked: action.id, choiceHistory: [...state.choiceHistory, action.id] });
}