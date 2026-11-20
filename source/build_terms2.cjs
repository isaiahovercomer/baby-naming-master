// 給關鍵詞索引加上讀音（兩字詞），輸出網站用的 data/terms.json
const fs = require('fs');
const { pinyin } = require('/home/claude/npmtmp/node_modules/pinyin-pro');
const T = JSON.parse(fs.readFileSync('/home/claude/work/terms.json', 'utf8'));
const BAD = '罪死惡魔鬼污淫偶殺敗毒病苦刑咒詛害災禍敵亡痲瘋盜姦謊詐怒恨墮邪暗獸屍墳糞醉牢囚哀哭喪痛傷損滅毀蛇蠍狼豬狗蟲蛆膿骸棺葬亂罰懲咎惱愁憂悲淚困窮賤奴婢娼妓瞎瘸啞聾癱貪妒驕狂傲蠢愚笨懶';
// 少數重要詞語補上經文直接說到的意義（啟14:4：未受玷污、跟隨羔羊）
if (T['初熟的果子']) T['初熟的果子'].g = ['得勝', '純潔', '忠信', '生命'];
let n2 = 0;
for (const [w, v] of Object.entries(T)) {
  if ([...w].length === 2) {
    v.p = pinyin(w, { toneType: 'num', type: 'array' }).join(' ');
    if ([...w].some((c) => BAD.includes(c))) v.bad = 1;
    n2++;
  }
}
fs.writeFileSync('/home/claude/baby-naming-master/data/terms.json', JSON.stringify(T));
console.log(Object.keys(T).length, 'terms;', n2, 'two-char with pinyin;', fs.statSync('/home/claude/baby-naming-master/data/terms.json').size >> 10, 'KB');
console.log(JSON.stringify(T['器皿']), JSON.stringify(T['憐憫']));
