#!/usr/bin/env python3
"""docs/senaryo.docx -> src/data/story.ts   (çalıştır: python tools/gen_story.py)"""
import json, re, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
ANNE_ADI = '———'  # annenin adı belli olunca buraya yaz ve betiği yeniden çalıştır
VISUALS = json.loads((ROOT / 'tools/visuals.json').read_text(encoding='utf-8'))

def lines():
    body = ET.fromstring(zipfile.ZipFile(ROOT / 'docs/senaryo.docx').read('word/document.xml')).find(W + 'body')
    out = []
    for p in body.findall(W + 'p'):  # tablolar (yazar notları) atlanır
        t = ''.join(e.text or '' if e.tag == W + 't' else '\n' if e.tag == W + 'br' else ' ' if e.tag == W + 'tab' else '' for e in p.iter())
        out += [x.strip().replace('{ANNE_ADI}', ANNE_ADI) for x in t.split('\n') if x.strip()]
    clean = []
    for x in out:  # web görseli başlığı + alan adı satırları
        if re.fullmatch(r'([a-z0-9-]+\.)+[a-z]{2,8}', x):
            clean.pop()
        else:
            clean.append(x)
    return clean

NAMES = {n.upper().replace('I', 'I'): n for n in ['Lyra', 'Vaelen', 'Talia', 'Caspian', 'Kral', 'Isabella', 'Seraphina', 'Draven', 'Nox', 'Anne', 'Fırıncı', 'Orin', 'Mühür Başrahibesi', 'Haberci', 'Görevli', 'Gizemli Kişi', 'Gizemli Ses', 'Tüccar 1', 'Tüccar 2', 'Bilinmeyen Kişi', 'Bilinmeyen Ses', 'Bilinmeyen Adam', 'Ses', 'Muhafız', 'Kadın', 'Kadının Sesi', 'Kadın Sesi', 'Başka Bir Kadın', 'Başka Bir Ses', 'İkinci Ses', 'Adam', 'Adam 1', 'Adam 2', 'Gölge', 'Hizmetkâr', 'Asker', 'Genç Adamın Sesi', 'Yaşlı Kadın', 'Mektup', 'Genç Adam', 'Genç Kadının Sesi', 'Belge']}
tr_key = lambda s: s.replace('İ', 'i').replace('I', 'i').replace('ı', 'i').lower()  # TALIA = Talia
BY_KEY = {tr_key(n): n for n in NAMES.values()}
SPEAKER = re.compile(r'^([^:"“]{2,30}?)(?: \(([^)]*)\))?:\s*(.*)$')

def speaker(x):
    m = SPEAKER.match(x)
    if not m: return None
    raw = m[1].replace("Caspian'ın sesi", 'Caspian').replace('Caspian’ın sesi', 'Caspian')
    if tr_key(raw) in ('ANLATICI', tr_key('Anlatıcı')): return ('', False, m[3])
    name = BY_KEY.get(tr_key(raw))
    return name and (name, m[2] == 'iç ses', m[3])

HEAD = re.compile(r'^(?:SAHNE (\d+)|(b\d_s\d\d)|BÖLÜM (0)) — (.+)$')
CHAPTER = re.compile(r'^BÖLÜM (\d)(?: —|$)')
STOP = re.compile(r'^(BÖLÜM \d|Bölüm \d\S* (aktarılacak|— Karakter)|BÖLÜM SONU|KÜL VE MÜHÜR$|CHAPTER |DEVAM EDECEK|CG listesi|[A-I]\. )')
META = re.compile(r'^(Scene ID|ID:|Karakterler:|Seçim yok|Bu sahnede seçim yok|Karakter yaklaşımı|Bu seçimi incele|Bu sahne ana hikâye|Bu sahne seçimden|Bu da ayrı|Özel romantik sahne|İlk büyük seçim$|LYRA NE YAPMALI|Bölümün ilk önemli seçimi|Süre:|Süre dolumu|EK SAHNE|Premium seçim|Bölüm \d.* devam eder|Dal s\d\d_[A-D]:|(Süreli )?([Ss]eçim|SEÇİM) \d|Önemli:|Seçilen karakterle|Oyuncu seçimi|Son seçim|Bu bölümde|OYUNCU SEÇİMİ|SON SEÇİM|Tür:|Bu sahnede (Nox|kişinin))')
OPTION = re.compile(r'^([A-D])(?:\)| —) (.+)$')
DAL = re.compile(r'^Dal ([A-D]) — s01_[A-D]: (.+)$')
MERGE = re.compile(r'^(Birleşme|Ortak devam|Ortak final|ORTAK DEVAM|ORTAK FİNAL|Anlatıcı — tüm)')
EFFECT = re.compile(r'^(DEĞİŞKEN ETKİSİ|Etki|Etkisi|Değişken|Değişkenler|Sonuç):\s*(.+)$')

