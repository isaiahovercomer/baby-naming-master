"""名字常用字 → 字義、聖經經文、恢復本註解；結語 → 照著神經綸的句子（經文先比對恢復本）
讀 source/chars.tsv、source/econ.tsv 與恢復本經文、註解（work/verses.json、work/allnotes.json），寫 data/chars.json"""
import json, re, sys
W = '/home/claude/work/'
S = '/home/claude/baby-naming-master/'
V = json.load(open(W + 'verses.json', encoding='utf-8'))
N = [n for n in json.load(open(W + 'allnotes.json', encoding='utf-8')) if n['note_content'].strip()]
B = "創 出 利 民 申 書 士 得 撒上 撒下 王上 王下 代上 代下 拉 尼 斯 伯 詩 箴 傳 歌 賽 耶 哀 結 但 何 珥 摩 俄 拿 彌 鴻 哈 番 該 亞 瑪 太 可 路 約 徒 羅 林前 林後 加 弗 腓 西 帖前 帖後 提前 提後 多 門 來 雅 彼前 彼後 約壹 約貳 約參 猶 啟".split()
bad = []

def parse(ref):
    m = re.fullmatch(r'([一-鿿]+?)(\d+)(?::(\d+))?', ref)
    b = B.index(m.group(1)) + 1
    c, v = (int(m.group(2)), int(m.group(3))) if m.group(3) else (1, int(m.group(2)))
    return b, c, v
def verse(ref):
    b, c, v = parse(ref)
    t = V.get(f'{b}.{c}.{v}')
    if t is None: bad.append('找不到經節 ' + ref)
    return t or '', [b, c, v]
norm = lambda s: re.sub(r'[，。；：、！？「」『』（）\s,]', '', s)

def clip(t, w, n=38):
    t = re.sub(r'\s+', '', t)
    if len(t) <= n + 4: return t.rstrip('，；：')
    j = t.find(w) if w and w in t else 0
    a = max(0, j - 12)
    if a:  # 從句子的開頭截起，不要從字詞中間切開
        k = max(t.rfind(p, a, j) for p in '，。；：！？')
        if k >= a: a = k + 1
    out = t[a:a + n]
    return ('…' if a else '') + out + ('…' if a + n < len(t) else '')

SENT = []
for i, n in enumerate(N):
    for s in re.split(r'(?<=[。；！？])|ˍ', n['note_content']):
        s = re.sub(r'\s+', '', s)
        if 6 <= len(s): SENT.append((i, s))
DEF = re.compile(r'乃是|就是|表徵|意即|指|象徵|意思|豫表')

NOTE_OF = {}
for i, s_ in SENT:
    m = re.fullmatch(r'([一-鿿]+?)(\d+)(?::(\d+))?註\d+', N[i]['ref'])
    if not m or m.group(1) not in B: continue
    b_ = B.index(m.group(1)) + 1
    c_, v_ = (int(m.group(2)), int(m.group(3))) if m.group(3) else (1, int(m.group(2)))
    NOTE_OF.setdefault((b_, c_, v_), []).append((i, s_))
JUNK = re.compile(r'直譯|或譯|原文|見.{1,12}註|\d+～\d+節|\d+節所|^或，|^即|^指|這裏的“')
def sscore(s, keys):
    k = next((k for k in keys if k in s), None)
    sc = 0
    if k: sc += 3 + (2 if s.startswith(k) else 0) - keys.index(k) * 0.5
    if DEF.search(s): sc += 2
    if 16 <= len(s) <= 70: sc += 2
    elif len(s) < 14: sc -= 4
    elif len(s) > 120: sc -= 2
    if JUNK.search(s): sc -= 4
    if re.search(r'[（(][一二三四五六七八九十]', s): sc -= 1
    return sc, k
def tidy(s, k):
    s = re.sub(r'（[^）]{0,40}）', lambda m: '' if re.search(r'[0-9０-９見參一二三四五六七八九十]', m.group(0)) else m.group(0), s)
    s = re.sub(r'^[）」”，；、：]+', '', s)
    return clip(s, k or '', 60)
