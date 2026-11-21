"""抓 hymnal.net 的大本詩歌（ch）與補充本（ts）：只取編號、類別與歌詞文字（歌詞只在本機用來建索引，不公開）。
每頁間隔約 1.2 秒；已抓過的會略過，可中斷後再續。"""
import json, os, re, time, html, urllib.request

OUT = '/workspace/hymns/raw.jsonl'
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36'
done = set()
if os.path.exists(OUT):
    for line in open(OUT, encoding='utf-8'):
        try:
            d = json.loads(line); done.add((d['b'], d['n']))
        except Exception:
            pass

def get(b, n):
    req = urllib.request.Request(f'https://www.hymnal.net/cn/hymn/{b}/{n}', headers={'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return None if e.code == 404 else 'ERR'
    except Exception:
        return 'ERR'

def parse(s):
    m = re.search(r'<meta name="description" content="([^"]*)"', s)
    desc = html.unescape(m.group(1)) if m else ''
    parts = [p.strip() for p in desc.split('·')]
    cat = parts[1] if len(parts) > 1 else ''
    i = s.find('lyrics chinese-lyrics')
    body = s[i:i + 60000] if i > 0 else ''
    for stop in ('回到歌词', '<dt', 'hn-related', '<footer', '<style', 'hn-story', 'hn-comment', '阅读更多', '最近浏览'):
        j = body.find(stop)
        if j > 0: body = body[:j]
    body = re.sub(r'<(span|sup)[^>]*class="[^"]*chord[^"]*"[^>]*>.*?</\1>', '', body, flags=re.S)
    text = html.unescape(re.sub(r'<[^>]+>', ' ', body))
    text = re.sub(r'\b[A-G][#b]?(?:m|maj|sus|dim|aug)?\d*(?:/[A-G][#b]?)?\b', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    tm = re.search(r'<title>([^<–|]+)', s)
    title = html.unescape(tm.group(1)).strip() if tm else ''
    return {'cat': cat, 'title': title, 'text': text}

with open(OUT, 'a', encoding='utf-8') as f:
    for b, rng in (('ch', range(1, 781)), ('ts', range(1, 1101))):
        for n in rng:
            if (b, n) in done: continue
            s = get(b, n)
            if s == 'ERR':
                time.sleep(10); s = get(b, n)
                if s == 'ERR': time.sleep(1.2); continue
            if s:
                d = {'b': b, 'n': n, **parse(s)}
                f.write(json.dumps(d, ensure_ascii=False) + '\n'); f.flush()
            time.sleep(1.2)
print('done')
