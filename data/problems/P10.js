// P10 直角三角形と垂線（裏返しが必要な組・直角の行）
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { pol, foot } = PN.geom.at;
  const A = pol([5, 2], 4.2, 115), B = [0.8, 2], C = [9.2, 2];
  const D = foot(A, B, C);

  (PN.problemData = PN.problemData || []).push({
    id: 'P10', rev: 1,
    title: '直角三角形と垂線',
    family: 'sim', star: 2, grade: 3, scope: 'sim',
    tags: { chapter: '相似', type: 'right-altitude', steps: 2, circle: false },

    statement: {
      text: '図の{g0}である。{g1}。{goal}であることを証明しなさい。',
      given: ['△ABCは、∠BAC=90°の直角三角形', '頂点Aから辺BCに垂線をひき、BCとの交点をDとする'],
      goal: 'AB:DB=BC:BA',
      goalMasked: null
    },
    conclusion: { kind: 'ratio', pairs: [['AB', 'DB'], ['BC', 'BA']] },

    fig: {
      desc: '角Aが直角の三角形ABCで、頂点Aから辺BCに垂線を引き、BCとの交点をDとしている。',
      pts: { A, B, C, D },
      segs: ['AB', 'BC', 'CA', 'AD'],
      lines: ['BDC'],
      circles: [], hidden: [],
      given: [{ t: 'right', at: '∠BAC' }, { t: 'right', at: '∠BDA' }]
    },

    strategy: {
      q: 'AB:DB=BC:BA を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'AB、BCと、DB、BAを辺にもつ2つの三角形が相似であること', kind: 'ok' },
        { id: 'b', text: 'ABとBCの長さが等しいこと', kind: 'wrong', say: '長さではなく、比について示す問題です。' },
        { id: 'c', text: '点DがBCの中点であること', kind: 'wrong', say: 'それは、問題文からは言えません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['ABC', 'DBA'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['ABC', 'DAB'], kind: 'misorder', say: '2つの三角形に共通な頂点はどれかな？' },
      { id: 'c', tri: ['ABC', 'ABD'], kind: 'misorder', say: '直角の頂点どうしが対応しているかな？' },
      { id: 'd', tri: ['ABD', 'CAD'], kind: 'unused', say: '相似ですが、結論のBCをふくんでいません。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'ABC', R: 'DBA' }, turn: 'mirror',
      steps: [
        { id: 's1', fact: { kind: 'angle', l: '∠BAC', r: '∠BDA', value: 90 }, reasons: [{ id: 'hyp', text: '仮定より', see: '問題文を、もう一度読もう。「垂線」は、どんな角で交わる線かな？' }], needs: [], from: [0, 1] },
        { id: 's2', fact: { kind: 'angle', l: '∠ABC', r: '∠DBA' }, reasons: [{ id: 'common-angle', text: '共通な角だから' }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'sAA', uses: ['s1', 's2'] }],
      links: [{
        id: 'k1', fact: { kind: 'ratio', pairs: [['AB', 'DB'], ['BC', 'BA']] },
        reasons: [{ id: 'sim-ratio', text: '相似な図形では、対応する辺の比はすべて等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'ratio', pairs: [['AB', 'DB'], ['BC', 'DA']] }, kind: 'misorder', say: '点Cに対応する点を、相似の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'ratio', pairs: [['AB', 'DB'], ['AC', 'BA']] }, kind: 'misorder', say: 'BAに対応する辺は、△ABCのどの辺かな？' }
        ],
        reasonPool: ['sim-ratio', 'sim-angle', 'cong-side'],
        reasonSay: {
          'sim-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺の比かな？' },
          'cong-side': { kind: 'badReason', say: '示したのは合同かな？ 相似かな？' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's1', rev: true },
        { id: 'd', fact: { kind: 'angle', l: '∠BAC', r: '∠CDA', value: 90 }, kind: 'unused', say: '正しいけれど、∠CDAは△DBAの角ではありません。' },
        { id: 'e', fact: { kind: 'angle', l: '∠ACB', r: '∠DCA' }, kind: 'unused', say: '正しいけれど、∠DCAは△DBAの角ではありません。' },
        { id: 'f', fact: { kind: 'angle', l: '∠ABC', r: '∠BDA' }, kind: 'misorder', say: '直角の頂点はどこかな？ 仮定を読み直そう。' },
        { id: 'g', fact: { kind: 'angle', l: '∠ABC', r: '∠DAB' }, kind: 'misorder', say: '同じ頂点にある角どうしを比べよう。' }
      ],
      reasonPool: ['hyp', 'common-angle', 'triangle-sum', 'vertical', 'base-angles'],
      reasonSay: {
        s1: {
          'common-angle': { kind: 'badReason', say: '2つの角は、別の場所にある角です。' },
          'triangle-sum': { kind: 'badReason', say: '計算しなくても、問題文からすぐわかります。' }
        },
        s2: {
          'hyp': { kind: 'badReason', say: '問題文には書いてありません。図をよく見よう。' },
          'vertical': { kind: 'badReason', say: '向かい合う角ではありません。角の重なりを見よう。' },
          'base-angles': { kind: 'badReason', say: '二等辺三角形とは、問題文に書いてありません。' }
        }
      },
      condChoices: [
        { id: 'a', cond: 'sAA' },
        { id: 'b', cond: 'sSAS', kind: 'wrong', say: '辺の比が等しいことは、もう示したかな？' },
        { id: 'c', cond: 'RHA', kind: 'wrong', say: 'それは合同条件です。斜辺の長さは等しくありません。' }
      ]
    }],

    mixGate: {
      choices: [
        { id: 'a', text: '辺の長さではなく、辺の比が等しいことを示したいから', kind: 'ok' },
        { id: 'b', text: '直角が2つあるから', kind: 'wrong', say: '直角は、合同でも相似でも使います。' },
        { id: 'c', text: '重なっている角があるから', kind: 'wrong', say: '共通な角は、合同でも相似でも使います。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['AB', 'DB', 'BC', 'BA'], dict: 'hyp' },
      'strategy': { ask: '辺の比が等しいことを言うとき、よく使う方法は？', glow: ['AB', 'DB', 'BC', 'BA'], dict: 'sim-ratio' },
      'tri': { ask: '結論の辺AB、BCと、DB、BAは、どの三角形の辺かな？', glow: ['AB', 'DB', 'BC', 'BA'], dict: ['def-similar', 'def-right-triangle'] },
      'step:s1': { ask: '仮定から、大きさがわかる角はどれとどれかな？', glow: ['∠BAC', '∠BDA'], dict: ['hyp', 'def-right-triangle'] },
      'step:s2': { ask: '大きい三角形と小さい三角形が重なっている角は、どこかな？', glow: ['∠ABC'], dict: 'common-angle' },
      'cond': { ask: '等しいとわかったのは、辺かな？ 角かな？ 何組あるかな？', glow: ['∠BAC', '∠BDA', '∠ABC'], dict: '@cond' },
      'link:k1': { ask: '相似な三角形では、対応する辺の比について何がいえるかな？', glow: ['AB', 'DB', 'BC', 'BA'], dict: 'sim-ratio' }
    },

    watch: {
      notes: {
        strategy: 'AB、BCは△ABC、DB、BAは△DBAの辺です。',
        decl: '直角の頂点AとD、共通な頂点Bが対応します。',
        s1: '∠BAC=90°とAD⊥BCは、問題文に書いてあります。',
        s2: '点Dは辺BC上にあるので、∠ABCと∠DBAは同じ角です。',
        cond: '等しい角が2組そろっています。',
        k1: '△ABC∽△DBAで、ABとDB、BCとBAが対応する辺です。'
      },
      predict: [
        {
          before: 's2', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠ABC=∠DBA', kind: 'ok' },
            { id: 'b', text: '∠ACB=∠DCA', kind: 'unused', say: '正しいけれど、∠DCAは△DBAの角ではありません。' },
            { id: 'c', text: '∠ABC=∠DAB', kind: 'misorder', say: '同じ頂点にある角どうしを比べよう。' }
          ]
        },
        {
          before: 'cond', q: 'どの条件が使える？', choices: [
            { id: 'a', text: '2組の角がそれぞれ等しい', kind: 'ok' },
            { id: 'b', text: '2組の辺の比とその間の角がそれぞれ等しい', kind: 'wrong', say: '辺の比が等しいことは、もう示したかな？' },
            { id: 'c', text: '直角三角形の斜辺と1つの鋭角がそれぞれ等しい', kind: 'wrong', say: 'それは合同条件です。斜辺の長さは等しくありません。' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
