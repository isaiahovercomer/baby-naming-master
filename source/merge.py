"""合併：辭典 + 恢復本註解補入 + 寶寶名字資料層 → site/data/names.js"""
import json, re, sys

W = '/home/claude/work/'
D = json.load(open(W + 'dict.json', encoding='utf-8'))
for d in D:
    d['src'] = 'dict'

# ---------- 1. 補入條目 ----------
DROP = {'迦巴魯河', '黑門山', '低加波利', '阿利路亞', '伊迦爾撒哈杜他／迦累得', '細羅', '伊甸園'}
for l in open(W + 'additions.tsv', encoding='utf-8'):
    if l.startswith('#') or not l.strip():
        continue
    p = l.rstrip('\n').split('|')
    cat, zh, orig, tr, en, mean, refs, note, src = p
    if zh in DROP or src == 'skip':
        continue
    D.append(dict(cat=cat, zh=zh, orig=orig, tr=tr, en=en, mean=mean, refs=refs, note=note, src=src))

def find(zh, cat=None):
    c = [i for i, d in enumerate(D) if d['zh'] == zh and (cat is None or d['cat'] == cat)]
    if not c:
        c = [i for i, d in enumerate(D) if re.sub(r'（.*?）', '', d['zh']) == zh and (cat is None or d['cat'] == cat)]
    if not c:
        c = [i for i, d in enumerate(D) if zh in re.split(r'[、／/]', re.sub(r'（.*?）', '', d['zh'])) and (cat is None or d['cat'] == cat)]
    return c[0] if c else None

# ---------- 2. 恢復本譯名不同者 ----------
RVZH = {'西拉非哈': '西羅非哈', '黎巴嫩': '利巴嫩', '示非拉': '低陸', '奮銳黨的西門': '熱烈派的西門',
        '西拉維': '西拉', '阿尼西謀': '歐尼西母', '亞歷山大': '亞力山大', '低加坡里': '低加波利',
        '亞細亞': '亞西亞', '哈米吉多頓': '哈米吉頓', '哈利路亞': '阿利路亞', '示羅': None}
for d in D:
    if d['zh'] in RVZH and RVZH[d['zh']]:
        d['rvzh'] = RVZH[d['zh']]
i = find('示羅', 'g'); D[i]['rvzh'] = '細羅（創49:10）'

# ---------- 3. 恢復本解明名字意義的註解 ----------
for d in D:
    d['rv'] = []
def addrv(i, ref, gloss):
    if i is None:
        print('!! rv target missing', ref, gloss, file=sys.stderr); return
    if any(r['ref'] == ref for r in D[i]['rv']):
        return
    D[i]['rv'].append(dict(ref=ref, gloss=gloss))

NN = json.load(open(W + 'nameNotes.json', encoding='utf-8'))
FIX = {'創35:8註1': '亞倫巴古', '創50:11註1': '亞伯麥西', '代上7:23註1': '比利亞', '撒上23:28註1': '西拉哈瑪希羅結',
       '民13:16註1': '何希阿（約書亞原名）', '撒下2:8註1': '伊施波設', '賽7:3註1': '施亞雅述',
       '賽8:1註1': '瑪黑珥沙拉勒哈施罷斯', '結23:4註1': '阿荷拉', '結23:4註2': '阿荷利巴', '何1:6註1': '羅路哈瑪',
       '何1:9註1': '羅阿米', '何2:1註1': '阿米', '何2:1註2': '路哈瑪', '亞1:1註2': '易多', '亞1:1註3': '比利家',
       '耶20:3註1': '瑪歌珥米撒畢', '創49:10註3': ('示羅', 'g'), '王上7:21註1': '雅斤（殿前柱）', '代下3:17註1': '雅斤（殿前柱）',
       '詩104:35註1': ('哈利路亞', 'w'), '歌2:1註1': '沙崙', '歌2:17註2': '比特山', '歌4:8註3': '亞瑪拿', '歌4:8註4': '示尼珥',
       '歌4:8註5': ('黑門山', 'ol'), '歌8:11註1': '巴力哈們', '賽29:1註1': '亞利伊勒', '結47:10註3': '隱以革蓮',
       '王下18:4註1': '尼戶士坦', '代下20:26註1': '比拉迦谷', '創24:10註1': '米所波大米', '民13:24註1': '以實各谷',
       '民27:14註2': '加低斯米利巴', '民32:41註1': '哈倭特睚珥', '申3:14註2': '哈倭特睚珥', '士2:5註1': '波金',
       '士15:17註1': '拉末利希', '士15:19註2': '隱哈歌利', '士18:12註1': '瑪哈尼但', '撒下5:20註1': '巴力毘拉心',
       '撒下6:8註1': '毘列斯烏撒', '出13:4註1': '亞筆月', '太4:25註2': ('低加坡里', 'nl'), '可5:20註1': ('低加坡里', 'nl'),
       '可7:31註1': ('低加坡里', 'nl'), '創26:33註1': ('示巴', 'ol'), '代上7:23註1': '比利亞',
       '民21:16註1': ('比珥', 'ol'), '撒上9:2註1': ('掃羅', 'op'), '創25:26註2': ('雅各', 'op'), '約1:42註1': ('彼得', 'np')}
