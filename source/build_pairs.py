"""名字裏的字一起出現的經文：兩個名字用字在同一節經文裏相隔不遠（例如「晨」「光」→ 路1:78 清晨的日光）。
讀恢復本經文、註解，寫 data/vp/xx.json（依字的編碼分 256 份，網頁只下載名字用到的那幾份）。
只存兩個字所在的那一小句和經節，不存整節經文。
名字用字：source/namechars.txt（只有字，不含任何人的名字）＋網站字典、姓氏、名字資料用到的字。"""
import json, re, os, collections
W = '/home/claude/work/'
S = '/home/claude/baby-naming-master/'
V = json.load(open(W + 'verses.json', encoding='utf-8'))
NOTES = collections.defaultdict(list)
for n in json.load(open(W + 'allnotes.json', encoding='utf-8')):
    if n['note_content'].strip(): NOTES[re.sub(r'註\d+$', '', n['ref'])].append(n)
B = "創 出 利 民 申 書 士 得 撒上 撒下 王上 王下 代上 代下 拉 尼 斯 伯 詩 箴 傳 歌 賽 耶 哀 結 但 何 珥 摩 俄 拿 彌 鴻 哈 番 該 亞 瑪 太 可 路 約 徒 羅 林前 林後 加 弗 腓 西 帖前 帖後 提前 提後 多 門 來 雅 彼前 彼後 約壹 約貳 約參 猶 啟".split()
ONE = {31, 57, 63, 64, 65}  # 只有一章的書：經節寫成「猶3」
HAN = re.compile(r'[一-鿿]')
PUN = set('，。；：！？、「」『』（）─')

ch = json.load(open(S + 'data/chars.json', encoding='utf-8'))
N = set(open(S + 'source/namechars.txt', encoding='utf-8').read().strip())
N |= set(ch['c']) | set(''.join(ch['s']))
cn = open(S + 'data/cnames.js', encoding='utf-8').read()
N |= set(re.findall(r'"n":"([^"]+)"', cn) and ''.join(re.findall(r'"n":"([^"]+)"', cn)))
m = re.search(r"const COMMON = '([^']+)'", open(S + 'assets/cn.js', encoding='utf-8').read())
if m: N |= set(m.group(1))
N = {c for c in N if HAN.match(c)}
NOT = set('之所在有為的了是我你他她它們這那也就都與及而以於乎者其')  # 太常見的虛字，只有緊鄰成詞才算（例如「以琳」）

# 名字的字在這些詞裏意思不同，不算（「不曉得光的道路」的「曉」不是破曉）
BADW = ['曉得', '以為', '所以', '可以', '以致', '以及', '以後', '以前', '以外', '因為', '為了', '認為', '成為', '作為', '光景', '明白', '明明', '甚麼', '那麼', '這麼', '怎麼',
        '心腸', '安息日', '平常', '實在', '真是', '正是', '恩典', '生出', '生了', '新月', '美地']
BADW = [w for w in BADW if w not in ('恩典',)]
def badpos(t):
    bad = set()
    for w in BADW:
        for m in re.finditer(w, t): bad.update(range(m.start(), m.end()))
    return bad
# 意思相近的字（和 assets/kw.js 的 SYN 一樣），判斷註解是否相關用
SYN = ['晨早朝曉曙旦旭', '光明亮輝耀暉照曦燦', '恩惠慈憐憫', '喜樂歡悅欣怡愉', '安平寧康靜', '信誠實忠真', '盼望冀', '生活命', '青翠綠茂蒼',
       '美佳嘉善好麗秀', '義公正直', '聖潔純淨清', '榮耀華', '勝克凱捷', '堅固剛強毅勇', '智慧聰哲睿知', '福祉祥祺禧祿', '慕想念思渴戀', '泉源湧流溪河',
       '星辰', '雨霖霈露', '香馨芳芬', '磐石岩', '樹林森松柏', '愛慈', '恩寵', '望盼']
def near(c): return {c} | set(''.join(g for g in SYN if c in g))

# 講偶像、淫亂、殺害、咒詛的經文排在後面（「在各青翠樹下」是拜偶像的地方）
NEGV = ['偶像', '巴力', '亞舍拉', '柱像', '高處', '淫', '姦', '殺', '咒詛', '惡人', '仇敵', '別神', '外邦神', '他們神', '他們的神', '燒香', '毀壞', '妓']

vf = collections.Counter()
for t in V.values(): vf.update(set(t))
FREQ = 1500
WIN = 8

