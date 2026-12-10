# ひらがな・カタカナの読みを、URL用のヘボン式ローマ字にする（長音は省略）
import re, unicodedata
_BASE = dict(zip(
 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわゐゑをがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゔぁぃぅぇぉゃゅょゎ',
 'a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa i e o ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po vu a i u e o ya yu yo wa'.split()))
def romaji(text):
    t = unicodedata.normalize('NFKC', text)
    t = ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヴ' else c for c in t)
    out, double, i = '', False, 0
    while i < len(t):
        c, n = t[i], t[i + 1] if i + 1 < len(t) else ''
        if c == 'っ': double = True; i += 1; continue
        if n in 'ゃゅょ' and n and c in _BASE and _BASE[c].endswith('i') and len(_BASE[c]) > 1:
            head = _BASE[c][:-1]
            r = head + (_BASE[n][1:] if head in ('sh', 'ch', 'j') else _BASE[n]); i += 2
        elif n in 'ぁぃぅぇぉ' and n and c in 'ふてでうゔ':
            head = {'ふ': 'f', 'て': 't', 'で': 'd', 'う': 'w', 'ゔ': 'v'}[c]; r = head + _BASE[n]; i += 2
        elif c == 'ん': r = 'n'; i += 1
        elif c in 'ー~〜～': i += 1; continue
        elif c in _BASE: r = _BASE[c]; i += 1
        elif re.match(r'[A-Za-z0-9]', c): r = c.lower(); i += 1
        else: r = '-'; i += 1
        if double and r[0] not in 'aiueo-': r = r[0] + r
        double = False
        out += r
    return re.sub(r'-+', '-', out).strip('-')
