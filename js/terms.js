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

  const COND = {
    SSS: { family: 'cong', text: '3組の辺がそれぞれ等しい', dictId: 'cong-sss' },
    SAS: { family: 'cong', text: '2組の辺とその間の角がそれぞれ等しい', dictId: 'cong-sas' },
    ASA: { family: 'cong', text: '1組の辺とその両端の角がそれぞれ等しい', dictId: 'cong-asa' },
    RHA: { family: 'cong', text: '直角三角形の斜辺と1つの鋭角がそれぞれ等しい', dictId: 'right-rha' },
    RHS: { family: 'cong', text: '直角三角形の斜辺と他の1辺がそれぞれ等しい', dictId: 'right-rhs' },
    sSSS: { family: 'sim', text: '3組の辺の比がすべて等しい', dictId: 'sim-sss' },
    sSAS: { family: 'sim', text: '2組の辺の比とその間の角がそれぞれ等しい', dictId: 'sim-sas' },
    sAA: { family: 'sim', text: '2組の角がそれぞれ等しい', dictId: 'sim-aa' }
  };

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

  PN.terms = { SCOPES, COND, RESERVED, KINDS, FAMILY, DICT_KINDS, STAGES, STATUS };
})(typeof window !== 'undefined' ? window : globalThis);
