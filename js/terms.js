/*
 * terms.js — 学んだ範囲・条件の表・特別な根拠・判定の種類と一言（DOM を使わない）
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};

  // 学んだ範囲。順の比べは、この並びだけで行う
  const SCOPES = [
    { id: 'cong', name: '中2 合同の証明まで', short: '合同の証明まで', tab: '合同の証明', grade: '中2', sub: '合同の証明を練習します' },
    { id: 'shape', name: '中2 三角形と四角形まで', short: '三角形と四角形まで', tab: '三角形と四角形', grade: '中2', sub: '二等辺三角形や平行四辺形を使う問題も出ます' },
    { id: 'sim', name: '中3 相似まで', short: '相似まで', tab: '相似', grade: '中3', sub: '合同と相似の証明を練習します' },
    { id: 'circle', name: '中3 円まで', short: '円まで', tab: '円', grade: '中3', sub: '円周角を使う問題も出ます' }
  ];

  // short: ヒントの札に出す短い名前。see: 条件の穴のヒント3で、「集めたのは、辺・辺・角だよ。」の後に続ける見方（1文。条件の名前は言わない）。right: 直角三角形の条件
  const COND = {
    SSS: { family: 'cong', text: '3組の辺がそれぞれ等しい', short: '3組の辺', dictId: 'cong-sss', see: '光っているのは、辺だけだよ。' },
    SAS: { family: 'cong', text: '2組の辺とその間の角がそれぞれ等しい', short: '2組の辺とその間の角', dictId: 'cong-sas', see: '光っている角は、2つの辺にはさまれているよ。' },
    ASA: { family: 'cong', text: '1組の辺とその両端の角がそれぞれ等しい', short: '1組の辺とその両端の角', dictId: 'cong-asa', see: '光っている2つの角は、辺の両がわにあるよ。' },
    RHA: { family: 'cong', right: true, text: '直角三角形の斜辺と1つの鋭角がそれぞれ等しい', short: '斜辺と1つの鋭角', dictId: 'right-rha', see: '光っている辺は、直角の向かいにあるよ。' },
    RHS: { family: 'cong', right: true, text: '直角三角形の斜辺と他の1辺がそれぞれ等しい', short: '斜辺と他の1辺', dictId: 'right-rhs', see: '光っている辺の1つは、直角の向かいにあるよ。' },
    sSSS: { family: 'sim', text: '3組の辺の比がすべて等しい', short: '3組の辺の比', dictId: 'sim-sss', see: '光っているのは、辺だけだよ。' },
    sSAS: { family: 'sim', text: '2組の辺の比とその間の角がそれぞれ等しい', short: '2組の辺の比とその間の角', dictId: 'sim-sas', see: '光っている角は、2つの辺にはさまれているよ。' },
    sAA: { family: 'sim', text: '2組の角がそれぞれ等しい', short: '2組の角', dictId: 'sim-aa', see: '光っているのは、角だけだよ。' }
  };

  // 理由の穴のヒント。use: ヒント1の一覧に出す「使える所」、see: ヒント3の見方（理由の名前は言わない。{w} は「辺」か「角」）
  const REASON = {
    'hyp': { use: '問題文に書いてある', see: '問題文を、もう一度読もう。この{w}のことが、書いてあるかな？' },
    'common-side': { use: 'どちらの三角形の辺にもなっている辺', see: 'この辺は、どちらの三角形の辺にもなっているよ。' },
    'common-angle': { use: '2つの三角形が重なっている角', see: 'この角は、2つの三角形が重なっている所だよ。' },
    'vertical': { use: '2直線が交わってできる、向かい合う角', see: '2本の直線が交わっているよ。2つの角は、向かい合っているね。' },
    'corr': { use: '平行線と交わる直線がつくる、同じ位置の角', see: '平行線に、直線が交わっているよ。2つの角は、同じ位置にあるね。' },
    'alt': { use: '平行線の内がわの、ななめ向かいの角', see: '平行線に、直線が交わっているよ。2つの角は、内がわでななめ向かいだね。' },
    'base-angles': { use: '2辺が等しい三角形の、2つの角', see: '光っている2つの辺は、等しいよ。2つの角は、どこにあるかな？' },
    'def-isosceles': { use: '2つの辺が等しい三角形', see: '等しい辺が2つある三角形を見よう。' },
    'triangle-sum': { use: '2組の角が等しいときの、残りの角', see: 'ほかの2組の角は、もう等しいね。残りの角は、どうなるかな？' },
    'pg-diag': { use: '平行四辺形の対角線が交わる所', see: '平行四辺形の対角線だよ。2本は、どんな点で交わるかな？' },
    'pg-side': { use: '平行四辺形の、向かい合う辺', see: '平行四辺形の、向かい合う辺だよ。' },
    'triangle-ratio': { use: '三角形の中に、平行線があるとき', see: '三角形の中に、平行線があるよ。' },
    'arc': { use: '円周上の点から、同じ弧を見る角', see: '2つの角は、光っている弧の両はしを、円周上から見ているよ。' },
    'semicircle': { use: '円周上の点から、直径の両はしを見る角', see: '光っている弧は、円のちょうど半分だよ。それを見る角は、何度かな？' },
    'cong-side': { use: '合同を示した後の、対応する辺', see: '合同を示した後の、対応する辺だよ。' },
    'cong-angle': { use: '合同を示した後の、対応する角', see: '合同を示した後の、対応する角だよ。' },
    'sim-ratio': { use: '相似を示した後の、対応する辺の比', see: '相似を示した後の、対応する辺だよ。' },
    'sim-angle': { use: '相似を示した後の、対応する角', see: '相似を示した後の、対応する角だよ。' }
  };
  const HINT_SEE = '図の光っている所'; // 光らせるヒントには、必ずこの言葉を入れる（画面では、図の光と同じ色を付ける）

  // 特別な根拠（辞書にも同じIDの項目がある）
  const RESERVED = {
    'hyp': { label: '仮定', dictId: 'hyp' },
    'common-side': { label: '共通な辺', dictId: 'common-side' },
    'common-angle': { label: '共通な角', dictId: 'common-angle' }
  };

  // 判定の種類。count: まちがいの回数に数えるか、mark: タイルに印を残すか
  const KINDS = {
    ok: { say: 'その通りです', tone: 'good', icon: 'check', count: false, mark: false },
    reversed: { say: '数学的には合っています。三角形の順にそろえよう。', tone: 'order', icon: 'swap', count: false, mark: true },
    unused: { say: '正しいけれど、この証明では使いません。', tone: 'order', icon: 'info', count: false, mark: true },
    notYet: { say: 'その前に、示しておくことがあります。', tone: 'order', icon: 'info', count: false, mark: false },
    lack: { say: 'この条件を使うには、まだ足りないものがあります。', tone: 'order', icon: 'info', count: false, mark: false },
    circular: { say: 'それは、まだ示していません。今わかっていることからえらぼう。', tone: 'danger', icon: 'retry', count: true, mark: true },
    badReason: { say: '等しいことは合っています。理由を見直そう。', tone: 'danger', icon: 'retry', count: true, mark: true },
    notIncluded: { say: '角の場所を図で確かめよう。辺の間、または辺の両端にありますか。', tone: 'danger', icon: 'retry', count: true, mark: true },
    misorder: { say: '頂点の順を確かめよう。重なる頂点が同じ順に並んでいますか。', tone: 'danger', icon: 'retry', count: true, mark: true },
    wrong: { say: 'もう一度、問題文と図を見比べてみよう。', tone: 'danger', icon: 'retry', count: true, mark: true }
  };

  const FAMILY = { cong: { name: '合同', rel: '≡' }, sim: { name: '相似', rel: '∽' } };
  const DICT_KINDS = {
    def: { name: '定義', short: '定義', icon: 'book' },
    thm: { name: '定理・性質', short: '定理・性質', icon: 'tri' },
    when: { name: 'なるための条件', short: 'なるための条件', icon: 'merge' },
    basic: { name: '認めて使う基本のことがら', short: '認めて使うこと', icon: 'base' }
  };
  const STAGES = ['読む', '方針', '根拠集め', '条件', '結論へ', '振り返る'];
  const STATUS = [
    { name: 'まだ', icon: 'st0' }, { name: '見た', icon: 'st1' },
    { name: 'ヒントあり', icon: 'st2' }, { name: 'えらんでできた', icon: 'st3' }
  ];

  PN.terms = { SCOPES, COND, REASON, HINT_SEE, RESERVED, KINDS, FAMILY, DICT_KINDS, STAGES, STATUS };
})(typeof window !== 'undefined' ? window : globalThis);
