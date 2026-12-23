// P04 線分上の2点と平行な線分
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { lerp } = PN.geom.at;
  const A = [1, 4.5], C = [9, 5.5], D = [4.4, 7.7], B = [5.6, 2.3];
  const E = lerp(A, C, 0.28), F = lerp(A, C, 0.72);

  (PN.problemData = PN.problemData || []).push({
    id: 'P04', rev: 1,
    title: '線分上の2点と平行な線分',
    family: 'cong', star: 2, grade: 2, scope: 'cong',
    tags: { chapter: '平行と合同', type: 'parallel-alt', steps: 2, circle: false },

    statement: {
      text: '図で、{g0}、{g1}である。また、{g2}、{g3}で、{g4}。{goal}であることを証明しなさい。',
      given: ['線分AC上に2点E、FがA、E、F、Cの順に並んでいて', 'AE=CF', 'AD // CB', 'AD=CB', '点DとBは直線ACについて反対側にある'],
      goal: 'DE=BF',
      goalMasked: null
    },
    conclusion: { kind: 'side', l: 'DE', r: 'BF' },

    fig: {
      desc: '線分AC上に、点EとFがAに近いほうから順にある。上側の点DをAとEに、下側の点BをCとFに結んでいる。',
      pts: { A, B, C, D, E, F },
      segs: ['AC', 'AD', 'DE', 'CB', 'BF'],
      lines: ['AEFC'],
      circles: [], hidden: [],
      given: [
        { t: 'side', l: 'AE', r: 'CF' },
        { t: 'side', l: 'AD', r: 'CB' },
        { t: 'par', l: 'AD', r: 'BC' }
      ]
    },

    strategy: {
      q: 'DE=BF を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'DEとBFを辺にもつ2つの三角形が合同であること', kind: 'ok' },
        { id: 'b', text: 'DEとBFが平行であること', kind: 'unused', say: '正しいけれど、平行なだけでは長さのことは言えません。' },
        { id: 'c', text: 'AEとEFの長さが等しいこと', kind: 'wrong', say: 'それは、問題文からは言えません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['AED', 'CFB'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['AED', 'CBF'], kind: 'misorder', say: 'AEと等しい辺はどれかな？ 点Eに対応する点を考えよう。' },
      { id: 'c', tri: ['AED', 'FCB'], kind: 'misorder', say: '点Aに対応する点を、仮定の等しい辺から考えよう。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'AED', R: 'CFB' }, turn: 'rotate',
      steps: [
        { id: 's1', fact: { kind: 'side', l: 'AE', r: 'CF' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's2', fact: { kind: 'side', l: 'AD', r: 'CB' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠EAD', r: '∠FCB' }, reasons: [{ id: 'alt', text: 'AD // CBより、平行線の錯角は等しいから' }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'SAS', uses: ['s1', 's2', 's3'] }],
      links: [{
        id: 'k1', fact: { kind: 'side', l: 'DE', r: 'BF' },
        reasons: [{ id: 'cong-side', text: '合同な図形では、対応する辺はそれぞれ等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'side', l: 'DE', r: 'FC' }, kind: 'misorder', say: 'DEに対応する辺を、合同の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'side', l: 'AD', r: 'CB' }, kind: 'unused', say: '正しいけれど、それは仮定です。結論を見直そう。' }
        ],
        reasonPool: ['cong-side', 'cong-angle', 'alt'],
        reasonSay: {
          'cong-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺かな？' },
          'alt': { kind: 'badReason', say: '平行線の錯角は、角が等しいことを言う理由です。' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's1', rev: true },
        { id: 'e', fact: { kind: 'side', l: 'AF', r: 'CE' }, kind: 'unused', say: '正しいけれど、2つの三角形の辺ではありません。' },
        { id: 'f', fact: { kind: 'side', l: 'AD', r: 'BF' }, kind: 'misorder', say: 'ADに対応する辺を、三角形の名前の順で確かめよう。' },
        { id: 'g', fact: { kind: 'angle', l: '∠AED', r: '∠CFB' }, kind: 'circular', say: '等しくなりそうですが、まだ理由がありません。' },
        { id: 'h', fact: { kind: 'side', l: 'DE', r: 'BF' }, kind: 'circular', say: 'それは結論です。証明が終わるまで使えません。' },
        { id: 'i', fact: { kind: 'side', l: 'AD', r: 'CF' }, kind: 'misorder', say: 'CFは、どの辺と等しかったかな？' },
        { id: 'j', fact: { kind: 'angle', l: '∠EAD', r: '∠CBF' }, kind: 'misorder', say: '点Aに対応する点を、三角形の名前で確かめよう。' }
      ],
      reasonPool: ['hyp', 'alt', 'cong-side', 'common-side', 'corr', 'vertical'],
      reasonSay: {
        s1: {
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' },
          'common-side': { kind: 'badReason', say: 'AEとCFは別々の辺です。' }
        },
        s2: {
          'common-side': { kind: 'badReason', say: 'ADとCBは別々の辺です。' },
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' }
        },
        s3: {
          'corr': { kind: 'badReason', say: '2つの角の位置をよく見よう。同じ側にあるかな？' },
          'vertical': { kind: 'badReason', say: '1つの点で向かい合う角ではありません。' },
          'hyp': { kind: 'badReason', say: '問題文にあるのは「平行」です。角のことではありません。' }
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
        { id: 'a', text: '2組の辺の長さが等しく、DEとBFの長さも等しいと示したいから', kind: 'ok' },
        { id: 'b', text: '平行な線分があるから', kind: 'wrong', say: '平行線は、合同でも相似でも使います。' },
        { id: 'c', text: '三角形の向きが反対になっているから', kind: 'wrong', say: '向きだけでは、合同か相似かは決まりません。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['DE', 'BF'], dict: 'hyp' },
      'strategy': { ask: '辺の長さが等しいことを言うとき、よく使う方法は？', glow: ['DE', 'BF'], dict: 'cong-side' },
      'tri': { ask: '結論のDEとBFは、それぞれどの三角形の辺かな？', glow: ['DE', 'BF'], dict: 'def-congruent' },
      'step:s1': { ask: '線分ACの上で、等しいとわかっている部分はどこかな？', glow: ['AE', 'CF'], dict: 'hyp' },
      'step:s2': { ask: '問題文に、ADとCBの長さについて何が書いてあるかな？', glow: ['AD', 'CB'], dict: 'hyp' },
      'step:s3': { ask: '平行なADとCBに、直線ACが交わっています。等しい角はどれかな？', glow: ['∠EAD', '∠FCB', 'AD', 'CB', 'AC'], dict: 'alt' },
      'cond': { ask: '等しい角は、等しい2組の辺とどんな位置にあるかな？', glow: ['AE', 'AD', '∠EAD', 'CF', 'CB', '∠FCB'], dict: '@cond' },
      'link:k1': { ask: '合同な三角形では、対応する辺について何がいえるかな？', glow: ['DE', 'BF'], dict: 'cong-side' }
    },

    watch: {
      notes: {
        strategy: 'DEは△AED、BFは△CFBの辺です。この2つに着目します。',
        decl: 'AE=CF、AD=CBだから、AとC、EとF、DとBが対応します。',
        s1: '問題文に書いてあります。',
        s2: '問題文に書いてあります。',
        s3: 'AD // CBで、直線ACが交わってできる錯角だからです。',
        cond: '辺が2組、その間の角が1組そろっています。',
        k1: '△AED≡△CFBで、EDに対応する辺はFBです。'
      },
      predict: [
        {
          before: 's3', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠EAD=∠FCB', kind: 'ok' },
            { id: 'b', text: '∠AED=∠CFB', kind: 'circular', say: '等しくなりそうですが、まだ理由がありません。' },
            { id: 'c', text: '∠EAD=∠CBF', kind: 'misorder', say: '点Aに対応する点を、三角形の名前で確かめよう。' }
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