def effects(text):
    add, put = {}, {}
    memory = re.findall(r'cocukluk_anilari listesine "([a-z_]+)"', text)
    for key, axis, delta, value in re.findall(r'([a-z0-9_]+)(?:\.([a-z]+))?\s*(?:([+-]\s*\d+)|=\s*"?([a-z_]+)"?)', text):
        if value:
            put[key] = {'true': True, 'false': False}.get(value, value)
        else:
            name = key.removesuffix('_bag') + '_' + axis if axis else key
            add[name] = add.get(name, 0) + int(delta.replace(' ', ''))
    return {k: v for k, v in (('add', add), ('set', put), ('memory', memory)) if v}

def condition(text):
    """KOŞUL satırındaki koşulu oyunun anlayacağı biçime çevirir."""
    if m := re.search(r'b2_rota = "(\w+)"', text): return {'rota': m[1]}
    if 'iki koşul birlikte' in text: return {'min': {'caspian_sevgi': 2, 'vaelen_yakinlik': 2}}
    m = re.search(r'([a-z_]+?)(?:_bag\.([a-z]+))? en az (\d+)', text)
    assert m, f'tanınmayan koşul: {text}'
    return {'min': {f'{m[1]}_{m[2]}' if m[2] else m[1]: int(m[3])}}

