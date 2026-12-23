// P13 円と交わる2つの弦（道筋が3つある）
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { pol, inter } = PN.geom.at;
  const O = [5, 5], R = 4.2;
  const A = pol(O, R, 142), B = pol(O, R, 242), C = pol(O, R, 6), D = pol(O, R, 50);
  const P = inter(A, C, B, D);
  const GOAL = { kind: 'ratio', pairs: [['AB', 'DC'], ['AP', 'DP']] };

  (PN.problemData = PN.problemData || []).push({
    id: 'P13', rev: 1,
    title: '円と交わる2つの弦',
    family: 'sim', star: 2, grade: 3, scope: 'circle',
    tags: { chapter: '円', type: 'arc', steps: 2, circle: true },

    statement: {
      text: '図のように、{g0}、{g1}。{goal}であることを証明しなさい。',
      given: ['円の周上に4点A、B、C、Dがこの順にあり', '弦ACと弦BDが点Pで交わっている'],
      goal: 'AB:DC=AP:DP',
      goalMasked: null
    },
    conclusion: GOAL,

    fig: {
      desc: '円の周上に、4点A、B、C、Dがこの順に並んでいる。弦ACと弦BDが点Pで交わり、AとB、CとDを結んでいる。',
      pts: { A, B, C, D, P, O },
      segs: ['AC', 'BD', 'AB', 'CD'],
      lines: ['APC', 'BPD'],
      circles: [{ c: 'O', through: 'A', on: ['B', 'C', 'D'] }], hidden: ['O'],
      given: []
    },

    strategy: {
      q: 'AB:DC=AP:DP を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'AB、APと、DC、DPを辺にもつ2つの三角形が相似であること', kind: 'ok' },
        { id: 'b', text: 'ABとDCの長さが等しいこと', kind: 'wrong', say: '長さではなく、比について示す問題です。' },
        { id: 'c', text: '点Pが円の中心であること', kind: 'wrong', say: 'それは、問題文からは言えません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['ABP', 'DCP'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['ABP', 'CDP'], kind: 'misorder', say: '点Aの角と等しい円周角は、どの点にあるかな？' },
      { id: 'c', tri: ['ABP', 'DPC'], kind: 'misorder', say: '2つの三角形に共通な頂点Pに注目しよう。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'ABP', R: 'DCP' }, turn: 'mirror',
      steps: [
        { id: 's1', fact: { kind: 'angle', l: '∠BAP', r: '∠CDP' }, reasons: [{ id: 'arc', text: '弧BCに対する円周角は等しいから' }], needs: [], arcs: ['⌒BC'] },
        { id: 's2', fact: { kind: 'angle', l: '∠APB', r: '∠DPC' }, reasons: [{ id: 'vertical', text: '対頂角は等しいから' }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠ABP', r: '∠DCP' }, reasons: [{ id: 'arc', text: '弧ADに対する円周角は等しいから' }], needs: [], arcs: ['⌒AD'] }
      ],
      routes: [
        { id: 'r1', cond: 'sAA', uses: ['s1', 's2'] },
        { id: 'r2', cond: 'sAA', uses: ['s1', 's3'] },
        { id: 'r3', cond: 'sAA', uses: ['s3', 's2'] }
      ],
      links: [{
        id: 'k1', fact: GOAL,
        reasons: [{ id: 'sim-ratio', text: '相似な図形では、対応する辺の比はすべて等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'ratio', pairs: [['AB', 'DC'], ['AP', 'CP']] }, kind: 'misorder', say: '点Aに対応する点を、相似の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'ratio', pairs: [['AB', 'DC'], ['BP', 'DP']] }, kind: 'misorder', say: 'DPに対応する辺は、△ABPのどの辺かな？' }
        ],
        reasonPool: ['sim-ratio', 'sim-angle', 'triangle-ratio'],
        reasonSay: {
          'sim-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺の比かな？' },
          'triangle-ratio': { kind: 'badReason', say: '平行な線があるとは、問題文に書いてありません。' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's1', rev: true },
        { id: 'e', fact: { kind: 'angle', l: '∠BAP', r: '∠DCP' }, kind: 'misorder', say: '同じ弧に対する円周角かな？ 弧を指でなぞろう。' },
        { id: 'f', fact: { kind: 'angle', l: '∠APD', r: '∠BPC' }, kind: 'unused', say: '正しいけれど、2つの三角形の角ではありません。' },
        { id: 'g', fact: { kind: 'angle', l: '∠ABP', r: '∠CDP' }, kind: 'misorder', say: '2つの角は、同じ弧に対する円周角かな？' },
        { id: 'h', fact: { kind: 'angle', l: '∠APB', r: '∠BPC' }, kind: 'wrong', say: 'となり合う角です。向かい合う角をさがそう。' }
      ],
      reasonPool: ['arc', 'vertical', 'alt', 'common-angle', 'hyp'],
      reasonSay: {
        s1: {
          'alt': { kind: 'badReason', say: '平行な線があるとは、問題文に書いてありません。' },
          'vertical': { kind: 'badReason', say: '1つの点で向かい合う角ではありません。' }
        },
        s2: {
          'arc': { kind: 'badReason', say: '点Pは円の周上にないので、円周角ではありません。' },
          'common-angle': { kind: 'badReason', say: '同じ角ではなく、向かい合う別の角です。' },
          'hyp': { kind: 'badReason', say: 'この角のことは、問題文に書いてありません。' }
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
        { id: 'b', text: '円があるから', kind: 'wrong', say: '円の図は、合同でも相似でも出てきます。' },
        { id: 'c', text: '向かい合う角が等しいから', kind: 'wrong', say: '対頂角は、合同でも相似でも使います。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['AB', 'DC', 'AP', 'DP'], dict: 'hyp' },
      'strategy': { ask: '辺の比が等しいことを言うとき、よく使う方法は？', glow: ['AB', 'DC', 'AP', 'DP'], dict: 'sim-ratio' },
      'tri': { ask: '結論の辺AB、APと、DC、DPは、どの三角形の辺かな？', glow: ['AB', 'DC', 'AP', 'DP'], dict: 'def-similar' },
      'step:s1': { ask: '弧BCに注目しよう。この弧に対する円周角は、どれとどれかな？', glow: ['⌒BC', '∠BAP', '∠CDP'], dict: ['arc', 'def-inscribed'] },
      'step:s2': { ask: '2つの弦が交わる点Pのまわりで、等しい角はどれかな？', glow: ['∠APB', '∠DPC'], dict: 'vertical' },
      'step:s3': { ask: '弧ADに注目しよう。この弧に対する円周角は、どれとどれかな？', glow: ['⌒AD', '∠ABP', '∠DCP'], dict: 'arc' },
      'cond': { ask: '等しいとわかったのは、辺かな？ 角かな？ 何組あるかな？', glow: ['∠BAP', '∠APB', '∠CDP', '∠DPC'], dict: '@cond' },
      'link:k1': { ask: '相似な三角形では、対応する辺の比について何がいえるかな？', glow: ['AB', 'DC', 'AP', 'DP'], dict: 'sim-ratio' }
    },

    watch: {
      notes: {
        strategy: 'AB、APは△ABP、DC、DPは△DCPの辺です。',
        decl: 'ABとDC、APとDPが対応するように、頂点を並べます。',
        s1: '∠BACと∠CDBは、どちらも弧BCに対する円周角です。',
        s2: '弦ACとBDが交わってできる、向かい合う角だからです。',
        cond: '等しい角が2組そろっています。',
        k1: '△ABP∽△DCPで、ABとDC、APとDPが対応する辺です。'
      },
      predict: [
        {
          before: 's1', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠BAP=∠CDP', kind: 'ok' },
            { id: 'b', text: '∠BAP=∠DCP', kind: 'misorder', say: '同じ弧に対する円周角かな？ 弧を指でなぞろう。' },
            { id: 'c', text: '∠ABP=∠CDP', kind: 'misorder', say: '2つの角は、同じ弧に対する円周角かな？' }
          ]
        },
        {
          before: 'cond', q: 'どの条件が使える？', choices: [
            { id: 'a', text: '2組の角がそれぞれ等しい', kind: 'ok' },
            { id: 'b', text: '2組の辺の比とその間の角がそれぞれ等しい', kind: 'wrong', say: '辺の比が等しいことは、もう示したかな？' },
            { id: 'c', text: '1組の辺とその両端の角がそれぞれ等しい', kind: 'wrong', say: 'それは合同条件です。等しい辺は示していません。' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
