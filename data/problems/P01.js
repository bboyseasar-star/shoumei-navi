// P01 3点が一直線に並ぶ図
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  (PN.problemData = PN.problemData || []).push({
    id: 'P01', rev: 1,
    title: '3点が一直線に並ぶ図',
    family: 'cong', star: 1, grade: 2, scope: 'cong',
    tags: { chapter: '平行と合同', type: 'basic', steps: 2, circle: false },

    statement: {
      text: '図で、{g0}、{g1}、{g2}、{g3}である。{goal}であることを証明しなさい。',
      given: ['3点B、C、Dはこの順に一直線上にあり', 'AB=EC', 'BC=CD', '∠ABC=∠ECD'],
      goal: 'AC=ED',
      goalMasked: null
    },
    conclusion: { kind: 'side', l: 'AC', r: 'ED' },

    fig: {
      desc: '3点B、C、Dが一直線上に並び、その上側に点AとEがある。AとB、AとC、EとC、EとDを結んでいる。',
      pts: { A: [4.2, 6.8], B: [1, 2], C: [5, 2], D: [9, 2], E: [8.2, 6.8] },
      segs: ['AB', 'AC', 'EC', 'ED', 'BD'],
      lines: ['BCD'],
      circles: [], hidden: [],
      given: [
        { t: 'side', l: 'AB', r: 'EC' },
        { t: 'side', l: 'BC', r: 'CD' },
        { t: 'angle', l: '∠ABC', r: '∠ECD' }
      ]
    },

    strategy: {
      q: 'AC=ED を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'ACとEDを辺にもつ2つの三角形が合同であること', kind: 'ok' },
        { id: 'b', text: 'ACとEDが平行であること', kind: 'unused', say: '正しいけれど、平行なだけでは長さのことは言えません。' },
        { id: 'c', text: 'ABとACの長さが等しいこと', kind: 'wrong', say: 'それは、問題文からは言えません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['ABC', 'ECD'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['ABC', 'EDC'], kind: 'misorder', say: '点Bに重なる点はどれかな？ 等しい角の頂点に注目しよう。' },
      { id: 'c', tri: ['ABC', 'CDE'], kind: 'misorder', say: '等しい角の頂点どうしが、同じ順番に来ているかな？' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'ABC', R: 'ECD' }, turn: 'rotate',
      steps: [
        { id: 's1', fact: { kind: 'side', l: 'AB', r: 'EC' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's2', fact: { kind: 'side', l: 'BC', r: 'CD' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠ABC', r: '∠ECD' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'SAS', uses: ['s1', 's2', 's3'] }],
      links: [{
        id: 'k1', fact: { kind: 'side', l: 'AC', r: 'ED' },
        reasons: [{ id: 'cong-side', text: '合同な図形では、対応する辺はそれぞれ等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'side', l: 'AC', r: 'EC' }, kind: 'misorder', say: '対応する辺を、合同の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'side', l: 'AB', r: 'EC' }, kind: 'unused', say: '正しいけれど、それは仮定です。結論を見直そう。' }
        ],
        reasonPool: ['cong-side', 'cong-angle', 'hyp'],
        reasonSay: {
          'cong-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺かな？' },
          'hyp': { kind: 'badReason', say: 'ACとEDのことは、仮定には書いてありません。' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's1', rev: true },
        { id: 'e', fact: { kind: 'side', l: 'AB', r: 'ED' }, kind: 'misorder', say: 'ABと重なる辺はどれかな？ 三角形の名前の順を見よう。' },
        { id: 'f', fact: { kind: 'side', l: 'BC', r: 'EC' }, kind: 'misorder', say: 'BCと重なるのは、△ECDのどの辺かな？' },
        { id: 'g', fact: { kind: 'angle', l: '∠ABC', r: '∠EDC' }, kind: 'misorder', say: '点Bに対応する点を、三角形の名前で確かめよう。' },
        { id: 'h', fact: { kind: 'side', l: 'AC', r: 'ED' }, kind: 'circular', say: 'それは結論です。証明が終わるまで使えません。' },
        { id: 'i', fact: { kind: 'side', l: 'BC', r: 'ED' }, kind: 'misorder', say: '三角形の名前の2番目と3番目の点を見比べよう。' },
        { id: 'j', fact: { kind: 'angle', l: '∠BAC', r: '∠CED' }, kind: 'circular', say: '等しくなりそうですが、まだ理由がありません。' }
      ],
      reasonPool: ['hyp', 'cong-side', 'common-side', 'corr', 'vertical'],
      reasonSay: {
        s1: {
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' },
          'common-side': { kind: 'badReason', say: 'ABとECは別々の辺です。共通とはいえません。' }
        },
        s2: {
          'common-side': { kind: 'badReason', say: '点Cは同じでも、BCとCDは別の辺です。' },
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' }
        },
        s3: {
          'corr': { kind: 'badReason', say: 'ABとECが平行とは、問題文に書いてありません。' },
          'vertical': { kind: 'badReason', say: '対頂角は、2直線が交わってできる向かい合う角です。' }
        }
      },
      condChoices: [
        { id: 'a', cond: 'SAS' },
        { id: 'b', cond: 'SSS', kind: 'wrong', say: '等しいと示した辺は、何組あったかな？' },
        { id: 'c', cond: 'ASA', kind: 'notIncluded', say: '等しいと示した角は、何組あったかな？ 場所も図で見よう。' }
      ]
    }],

    mixGate: {
      choices: [
        { id: 'a', text: '2組の辺の長さが等しく、ACとEDの長さも等しいと示したいから', kind: 'ok' },
        { id: 'b', text: '三角形が2つあるから', kind: 'wrong', say: '三角形が2つあるだけでは、どちらかは決まりません。' },
        { id: 'c', text: '∠ABCと∠ECDが等しいから', kind: 'wrong', say: '角が1組等しいだけでは、大きさまではわかりません。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['AC', 'ED'], dict: 'hyp' },
      'strategy': { ask: '辺の長さが等しいことを言うとき、よく使う方法は？', glow: ['AC', 'ED'], dict: 'cong-side' },
      'tri': { ask: '結論のACとEDは、それぞれどの三角形の辺かな？', glow: ['AC', 'ED'], dict: 'def-congruent' },
      'step:s1': { ask: '問題文に、辺の長さについて何が書いてあるかな？', glow: ['AB', 'EC'], dict: 'hyp' },
      'step:s2': { ask: '点Cの左右にある辺について、仮定から何がいえるかな？', glow: ['BC', 'CD'], dict: 'hyp' },
      'step:s3': { ask: '等しいとわかっている2組の辺にはさまれた角はどれかな？', glow: ['∠ABC', '∠ECD'], dict: ['hyp', 'cong-sas'] },
      'cond': { ask: '等しいとわかったのは、辺が何組、角が何組かな？ 角の場所は？', glow: ['AB', 'BC', '∠ABC', 'EC', 'CD', '∠ECD'], dict: '@cond' },
      'link:k1': { ask: '合同な三角形では、対応する辺について何がいえるかな？', glow: ['AC', 'ED'], dict: 'cong-side' }
    },

    watch: {
      notes: {
        strategy: 'ACは△ABC、EDは△ECDの辺だから、この2つに着目します。',
        decl: '等しい角の頂点、△ABCのBと△ECDのCを対応させます。',
        s1: '問題文に書いてあります。',
        s2: '問題文に書いてあります。',
        s3: 'AB・BCの間の角と、EC・CDの間の角になっています。',
        cond: '辺が2組、その間の角が1組そろっています。',
        k1: '△ABC≡△ECDで、ACに対応する辺はEDです。'
      },
      predict: [
        {
          before: 's3', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠ABC=∠ECD', kind: 'ok' },
            { id: 'b', text: '∠ABC=∠EDC', kind: 'misorder', say: '点Bに対応する点を、三角形の名前で確かめよう。' },
            { id: 'c', text: '∠BAC=∠CED', kind: 'circular', say: '等しくなりそうですが、まだ理由がありません。' }
          ]
        },
        {
          before: 'cond', q: 'どの条件が使える？', choices: [
            { id: 'a', text: '2組の辺とその間の角がそれぞれ等しい', kind: 'ok' },
            { id: 'b', text: '3組の辺がそれぞれ等しい', kind: 'wrong', say: '等しいと示した辺は、何組あったかな？' },
            { id: 'c', text: '1組の辺とその両端の角がそれぞれ等しい', kind: 'notIncluded', say: '等しいと示した角は、何組あったかな？ 場所も図で見よう。' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
