# 主恢復寶寶命名大師

網址：https://isaiahovercomer.github.io/baby-naming-master/

- `index.html`：首頁。恢復本論取名、改名的註解說明；「取英文名字」從中文名推薦 TOP 10 聖經英文名字，「取中文名字」依姓氏、期望與特點推薦 TOP 10 中文名字（都可複製、存成圖片、分享到 LINE）。
- `names.html`：名字資料庫（643 筆），可搜尋、分類、篩選，經節連到原文對照聖經。
- `data/names.js`：資料庫，由 `source/merge.py` 產生。
- `data/cnames.js`：中文名字資料，由 `source/build_cn.py` 從 `source/words.tsv`（屬靈詞語：原文、意義、經節，自動找恢復本註解）與 `source/cnames.tsv`（召會中常見、取自聖經的中文名字）產生。
- `source/`：補入條目（`additions.tsv`）與寶寶名字資料層（`baby*.tsv`：性別、英文寫法、發音、意義標籤、個性外貌標籤、常用度、背景故事）。

資料來源：聖經名字字義辭典（boaz1230620-svg.github.io/BoazLiu1230/bible-dictionary）＋聖經恢復本註解比對（網上聖經恢復本，臺灣福音書房）。恢復本註解只引用解明名字意義的短句並註明出處。
第三方元件：pinyin-pro（MIT）、html2canvas（MIT）。
