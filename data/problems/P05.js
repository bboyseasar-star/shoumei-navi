// P05 二等辺三角形と2本の垂線（同じ三角形の組で、条件がちがう別解がある）
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { foot } = PN.geom.at;
  const A = [5, 6.8], B = [0.8, 1.5], C = [9.2, 1.5], P = [3.9, 1.5], Q = [6.1, 1.5];
  const D = foot(P, A, B), E = foot(Q, A, C);

  (PN.problemData = PN.problemData || []).push({
    id: 'P05', rev: 1,
    title: '二等辺三角形と2本の垂線',
    family: 'cong', star: 2, grade: 2, scope: 'shape',
    tags: { chapter: '三角形と四角形', type: 'right-isosceles', steps: 2, circle: false },

    statement: {
      text: '図で、{g0}である。{g1}。{g2}とする。{g3}。また、{g4}。{goal}であることを証明しなさい。',
      given: [
        '△ABCはAB=ACの二等辺三角形',
        '辺BC上に、B、P、Q、Cの順に2点P、Qをとる',
        'BP=CQ',
        '点Pから辺ABに垂線PDをひく',
        '点Qから辺ACに垂線QEをひく'
      ],
      goal: 'PD=QE',
      goalMasked: null
    },
    conclusion: { kind: 'side', l: 'PD', r: 'QE' },

    fig: {
      desc: '三角形ABCの辺BC上に、点PとQがBに近いほうから順にある。Pから辺ABに垂線PD、Qから辺ACに垂線QEを引いている。',
      pts: { A, B, C, P, Q, D, E },
      segs: ['AB', 'AC', 'BC', 'PD', 'QE'],
      lines: ['BPQC', 'ADB', 'AEC'],
      circles: [], hidden: [],
      given: [
        { t: 'side', l: 'AB', r: 'AC' },
        { t: 'side', l: 'BP', r: 'CQ' },
        { t: 'right', at: '∠BDP' },
        { t: 'right', at: '∠CEQ' }
      ]
    },

    strategy: {
      q: 'PD=QE を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'PDとQEを辺にもつ2つの三角形が合同であること', kind: 'ok' },
        { id: 'b', text: 'PDとQEが、どちらも垂線であること', kind: 'unused', say: '正しいけれど、垂線でも長さが等しいとはかぎりません。' },
        { id: 'c', text: 'BPとPQの長さが等しいこと', kind: 'wrong', say: 'それは、問題文からは言えません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['BPD', 'CQE'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['BPD', 'CEQ'], kind: 'misorder', say: '直角の頂点どうしが対応しているかな？' },
      { id: 'c', tri: ['BPD', 'QCE'], kind: 'misorder', say: '点Bに対応する点を、BP=CQから考えよう。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'BPD', R: 'CQE' }, turn: 'mirror',
      steps: [
        { id: 's1', fact: { kind: 'angle', l: '∠BDP', r: '∠CEQ', value: 90 }, reasons: [{ id: 'hyp', text: '仮定より', see: '問題文を、もう一度読もう。「垂線」は、どんな角で交わる線かな？' }], needs: [], from: [3, 4] },
        { id: 's2', fact: { kind: 'side', l: 'BP', r: 'CQ' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠PBD', r: '∠QCE' }, reasons: [{ id: 'base-angles', text: 'AB=ACより、二等辺三角形の2つの底角は等しいから' }], needs: [] },
        {
          id: 's4', fact: { kind: 'angle', l: '∠BPD', r: '∠CQE' }, reasons: [{ id: 'triangle-sum', text: '三角形の内角の和は180°で、残りの角も等しいから' }], needs: ['s1', 's3'],
          line: '{no:s1}、{no:s3}と、三角形の内角の和が180°であることから、{eq}'
        }
      ],
      routes: [
        { id: 'r1', cond: 'RHA', uses: ['s1', 's2', 's3'] },
        { id: 'r2', cond: 'ASA', uses: ['s3', 's4', 's2'] }
      ],
      links: [{
        id: 'k1', fact: { kind: 'side', l: 'PD', r: 'QE' },
        reasons: [{ id: 'cong-side', text: '合同な図形では、対応する辺はそれぞれ等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'side', l: 'PD', r: 'CE' }, kind: 'misorder', say: 'PDに対応する辺を、合同の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'side', l: 'BD', r: 'CE' }, kind: 'unused', say: '正しいけれど、示したい辺ではありません。' }
        ],
        reasonPool: ['cong-side', 'cong-angle', 'def-isosceles'],
        reasonSay: {
          'cong-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺かな？' },
          'def-isosceles': { kind: 'badReason', say: 'PDとQEは、二等辺三角形の等しい辺ではありません。' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's4' },
        { id: 'e', step: 's1', rev: true },
        { id: 'f', fact: { kind: 'angle', l: '∠BDP', r: '∠CQE' }, kind: 'misorder', say: '垂線をひいてできる直角の頂点は、どこかな？' },
        { id: 'g', fact: { kind: 'side', l: 'BQ', r: 'CP' }, kind: 'unused', say: '正しいけれど、2つの三角形の辺ではありません。' },
        { id: 'h', fact: { kind: 'angle', l: '∠PBD', r: '∠CQE' }, kind: 'misorder', say: '点Bに対応する点を、三角形の名前で確かめよう。' },
        { id: 'i', fact: { kind: 'angle', l: '∠ADP', r: '∠AEQ', value: 90 }, kind: 'unused', say: '正しいけれど、2つの三角形の角ではありません。' },
        { id: 'j', fact: { kind: 'side', l: 'BP', r: 'CE' }, kind: 'misorder', say: '直角の向かい側の辺どうしを比べよう。' }
      ],
      reasonPool: ['hyp', 'base-angles', 'triangle-sum', 'vertical', 'cong-side', 'common-side'],
      reasonSay: {
        s1: {
          'vertical': { kind: 'badReason', say: '1つの点で向かい合う角ではありません。' },
          'base-angles': { kind: 'badReason', say: '底角は、二等辺三角形の底辺の両端の角です。' }
        },
        s2: {
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' },
          'common-side': { kind: 'badReason', say: 'BPとCQは別々の辺です。' }
        },
        s3: {
          'hyp': { kind: 'badReason', say: '仮定にあるのは辺のAB=ACです。角は書いてありません。' }
        }
      },
      condChoices: [
        { id: 'a', cond: 'RHA' },
        { id: 'b', cond: 'ASA' },
        { id: 'c', cond: 'RHS', kind: 'wrong', say: '斜辺のほかに、等しい辺を示したかな？' }
      ]
    }],

    mixGate: {
      choices: [
        { id: 'a', text: 'BPとCQの長さが等しく、PDとQEの長さも等しいと示したいから', kind: 'ok' },
        { id: 'b', text: '直角が2つあるから', kind: 'wrong', say: '直角三角形は、合同でも相似でも出てきます。' },
        { id: 'c', text: '底角が等しいから', kind: 'wrong', say: '角が等しいだけでは、大きさまではわかりません。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['PD', 'QE'], dict: 'hyp' },
      'strategy': { ask: '辺の長さが等しいことを言うとき、よく使う方法は？', glow: ['PD', 'QE'], dict: 'cong-side' },
      'tri': { ask: '結論のPDとQEは、それぞれどの三角形の辺かな？', glow: ['PD', 'QE'], dict: 'def-right-triangle' },
      'step:s1': { ask: '「垂線をひく」という仮定から、どの角の大きさがわかるかな？', glow: ['∠BDP', '∠CEQ'], dict: ['hyp', 'def-right-triangle'] },
      'step:s2': { ask: '直角の向かい側にある辺（斜辺）はどれかな？', glow: ['BP', 'CQ'], dict: ['hyp', 'def-right-triangle'] },
      'step:s3': { ask: '△ABCがAB=ACの二等辺三角形なら、どの角とどの角が等しいかな？', glow: ['∠PBD', '∠QCE', 'AB', 'AC'], dict: ['base-angles', 'def-isosceles'] },
      'step:s4': { ask: '2組の角が等しい三角形では、残りの角はどうなるかな？', glow: ['∠BPD', '∠CQE'], dict: 'triangle-sum' },
      'cond': { ask: '直角のほかに等しいとわかったのは、どの辺とどの角かな？', glow: ['BP', '∠PBD', 'CQ', '∠QCE', '∠BDP', '∠CEQ'], dict: '@cond' },
      'link:k1': { ask: '合同な三角形では、対応する辺について何がいえるかな？', glow: ['PD', 'QE'], dict: 'cong-side' }
    },

    watch: {
      notes: {
        strategy: 'PDは△BPD、QEは△CQEの辺です。この2つに着目します。',
        decl: '直角の頂点DとE、BP=CQからBとC、PとQが対応します。',
        s1: 'PD⊥AB、QE⊥ACという仮定から、どちらも90°です。',
        s2: '問題文にあります。どちらも直角三角形の斜辺です。',
        s3: '∠PBDは∠ABC、∠QCEは∠ACBと同じ角で、2つの底角です。',
        cond: '直角三角形で、斜辺と1つの鋭角が等しくなっています。',
        k1: '△BPD≡△CQEで、PDに対応する辺はQEです。'
      },
      predict: [
        {
          before: 's3', q: '∠PBD=∠QCE と言える理由は？', choices: [
            { id: 'a', text: '二等辺三角形の底角は等しい', kind: 'ok' },
            { id: 'b', text: '仮定', kind: 'badReason', say: '仮定にあるのは辺のAB=ACです。角は書いてありません。' },
            { id: 'c', text: '共通な角', kind: 'badReason', say: '∠PBDと∠QCEは、別々の角です。' }
          ]
        },
        {
          before: 'cond', q: 'どの条件が使える？', choices: [
            { id: 'a', text: '直角三角形の斜辺と1つの鋭角がそれぞれ等しい', kind: 'ok' },
            { id: 'b', text: '直角三角形の斜辺と他の1辺がそれぞれ等しい', kind: 'wrong', say: '斜辺のほかに、等しい辺を示したかな？' },
            { id: 'c', text: '1組の辺とその両端の角がそれぞれ等しい', kind: 'notIncluded', say: '等しい角は、辺BPの両端にあるかな？ 図で見よう。' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