def best_note(keys, verses):
    # 1. 這節經文本身的註解（最相關）
    loc = []
    for r in verses:
        for i, s in NOTE_OF.get(tuple(parse(r)), []):
            sc, k = sscore(s, keys)
            loc.append((sc + 1, i, s, k))
    loc.sort(key=lambda x: -x[0])
    if loc and loc[0][0] >= 5:
        sc, i, s, k = loc[0]
        return [[N[i]['ref'], tidy(s, k)]]
    # 2. 其他註解裏明確解釋這個詞的句子
    cand = []
    for i, s in SENT:
        sc, k = sscore(s, keys)
        if k and sc >= 7: cand.append((sc, i, s, k))
    cand.sort(key=lambda x: -x[0])
    if cand:
        sc, i, s, k = cand[0]
        return [[N[i]['ref'], tidy(s, k)]]
    return []
CH0 = {}

# 自動挑得不好的，手動指定註解句子（建置時比對註解原文）
JOY = ['腓4:4註1', '在主裏喜樂，也是得到5～9節所列優越美德的祕訣。']
WIS = ['林前1:30註2', '基督成了從神給我們的智慧，作為在神救恩裏三件重要的事物']
PIN = {**{c: JOY for c in '怡欣愷樂喜'},
  '初': ['啟2:4註1', '我們對主起初的愛，必定是上好的愛。'],
  '郇': ['詩48:2註1', '耶路撒冷內的錫安，豫表作屬天耶路撒冷的召會裏的團體得勝者，就是得成全並成熟的神人。'], '慧': WIS, '智': WIS,
  '義': ['林前1:30註2', '公義，為著我們的已往，藉此我們已經得神稱義，使我們能在靈裏重生，得著神的生命'],
  '萱': ['腓4:7註1', '神的平安實際上就是平安的神自己，藉著我們禱告與祂交通，注入我們裏面，抗拒苦惱，化解罣慮。'],
  '柔': ['太11:29註1', '在一切的敵對中，主是柔和的；在一切的棄絕裏，祂心裏是謙卑的。'],
  '貞': ['林後11:2註2', '作新郎的新婦，羔羊的妻。'],
  '淳': ['林後11:3註2', '指信徒對基督一心忠誠，一意忠信。'],
  '新': ['林後5:17註3', '因此他們是新造，不是照著肉體的舊性情，乃是照著神生命的新性情。'],
  '宣': ['弗3:8註3', '使徒傳的不是道理，乃是基督的豐富。'],
  '富': ['弗3:8註3', '使徒傳的不是道理，乃是基督的豐富。'],
  '婉': ['太11:29註1', '在一切的敵對中，主是柔和的；在一切的棄絕裏，祂心裏是謙卑的。'],
}
NOPE = set('祐佑讚敬旗約長')  # 找不到貼切的註解，只列經文
NB = {n['ref']: re.sub(r'（[^）]{0,40}）', lambda m: '' if re.search(r'[0-9０-９見參一二三四五六七八九十]', m.group(0)) else m.group(0), n['note_content']) for n in N}

C = {}
for line in open(S + 'source/chars.tsv', encoding='utf-8'):
    if line.startswith('#') or not line.strip(): continue
    ch, m, wish, keys, vs, tags = (line.rstrip('\n').split('\t') + ['-'] * 6)[:6]
    o = {'m': m}
    if wish != '-': o['w'] = wish
    if tags != '-': o['g'] = tags.split()
    if vs != '-':
        keys_l = [] if keys == '-' else keys.split('|')
        vl = vs.split('|')
        t, k = verse(vl[0])
        if keys_l and not any(norm(x) in norm(t) for x in keys_l) and ch not in t:
            bad.append(f'{ch}：{vl[0]} 經文沒有 {keys_l} 或「{ch}」：{t}')
        o['v'] = [vl[0], k, clip(t, next((x for x in keys_l if x in t), ch))]
        if ch in PIN:
            r, t2 = PIN[ch]
            if norm(t2.rstrip('。')) not in norm(NB.get(r, '')): bad.append(f'{ch}：手動指定的註解句子不在 {r}')
            o['s'] = [[r, t2 + ('' if t2.endswith(('。', '；')) else '…')]]
        elif keys_l and ch not in NOPE:
            s = best_note(keys_l, vl)
            if s: o['s'] = s
    C[ch] = o

E = {}
for line in open(S + 'source/econ.tsv', encoding='utf-8'):
    if line.startswith('#') or not line.strip(): continue
    tag, txt, ref = line.rstrip('\n').split('\t')
    if txt == '-': continue
    t, k = verse(ref)
    for q in re.findall(r'「([^」]+)」', txt):
        if norm(q) not in norm(t): bad.append(f'結語 {tag}：「{q}」不在 {ref}：{t}')
    E[tag] = [txt, ref, k]

