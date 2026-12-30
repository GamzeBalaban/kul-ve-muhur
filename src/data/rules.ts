// Senaryodaki bağlar. Orin ve listede olmayanlar için puan tutulmaz.
export const CHARACTERS = {
  caspian: { name: 'Caspian', axes: ['guven', 'sevgi'], about: 'Veliaht prens.' },
  vaelen: { name: 'Vaelen', axes: ['guven', 'yakinlik'], about: 'Kül Borsası adına hareket eden kurye. Kayıp levhayı ve Lyra’yı bulmakla görevli.' },
  seraphina: { name: 'Seraphina', axes: ['dostluk', 'guven'], about: 'Konuşkan, meraklı ve cesur.' },
  isabella: { name: 'Isabella', axes: ['saygi', 'yakinlik'], about: 'Sarayda yaşıyor.' },
  talia: { name: 'Talia', axes: ['guven', 'dostluk'], about: 'Haber ve işaret takip eder. Lyra’yı arayanları fark eder.' },
} as const;