SKIP = {'太16:1註1', '羅7:14註2', '林後4:10註2', '加2:19註3', '出25:22註1', '利26:26註2'}
for r in NN:
    ref = r['ref']
    if ref in SKIP:
        continue
    tgt = FIX.get(ref, r['match'])
    if not tgt:
        continue
    gloss = re.sub(r'^(意即|意，)', '', r['full']).split('。')[0]
    if len(gloss) > 42:
        gloss = gloss[:40] + '…'
    i = find(*tgt) if isinstance(tgt, tuple) else find(tgt)
    if i is None:
        i = find(tgt.split('（')[0]) if isinstance(tgt, str) else None
    addrv(i, ref, gloss)

MANUAL = [
    ('伯特利', 'ol', '創12:8註1', '神的家'), ('艾', 'ol', '創12:8註1', '亂堆'),
    ('伊勒沙代', 'g', '創17:1註2', '伊勒，大能者；沙代，胸部或乳房——全豐全足的大能者'),
    ('伊勒', 'g', '創17:1註2', '大能者'), ('伊勒俄拉姆', 'g', '創21:33註2', '永遠的大能者，含示永遠的生命'),
    ('希伯崙', 'ol', '創35:27註1', '交通，來往'),
    ('神（以羅欣）', 'g', '創1:1註2', '伊羅欣，大能者（複數形）'),
    ('耶和華', 'g', '創2:4註3', '我是那我是'),
    ('比撒列', 'op', '出31:2註1', '受神的蔭庇'), ('烏利（比撒列之父）', 'op', '出31:2註1', '耶和華的光'),
    ('戶珥', 'op', '出31:2註1', '自由、尊貴、潔白'),
    ('亞何利亞伯', 'op', '出31:6註2', '我父親的帳棚或帳幕'), ('亞希撒抹', 'op', '出31:6註2', '有力或扶持的弟兄'),
    ('但以理', 'op', '但1:6註1', '神是我的審判者'), ('伯提沙撒', 'op', '但1:6註1', '彼勒的王子；彼勒所寵愛的'),
    ('哈拿尼雅', 'op', '但1:6註1', '耶和華曾以恩慈賜與；蒙耶和華恩寵'), ('沙得拉', 'op', '但1:6註1', '蒙日神光照'),
    ('米沙利', 'op', '但1:6註1', '誰是神所是的'), ('米煞', 'op', '但1:6註1', '誰能像女神煞克'),
    ('亞撒利雅', 'op', '但1:6註1', '耶和華曾幫助'), ('亞伯尼歌', 'op', '但1:6註1', '火神尼歌的忠僕'),
    ('以西結', 'op', '結1:3註3', '神加強，或願神加強'), ('布西', 'op', '結1:3註3', '可輕視的，或被藐視的'),
    ('迦巴魯河', 'ol', '結1:1註2', '強壯、有力'), ('立加米', 'ol', '耶51:1註1', '那些興起抵擋我之人的心'),
    ('米拉大翁', 'ol', '耶50:21註1', '雙重背叛'), ('彌迦', 'op', '彌1:1註1', '有誰像耶和華？'),
    ('耶利米', 'op', '耶1:1註1', '耶和華使之升高，或耶和華使之傾覆'),
    ('耶穌', 'np', '太1:21註1', '耶和華救主，或耶和華救恩'), ('以馬內利', 'g', '太1:23註2', '神與我們同在'),
    ('睚魯', 'np', '太9:18註2', '他要光照，或蒙光照'), ('奮銳黨的西門', 'np', '太10:4註1', '熱烈的'),
    ('彌賽亞', 'g', '約1:41註1', '受膏者'), ('各各他', 'nl', '太27:33註1', '髑髏'),
    ('耶路撒冷', 'ol', '利7:37註2', '平安的根基'), ('半尼其', 'np', '可3:17註1', '主因他們性情急躁給他們起的名'),
    ('阿尼西謀', 'np', '門1:10註2', '有益處的、有用的、有幫助的'), ('書拉密女', 'op', '歌6:13註1', '「所羅門」的女性寫法，源自「平安」'),
    ('西門', 'np', '彼後1:1註2', '舊名，指他生來的舊人'), ('彼得', 'np', '彼後1:1註2', '新名，指他重生的新人'),
    ('迦累得', 'ol', '創31:47註2', '石堆為證（希伯來文）'), ('別西卜', 'np', '太10:25註1', '蠅之王'),
    ('以撒', 'op', '創17:19註1', '他喜笑'), ('召會', 'w', '太16:18註3', '艾克利西亞，召出來的會眾'),
    ('拉加', 'w', '太5:22註6', '愚蠢、廢物'), ('各耳板', 'w', '利1:2註1', '禮物或贈品'),
    ('阿們', 'w', '民5:22註1', '堅定、穩固'), ('基督', 'np', '太16:16註1', '神的受膏者'),
    ('細拉', 'w', '詩3:2註2', None), ('瑪門', 'w', '太6:24註2', None),
]
NB = {n['ref']: n['note_content'] for n in json.load(open(W + 'allnotes.json', encoding='utf-8'))}
for zh, cat, ref, gloss in MANUAL:
    if ref not in NB:
        print('!! no note', ref, file=sys.stderr); continue
    if gloss is None:
        gloss = re.sub(r'^(意即|意，)', '', NB[ref]).split('。')[0][:40]
    addrv(find(zh, cat), ref, gloss)

