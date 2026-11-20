"""恢復本關鍵詞索引：詞語 → 註解中解明的句子、經文、歸納的意義標籤
輸出 /home/claude/work/terms.json（之後由 build_terms2.mjs 加上讀音，寫到網站 data/terms.json）"""
import json, re, logging
from collections import Counter, defaultdict
import jieba, opencc
jieba.setLogLevel(logging.ERROR)
W = '/home/claude/work/'
t2s = opencc.OpenCC('t2s')
N = json.load(open(W + 'allnotes.json', encoding='utf-8'))
V = json.load(open(W + 'verses.json', encoding='utf-8'))
B = "創 出 利 民 申 書 士 得 撒上 撒下 王上 王下 代上 代下 拉 尼 斯 伯 詩 箴 傳 歌 賽 耶 哀 結 但 何 珥 摩 俄 拿 彌 鴻 哈 番 該 亞 瑪 太 可 路 約 徒 羅 林前 林後 加 弗 腓 西 帖前 帖後 提前 提後 多 門 來 雅 彼前 彼後 約壹 約貳 約參 猶 啟".split()

notes = [n for n in N if n['note_content'].strip()]
STOP = set('''我們 你們 他們 她們 自己 這樣 那樣 因為 所以 但是 然而 不是 就是 乃是 表徵 豫表 指明 意思 這裏 那裏 這些 那些 一切 一個 一種 已經 可以 能夠 應當 必須 需要 並且 而且 或者 如此 因此 至終 今天 這是 那是 什麼 甚麼 如何 這事 這話 為著 藉著 照著 關於 以及 不但 不僅 也是 都是 還是 只是 原文 直譯 或譯 或作 希臘文 希伯來文 亞蘭文 見註 本節 本章 本書 上文 下文 一同 一面 另一面 方面 事物 東西 時候 時期 地方 之後 以前 以後 之前 中間 裏面 外面 上面 下面 身上 開始 結果 成為 作為 認為 說到 所說 所以 這位 那位 此外 意即 也就 就是說 換句話說 換言之 希望 孩子 父母 寶寶 一生 一輩子 生下 想要 願意 如同 好像 我的 他的 你的 祂的 神的 主的 祂們'''.split())

# ---------- 1. 斷詞，數出現次數 ----------
EDGE = set('的了是在和與就也而並要有為把被這那我你他祂們之其以於向從對將所不都又或及但即乃凡每此該已')
EDGE_END = set('的了是在和與就也而並要有為把被這那我你他祂之其以於向從對將所不都又或及但即乃凡每此該已們')
cnt = Counter()
phr = Counter()
sent_of = defaultdict(list)  # term -> [(note_idx, sentence)]
SENT = []
for i, n in enumerate(notes):
    for s in re.split(r'(?<=[。；！？])|ˍ', n['note_content']):
        s = s.strip()
        if len(s) < 4:
            continue
        SENT.append((i, s))
for si, (i, s) in enumerate(SENT):
    simp = t2s.convert(s)
    if len(simp) != len(s):
        continue
    pos = 0
    toks = []
    for w in jieba.cut(simp, HMM=False):
        trad = s[pos:pos + len(w)]
        pos += len(w)
        toks.append(trad)
    seen = set()
    for k, w in enumerate(toks):
        if len(w) >= 2 and re.fullmatch(r'[一-鿿]+', w) and w not in STOP:
            if w not in seen:
                cnt[w] += 1; seen.add(w)
        # 相鄰兩個詞合成的詞（得勝＋者、金＋燈臺、活＋石）
        if k + 1 < len(toks):
            ab = w + toks[k + 1]
            if 2 <= len(ab) <= 5 and re.fullmatch(r'[一-鿿]+', ab) and ab[0] not in EDGE and ab[-1] not in EDGE_END and ab not in seen:
                phr[ab] += 1; seen.add(ab)
        # 「A的B」片語
        if w == '的' and 0 < k < len(toks) - 1:
            a, b = toks[k - 1], toks[k + 1]
            if len(a) == 1 and k >= 2 and toks[k - 2] not in EDGE and len(toks[k - 2]) <= 2:
                a = toks[k - 2] + a  # 初＋熟 的 果子
            if len(a + b) >= 3 and re.fullmatch(r'[一-鿿]+', a + b) and a[-1] not in EDGE_END:
                ph = a + '的' + b
                if ph not in seen:
                    phr[ph] += 1; seen.add(ph)
