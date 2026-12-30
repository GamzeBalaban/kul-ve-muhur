// fade: mekân değişimi (otomatik). Buraya yazılan sahne veya satır bunu geçersiz kılar.
export type Kind = 'none' | 'fade' | 'drama';
export const SCENE_TRANSITIONS: Record<string, Kind> = { s10: 'drama', b1_s01: 'drama', b1_s06: 'drama', b2_s01: 'drama', s13: 'drama', b3_s01: 'drama', b4_s01: 'drama' };
// Sahne içindeki dramatik an: satıra gelince kısa kararma.
export const BEAT_FX: { scene: string; line: string }[] = [
  { scene: 's01', line: 'tavanın bir bölümü çöktü' },
  { scene: 'b1_s06', line: 'Gölge aniden ileri atıldı' },
  { scene: 'b1_s06', line: 'Gölge bir kez daha saldırdı' },
];
