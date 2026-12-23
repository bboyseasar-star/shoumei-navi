// P12 三角形と1本の平行線（三角形と比の定理そのものの証明。道筋が3つある）
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { lerp } = PN.geom.at;
  const A = [3, 6.9], B = [0.8, 1.6], C = [9.4, 2.2];
  const D = lerp(A, B, 0.58), E = lerp(A, C, 0.58);
  const CORR = 'DE // BCより、平行線の同位角は等しいから';
  const GOAL = { kind: 'ratio', pairs: [['AD', 'AB'], ['AE', 'AC'], ['DE', 'BC']] };

  (PN.problemData = PN.problemData || []).push({
    id: 'P12', rev: 1,
    title: '三角形と1本の平行線',
    family: 'sim', star: 3, grade: 3, scope: 'sim',
    tags: { chapter: '相似', type: 'triangle-ratio-proof', steps: 2, circle: false },

    statement: {
      text: '{g0}。{g1}ならば、{goal}であることを証明しなさい。',
      given: ['△ABCの辺AB、AC上の点をそれぞれD、Eとする', 'DE // BC'],
      goal: 'AD:AB=AE:AC=DE:BC',
      goalMasked: null
    },
    conclusion: GOAL,

    fig: {
      desc: '三角形ABCの辺AB上に点D、辺AC上に点Eがあり、DとEを結んでいる。',
      pts: { A, B, C, D, E },
      segs: ['AB', 'BC', 'CA', 'DE'],
      lines: ['ADB', 'AEC'],
      circles: [], hidden: [],
      given: [{ t: 'par', l: 'DE', r: 'BC' }]
    },

    strategy: {
      q: 'AD:AB=AE:AC=DE:BC を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'AD、AE、DEと、AB、AC、BCを辺にもつ三角形が相似であること', kind: 'ok' },
        { id: 'b', text: '三角形と比の定理が使えること', kind: 'circular', say: 'それは、今から証明する定理です。まだ使えません。' },
        { id: 'c', text: '点DがABの中点であること', kind: 'wrong', say: 'それは、問題文からは言えません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['ADE', 'ABC'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['ADE', 'ACB'], kind: 'misorder', say: 'ADは、どの辺の上にあるかな？ 対応を考えよう。' },
      { id: 'c', tri: ['ADE', 'CBA'], kind: 'misorder', say: '2つの三角形が重なっている頂点に注目しよう。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'ADE', R: 'ABC' }, turn: 'rotate',
      steps: [
        { id: 's1', fact: { kind: 'angle', l: '∠ADE', r: '∠ABC' }, reasons: [{ id: 'corr', text: CORR }], needs: [] },
        { id: 's2', fact: { kind: 'angle', l: '∠AED', r: '∠ACB' }, reasons: [{ id: 'corr', text: CORR }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠DAE', r: '∠BAC' }, reasons: [{ id: 'common-angle', text: '共通な角だから' }], needs: [] }
      ],
      routes: [
        { id: 'r1', cond: 'sAA', uses: ['s1', 's2'] },
        { id: 'r2', cond: 'sAA', uses: ['s3', 's1'] },
        { id: 'r3', cond: 'sAA', uses: ['s3', 's2'] }
      ],
      links: [{
        id: 'k1', fact: GOAL,
        reasons: [{ id: 'sim-ratio', text: '相似な図形では、対応する辺の比はすべて等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'ratio', pairs: [['AD', 'DB'], ['AE', 'EC'], ['DE', 'BC']] }, kind: 'wrong', say: 'DBやECは、△ABCの辺ではありません。' },
          { id: 'c', fact: { kind: 'ratio', pairs: [['AD', 'AC'], ['AE', 'AB'], ['DE', 'BC']] }, kind: 'misorder', say: 'ADに対応する辺を、相似の式の順で確かめよう。' }
        ],
        reasonPool: ['sim-ratio', 'triangle-ratio', 'sim-angle'],
        reasonSay: {
          'triangle-ratio': { kind: 'circular', say: 'それは、今から証明する定理です。まだ使えません。' },
          'sim-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺の比かな？' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's1', rev: true },
        { id: 'e', fact: { kind: 'angle', l: '∠ADE', r: '∠ACB' }, kind: 'misorder', say: '点Dに対応する点を、三角形の名前で確かめよう。' },
        { id: 'f', fact: { kind: 'angle', l: '∠AED', r: '∠ABC' }, kind: 'misorder', say: '点Eに対応する点を、三角形の名前で確かめよう。' },
        { id: 'g', fact: { kind: 'angle', l: '∠ADE', r: '∠EDB' }, kind: 'wrong', say: '平行なDEとBCの、両方にできる角を比べよう。' },
        { id: 'h', fact: { kind: 'angle', l: '∠AED', r: '∠CED' }, kind: 'wrong', say: '平行なDEとBCの、両方にできる角を比べよう。' },
        { id: 'i', fact: { kind: 'ratio', pairs: [['AD', 'AB'], ['AE', 'AC']] }, kind: 'circular', say: 'それは結論です。証明が終わるまで使えません。' }
      ],
      reasonPool: ['corr', 'common-angle', 'alt', 'hyp', 'triangle-ratio', 'vertical'],
      reasonSay: {
        s1: {
          'alt': { kind: 'badReason', say: '2つの角は、直線ABの同じ側にあるかな？' },
          'triangle-ratio': { kind: 'circular', say: 'それは、今から証明する定理です。まだ使えません。' },
          'hyp': { kind: 'badReason', say: '問題文にあるのは「平行」です。角のことではありません。' }
        },
        s2: {
          'alt': { kind: 'badReason', say: '2つの角は、直線ACの同じ側にあるかな？' },
          'vertical': { kind: 'badReason', say: '1つの点で向かい合う角ではありません。' },
          'hyp': { kind: 'badReason', say: '問題文にあるのは「平行」です。角のことではありません。' }
        }
      },
      condChoices: [
        { id: 'a', cond: 'sAA' },
        { id: 'b', cond: 'sSAS', kind: 'wrong', say: '辺の比が等しいことは、もう示したかな？' },
        { id: 'c', cond: 'sSSS', kind: 'wrong', say: '辺の比は、今から示したいことです。' }
      ]
    }],

    mixGate: {
      choices: [
        { id: 'a', text: '辺の長さではなく、3組の辺の比が等しいことを示したいから', kind: 'ok' },
        { id: 'b', text: '平行な線分があるから', kind: 'wrong', say: '平行線は、合同でも相似でも使います。' },
        { id: 'c', text: '2つの三角形が重なっているから', kind: 'wrong', say: '重なる図は、合同でも相似でも出てきます。' }
      ]
    },

    hints: {
      'read': { ask: '「〜ならば」の前と後ろの、どちらがこれから示すことかな？', glow: ['AD', 'AB', 'AE', 'AC', 'DE', 'BC'], dict: 'hyp' },
      'strategy': { ask: '辺の比が等しいことを言うとき、よく使う方法は？', glow: ['AD', 'AB', 'AE', 'AC', 'DE', 'BC'], dict: 'sim-ratio' },
      'tri': { ask: '結論のAD、AE、DEを3つの辺にもつ三角形はどれかな？', glow: ['AD', 'AB', 'AE', 'AC', 'DE', 'BC'], dict: 'def-similar' },
      'step:s1': { ask: '平行なDEとBCに、直線ABが交わっています。等しい角はどれかな？', glow: ['∠ADE', '∠ABC', 'DE', 'BC', 'AB'], dict: 'corr' },
      'step:s2': { ask: '今度は、直線ACに注目しよう。平行線からいえる等しい角は？', glow: ['∠AED', '∠ACB', 'DE', 'BC', 'AC'], dict: 'corr' },
      'step:s3': { ask: '2つの三角形が重なっている頂点の角は、どうなっているかな？', glow: ['∠DAE', '∠BAC'], dict: 'common-angle' },
      'cond': { ask: '等しいとわかったのは、辺かな？ 角かな？ 何組あるかな？', glow: ['∠ADE', '∠AED', '∠ABC', '∠ACB'], dict: '@cond' },
      'link:k1': { ask: '相似な三角形では、対応する辺の比について何がいえるかな？', glow: ['AD', 'AB', 'AE', 'AC', 'DE', 'BC'], dict: 'sim-ratio' }
    },

    watch: {
      notes: {
        strategy: 'AD、AE、DEは△ADE、AB、AC、BCは△ABCの辺です。',
        decl: '点Aは共通で、DとB、EとCが対応します。',
        s1: 'DE // BCで、直線ABが交わってできる同位角だからです。',
        s2: 'DE // BCで、直線ACが交わってできる同位角だからです。',
        cond: '等しい角が2組そろっています。',
        k1: 'ADとAB、AEとAC、DEとBCが対応する辺です。'
      },
      predict: [
        {
          before: 's2', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠AED=∠ACB', kind: 'ok' },
            { id: 'b', text: '∠AED=∠ABC', kind: 'misorder', say: '点Eに対応する点を、三角形の名前で確かめよう。' },
            { id: 'c', text: '∠AED=∠CED', kind: 'wrong', say: '平行なDEとBCの、両方にできる角を比べよう。' }
          ]
        },
        {
          before: 'k1', q: '結論を言うための理由は？', choices: [
            { id: 'a', text: '相似な図形の対応する辺の比は等しい', kind: 'ok' },
            { id: 'b', text: '三角形と比の定理', kind: 'circular', say: 'それは、今から証明する定理です。まだ使えません。' },
            { id: 'c', text: '相似な図形の対応する角は等しい', kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺の比かな？' }
          ]
        }
      ]
    },
    banned: ['triangle-ratio']
  });
})(typeof window !== 'undefined' ? window : globalThis);