VT = '\n'.join(V.values())
terms = {w: c for w, c in cnt.items() if (c >= 2 and w in VT) or c >= 8}
NOUN_END = set('者石兵臺樹人民女城山水泉光殿門車杖冠袍衣餅油酒羊牛鳥鴿鷹獅花果實子民家國地壇幕櫃燈池河井園星珠玉金銀銅樹枝根葉')
def keep_phrase(p):
    if '的' in p: return True               # A的B
    return p[-1] in NOUN_END and p[0] not in EDGE   # 得勝者、金燈臺、活石
terms.update({p: c for p, c in phr.items() if ((c >= 2 and p in VT) or c >= 8) and p not in STOP and keep_phrase(p)})
print('terms', len(terms))

# ---------- 2. 每個詞找解明的句子 ----------
DEF = re.compile(r'(乃是|就是|表徵|豫表|象徵|是指|意即|指明|意，|是一種|是神)')
by_term = defaultdict(list)
import ahocorasick
A = ahocorasick.Automaton()
for w in terms:
    A.add_word(w, w)
A.make_automaton()
for si, (i, s) in enumerate(SENT):
    for w in set(x for _, x in A.iter(s)):
        by_term[w].append(si)

def score_sent(w, s):
    sc = 0
    j = s.find(w)
    if j == 0: sc += 3
    after = s[j + len(w): j + len(w) + 4]
    if DEF.match(after) or after.startswith('，意'): sc += 3
    if re.search(DEF, s): sc += 1
    if re.search(r'見.{1,10}註', s) and len(s) < 30: sc -= 3
    if len(s) > 90: sc -= 1
    return sc

def clip(s, w):
    s = re.sub(r'（[^）]{0,40}）', lambda m: '' if re.search(r'[0-9０-９見參]', m.group(0)) else m.group(0), s)
    s = re.sub(r'\s+', '', s)
    if len(s) <= 44: return s
    j = max(0, s.find(w) - 10)
    out = s[j:j + 42]
    return ('…' if j else '') + out + '…'

# ---------- 3. 意義標籤（從句子歸納） ----------
CONCEPT = {
    '得勝': ['得勝', '勝過', '得勝者'], '純潔': ['不受玷污', '玷污', '童身', '童女', '純潔', '單純', '貞潔', '聖潔', '潔淨'],
    '忠信': ['忠信', '跟隨', '跟從', '忠心'], '生命': ['生命', '復活', '活的'], '新生': ['重生', '新造', '新人', '復活'],
    '屬神': ['歸神', '屬神', '分別歸神', '歸與神'], '建造': ['建造', '召會', '殿', '居所'], '恩典': ['恩典', '恩'],
    '憐憫': ['憐憫', '憐恤'], '愛': ['愛'], '光': ['光', '照耀', '照亮'], '平安': ['平安'], '喜樂': ['喜樂', '歡樂'],
    '敬拜': ['敬拜', '事奉', '獻給神', '祭'], '讚美': ['讚美', '頌讚', '歌唱'], '禱告': ['禱告', '呼求'],
    '豐盛': ['豐富', '豐盛', '滿足'], '尊貴': ['尊貴', '榮耀', '君王', '作王'], '智慧': ['智慧', '明白', '認識'],
    '真理': ['真理', '實際', '話'], '信心': ['信心', '信入', '相信'], '盼望': ['盼望'], '謙卑': ['謙卑', '卑微'],
    '溫柔': ['溫柔', '柔和'], '勇敢': ['剛強', '勇敢', '爭戰'], '安息': ['安息'], '變化': ['變化', '更新'],
    '寶貴': ['寶貴', '寶石', '珍珠', '金'], '盛裝神': ['盛裝', '器皿', '容器'], '服事': ['服事', '供應'],
    '神同在': ['同在', '與神同行', '同行'], '救恩': ['救恩', '拯救', '救贖'], '祝福': ['祝福', '福分'],
}
def tags_of(texts):
    c = Counter()
    for t in texts:
        for tag, ws in CONCEPT.items():
            if any(w in t for w in ws):
                c[tag] += 1
    return c

