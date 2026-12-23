// P02 2つの線分が交わる図
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { pol } = PN.geom.at;
  const E = [5, 5];
  const A = pol(E, 4.6, 150), B = pol(E, 2.6, 330), C = pol(E, 4.6, 70), D = pol(E, 2.6, 250);

  (PN.problemData = PN.problemData || []).push({
    id: 'P02', rev: 1,
    title: '2つの線分が交わる図',
    family: 'cong', star: 2, grade: 2, scope: 'cong',
    tags: { chapter: '平行と合同', type: 'vertical', steps: 2, circle: false },

    statement: {
      text: '図のように、{g0}、{g1}、{g2}である。{goal}であることを証明しなさい。',
      given: ['線分ABと線分CDが点Eで交わっていて', 'AE=CE', 'DE=BE'],
      goal: 'AD=CB',
      goalMasked: null
    },
    conclusion: { kind: 'side', l: 'AD', r: 'CB' },

    fig: {
      desc: '線分ABと線分CDが点Eで交わっている。AとD、CとBを結んでいる。',
      pts: { A, B, C, D, E },
      segs: ['AB', 'CD', 'AD', 'CB'],
      lines: ['AEB', 'CED'],
      circles: [], hidden: [],
      given: [
        { t: 'side', l: 'AE', r: 'CE' },
        { t: 'side', l: 'DE', r: 'BE' }
      ]
    },

    strategy: {
      q: 'AD=CB を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'ADとCBを辺にもつ2つの三角形が合同であること', kind: 'ok' },
        { id: 'b', text: 'ABとCDの長さが等しいこと', kind: 'unused', say: '正しいけれど、それだけではADとCBのことは言えません。' },
        { id: 'c', text: 'ADとCBが平行であること', kind: 'wrong', say: 'それは、問題文からは言えません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['AED', 'CEB'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['AED', 'BEC'], kind: 'misorder', say: 'AEと等しい辺はどれかな？ 点Aに対応する点を考えよう。' },
      { id: 'c', tri: ['AEC', 'DEB'], kind: 'wrong', say: '結論のADとCBをふくむ三角形をさがそう。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'AED', R: 'CEB' }, turn: 'mirror',
      steps: [
        { id: 's1', fact: { kind: 'side', l: 'AE', r: 'CE' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's2', fact: { kind: 'side', l: 'DE', r: 'BE' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠AED', r: '∠CEB' }, reasons: [{ id: 'vertical', text: '対頂角は等しいから' }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'SAS', uses: ['s1', 's2', 's3'] }],
      links: [{
        id: 'k1', fact: { kind: 'side', l: 'AD', r: 'CB' },
        reasons: [{ id: 'cong-side', text: '合同な図形では、対応する辺はそれぞれ等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'side', l: 'AD', r: 'CE' }, kind: 'misorder', say: '点Dに対応する点を、合同の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'side', l: 'AE', r: 'CE' }, kind: 'unused', say: '正しいけれど、それは仮定です。結論を見直そう。' }
        ],
        reasonPool: ['cong-side', 'cong-angle', 'hyp'],
        reasonSay: {
          'cong-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺かな？' },
          'hyp': { kind: 'badReason', say: 'ADとCBのことは、仮定には書いてありません。' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's1', rev: true },
        { id: 'e', fact: { kind: 'side', l: 'AE', r: 'BE' }, kind: 'misorder', say: '点Aに対応する点は、BとCのどちらかな？' },
        { id: 'f', fact: { kind: 'side', l: 'DE', r: 'CE' }, kind: 'misorder', say: '点Dに対応する点は、どれかな？ 三角形の名前で確かめよう。' },
        { id: 'g', fact: { kind: 'angle', l: '∠AEC', r: '∠DEB' }, kind: 'unused', say: '正しいけれど、2つの三角形の角ではありません。' },
        { id: 'h', fact: { kind: 'side', l: 'AD', r: 'CB' }, kind: 'circular', say: 'それは結論です。証明が終わるまで使えません。' },
        { id: 'i', fact: { kind: 'side', l: 'DE', r: 'CB' }, kind: 'misorder', say: 'DEは、点Eを通る辺です。対応する辺も見よう。' },
        { id: 'j', fact: { kind: 'angle', l: '∠EAD', r: '∠ECB' }, kind: 'circular', say: '等しくなりそうですが、まだ理由がありません。' }
      ],
      reasonPool: ['hyp', 'vertical', 'common-side', 'cong-side', 'alt', 'common-angle'],
      reasonSay: {
        s1: {
          'common-side': { kind: 'badReason', say: 'AEとCEは別々の辺です。' },
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' }
        },
        s2: {
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' },
          'common-side': { kind: 'badReason', say: '点Eは同じでも、DEとBEは別の辺です。' }
        },
        s3: {
          'hyp': { kind: 'badReason', say: 'この角のことは、問題文に書いてありません。' },
          'alt': { kind: 'badReason', say: '平行な線があるとは、問題文に書いてありません。' },
          'common-angle': { kind: 'badReason', say: '同じ角ではなく、向かい合う別の角です。' }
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
        { id: 'a', text: '2組の辺の長さが等しく、ADとCBの長さも等しいと示したいから', kind: 'ok' },
        { id: 'b', text: '2つの線分が交わっているから', kind: 'wrong', say: '交わる図は、合同でも相似でも出てきます。' },
        { id: 'c', text: '向かい合う角が等しいから', kind: 'wrong', say: '角が1組等しいだけでは、大きさまではわかりません。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['AD', 'CB'], dict: 'hyp' },
      'strategy': { ask: '辺の長さが等しいことを言うとき、よく使う方法は？', glow: ['AD', 'CB'], dict: 'cong-side' },
      'tri': { ask: '結論のADとCBは、それぞれどの三角形の辺かな？', glow: ['AD', 'CB'], dict: 'def-congruent' },
      'step:s1': { ask: '仮定にある等しい辺のうち、点Aをふくむものはどれかな？', glow: ['AE', 'CE'], dict: 'hyp' },
      'step:s2': { ask: '仮定にある等しい辺は、もう1組あります。どれかな？', glow: ['DE', 'BE'], dict: 'hyp' },
      'step:s3': { ask: '2つの線分が交わる点Eのまわりで、等しい角はどれかな？', glow: ['∠AED', '∠CEB'], dict: 'vertical' },
      'cond': { ask: '等しい角は、等しい2組の辺とどんな位置にあるかな？', glow: ['AE', 'DE', '∠AED', 'CE', 'BE', '∠CEB'], dict: '@cond' },
      'link:k1': { ask: '合同な三角形では、対応する辺について何がいえるかな？', glow: ['AD', 'CB'], dict: 'cong-side' }
    },

    watch: {
      notes: {
        strategy: 'ADは△AED、CBは△CEBの辺です。この2つに着目します。',
        decl: 'AE=CEだから、点Aと点Cを対応させます。',
        s1: '問題文に書いてあります。',
        s2: '問題文に書いてあります。',
        s3: '線分ABとCDが交わってできる、向かい合う角だからです。',
        cond: '辺が2組、その間の角が1組そろっています。',
        k1: '△AED≡△CEBで、ADに対応する辺はCBです。'
      },
      predict: [
        {
          before: 's3', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠AED=∠CEB', kind: 'ok' },
            { id: 'b', text: '∠AEC=∠DEB', kind: 'unused', say: '正しいけれど、2つの三角形の角ではありません。' },
            { id: 'c', text: '∠EAD=∠ECB', kind: 'circular', say: '等しくなりそうですが、まだ理由がありません。' }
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