# ---- 姓氏：字義或讀音聯想，加上「姓＋名字第一個字」在經文中連成的詞（吳＋論＝無論） ----
SUR = {}
# 經文斷詞（轉簡體斷詞後對回繁體），只採真正成詞的兩字詞，例如「無論」「晨星」「盼望」
import jieba, opencc, logging
jieba.setLogLevel(logging.ERROR)
_t2s = opencc.OpenCC('t2s')
TOK = {}
for k, t in V.items():
    t = re.sub(r'\s+', '', t); st = _t2s.convert(t)
    if len(st) != len(t): continue
    pos = 0
    for w in jieba.cut(st):
        if len(w) == 2:
            tw = t[pos:pos + 2]
            TOK.setdefault(tw, []).append((k, t))
        pos += len(w)
TERMS = json.load(open(S + 'data/terms.json', encoding='utf-8'))
NEGC = set('死罪惡病災禍苦恨怒殺敗亡邪假貪懶愚醜騙驕傲毒魔鬼妖淫賊盜咒詛凶兇哀愁憂懼怕恥辱爭吵亂窮瞎聾啞瘸癱瘋狂暴詐偽謊')
NEGW = set('無賴 無稽 王八 流血 流淚 流蕩 流失 流產 陳舊 主使 張嘴 張口 無人 無關 無異 無以 無聲 無處 無不 無定 無比 無可 無知 無力 無用 無益 無恥 無法 無故 無理 無能 無效 無情 無親 無良 無智 無信 無望 無主 無家 無子 無兒 無辜 無端 無奈 無聊 無心 無意 無數 無非 無疑 無限 無須 無須 無妨'.split())
FREQ = jieba.dt.FREQ
PREF_V = {'無論': '腓1:20'}  # 無論是生、是死，總叫基督照常顯大
def phrases(head):
    out = {}
    cand = []
    for w, vs in TOK.items():
        if w[0] != head or w in NEGW or w[1] in NEGC: continue
        f = FREQ.get(_t2s.convert(w), 0)
        if not (w in TERMS or f >= 300): continue
        cand.append((w, vs, (5000 if w in TERMS else 0) + min(f, 5000) / 10 + len(vs)))
    for w, vs, _ in sorted(cand, key=lambda x: -x[2])[:30]:
        def sc(x):
            b = int(x[0].split('.')[0]); L = len(x[1])
            return (L if 14 <= L <= 70 else 200 + L) - (30 if b >= 40 else 0)
        k, t = min(vs, key=sc)
        if w in PREF_V:  # 手動指定更貼切的經文
            b0, c0, v0 = parse(PREF_V[w]); k = f'{b0}.{c0}.{v0}'; t = re.sub(r'\s+', '', V[k])
        b, ch_, v = map(int, k.split('.'))
        out[w[1]] = [w, f'{B[b-1]}{ch_}:{v}', [b, ch_, v], clip(t, w, 40)] + ([1] if w in TERMS else [])
    return out
for line in open(S + 'source/surnames.tsv', encoding='utf-8'):
    if line.startswith('#') or not line.strip(): continue
    sur, m, h, hm, wish, keys, vs, tags = (line.rstrip('\n').split('\t') + ['-'] * 8)[:8]
    o = {'m': m, 'w': wish, 'g': tags.split() if tags != '-' else []}
    if h != '-': o['h'] = h; o['hm'] = hm
    keys_l = [] if keys == '-' else keys.split('|')
    if vs != '-':
        t, k = verse(vs)
        if keys_l and not any(norm(x) in norm(t) for x in keys_l):
            bad.append(f'姓{sur}：{vs} 經文沒有 {keys_l}：{t}')
        o['v'] = [vs, k, clip(t, next((x for x in keys_l if x in t), sur[-1]))]
        s_ = best_note(keys_l, [vs]) if keys_l else []
    else:
        s_ = best_note(keys_l, []) if keys_l else []
    if s_: o['s'] = s_
    ph = {}
    for head in [sur[-1]] + ([h] if h != '-' else []):
        for c, x in phrases(head).items(): ph.setdefault(c, x)
    if ph: o['p'] = ph
    SUR[sur] = o

json.dump({'c': C, 'e': E, 's': SUR}, open(S + 'data/chars.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(C), 'chars,', len(E), 'econ,', len(SUR), 'surnames')
print('\n'.join(bad) or '全部經文都比對過了')
