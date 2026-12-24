// P14 円の直径と垂線
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { pol, inter } = PN.geom.at;
  const O = [5, 4.4], A = [0.8, 4.4], B = [9.2, 4.4], C = pol(O, 4.2, 65), D = [4, 4.4];
  const E = inter(D, [4, 9], A, C);
  const GOAL = { kind: 'ratio', pairs: [['AD', 'AC'], ['AE', 'AB']] };

  (PN.problemData = PN.problemData || []).push({
    id: 'P14', rev: 1,
    title: '円の直径と垂線',
    family: 'sim', star: 3, grade: 3, scope: 'circle',
    tags: { chapter: '円', type: 'semicircle', steps: 2, circle: true },

    statement: {
      text: '図のように、{g0}。{g1}。{goal}であることを証明しなさい。',
      given: ['線分ABを直径とする円Oの周上に点Cがある', '線分AO上の点Dを通り、ABに垂直な直線と線分ACとの交点をEとする'],
      goal: 'AD:AC=AE:AB',
      goalMasked: null
    },
    conclusion: GOAL,

    fig: {
      desc: '線分ABを直径とする円Oの周上に点Cがあり、AとC、BとCを結んでいる。AO上の点Dを通りABに垂直な直線が、ACと点Eで交わっている。',
      pts: { A, B, C, D, E, O },
      segs: ['AB', 'AC', 'BC', 'DE'],
      lines: ['ADOB', 'AEC'],
      circles: [{ c: 'O', through: 'A', on: ['B', 'C'] }], hidden: [],
      given: [{ t: 'right', at: '∠ADE' }]
    },

    strategy: {
      q: 'AD:AC=AE:AB を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'AD、AEと、AC、ABを辺にもつ2つの三角形が相似であること', kind: 'ok' },
        { id: 'b', text: 'DEとBCが平行であること', kind: 'wrong', say: '平行とは、問題文に書いてありません。' },
        { id: 'c', text: '点DがAOの中点であること', kind: 'wrong', say: 'それは、問題文からは言えません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['ADE', 'ACB'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['ADE', 'ABC'], kind: 'misorder', say: '直角の頂点Dに対応する点は、どれかな？' },
      { id: 'c', tri: ['ADE', 'CAB'], kind: 'misorder', say: '2つの三角形に共通な頂点Aに注目しよう。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'ADE', R: 'ACB' }, turn: 'mirror',
      steps: [
        { id: 's1', fact: { kind: 'angle', l: '∠ADE', r: '∠ACB', value: 90 }, reasons: [{ id: 'semicircle', text: '仮定より∠ADE=90°、半円の弧に対する円周角は90°だから', see: '∠ADEは、問題文から何度かな？ ∠ACBは、半円の弧を円周上から見ているよ。何度かな？' }], needs: [], from: [1], arcs: ['⌒AB/C'] },
        { id: 's2', fact: { kind: 'angle', l: '∠DAE', r: '∠CAB' }, reasons: [{ id: 'common-angle', text: '共通な角だから' }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'sAA', uses: ['s1', 's2'] }],
      links: [{
        id: 'k1', fact: GOAL,
        reasons: [{ id: 'sim-ratio', text: '相似な図形では、対応する辺の比はすべて等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'ratio', pairs: [['AD', 'AB'], ['AE', 'AC']] }, kind: 'misorder', say: '平行のときの形です。相似の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'ratio', pairs: [['AD', 'AE'], ['AB', 'AC']] }, kind: 'misorder', say: '点Dに対応する点は、BとCのどちらかな？' }
        ],
        reasonPool: ['sim-ratio', 'sim-angle', 'triangle-ratio'],
        reasonSay: {
          'sim-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺の比かな？' },
          'triangle-ratio': { kind: 'badReason', say: 'DEとBCが平行とは、問題文に書いてありません。' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's1', rev: true },
        { id: 'd', fact: { kind: 'angle', l: '∠ADE', r: '∠ABC' }, kind: 'misorder', say: '直角の頂点Dに対応する点は、どれかな？' },
        { id: 'e', fact: { kind: 'angle', l: '∠DEA', r: '∠CAB' }, kind: 'misorder', say: '角の頂点どうしが対応しているかな？' },
        { id: 'f', fact: { kind: 'angle', l: '∠EDB', r: '∠ACB', value: 90 }, kind: 'unused', say: '正しいけれど、∠EDBは△ADEの角ではありません。' },
        { id: 'g', fact: { kind: 'angle', l: '∠DAE', r: '∠ABC' }, kind: 'misorder', say: '同じ頂点にある角どうしを比べよう。' },
        { id: 'h', fact: { kind: 'angle', l: '∠AED', r: '∠ACB' }, kind: 'misorder', say: '△ADEで、直角の頂点はどこかな？ 仮定を読み直そう。' }
      ],
      reasonPool: ['semicircle', 'common-angle', 'hyp', 'vertical', 'corr', 'arc'],
      reasonSay: {
        s1: {
          'hyp': { kind: 'badReason', say: '∠ADEは仮定から言えます。∠ACBのほうの理由は？' },
          'corr': { kind: 'badReason', say: '平行な線があるとは、問題文に書いてありません。' },
          'vertical': { kind: 'badReason', say: '1つの点で向かい合う角ではありません。' }
        },
        s2: {
          'hyp': { kind: 'badReason', say: '問題文には書いてありません。図をよく見よう。' },
          'arc': { kind: 'badReason', say: '円周角ではありません。2つの三角形の重なりを見よう。' },
          'vertical': { kind: 'badReason', say: '向かい合う角ではありません。角の重なりを見よう。' }
        }
      },
      condChoices: [
        { id: 'a', cond: 'sAA' },
        { id: 'b', cond: 'sSAS', kind: 'wrong', say: '辺の比が等しいことは、もう示したかな？' },
        { id: 'c', cond: 'ASA', kind: 'wrong', say: 'それは合同条件です。等しい辺は示していません。' }
      ]
    }],

    mixGate: {
      choices: [
        { id: 'a', text: '辺の長さではなく、辺の比が等しいことを示したいから', kind: 'ok' },
        { id: 'b', text: '直角があるから', kind: 'wrong', say: '直角は、合同でも相似でも使います。' },
        { id: 'c', text: '円の直径があるから', kind: 'wrong', say: '円の図は、合同でも相似でも出てきます。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['AD', 'AC', 'AE', 'AB'], dict: 'hyp' },
      'strategy': { ask: '辺の比が等しいことを言うとき、よく使う方法は？', glow: ['AD', 'AC', 'AE', 'AB'], dict: 'sim-ratio' },
      'tri': { ask: '結論の辺AD、AEと、AC、ABは、どの三角形の辺かな？', glow: ['AD', 'AC', 'AE', 'AB'], dict: ['def-similar', 'semicircle'] },
      'step:s1': { ask: 'DE⊥ABと、ABが直径であること。それぞれから、どの角の大きさがわかる？', glow: ['∠ADE', '∠ACB', 'AB', '⌒AB/C'], dict: ['semicircle', 'def-inscribed'] },
      'step:s2': { ask: '2つの三角形が重なっている頂点の角は、どうなっているかな？', glow: ['∠DAE'], dict: 'common-angle' },
      'cond': { ask: '等しいとわかったのは、辺かな？ 角かな？ 何組あるかな？', glow: ['∠ADE', '∠ACB', '∠DAE'], dict: '@cond' },
      'link:k1': { ask: '相似な三角形では、対応する辺の比について何がいえるかな？', glow: ['AD', 'AC', 'AE', 'AB'], dict: 'sim-ratio' }
    },

    watch: {
      notes: {
        strategy: 'AD、AEは△ADE、AC、ABは△ACBの辺です。',
        decl: '点Aは共通です。DとC、EとBを対応させます。',
        s1: 'ABが直径だから、∠ACBは半円の弧に対する円周角です。',
        s2: '点DはAB上、点EはAC上にあるので、同じ角です。',
        cond: '等しい角が2組そろっています。',
        k1: '△ADE∽△ACBで、ADとAC、AEとABが対応する辺です。'
      },
      predict: [
        {
          before: 's1', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠ADE=∠ACB=90°', kind: 'ok' },
            { id: 'b', text: '∠ADE=∠ABC', kind: 'misorder', say: '直角の頂点Dに対応する点は、どれかな？' },
            { id: 'c', text: '∠EDB=∠ACB=90°', kind: 'unused', say: '正しいけれど、∠EDBは△ADEの角ではありません。' }
          ]
        },
        {
          before: 'k1', q: '相似から、何が言える？', choices: [
            { id: 'a', text: 'AD:AC=AE:AB', kind: 'ok' },
            { id: 'b', text: 'AD:AB=AE:AC', kind: 'misorder', say: '平行のときの形です。相似の式の順で確かめよう。' },
            { id: 'c', text: 'AD:AE=AB:AC', kind: 'misorder', say: '点Dに対応する点は、BとCのどちらかな？' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
