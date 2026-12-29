// Görünür bağlar ve alt eksenleri. Gizli değişkenler UI'da gösterilmez.
export const CHARACTERS = {
  vaelen: { name: 'Vaelen', axes: ['guven', 'saygi', 'yakinlik', 'sadakat'], meet: 's10', about: 'Kül Borsası adına hareket eden kurye. Kayıp levhayı ve Lyra’yı bulmakla görevli.' },
  talia: { name: 'Talia', axes: ['guven', 'dostluk', 'sadakat'], meet: 's06', about: 'Haber ve işaret takip eden bir adam. Lyra’yı arayanları fark eder.' },
  orin: { name: 'Orin', axes: ['guven', 'sadakat'], meet: 's05', about: 'Eski eşyalarla dolu atölyenin sahibi. Liman haberlerini bilen tamirci.' },
  caspian: { name: 'Caspian', axes: ['guven', 'sevgi', 'ozlem'], meet: 'b2_s07', about: 'Veliaht prens.' },
  isabella: { name: 'Isabella', axes: ['guven', 'saygi', 'yakinlik'], meet: 'b2_s08', about: 'Sarayda yaşıyor.' },
  seraphina: { name: 'Seraphina', axes: ['guven', 'rekabet', 'dostluk'], meet: null, about: 'Hikâyesi henüz açılmadı.' },
} as const;

export interface Requirements { min?: Record<string, number>; history?: string[]; anyHistory?: string[]; hidden?: Record<string, number>; }
