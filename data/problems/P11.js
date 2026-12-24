// P11 長さがわかっている、交わる2つの線分
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { pol } = PN.geom.at;
  const O = [3.4, 5.6];

  (PN.problemData = PN.problemData || []).push({
    id: 'P11', rev: 1,
    title: '長さがわかっている、交わる2つの線分',
    family: 'sim', star: 2, grade: 3, scope: 'sim',
    tags: { chapter: '相似', type: 'two-ratio', steps: 2, circle: false },

    statement: {
      text: '図のように、{g0}、{g1}である。{goal}であることを証明しなさい。',
      given: ['線分ACと線分BDが点Oで交わっていて', 'OA=4cm、OB=6cm、OC=12cm、OD=8cm'],
      goal: '∠OAD=∠OBC',
      goalMasked: null
    },
    conclusion: { kind: 'angle', l: '∠OAD', r: '∠OBC' },

    fig: {
      desc: '線分ACと線分BDが点Oで交わっている。AとD、BとCを結んでいる。',
      pts: { A: pol(O, 1.8, 150), B: pol(O, 2.7, 70), C: pol(O, 5.4, 330), D: pol(O, 3.6, 250), O },
      segs: ['AC', 'BD', 'AD', 'BC'],
      lines: ['AOC', 'BOD'],
      circles: [], hidden: [],
      given: []
    },

    strategy: {
      q: '∠OAD=∠OBC を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: '∠OADと∠OBCを角にもつ2つの三角形が相似であること', kind: 'ok' },
        { id: 'b', text: 'OAとOBの長さが等しいこと', kind: 'wrong', say: '4cmと6cmなので、等しくありません。' },
        { id: 'c', text: 'ADとBCの長さが等しいこと', kind: 'wrong', say: '大きさのちがう三角形です。形に注目しよう。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['OAD', 'OBC'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['OAD', 'OCB'], kind: 'misorder', say: '対応する頂点の順にならべよう。Oに対応するのはO。では、Aは？' },
      { id: 'c', tri: ['OAB', 'ODC'], kind: 'unused', say: '相似ですが、結論の角がどの三角形の角かを見よう。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'OAD', R: 'OBC' }, turn: 'mirror',
      steps: [
        {
          id: 's1', fact: { kind: 'ratio', pairs: [['OA', 'OB'], ['OD', 'OC']] }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [], from: [1],
          line: '{reason}、OA:OB=4:6=2:3、OD:OC=8:12=2:3だから、{eq}'
        },
        { id: 's2', fact: { kind: 'angle', l: '∠AOD', r: '∠BOC' }, reasons: [{ id: 'vertical', text: '対頂角は等しいから' }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'sSAS', uses: ['s1', 's2'] }],
      links: [{
        id: 'k1', fact: { kind: 'angle', l: '∠OAD', r: '∠OBC' },
        reasons: [{ id: 'sim-angle', text: '相似な図形では、対応する角はそれぞれ等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'angle', l: '∠OAD', r: '∠OCB' }, kind: 'misorder', say: '点Aに対応する点を、相似の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'angle', l: '∠AOD', r: '∠BOC' }, kind: 'unused', say: '正しいけれど、示したい角ではありません。' }
        ],
        reasonPool: ['sim-angle', 'sim-ratio', 'cong-angle'],
        reasonSay: {
          'sim-ratio': { kind: 'badReason', say: '結論で言いたいのは、辺の比かな？ 角かな？' },
          'cong-angle': { kind: 'badReason', say: '示したのは合同かな？ 相似かな？' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's1', rev: true },
        { id: 'd', fact: { kind: 'ratio', pairs: [['OA', 'OC'], ['OD', 'OB']] }, kind: 'misorder', say: '点Aに対応する点を、三角形の名前で確かめよう。' },
        { id: 'e', fact: { kind: 'angle', l: '∠AOB', r: '∠DOC' }, kind: 'unused', say: '正しいけれど、2つの三角形の角ではありません。' },
        { id: 'f', fact: { kind: 'ratio', pairs: [['OA', 'OD'], ['OB', 'OC']], free: true }, kind: 'unused', say: '正しい比です。対応する辺どうしの比にそろえよう。' },
        { id: 'g', fact: { kind: 'angle', l: '∠OAD', r: '∠OBC' }, kind: 'circular', say: 'それは結論です。証明が終わるまで使えません。' },
        { id: 'h', fact: { kind: 'ratio', pairs: [['OA', 'OB'], ['OC', 'OD']] }, kind: 'misorder', say: 'ODとOCの、どちらが△OADの辺かな？' },
        { id: 'i', fact: { kind: 'angle', l: '∠ODA', r: '∠OCB' }, kind: 'circular', say: '等しくなりそうですが、まだ理由がありません。' }
      ],
      reasonPool: ['hyp', 'vertical', 'sim-ratio', 'common-side', 'common-angle', 'alt'],
      reasonSay: {
        s1: {
          'sim-ratio': { kind: 'circular', say: '相似は、まだ示していません。' },
          'common-side': { kind: 'badReason', say: '共通な辺ではありません。長さがわかる理由は？' }
        },
        s2: {
          'hyp': { kind: 'badReason', say: '問題文にあるのは長さです。角は書いてありません。' },
          'common-angle': { kind: 'badReason', say: '同じ角ではなく、向かい合う別の角です。' },
          'alt': { kind: 'badReason', say: '平行な線があるとは、問題文に書いてありません。' }
        }
      },
      condChoices: [
        { id: 'a', cond: 'sSAS' },
        { id: 'b', cond: 'sAA', kind: 'wrong', say: '等しいと示した角は、何組あったかな？' },
        { id: 'c', cond: 'sSSS', kind: 'wrong', say: '比が等しいと示した辺は、何組あったかな？' },
        { id: 'd', cond: 'SAS', kind: 'wrong', say: '辺の長さは等しくありません。等しいのは比です。' }
      ]
    }],

    mixGate: {
      familySay: '仮定の4つの長さを見よう。等しい辺はあるかな？',
      ask: '結論の角だけでは決まりません。仮定の4つの長さに、等しいものはありますか。比はどうですか。',
      choices: [
        { id: 'a', text: '辺の長さは等しくないが、2組の辺の比が等しくなるから', kind: 'ok' },
        { id: 'b', text: '結論が角の大きさについてのことだから', kind: 'wrong', say: '角が等しいことは、合同でも相似でもいえます。' },
        { id: 'c', text: '2つの線分が交わっているから', kind: 'wrong', say: '交わる図は、合同でも相似でも出てきます。' }
      ]
    },

    hints: {
      'read': { ask: '長さが書いてある所は、わかっていること？ これから示すこと？', glow: ['∠OAD', '∠OBC'], dict: 'hyp' },
      'strategy': { ask: '大きさのちがう三角形で、角が等しいことを言う方法は？', glow: ['∠OAD', '∠OBC'], dict: 'sim-angle' },
      'tri': { ask: '結論の∠OADと∠OBCは、それぞれどの三角形の角かな？', glow: ['∠OAD', '∠OBC'], dict: 'def-similar' },
      'step:s1': { ask: '対応する辺の長さの比を、小さい整数の比で表そう。同じ比になる組は？', glow: ['OA', 'OB', 'OD', 'OC'], dict: 'hyp' },
      'step:s2': { ask: '2つの線分が交わる点Oのまわりで、等しい角はどれかな？', glow: ['∠AOD', '∠BOC'], dict: 'vertical' },
      'cond': { ask: '等しい角は、比が等しい2組の辺とどんな位置にあるかな？', glow: ['OA', 'OD', '∠AOD', 'OB', 'OC', '∠BOC'], dict: '@cond' },
      'link:k1': { ask: '相似な三角形では、対応する角について何がいえるかな？', glow: ['∠OAD', '∠OBC'], dict: 'sim-angle' }
    },

    watch: {
      notes: {
        strategy: '∠OADは△OAD、∠OBCは△OBCの角です。',
        decl: '等しいと示したい角の頂点AとBを対応させます。',
        s1: '4:6も8:12も、小さい整数の比で表すと2:3です。',
        s2: '線分ACとBDが交わってできる、向かい合う角です。',
        cond: '2組の辺の比が2:3で等しく、その間の角も等しいです。',
        k1: '△OAD∽△OBCで、∠OADに対応する角は∠OBCです。'
      },
      predict: [
        {
          before: 's1', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: 'OA:OB=OD:OC', kind: 'ok' },
            { id: 'b', text: 'OA:OC=OD:OB', kind: 'misorder', say: '点Aに対応する点を、三角形の名前で確かめよう。' },
            { id: 'c', text: 'OA:OD=OB:OC', kind: 'unused', say: '正しい比です。対応する辺どうしの比にそろえよう。' }
          ]
        },
        {
          before: 'cond', q: 'どの条件が使える？', choices: [
            { id: 'a', text: '2組の辺の比とその間の角がそれぞれ等しい', kind: 'ok' },
            { id: 'b', text: '2組の角がそれぞれ等しい', kind: 'wrong', say: '等しいと示した角は、何組あったかな？' },
            { id: 'c', text: '3組の辺の比がすべて等しい', kind: 'wrong', say: '比が等しいと示した辺は、何組あったかな？' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