# ---------- 4. 寶寶名字層 ----------
DUP = {('baby1.tsv', '雅各'): 'op', ('baby2.tsv', '雅各'): 'np', ('baby1.tsv', '掃羅'): 'op',
       ('baby2.tsv', '掃羅（保羅原名）'): ('掃羅', 'np'), ('baby1.tsv', '比珥'): 'op',
       ('baby3.tsv', '示羅（神的稱呼）'): ('示羅', 'g')}
for f in ['baby1.tsv', 'baby2.tsv', 'baby3.tsv']:
    for l in open(W + f, encoding='utf-8'):
        if l.startswith('#') or not l.strip():
            continue
        zh, g, alt, py, tags, traits, pop, avoid, story = l.rstrip('\n').split('|')
        k = DUP.get((f, zh))
        if isinstance(k, tuple):
            i = find(*k)
        elif k:
            i = find(zh, k)
        else:
            i = find(zh)
        if i is None:
            print('!! baby target missing', f, zh, file=sys.stderr); continue
        D[i].update(g=g, alt=alt, py=py, tags=tags, traits=traits, pop=int(pop or 0), avoid=avoid == '1', story=story)

# ---------- 5. 經節連結 ----------
BK = json.load(open('/home/claude/ib/data/books.json', encoding='utf-8'))['books']
AB = sorted([(b['zhAbbr'], b['osis'], b['order']) for b in BK] + [('約壹', '1John', 62), ('約貳', '2John', 63), ('約參', '3John', 64)], key=lambda x: -len(x[0]))
def first_ref(s):
    s = s.strip()
    for ab, osis, order in AB:
        if s.startswith(ab):
            m = re.match(r'(\d+)(?:[:：](\d+))?', s[len(ab):].strip())
            if m:
                return dict(osis=osis, order=order, ch=int(m.group(1)), v=int(m.group(2) or 0), label=s, ab=ab)
    return None
def refs_list(refs):
    out, cur = [], None
    for part in re.split(r'[；;]', refs):
        part = part.strip()
        if not part:
            continue
        r = first_ref(part)
        if r:
            cur = r
        elif cur and re.match(r'\d', part):
            m = re.match(r'(\d+)(?:[:：](\d+))?', part)
            r = dict(cur, ch=int(m.group(1)), v=int(m.group(2) or 0), label=cur['ab'] + part)
        if r:
            out.append([r['label'], r['osis'], r['order'], r['ch'], r['v']])
    return out
for d in D:
    d['R'] = refs_list(d['refs'])
    for r in d['rv']:
        m = first_ref(r['ref'].split('註')[0])
        r['k'] = [m['osis'], m['order'], m['ch'], m['v']] if m else None

# ---------- 輸出 ----------
CATS = ['op', 'np', 'ol', 'nl', 'g', 'w']
D.sort(key=lambda d: (CATS.index(d['cat'])))
out = []
for n, d in enumerate(D):
    o = dict(id=n, c=d['cat'], zh=d['zh'], o=d['orig'], t=d['tr'], en=d['en'], m=d['mean'], refs=d['refs'], R=d['R'],
             note=d['note'], src=d['src'])
    if d.get('rvzh'): o['rvzh'] = d['rvzh']
    if d['rv']: o['rv'] = d['rv']
    if d.get('g'):
        o.update(g=d['g'], alt=d['alt'] or d['en'], py=d['py'], tags=d['tags'], tr2=d['traits'], pop=d['pop'], story=d['story'])
        if d['avoid']: o['avoid'] = 1
    out.append(o)
import os
os.makedirs('/home/claude/site/data', exist_ok=True)
open('/home/claude/site/data/names.js', 'w', encoding='utf-8').write(
    '// 主恢復寶寶英文名字・資料庫（自動產生，請改 /work 下的來源檔）\nwindow.NAMES=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
from collections import Counter
print(len(out), Counter(o['c'] for o in out), 'baby', sum(1 for o in out if o.get('g')),
      'rv', sum(1 for o in out if o.get('rv')), 'rvnotes', sum(len(o.get('rv', [])) for o in out),
      'added', Counter(o['src'] for o in out))
print('no refs parsed:', [o['zh'] for o in out if not o['R']][:20])
