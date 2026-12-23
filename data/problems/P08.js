// P08 平行な2本の線分と交わる線分
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { inter } = PN.geom.at;
  const A = [2.6, 7], B = [6.8, 7.7], C = [0.8, 2.6], D = [7.52, 3.72];
  const O = inter(A, D, B, C);
  const ALT = 'AB // CDより、平行線の錯角は等しいから';

  (PN.problemData = PN.problemData || []).push({
    id: 'P08', rev: 1,
    title: '平行な2本の線分と交わる線分',
    family: 'sim', star: 2, grade: 3, scope: 'sim',
    tags: { chapter: '相似', type: 'parallel-butterfly', steps: 2, circle: false },

    statement: {
      text: '図で、{g0}である。{g1}。{goal}であることを証明しなさい。',
      given: ['AB // CD', '線分ADと線分BCの交点をOとする'],
      goal: 'AO:DO=BO:CO',
      goalMasked: null
    },
    conclusion: { kind: 'ratio', pairs: [['AO', 'DO'], ['BO', 'CO']] },

    fig: {
      desc: '線分ABの下側に線分CDがある。線分ADと線分BCが点Oで交わっている。',
      pts: { A, B, C, D, O },
      segs: ['AB', 'CD', 'AD', 'BC'],
      lines: ['AOD', 'BOC'],
      circles: [], hidden: [],
      given: [{ t: 'par', l: 'AB', r: 'CD' }]
    },

    strategy: {
      q: 'AO:DO=BO:CO を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'AO、BOと、DO、COを辺にもつ2つの三角形が相似であること', kind: 'ok' },
        { id: 'b', text: 'AOとDOの長さが等しいこと', kind: 'wrong', say: '長さではなく、比について示す問題です。' },
        { id: 'c', text: 'ABとCDの長さが等しいこと', kind: 'wrong', say: '長さが等しいとは、問題文に書いてありません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['ABO', 'DCO'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['ABO', 'CDO'], kind: 'misorder', say: '点Aと同じ直線上にある点は、CとDのどちらかな？' },
      { id: 'c', tri: ['ACO', 'BDO'], kind: 'wrong', say: '図に線分ACやBDは引いてあるかな？' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'ABO', R: 'DCO' }, turn: 'rotate',
      steps: [
        { id: 's1', fact: { kind: 'angle', l: '∠OAB', r: '∠ODC' }, reasons: [{ id: 'alt', text: ALT }], needs: [] },
        { id: 's2', fact: { kind: 'angle', l: '∠AOB', r: '∠DOC' }, reasons: [{ id: 'vertical', text: '対頂角は等しいから' }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠OBA', r: '∠OCD' }, reasons: [{ id: 'alt', text: ALT }], needs: [] }
      ],
      routes: [
        { id: 'r1', cond: 'sAA', uses: ['s1', 's2'] },
        { id: 'r2', cond: 'sAA', uses: ['s1', 's3'] },
        { id: 'r3', cond: 'sAA', uses: ['s3', 's2'] }
      ],
      links: [{
        id: 'k1', fact: { kind: 'ratio', pairs: [['AO', 'DO'], ['BO', 'CO']] },
        reasons: [{ id: 'sim-ratio', text: '相似な図形では、対応する辺の比はすべて等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'ratio', pairs: [['AO', 'CO'], ['BO', 'DO']] }, kind: 'misorder', say: 'AOに対応する辺を、相似の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'ratio', pairs: [['AO', 'BO'], ['CO', 'DO']] }, kind: 'misorder', say: '点Aに対応する点は、CとDのどちらかな？' }
        ],
        reasonPool: ['sim-ratio', 'sim-angle', 'triangle-ratio'],
        reasonSay: {
          'sim-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺の比かな？' },
          'triangle-ratio': { kind: 'badReason', say: '相似を使って示す問題です。直前の式から考えよう。' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's1', rev: true },
        { id: 'e', fact: { kind: 'angle', l: '∠OAB', r: '∠OCD' }, kind: 'misorder', say: '直線ADの両端にある角どうしを比べよう。' },
        { id: 'f', fact: { kind: 'angle', l: '∠AOC', r: '∠BOD' }, kind: 'unused', say: '正しいけれど、2つの三角形の角ではありません。' },
        { id: 'g', fact: { kind: 'angle', l: '∠OAB', r: '∠OBA' }, kind: 'wrong', say: '同じ三角形の中の2つの角です。等しいとはいえません。' },
        { id: 'h', fact: { kind: 'angle', l: '∠AOB', r: '∠AOC' }, kind: 'wrong', say: 'となり合う角です。向かい合う角をさがそう。' }
      ],
      reasonPool: ['alt', 'vertical', 'hyp', 'corr', 'common-angle'],
      reasonSay: {
        s1: {
          'corr': { kind: 'badReason', say: '2つの角は、直線ADの同じ側にあるかな？' },
          'vertical': { kind: 'badReason', say: '1つの点で向かい合う角ではありません。' },
          'hyp': { kind: 'badReason', say: '問題文にあるのは「平行」です。角のことではありません。' }
        },
        s2: {
          'common-angle': { kind: 'badReason', say: '同じ角ではなく、向かい合う別の角です。' },
          'alt': { kind: 'badReason', say: '平行線ではなく、点Oで交わる2直線に注目しよう。' },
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
        { id: 'b', text: '平行な線分があるから', kind: 'wrong', say: '平行線は、合同でも相似でも使います。' },
        { id: 'c', text: '向かい合う角が等しいから', kind: 'wrong', say: '対頂角は、合同でも相似でも使います。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['AO', 'DO', 'BO', 'CO'], dict: 'hyp' },
      'strategy': { ask: '辺の比が等しいことを言うとき、よく使う方法は？', glow: ['AO', 'DO', 'BO', 'CO'], dict: 'sim-ratio' },
      'tri': { ask: '結論の4つの線分AO、DO、BO、COを辺にもつ三角形は？', glow: ['AO', 'DO', 'BO', 'CO'], dict: 'def-similar' },
      'step:s1': { ask: '平行なABとCDに、直線ADが交わっています。等しい角はどれかな？', glow: ['∠OAB', '∠ODC', 'AB', 'CD', 'AD'], dict: 'alt' },
      'step:s2': { ask: '2つの線分が交わる点Oのまわりで、等しい角はどれかな？', glow: ['∠AOB', '∠DOC'], dict: 'vertical' },
      'step:s3': { ask: '平行線に交わる直線は、もう1本あります。等しい角は？', glow: ['∠OBA', '∠OCD'], dict: 'alt' },
      'cond': { ask: '等しいとわかったのは、辺かな？ 角かな？ 何組あるかな？', glow: ['∠OAB', '∠AOB', '∠ODC', '∠DOC'], dict: '@cond' },
      'link:k1': { ask: '相似な三角形では、対応する辺の比について何がいえるかな？', glow: ['AO', 'DO', 'BO', 'CO'], dict: 'sim-ratio' }
    },

    watch: {
      notes: {
        strategy: 'AO、BOは△ABO、DO、COは△DCOの辺です。',
        decl: 'AOとDO、BOとCOが対応するから、AとD、BとCを対応させます。',
        s1: 'AB // CDで、直線ADが交わってできる錯角だからです。',
        s2: '線分ADとBCが交わってできる、向かい合う角だからです。',
        cond: '等しい角が2組そろっています。',
        k1: '△ABO∽△DCOで、AOとDO、BOとCOが対応する辺です。'
      },
      predict: [
        {
          before: 's1', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠OAB=∠ODC', kind: 'ok' },
            { id: 'b', text: '∠OAB=∠OCD', kind: 'misorder', say: '直線ADの両端にある角どうしを比べよう。' },
            { id: 'c', text: '∠OAB=∠OBA', kind: 'wrong', say: '同じ三角形の中の2つの角です。等しいとはいえません。' }
          ]
        },
        {
          before: 'k1', q: '相似から、何が言える？', choices: [
            { id: 'a', text: 'AO:DO=BO:CO', kind: 'ok' },
            { id: 'b', text: 'AO:CO=BO:DO', kind: 'misorder', say: 'AOに対応する辺を、相似の式の順で確かめよう。' },
            { id: 'c', text: 'AO:BO=CO:DO', kind: 'misorder', say: '点Aに対応する点は、CとDのどちらかな？' }
          ]
        }
      ]
    },
    banned: ['triangle-ratio']
  });
})(typeof window !== 'undefined' ? window : globalThis);
