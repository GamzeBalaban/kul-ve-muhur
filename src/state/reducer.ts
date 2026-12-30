import { STORY } from '../data/story';
import type { AUDIO, SceneInsetConfig } from '../data/mediaManifest';
import { CHARACTERS } from '../data/rules';

export interface Cond { picked?: string[]; not?: string[]; min?: Record<string, number>; rota?: string; any?: boolean }
export interface Beat { who?: string; text: string; inner?: boolean; image?: string; when?: Cond; imageWhen?: Cond }
export interface ChoiceEffects {
  add?: Record<string, number>; // lyra_* ve caspian_sevgi gibi bağlar
  set?: Record<string, boolean | string>;
  memory?: string[];
}
export interface Choice {
  ad?: string; clue?: string; extra?: boolean; hidden?: boolean; id: string; text: string; beats: Beat[]; effects?: ChoiceEffects }
export interface Scene { bg?: string; media?: string; bgm?: keyof typeof AUDIO; id: string; title: string; exit?: ChoiceEffects; inset?: SceneInsetConfig; pre: Beat[]; choices: Choice[]; post: Beat[] }
export const SCENES: Scene[] = STORY;

export type Part = 'pre' | 'choice' | 'resp' | 'post' | 'end';
export interface GameState {
  version: 5; clues: string[]; unlocks: string[]; scene: number; part: Part; beat: number; picked: string | null;
  bonds: Record<string, number>; lyra: Record<string, number>; hidden: Record<string, boolean | string>; memory: string[]; choiceHistory: string[];
}

// Senaryodaki değişken sözlüğü: sayılar 0, bayraklar false, liste ve b2_rota boş başlar.
export function initialState(): GameState {
  const bonds: Record<string, number> = {};
  for (const [k, c] of Object.entries(CHARACTERS)) for (const axis of c.axes) bonds[`${k}_${axis}`] = 0;
  return {
    version: 5, clues: [], unlocks: [], scene: 0, part: 'pre', beat: 0, picked: null, bonds, memory: [], choiceHistory: [],
    lyra: { lyra_cesaret: 0, lyra_temkin: 0, lyra_guc_kontrolu: 0, lyra_muhur_bilgisi: 0 },
    hidden: { yangin_sirri: false, borsa_suphesi: false, kacis: false, hafiza_bedeli: false, levha_gizli: false, mira_izi: false, b2_rota: '' },
  };
}

export function test(state: GameState, c: Cond): boolean {
  const past = (id: string) => state.choiceHistory.includes(id);
  const checks = [
    ...(c.picked ? [c.picked.some(past)] : []),
    ...(c.not ? [!c.not.some(past)] : []),
    ...(c.rota ? [state.hidden.b2_rota === c.rota] : []),
    ...Object.entries(c.min ?? {}).map(([k, v]) => (state.bonds[k] ?? state.lyra[k] ?? 0) >= v),
  ];
  return c.any ? checks.some(Boolean) : checks.every(Boolean);
}

function applyChoice(state: GameState, e: ChoiceEffects): GameState {
  const next = { ...state, bonds: { ...state.bonds }, lyra: { ...state.lyra }, hidden: { ...state.hidden, ...e.set }, memory: [...state.memory, ...(e.memory ?? [])] };
  for (const [k, n] of Object.entries(e.add ?? {})) {
    const group = k in next.lyra ? next.lyra : next.bonds;
    group[k] = (group[k] ?? 0) + n;
  }
  return next;
}

export const beatsOf = (s: GameState): Beat[] => {
  const scene = SCENES[s.scene];
  const list = s.part === 'pre' ? scene.pre : s.part === 'post' ? scene.post
    : s.part === 'resp' ? scene.choices.find((c) => c.id === s.picked)?.beats ?? [] : [];
  return list.filter((b) => !b.when || test(s, b.when));
};

// Bir sonraki bölüme geçer; boş bölümleri atlar.
function nextPart(s: GameState): GameState {
  const scene = SCENES[s.scene];
  let n: GameState;
  // Ek sahne (reklam) bitince asıl seçime dönülür.
  if (s.part === 'resp' && scene.choices.find((c) => c.id === s.picked)?.extra) return { ...s, part: 'choice', beat: 0 };
  if (s.part === 'pre' && scene.choices.length) return { ...s, part: 'choice', beat: 0 };
  if (s.part === 'pre' || s.part === 'choice' || s.part === 'resp') n = { ...s, part: s.part === 'choice' ? 'resp' : 'post', beat: 0 };
  else if (s.scene + 1 < SCENES.length) n = { ...(scene.exit ? applyChoice(s, scene.exit) : s), scene: s.scene + 1, part: 'pre', beat: 0, picked: null };
  else return { ...s, part: 'end' };
  return beatsOf(n).length ? n : nextPart(n);
}

export type Action = { type: 'NEXT' } | { type: 'CHOOSE'; id: string; adWatched?: boolean } | { type: 'RESET' } | { type: 'LOAD'; state: GameState } | { type: 'CLUE'; id: string };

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
  if (!picked || (picked.ad && !action.adWatched)) return state;
  const effects = SCENES[state.scene].choices.find((c) => c.id === action.id)?.effects;
  let next = effects ? applyChoice(state, effects) : state;
  if (picked.ad) next = { ...next, unlocks: [...next.unlocks, picked.ad] };
  if (picked.clue) next = { ...next, clues: [...next.clues, picked.clue] };
  return nextPart({ ...next, picked: action.id, choiceHistory: [...state.choiceHistory, action.id] });
}