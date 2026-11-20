"""產生 data/cnames.js：屬靈詞語（含恢復本註解）＋中文名字（不含姓）"""
import json, re, sys
W = '/home/claude/work/'
SITE = '/home/claude/baby-english-names/'
notes = {}
for n in json.load(open(W + 'allnotes.json', encoding='utf-8')):
    if n['note_content'].strip() or n['ref'] not in notes:
        notes.setdefault(n['ref'], '')
        if n['note_content'].strip(): notes[n['ref']] = n['note_content']
auto = json.load(open(W + 'wordnotes.json', encoding='utf-8'))
OVR = {'joy': '腓4:4註1', 'blessing': '弗1:3註4', 'good': '弗5:9註1', 'word': '約1:1註2', 'rhema': '弗6:17註6',
       'spirit': '羅8:16註2', 'grace_upon': None, 'morning_star': '啟22:16註4', 'amen': '林後1:20註2',
       'shepherd': '詩23:1註2', 'song': '弗5:19註1', 'dawn': '箴4:18註1', 'immanuel': '太1:23註2',
       'anoint': '約壹2:20註1', 'wheat': '約12:24註2', 'fragrance': '林後2:15註1', 'rest': '太11:28註2',
       'morning': '哀3:23註1', 'humble': '太11:29註1', 'praise': '來13:15註1', 'new': None, 'gold': '啟1:12註2'}
BK = json.load(open('/home/claude/ib/data/books.json', encoding='utf-8'))['books']
AB = sorted([(b['zhAbbr'], b['osis'], b['order']) for b in BK] + [('約壹', '1John', 62), ('約貳', '2John', 63), ('約參', '3John', 64)], key=lambda x: -len(x[0]))

def ref_key(s):
    s = s.strip()
    for ab, osis, order in AB:
        if s.startswith(ab):
            m = re.match(r'(\d+)(?:[:：](\d+))?', s[len(ab):])
            if m:
                return [osis, order, int(m.group(1)), int(m.group(2) or 0)]
    return None

PICK = {'joy': ('約15:11註1', None), 'love': ('林前13:4註1', '愛是神這生命的彰顯'), 'life': ('羅8:2註3', '生命乃是那靈的內容與流出'),
        'glory': ('太5:16註2', '榮耀乃是彰顯出來的神'), 'humble': ('太11:29註1', '謙卑，意即不重看自己'), 'lampstand': ('出25:34註1', None),
        'build': ('詩68:18註1', '古時殿的建造乃是豫表召會的建造'), 'lamb': ('創22:13註1', None), 'zion': ('詩87:2註1', '錫安是對召會'),
        'living_water': ('利14:5註1', '活水表徵神那活而永遠的靈'), 'praise': ('詩22:23註1', None)}
def clean(t):
    t = re.sub(r'（[^）]{0,40}）', lambda m: '' if re.search(r'[0-9０-９見參]', m.group(0)) else m.group(0), t)
    t = re.sub(r'，如\d+節所啟示', '', t)
    return t
def gloss(c, has=None):
    c = clean(re.sub(r'^(意即|意，)', '', c))
    sents = [x for x in re.split(r'(?<=[。])', c) if x.strip()]
    first = next((x for x in sents if has and has in x), sents[0] if sents else '')
    first = first.strip()
    return first if len(first) <= 46 else first[:44] + '…'

words = {}
for l in open(W + 'words.tsv', encoding='utf-8'):
    if l.startswith('#') or not l.strip():
        continue
    key, zh, orig, tr, en, mean, refs, tags, anchor = l.rstrip('\n').split('|')
    ref = OVR[key] if key in OVR else (auto.get(key) or [None])[0]
    has = None
    if key in PICK:
        ref, has = PICK[key]
    rv = None
    if ref and notes.get(ref):
        rv = dict(ref=ref, gloss=gloss(notes[ref], has), k=ref_key(ref.split('註')[0]))
    first = refs.split('；')[0]
    words[key] = dict(zh=zh, o=orig, t=tr, en=en, m=mean, refs=refs, k=ref_key(first), tags=tags, rv=rv)

s = open(SITE + 'data/names.js', encoding='utf-8').read()
NAMES = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
def bible(zh):
    for n in NAMES:
        if re.sub(r'（.*?）', '', n['zh']) == zh and n['c'] in ('op', 'np', 'ol', 'nl', 'g'):
            return n['id']
    print('!! no bible name', zh, file=sys.stderr)

out = []
for l in open(W + 'cnames.tsv', encoding='utf-8'):
    if l.startswith('#') or not l.strip():
        continue
    nm, g, src, why, tags, traits, pop = l.rstrip('\n').split('|')
    parts = []
    for p in src.split():
        if p.startswith('B:'):
            i = bible(p[2:])
            if i is not None:
                parts.append({'b': i})
        elif p in words:
            parts.append({'w': p})
        else:
            print('!! no word', nm, p, file=sys.stderr)
    out.append(dict(n=nm, g=g, p=parts, why=why, tags=tags, tr2=traits, pop=int(pop)))

open(SITE + 'data/cnames.js', 'w', encoding='utf-8').write(
    '// 主恢復寶寶命名大師・中文名字資料（自動產生，請改 source/words.tsv、source/cnames.tsv）\nwindow.CN_WORDS=' +
    json.dumps(words, ensure_ascii=False, separators=(',', ':')) + ';\nwindow.CN_NAMES=' +
    json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(words), 'words', sum(1 for w in words.values() if w['rv']), 'with rv;', len(out), 'names')
dups = [x['n'] for x in out if [y['n'] for y in out].count(x['n']) > 1]
print('dups', set(dups))