def scene(sid, title, body):
    v = VISUALS.get(sid, {})
    s = {'id': sid, 'title': title, **{k: v[k] for k in ('bg', 'media', 'bgm', 'inset') if k in v}, 'pre': [], 'choices': [], 'post': []}
    where, cur, later, image, i = 'pre', None, None, None, 0

    def add(text, who='', inner=False, when=None):
        nonlocal image, where
        if where == 'closed': where = 'post'
        beat = {**({'who': who} if who else {}), 'text': text, **({'inner': True} if inner else {}), **({'when': when} if when else {})}
        if image: beat['image'], image = image, None
        (cur['beats'] if where == 'option' else s[where]).append(beat)

    def option(cid, text, **extra):
        nonlocal where, cur
        cur = next((c for c in s['choices'] if c['id'] == cid), None)
        if cur: cur['beats'] = []  # önce liste, sonra dal metni
        else:
            cur = {'id': cid, 'text': text.strip('"“”'), 'beats': [], **extra}
            s['choices'].append(cur)
        where = 'option'

    while i < len(body):
        x = body[i].split(' Bu sahnede romantik tercih')[0]; i += 1
        if x.startswith('KOŞUL: Bu CG'):  # seçimden sonra, koşul sağlanırsa gösterilir
            picks = [f"{sid}_{'ABCD'.index(c) + 1}" for c in re.findall(r'\b([A-D])\b', x.split('Seçim', 1)[1])]
            when = {'picked': picks, 'any': True}
            if 'caspian_bag.sevgi' in x: when['min'] = {'caspian_sevgi': 2}
            later, image = (image, when), None
        elif x.startswith('KOŞUL — mira_izi = false'):  # not alınmadıysa başka cümle
            old = next(b for b in s['pre'] if b['text'].startswith('Lyra masanın üzerindeki notu'))
            old['when'] = {'not': ['s07_3']}
            s['pre'].insert(s['pre'].index(old) + 1, {'text': re.search(r'“(.+?)”', x)[1], 'when': {'picked': ['s07_3']}})
            s['exit'] = {'set': {'mira_izi': True}}
        elif x.startswith('KOŞUL —'):
            when = condition(x)
            m = re.search(r'(ANLATICI|LYRA|CASPIAN|VAELEN): (.+?)(?: \([^)]*\))?$', x)
            who = {'LYRA': 'Lyra', 'CASPIAN': 'Caspian', 'VAELEN': 'Vaelen'}.get(m[1], '')
            lead = x[:m.start()].split(':', 1)[1].strip()
            if 'konuşmadan önce' in x:  # önceki replikten önce araya girer
                held = s[where if where != 'closed' else 'post'].pop()
            if lead and 'replik de söylenir' not in lead: add(lead, when=when)
            add(m[2].strip('"“”'), who, when=when)
            if 'konuşmadan önce' in x: s[where].append(held)
        elif x.startswith('KOŞULLU DİYALOG'): pass
        elif x.startswith('Arka plan:'):
            if m := re.search(r'bg_\w+', x): s['bg'] = m[0]
            if m := re.search(r'CG_\d\d_\d\d', x): image = m[0]
        elif m := re.match(r'(?:CG: )?(CG_\d\d_\d\d(?:_[A-ZÇĞİÖŞÜ_]+)?)', x): image = m[1]
        elif m := OPTION.match(x): option(f"{sid}_{'ABCD'.index(m[1]) + 1}", m[2])
        elif m := DAL.match(x): option(f"{sid}_{'ABCD'.index(m[1]) + 1}", m[2])
        elif x.startswith('Reklam karşılığı'): option(f'{sid}_ad', 'Anının kenarına bak.', ad='levha_ani', extra=True)
        elif x.startswith('PREMIUM:'): option(f'{sid}_premium', x[8:].strip(), ad='levha_yazi', extra=True)
        elif x.startswith('Süre dolarsa'): option(f'{sid}_timeout', 'Süre doldu', hidden=True)
        elif x.startswith('Ödül:'):
            if cur and (e := effects(x)): cur['effects'] = e
        elif m := EFFECT.match(x):
            if cur: cur['effects'] = effects(m[2])
            where = 'closed'
        elif MERGE.match(x): where = 'post'
        elif META.match(x): pass
        elif sp := speaker(x):
            who, inner, rest = sp
            if not rest and who and i < len(body) and not speaker(body[i]):
                rest = body[i]; i += 1
            if rest: add(rest.strip('"“”') if who else rest, who, inner)
        else: add(x)
    if later:
        s['post'][0]['image'], s['post'][0]['imageWhen'] = later
    return s

def main():
    L = lines()
    story, chapter = [], 0
    for i, x in enumerate(L):
        if m := CHAPTER.match(x): chapter = int(m[1])
        if not (m := HEAD.match(x)): continue
        sid = m[2] or ('s01' if m[3] else f's{int(m[1]):02d}' if chapter == 0 else f'b{chapter}_s{int(m[1]):02d}')
        end = next((k for k in range(i + 1, len(L)) if STOP.match(L[k]) or HEAD.match(L[k])), len(L))
        story.append(scene(sid, m[4], L[i + 1:end]))
    data = ',\n'.join(json.dumps(s, ensure_ascii=False) for s in story)
    (ROOT / 'src/data/story.ts').write_text(f"// OTOMATİK ÜRETİLDİ: docs/senaryo.docx + tools/gen_story.py. Elle düzenleme.\nimport type {{ Scene }} from '../state/reducer';\n\nexport const STORY: Scene[] = [\n{data},\n];\n", encoding='utf-8')

if __name__ == '__main__':
    main()
