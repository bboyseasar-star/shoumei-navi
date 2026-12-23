/*
 * map.js — 相関図のつながりと配置
 * derive: from が to の証明に使われる／converse: 仮定と結論を入れかえたもの
 * special: from は to の特別な場合／similar: 言葉の形が似ている（証明のつながりではない）
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const of = type => (from, to, note) => ({ from, to, type, note });
  const d = of('derive'), c = of('converse'), s = of('special'), m = of('similar');

  const edges = [
    d('straight-angle', 'vertical', '一直線の角が180°であることから示す。'),
    d('vertical', 'alt', '対頂角を使って、同位角を錯角に移す。'),
    d('corr', 'alt', '平行線の同位角が等しいことから示す。'),
    d('alt', 'triangle-sum', '頂点を通る平行線を引き、錯角で角を集める。'),
    d('straight-angle', 'triangle-sum', '集めた3つの角が、一直線になる。'),
    d('def-congruent', 'cong-side', 'ぴったり重なるから、対応する辺は等しい。'),
    d('def-congruent', 'cong-angle', 'ぴったり重なるから、対応する角は等しい。'),
    d('def-isosceles', 'base-angles', '等しい2辺があることから始める。'),
    d('common-side', 'base-angles', '頂角の二等分線が、共通な辺になる。'),
    d('cong-sas', 'base-angles', '頂角の二等分線で分けて、合同を示す。'),
    d('cong-angle', 'base-angles', '合同な三角形の対応する角として示す。'),
    d('triangle-sum', 'isosceles-cond', '頂角の二等分線で分けると、残りの角も等しい。'),
    d('cong-asa', 'isosceles-cond', '共通な辺とその両端の角で、合同を示す。'),
    d('cong-side', 'isosceles-cond', '合同な三角形の対応する辺として示す。'),
    d('common-side', 'isosceles-cond', '頂角の二等分線が、共通な辺になる。'),
    d('def-right-triangle', 'right-rha', '直角があることから始める。'),
    d('triangle-sum', 'right-rha', '残りの鋭角も等しいとわかる。'),
    d('cong-asa', 'right-rha', '斜辺とその両端の角がそろう。'),
    d('base-angles', 'right-rhs', '2つを合わせた二等辺三角形の底角を使う。'),
    d('right-rha', 'right-rhs', '斜辺と1つの鋭角がそろう。'),
    d('def-parallelogram', 'pg-side', '対辺が平行であることから始める。'),
    d('alt', 'pg-side', '対角線を引き、平行線の錯角を使う。'),
    d('cong-asa', 'pg-side', '対角線で分けた三角形の合同を示す。'),
    d('cong-side', 'pg-side', '合同な三角形の対応する辺として示す。'),
    d('common-side', 'pg-side', '引いた対角線が、共通な辺になる。'),
    d('pg-side', 'pg-diag', '対辺が等しいことを使う。'),
    d('alt', 'pg-diag', '平行線の錯角を2組使う。'),
    d('cong-asa', 'pg-diag', '対辺とその両端の角で、合同を示す。'),
    d('cong-side', 'pg-diag', '合同な三角形の対応する辺として示す。'),
    d('def-similar', 'sim-ratio', '拡大・縮小では、辺の比がどこも同じになる。'),
    d('def-similar', 'sim-angle', '拡大・縮小では、角の大きさが変わらない。'),
    d('corr', 'triangle-ratio', '平行線の同位角を使う（P12で証明する）。'),
    d('sim-aa', 'triangle-ratio', '2組の角で相似を示す（P12で証明する）。'),
    d('sim-ratio', 'triangle-ratio', '相似な三角形の辺の比として示す（P12）。'),
    d('def-inscribed', 'arc', '円周角と中心角の関係を調べる。'),
    d('radius', 'arc', '半径で、二等辺三角形ができる。'),
    d('base-angles', 'arc', 'その二等辺三角形の底角を使う。'),
    d('triangle-sum', 'arc', '内角の和からわかる外角の性質を使う。'),
    c('corr', 'parallel-cond', '「平行ならば等しい」の逆。'),
    c('alt', 'parallel-cond', '「平行ならば等しい」の逆。'),
    c('base-angles', 'isosceles-cond', '「2辺が等しければ2角が等しい」の逆。'),
    s('def-congruent', 'def-similar', '相似比が1:1のとき、合同になる。'),
    s('semicircle', 'arc', '弧が半円のとき、円周角は90°になる。'),
    m('cong-sss', 'sim-sss', '「辺」と「辺の比」をくらべよう。'),
    m('cong-sas', 'sim-sas', 'どちらも「間の角」に注目する。'),
    m('cong-asa', 'sim-aa', '相似では、2組の角だけで決まる。'),
    m('cong-side', 'sim-ratio', '合同は辺が、相似は辺の比が等しい。'),
    m('cong-angle', 'sim-angle', 'どちらも、対応する角は等しい。')
  ];

  // まとまり（帯）。どの項目も、ちょうど1つに入る
  const bands = [
    { id: 'any', name: 'いつでも使う', items: ['hyp', 'common-side', 'common-angle'] },
    { id: 'angle', name: '角と平行線', items: ['straight-angle', 'vertical', 'corr', 'alt', 'triangle-sum', 'parallel-cond'] },
    { id: 'cong', name: '合同', items: ['def-congruent', 'cong-side', 'cong-angle', 'cong-sss', 'cong-sas', 'cong-asa'] },
    { id: 'tri', name: '三角形', items: ['def-isosceles', 'base-angles', 'isosceles-cond', 'def-right-triangle', 'right-rha', 'right-rhs'] },
    { id: 'quad', name: '四角形', items: ['def-parallelogram', 'pg-side', 'pg-diag'] },
    { id: 'sim', name: '相似', items: ['def-similar', 'sim-ratio', 'sim-angle', 'sim-sss', 'sim-sas', 'sim-aa', 'triangle-ratio'] },
    { id: 'circle', name: '円', items: ['radius', 'def-inscribed', 'arc', 'semicircle'] }
  ];
  // 図の札に出す、短い言い方（帯の見出しと合わせて読む）。「|」は折り返す所
  const short = {
    hyp: '仮定', 'common-side': '共通な辺', 'common-angle': '共通な角',
    'straight-angle': '一直線の|角は180°', vertical: '対頂角は|等しい', corr: '同位角は|等しい', alt: '錯角は|等しい', 'triangle-sum': '内角の和は|180°', 'parallel-cond': '平行線に|なる条件',
    'def-congruent': '合同の定義', 'cong-side': '対応する|辺は等しい', 'cong-angle': '対応する|角は等しい', 'cong-sss': '3組の辺', 'cong-sas': '2組の辺と|その間の角', 'cong-asa': '1組の辺と|その両端の角',
    'def-isosceles': '二等辺三角形|の定義', 'base-angles': '底角は|等しい', 'isosceles-cond': '二等辺三角形|になる条件', 'def-right-triangle': '直角三角形|と斜辺', 'right-rha': '斜辺と|1つの鋭角', 'right-rhs': '斜辺と|他の1辺',
    'def-parallelogram': '平行四辺形|の定義', 'pg-side': '対辺は|等しい', 'pg-diag': '対角線は|中点で交わる',
    'def-similar': '相似の定義', 'sim-ratio': '対応する辺の|比は等しい', 'sim-angle': '対応する|角は等しい', 'sim-sss': '3組の|辺の比', 'sim-sas': '2組の辺の比|とその間の角', 'sim-aa': '2組の角', 'triangle-ratio': '三角形と|比の定理',
    radius: '円の半径は|等しい', 'def-inscribed': '円周角と|中心角', arc: '同じ弧の|円周角は等しい', semicircle: '半円の|円周角は90°'
  };

  // 段（上から）ごとの並び（左から。null は空き）。「導く」は、必ず上の段から下の段へ
  const place = rows => { const o = {}; rows.forEach((ids, row) => ids.forEach((id, col) => { if (id) o[id] = { row, col }; })); return o; };
  const layout = place([ // 広い画面: 帯を横にもならべる
    ['straight-angle', 'def-congruent', 'cong-sss', 'sim-sss', 'def-similar', 'hyp'],
    ['vertical', 'cong-side', 'cong-sas', 'sim-sas', 'sim-ratio', 'common-side'],
    ['corr', 'cong-angle', 'cong-asa', 'sim-aa', 'sim-angle', 'common-angle'],
    ['alt', 'def-isosceles', null, null, 'triangle-ratio', 'radius'],
    ['triangle-sum', 'base-angles', 'def-right-triangle', 'def-parallelogram', null, 'def-inscribed'],
    ['parallel-cond', 'isosceles-cond', 'right-rha', 'pg-side', null, 'arc'],
    [null, null, 'right-rhs', 'pg-diag', null, 'semicircle']
  ]);
  const narrow = place([ // せまい画面: 帯をたてにならべる
    ['hyp', 'common-side', 'common-angle'],
    ['straight-angle', null, 'corr'], ['vertical', null, null], ['alt', null, null], ['triangle-sum', null, 'parallel-cond'],
    ['def-congruent', 'cong-sss', 'cong-sas'], ['cong-side', 'cong-angle', 'cong-asa'],
    ['def-isosceles', null, 'def-right-triangle'], ['base-angles', null, 'right-rha'], ['isosceles-cond', null, 'right-rhs'],
    ['def-parallelogram', null, null], ['pg-side', null, null], ['pg-diag', null, null],
    ['def-similar', 'sim-sss', 'sim-sas'], ['sim-ratio', 'sim-angle', 'sim-aa'], ['triangle-ratio', null, null],
    ['radius', null, 'def-inscribed'], ['arc', null, null], ['semicircle', null, null]
  ]);

  PN.mapData = { edges, layout, narrow, bands, short };
})(typeof window !== 'undefined' ? window : globalThis);
