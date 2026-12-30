
export const TIMED: Record<string, { seconds: number; fallback: string }> = { s09: { seconds: 8, fallback: 's09_timeout' } };
export const HOTSPOTS: Record<string, { x: number; y: number; note: string }[]> = {
 s04: [],
  s08: [{ x: 50, y: 50, note: 'Birbirine dolanan çizgiler' }, { x: 66, y: 62, note: 'Kırık kenar' }],
};
