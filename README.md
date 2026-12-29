# Kül ve Mühür — Bölüm 0
Çalıştırma: `npm install` ve `npm run dev`. Derleme: `npm run build`.
Varlıklar: public/assets/{backgrounds,characters,videos,audio}; adlar src/data/mediaManifest.ts içinde.
Metni yenileme: `python tools/gen_scenes.py bolum0.md` (belgenin düz metni).

## Senaryoyu güncelleme
Metin `docs/senaryo.docx` dosyasındadır. Değiştirdikten sonra `python tools/gen_story.py` komutunu çalıştırın; `src/data/story.ts` yeniden üretilir.

## Yeni görsel ekleme
Görselleri public/assets altına koyduktan sonra `python tools/webp.py` çalıştırın (önce yedek alın).
