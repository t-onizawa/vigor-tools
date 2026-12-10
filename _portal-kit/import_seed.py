#!/usr/bin/env python3
"""初回の種データ取り込み。入力ファイルの場所を引数で渡す。
usage: python3 import_seed.py <dl_dir> <work_dir>
  dl_dir   : michi.xlsx(国交省 道の駅一覧) / code.xlsx(総務省 団体コード) / pop.xlsx(総務省 住民基本台帳人口)
  work_dir : kanto.json(関東「道の駅」公式サイトから取得した事実項目) と xlsx.py
"""
import sys, os, re, json, hashlib, unicodedata
DL, WORK = sys.argv[1], sys.argv[2]
sys.path.insert(0, WORK)
from xlsx import read
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TODAY = '2026-12-10'
SRC_CODE = 'https://www.soumu.go.jp/denshijiti/code.html'
SRC_POP = 'https://www.soumu.go.jp/main_sosiki/jichi_gyousei/daityo/jinkou_jinkoudoutai-setaisuu.html'
SRC_MICHI = 'https://www.mlit.go.jp/road/Michi-no-Eki/list.html'

def save(portal, items, **meta):
    d = os.path.join(ROOT, portal, 'data'); os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, 'items.json'), 'w', encoding='utf-8') as f:
        f.write('{\n"meta": %s,\n"items": [\n' % json.dumps(meta, ensure_ascii=False))
        f.write(',\n'.join(json.dumps(i, ensure_ascii=False) for i in items))
        f.write('\n]\n}\n')
    print(portal, len(items))

# 都道府県のローマ字は、MATSURIの都道府県ハブと同じものを使う
slug = {}
fest = os.path.join(ROOT, 'matsuri', 'festivals')
for s in os.listdir(fest):
    p = os.path.join(fest, s, 'data.js')
    if not os.path.exists(p): continue
    t = open(p, encoding='utf-8').read()
    a = re.search(r'["\']?prefecture["\']?\s*:\s*["\']([^"\']+)', t); b = re.search(r'["\']?areaTag["\']?\s*:\s*["\']([^"\']+)', t)
    if a and b and os.path.isdir(os.path.join(ROOT, 'matsuri', 'prefectures', b.group(1))): slug[a.group(1)] = b.group(1)
assert len(slug) == 47, len(slug)

pop = {}
for name, rows in read(os.path.join(DL, 'pop.xlsx')):
    if name == '第5-1表':
        for r in rows:
            if r.get('A') in slug: pop[r['A']] = int(r['B'])
assert len(pop) == 47, len(pop)

# 市区町村
muni = []
for r in read(os.path.join(DL, 'code.xlsx'))[0][1][1:]:
    code, pref, name = r.get('A', ''), r.get('B'), r.get('C')
    if not name or pref not in slug: continue
    if pref == '北海道' and '016950' <= code <= '017019': continue  # 北方領土の6村は対象外
    muni.append({'id': code, 'name': name, 'kana': unicodedata.normalize('NFKC', r.get('E', '')), 'prefecture': pref,
                 'prefSlug': slug[pref], 'municipalityCode': code,
                 'confirmation': {'confirmedDate': TODAY, 'sources': [SRC_CODE]}})
save('municipality', muni, source='総務省 全国地方公共団体コード', prefecturePopulation=pop,
     populationNote='令和8年1月1日現在（住民基本台帳）', populationSource=SRC_POP)

def muni_code(pref, address):
    # 「郡山市」などを壊さないよう、そのままの形と郡名を除いた形の両方で照合する
    forms = [address] + [address[i + 1:] for i, c in enumerate(address[:8]) if c == '郡']
    hits = [m for m in muni if m['prefecture'] == pref and any(f.startswith(m['name']) for f in forms)]
    return max(hits, key=lambda m: len(m['name']))['id'] if hits else None

# 道の駅
kanto = json.load(open(os.path.join(WORK, 'kanto.json'), encoding='utf-8'))
michi = []
for r in read(os.path.join(DL, 'michi.xlsx'))[0][1][1:]:
    pref, name, city, url = r.get('A'), r.get('B', '').replace('　', ' '), r.get('E', ''), r.get('F')
    if pref not in slug:  # 一覧側の県名表記ゆれに備える
        pref = next((p for p in slug if p.startswith(pref or '??')), None)
    if not pref: continue
    ident = slug[pref] + '-' + hashlib.sha1((pref + name).encode()).hexdigest()[:6]
    item = {'id': ident, 'name': name, 'prefecture': pref, 'prefSlug': slug[pref], 'city': city,
            'municipalityCode': muni_code(pref, city), 'registeredRound': r.get('C'), 'officialUrl': url,
            'address': None, 'tel': None, 'parking': None, 'features': None,
            'confirmation': {'confirmedDate': TODAY, 'sources': [SRC_MICHI]}}
    d = kanto.get(url)
    if d and d.get('address'):
        m = re.match(r'〒?\s*(\d{3}-\d{4})?\s*(.*)', d['address'])
        item.update(postalCode=m.group(1), address=m.group(2).strip() or None, tel=d['tel'] or None,
                    parking=d['parking'] or None, features=d['facilities'] if d.get('picto') else None,
                    websiteUrl=d.get('site'))
        item['confirmation']['sources'].append(url)
    michi.append(item)
assert len({i['id'] for i in michi}) == len(michi)
save('michi-no-eki', michi, source='国土交通省「道の駅」一覧（2026-09-04更新）')

# 温泉・車中泊は手で確認した種データ
seed = json.load(open(os.path.join(ROOT, '_portal-kit', 'seed_manual.json'), encoding='utf-8'))
for portal in ('onsen', 'shachuhaku'):
    items = []
    for it in seed[portal]:
        pref = it['prefecture']
        it.update(prefSlug=slug[pref], municipalityCode=muni_code(pref, it['city']))
        assert it['municipalityCode'], (portal, it['id'], it['city'])
        it['confirmation'] = {'confirmedDate': TODAY, 'sources': it.pop('sources')}
        items.append(it)
    save(portal, items, source='各施設の公式ページ')
