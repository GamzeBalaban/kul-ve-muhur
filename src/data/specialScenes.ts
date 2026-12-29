import type { Requirements } from './rules';

export interface SpecialScene { id: string; owner: string; title: string; text: string; requires: Requirements }
const PLACEHOLDER = 'Bu gizem sonraki bölümde açılacak';

// Metinleri buraya ekle.
export const SPECIAL_SCENES: SpecialScene[] = [
  { id: 'vaelen_ozel', owner: 'vaelen', title: 'Vaelen · Özel sahne', text: PLACEHOLDER, requires: { min: { vaelen_guven: 20, vaelen_saygi: 22 }, anyHistory: ['s11_1', 's12_2'], hidden: { borsa_suphesi: 1 } } },
  { id: 'talia_ozel', owner: 'talia', title: 'Talia · Özel sahne', text: PLACEHOLDER, requires: { min: { talia_guven: 22 }, history: ['s06_1'] } },
  { id: 'orin_ozel', owner: 'orin', title: 'Orin · Özel sahne', text: PLACEHOLDER, requires: { min: { orin_guven: 22 }, history: ['s05_1'] } },
];