vref = {}
for k, t in V.items():
    vref[k] = t
first_verse = {}
for k, t in V.items():
    for _, w in A.iter(t):
        if w not in first_verse:
            first_verse[w] = (k, t)
def verse_for(w):
    if w not in first_verse: return None
    k, t = first_verse[w]
    b, c, v = map(int, k.split('.'))
    return dict(ref=f'{B[b - 1]}{c}:{v}', t=clip(t, w), k=[b, c, v])

out = {}
for w in terms:
    sis = by_term.get(w, [])
    if not sis:
        continue
    ranked = sorted(sis, key=lambda si: -score_sent(w, SENT[si][1]))
    best = []
    seen_notes = set()
    for si in ranked:
        i, s = SENT[si]
        if i in seen_notes: continue
        if score_sent(w, s) < 2 and best: break
        seen_notes.add(i)
        best.append([notes[i]['ref'], clip(s, w)])
        if len(best) == 2: break
    tc = tags_of([SENT[si][1] for si in ranked[:40]])
    tg = [t for t, c in tc.most_common(5) if c >= 2 and t not in ('恩典',) or (t == '恩典' and c >= 4)][:4]
    defs = [b for b in best if score_sent(w, b[1].lstrip('…')) >= 3] or ([best[0]] if len(sis) >= 12 else [])
    vv = verse_for(w)
    if len(sis) < 3 or (not defs and not tg) or (not vv and len(sis) < 20):
        continue
    o = dict(g=tg)
    if defs: o['s'] = [[r, re.sub(r'^[）」”，；、]+', '', t)] for r, t in defs[:1]]
    if any(score_sent(w, b[1].lstrip('…')) >= 3 for b in best): o['def'] = 1
    if vv: o['v'] = [vv['ref'], vv['k']]
    out[w] = o
PIN = {'器皿': ('創2:7註4', '創造人作器皿'), '初熟的果子': ('啟14:4註2', '作初熟的果子歸與神和羔羊'), '得勝者': ('啟19:7註2', None)}
NB = {n['ref']: n['note_content'] for n in notes}
for w, (ref, has) in PIN.items():
    if w in out and ref in NB:
        sents = [x for x in re.split(r'(?<=[。；])', NB[ref]) if x.strip()]
        st = next((x for x in sents if (has or w) in x), sents[0])
        st = re.sub(r'（[^）]{0,40}）', '', st).strip()
        out[w]['s'] = [[ref, st if len(st) <= 80 else clip(st, w)]]
        out[w]['def'] = 1
for w, v in {'初熟的果子': ['啟14:4', [66, 14, 4]], '器皿': ['羅9:23', [45, 9, 23]]}.items():
    if w in out: out[w]['v'] = v
json.dump(out, open(W + 'terms.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
import gzip; raw = json.dumps(out, ensure_ascii=False, separators=(',', ':')).encode(); print('size KB', len(raw)//1024, 'gz', len(gzip.compress(raw))//1024)
print('saved', len(out))
for w in ['初熟的果子', '器皿', '憐憫', '得勝者', '活石', '新婦', '精兵', '童女', '祭司', '金燈臺']:
    print(w, json.dumps(out.get(w), ensure_ascii=False)[:400])
