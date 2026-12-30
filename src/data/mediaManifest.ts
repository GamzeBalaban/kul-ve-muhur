// Tüm dosya yolları burada. Dosya adını değiştirirsen yalnız bu dosyayı güncelle.
const bg = (name: string) => [
  `assets/backgrounds/${name}.webp`,
  `assets/backgrounds/${name}.jpg`,
  `assets/backgrounds/${name}.jpeg`,
];
const ch = (name: string) => `assets/characters/${name}.webp`;
const inset = (name: string) => [
  `assets/insets/${name}.webp`,
  `assets/insets/${name}.jpg`,
  `assets/insets/${name}.jpeg`,
  `assets/backgrounds/${name}.webp`,
  `assets/backgrounds/${name}.jpg`,
  `assets/backgrounds/${name}.jpeg`,
];

// Kendi dosyası varsa o, yoksa BG_ALIAS'taki görsel.
export const chapterBg = (name: string) => [...bg(name), ...(BG_ALIAS[name] ? bg(BG_ALIAS[name]) : [])];
export const chapterInset = (name: string) => inset(name);

export const cgImage = (name: string) => [
  `assets/cg/${name}.webp`,
  `assets/cg/${name}.jpg`,
  `assets/cg/${name}.jpeg`,
  `assets/cg/${name}.png`,
  ...(CG_ALIAS[name] ? [`assets/cg/${CG_ALIAS[name]}.webp`] : []),
];
// Senaryodaki CG kodu -> klasördeki mevcut dosya.
const CG_ALIAS: Record<string, string> = { CG_00_01: 'cg_ep00_yangin', CG_00_04: 'cg_ep00_vaelen', CG_02_06: 'b2_gorsel_05', CG_02_11: 'b2_gorsel_09' };

export const BACKGROUNDS: Record<string, string[]> = {
  s01: bg('bg_yanan_ev'),
  s02: bg('bg_yanan_ev'),
  s03: bg('bg_sehir_gece'),
  s04: bg('bg_firin'),
  s05: bg('bg_atolye_gece'),
  s06: bg('bg_branda'),
  s07: bg('bg_rihtim_gece'),
  s08: bg('bg_depo'),
  s09: bg('bg_dar_gecit'),
  s10: bg('bg_liman_gece'),
  s11: bg('bg_liman_gece'),
  s12: bg('bg_merdiven'),
  s13: bg('bg_kule'),

  // Bölüm 1 & 2 ek sahne arka planları (klasördeki mevcut dosyalara eşlendi)
  b1_esik: bg('bg_esik_golgesi'),
  b1_muhur: bg('bg_muhur_odasi'),
  b1_yeralti: bg('bg_yeralti_merdiven'),
  b1_kul_borsasi: bg('bg_kul_borsasi_siginak'),
  b2_s02: bg('bg_b2_s02'),
  b2_s06: bg('bg_b2_s06'),
  b2_s08: bg('bg_oda_gece'),
  b2_s14: bg('bg_taht_salonu'),
  b2_taht: bg('bg_taht_salonu'),
};

// Kendi dosyası olmayan sahne arka planları, mevcut uygun görsele bağlanır.
export const BG_ALIAS: Record<string, string> = {
  bg_borsa_arsiv: 'bg_kul_borsasi_siginak', bg_eski_esya_odasi: 'bg_kul_borsasi_siginak',
  bg_yeralti_gecit: 'bg_yeralti_merdiven', bg_yeralti_kirmizi_yagmur: 'bg_esik_golgesi',
  bg_siginak_oda: 'bg_kul_borsasi_siginak', bg_siginak_gece: 'bg_kul_borsasi_siginak',
  bg_siginak_harita: 'bg_kul_borsasi_siginak', bg_arsiv_gece: 'bg_kul_borsasi_siginak',
  bg_nox_kule: 'bg_kule', bg_siginak_uyanis: 'bg_kul_borsasi_siginak',
  bg_b2_s01: 'bg_kul_borsasi_siginak', bg_b2_s03: 'bg_kul_borsasi_siginak',
  bg_b2_s04: 'bg_dar_gecit', bg_b2_s05: 'bg_sehir_gece',
  bg_b2_s07: 'bg_oda_gece', bg_b2_s08: 'bg_oda_gece', bg_b2_s09: 'bg_kule',
  bg_b2_s10: 'bg_depo', bg_b2_s11: 'bg_depo', bg_b2_s12: 'bg_depo', bg_b2_s13: 'bg_depo',
  bg_b2_s14: 'bg_taht_salonu',
  bg_saray_kral_oda: 'bg_taht_salonu', bg_saray_arsiv_oda: 'bg_kul_borsasi_siginak', bg_saray_arsiv_arka: 'bg_kul_borsasi_siginak',
  bg_saray_avlu_gece: 'bg_sehir_gece', bg_isabella_bahce: 'bg_sehir_gece', bg_saray_oda_gece: 'bg_oda_gece', bg_bilinmeyen_oda: 'bg_depo',
  bg_asterra_saray_dis: 'bg_kule', bg_saray_giris: 'bg_taht_salonu', bg_saray_taht_odasi: 'bg_taht_salonu',
  bg_saray_koridor: 'bg_taht_salonu', bg_saray_balkon: 'bg_sehir_gece', bg_saray_arsiv: 'bg_kul_borsasi_siginak',
  bg_isabella_oda: 'bg_oda_gece', bg_saray_gece_bahce: 'bg_sehir_gece', bg_saray_arsiv_gece: 'bg_kul_borsasi_siginak',
  bg_saray_karanlik_koridor: 'bg_yeralti_merdiven', bg_muhur_tapinagi: 'bg_muhur_odasi',
  bg_saray_koridor_gece: 'bg_yeralti_merdiven', bg_saray_taht_odasi_gece: 'bg_taht_salonu', bg_lyra_oda_gece: 'bg_oda_gece',
};
// Sahne ortasında mekân değişimi: bu konuşmacı/ad ilk geçtiği satırdan itibaren.
export const BG_SWITCH: Record<string, { from: string; bg: string }> = { b2_s14: { from: 'Nox', bg: 'bg_kule' } };