def ref(k):
    b, c, v = map(int, k.split('.'))
    return f'{B[b-1]}{v}' if b in ONE and c == 1 else f'{B[b-1]}{c}:{v}'

def clause(t, i, j):
    """兩個字所在的短句：前後最多各 6 個字，不跨標點"""
    a, b = i, j
    while a > 0 and t[a - 1] not in PUN and i - a < 6: a -= 1
    while b < len(t) - 1 and t[b + 1] not in PUN and b - j < 6: b += 1
    # 離標點只差幾個字，就補到標點，不從詞中間切開
    a0 = a
    while a0 > 0 and t[a0 - 1] not in PUN and a - a0 < 4: a0 -= 1
    if a0 == 0 or t[a0 - 1] in PUN: a = a0
    b0 = b
    while b0 < len(t) - 1 and t[b0 + 1] not in PUN and b0 - b < 4: b0 += 1
    if b0 == len(t) - 1 or t[b0 + 1] in PUN: b = b0
    return ('…' if a > 0 and t[a - 1] not in PUN else '') + t[a:b + 1] + ('…' if b < len(t) - 1 and t[b + 1] not in PUN else '')

def note(k, c, d):
    """這節經文的恢復本註解：要提到名字裏的字，取第一句（太長就取提到這個字的那一句）"""
    for n in NOTES.get(ref(k), []):
        t = n['note_content'].strip()
        # 註解要提到兩個不同的字（或意思相近的字）：「旭日…是光」對「晨」「光」
        hc = {z for z in near(c) if z in t}; hd = {z for z in near(d) if z in t}
        if not hc or not hd or (len(hc | hd) < 2): continue
        t = re.sub(r'（[^（）]*）', '', t)  # 去掉經節括號
        ss = [re.sub(r'（[^）]*$', '', x).strip() for x in re.split(r'(?<=。)', t) if x.strip()]
        x = next((x for x in ss if any(z in x for z in near(c) | near(d)) and len(x) <= 50), None)
        if x: return [n['ref'], x.strip()]
    return None

best = collections.defaultdict(list)
for k, t in V.items():
    bp = badpos(t)
    pos = [(i, c) for i, c in enumerate(t) if c in N and i not in bp]
    for x in range(len(pos)):
        i, c = pos[x]
        for y in range(x + 1, len(pos)):
            j, d = pos[y]
            if j - i > WIN: break
            if c == d: continue
            adj = j - i == 1
            if not adj and (c in NOT or d in NOT or vf[c] > FREQ or vf[d] > FREQ): continue
            if not adj and any(z in PUN for z in t[i:j + 1]): continue  # 不跨標點
            de = '的' in t[i + 1:j]  # 「清晨的日光」：X 的 Y
            sc = (3 if adj else 2 if de else 0) - (j - i) * 0.4 + (1 if note(k, c, d) else 0) - (3 if any(x in t for x in NEGV) else 0)
            key = (c, d) if c < d else (d, c)
            best[key].append((sc, k, i, j))
out = collections.defaultdict(dict)
for (c, d), L in best.items():
    L.sort(key=lambda x: -x[0]); keep = [L[0]]
    # 第二節：和第一節形式不同的（一個是兩個字連在一起的「晨光」，一個是中間隔開的「清晨的日光」）
    other = [x for x in L[1:] if x[1] != L[0][1] and (x[3] - x[2] == 1) != (L[0][3] - L[0][2] == 1)]
    rest = [x for x in L[1:] if x[1] != L[0][1]]
    if other or rest: keep.append((other or rest)[0])
    es = []
    for sc, k, i, j in keep:
        e = [ref(k), clause(V[k], i, j)]
        nt = note(k, c, d)
        if nt: e += nt
        es.append(e)
    out[c][d] = es  # 只存在編碼較小的那個字底下
os.makedirs(S + 'data/vp', exist_ok=True)
for f in os.listdir(S + 'data/vp'): os.remove(S + 'data/vp/' + f)
shards = collections.defaultdict(dict)
for c, m in out.items(): shards[ord(c) % 256][c] = m
tot = 0
for s, m in shards.items():
    p = S + f'data/vp/{s:02x}.json'
    json.dump(m, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    tot += os.path.getsize(p)
print(f'{len(N)} 個名字用字，{len(best)} 組，{len(shards)} 個檔案，共 {tot // 1024} KB')
for a, b in ['晨光', '青翠', '葉青', '葉翠', '以琳', '恩慈']:
    a, b = min(a, b), max(a, b); print(a + b, out.get(a, {}).get(b))