export const CG_IMAGES = {
  ep00_vaelen: cgImage('cg_ep00_vaelen'),
  ep00_yangin: cgImage('cg_ep00_yangin'),
  esik_golgesi: cgImage('cg_esik_golgesi'),
  kan_hatirlar: cgImage('cg_kan_hatirlar'),
  nox_muhur: cgImage('cg_nox_muhur'),
  b2_gorsel_05: cgImage('b2_gorsel_05'),
  b2_gorsel_09: cgImage('b2_gorsel_09'),
} as const;

// Açılış görseli (ana ekran ve S01)
export const SPLASH_INTRO = [...bg('splash_intro'), 'assets/covers/kul-ve-muhur-kapak.webp'];

// Anahtar, metindeki konuşmacı adıdır (lyra_cocuk görsel anahtarıdır).
export const CHARACTER_IMAGES: Record<string, string> = {
  Lyra: ch('lyra'),
  lyra_cocuk: ch('lyra_cocuk'),
  lyra2: ch('lyra2'),
  Anne: ch('anne'),
  'Fırıncı': ch('firinci'),
  Orin: ch('orin'),
  Talia: ch('talia'),
  Vaelen: ch('vaelen'),
  Caspian: ch('caspian'),
  kral_caspian: ch('kral_caspian'),
  Isabella: ch('isabella'),
  Mira: ch('mira'),
  Nox: ch('nox'),
  Seraphina: ch('seraphina'),
  Draven: ch('draven'),
  lord_draven: ch('lord_draven'),
  kul_borsasi_yonetici: ch('kul_borsasi_yonetici'),
  muhur_basrahibesi: ch('muhur_basrahibesi'),
  esik_golgesi: ch('esik_golgesi'),

  // Portresi olmayan yan / bilinmeyen karakterler için fallback
  'Kadın': ch('silhouette_npc'),
  'Mühür Başrahibesi': ch('muhur_basrahibesi'),
  Adam: ch('silhouette_npc'),
  'Tüccar 1': ch('silhouette_npc'),
  'Tüccar 2': ch('silhouette_npc'),
  'Bilinmeyen Adam': ch('silhouette_npc'),
  'Bilinmeyen Kişi': ch('silhouette_npc'),
  Ses: ch('figure_back'),
  'Gizemli Ses': ch('figure_back'),
  'Gizemli Kişi': ch('figure_back'),
  'Bilinmeyen Ses': ch('figure_back'),
  Kral: ch('kral'),
  'Gölge': ch('esik_golgesi'),
};

// Sahneye özel görsel: S01 ve S02'de Lyra çocuktur.
export const SCENE_PORTRAITS: Record<string, Record<string, string>> = {
  s01: { Lyra: 'lyra_cocuk' },
  s02: { Lyra: 'lyra_cocuk' },
  b1_s05: { Ses: '-' }, // annenin sesi: portre yok
};

export const FIGURE_BACK = ch('figure_back'); // yalnız final sahnesi
export const NPC_SILHOUETTE = ch('silhouette_npc'); // portresi olmayan yan karakterler
export const MAIN_CHARACTERS = [
  'Lyra',
  'lyra_cocuk',
  'Vaelen',
  'Orin',
  'Talia',
  'Caspian',
  'Isabella',
];

// Geriye dönük uyumluluk için korunuyor
export const INSET_04 = inset('inset_04');

// Sahne bazlı ara görseller (5 sn otomatik kapanır, tıklayınca geçilir)
export const INSETS = {
  s04: inset('inset_04'),
  s08: inset('inset_yarim_levha'),
  s12: inset('inset_merdiven_inis'),
} as const;

export type SceneInsetTiming = 'enter' | 'exit';

export interface SceneInsetConfig {
  key: keyof typeof INSETS;
  durationMs?: number; // varsayılan 5000 (5 sn)
  skippable?: boolean; // varsayılan true (tıklayınca kapanır)
  timing?: SceneInsetTiming; // varsayılan 'enter'
}

export const VIDEOS: Record<string, string> = {
  intro: 'assets/videos/intro.mp4',
  s02: 'assets/videos/kan-yagmuru.mp4',
  esik_golgesi: 'assets/videos/video_esik_golgesi.mp4',
};

export const AUDIO = {
  bgm: ['assets/audio/bgm.mp3', 'assets/audio/bgm.wav'],
  emotional: ['assets/audio/b2_emotional.mp3', 'assets/audio/b2_emotional.wav'],
} as const;