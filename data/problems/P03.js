// P03 1本の対角線で分けた四角形
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { pol, lerp, len } = PN.geom.at;
  const A = [1, 4.7], C = [9, 5.5];
  // AからCの向きに2.6進んだ所から、直線ACに垂直に、上と下へ2.8ずつ進む
  const H = lerp(A, C, 2.6 / len(A, C));
  const dir = Math.atan2(C[1] - A[1], C[0] - A[0]) * 180 / Math.PI;
  const B = pol(H, 2.8, dir + 90), D = pol(H, 2.8, dir - 90);

  (PN.problemData = PN.problemData || []).push({
    id: 'P03', rev: 1,
    title: '1本の対角線で分けた四角形',
    family: 'cong', star: 2, grade: 2, scope: 'cong',
    tags: { chapter: '平行と合同', type: 'common-side', steps: 2, circle: false },

    statement: {
      text: '図のように、{g0}、{g1}、{g2}である。{goal}であることを証明しなさい。',
      given: ['対角線ACをひいた四角形ABCDで', 'AB=AD', 'BC=DC'],
      goal: '∠ABC=∠ADC',
      goalMasked: null
    },
    conclusion: { kind: 'angle', l: '∠ABC', r: '∠ADC' },

    fig: {
      desc: '四角形ABCDに、対角線ACを引いた図。',
      pts: { A, B, C, D },
      segs: ['AB', 'BC', 'CD', 'DA', 'AC'],
      lines: [],
      circles: [], hidden: [],
      given: [
        { t: 'side', l: 'AB', r: 'AD' },
        { t: 'side', l: 'BC', r: 'DC' }
      ]
    },

    strategy: {
      q: '∠ABC=∠ADC を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: '∠ABCと∠ADCを角にもつ2つの三角形が合同であること', kind: 'ok' },
        { id: 'b', text: 'ACが∠BADを二等分すること', kind: 'unused', say: '正しいけれど、それだけでは示したい角のことは言えません。' },
        { id: 'c', text: 'ABとDCが平行であること', kind: 'wrong', say: '平行とは、問題文に書いてありません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['ABC', 'ADC'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['ABC', 'ACD'], kind: 'misorder', say: 'ABと等しい辺はどれかな？ 点Bに対応する点を考えよう。' },
      { id: 'c', tri: ['ABC', 'CDA'], kind: 'misorder', say: '点Aに対応する点を、仮定の等しい辺から考えよう。' },
      { id: 'd', tri: ['ABD', 'CBD'], kind: 'wrong', say: '図に引いてある対角線は、どちらかな？' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'ABC', R: 'ADC' }, turn: 'mirror',
      steps: [
        { id: 's1', fact: { kind: 'side', l: 'AB', r: 'AD' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's2', fact: { kind: 'side', l: 'BC', r: 'DC' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's3', fact: { kind: 'side', l: 'AC', r: 'AC' }, reasons: [{ id: 'common-side', text: '共通な辺だから' }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'SSS', uses: ['s1', 's2', 's3'] }],
      links: [{
        id: 'k1', fact: { kind: 'angle', l: '∠ABC', r: '∠ADC' },
        reasons: [{ id: 'cong-angle', text: '合同な図形では、対応する角はそれぞれ等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'angle', l: '∠ABC', r: '∠DCA' }, kind: 'misorder', say: '点Bに対応する点を、合同の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'angle', l: '∠BAC', r: '∠DAC' }, kind: 'unused', say: '正しいけれど、示したい角ではありません。' }
        ],
        reasonPool: ['cong-angle', 'cong-side', 'hyp'],
        reasonSay: {
          'cong-side': { kind: 'badReason', say: '結論で言いたいのは、辺かな？ 角かな？' },
          'hyp': { kind: 'badReason', say: '∠ABCと∠ADCのことは、仮定には書いてありません。' }
        }
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's1', rev: true },
        { id: 'e', fact: { kind: 'side', l: 'AB', r: 'CD' }, kind: 'misorder', say: 'ABと等しい辺はどれかな？ 仮定を読み直そう。' },
        { id: 'f', fact: { kind: 'side', l: 'BC', r: 'AD' }, kind: 'misorder', say: '三角形の名前の2番目と3番目の点を見比べよう。' },
        { id: 'g', fact: { kind: 'side', l: 'BD', r: 'BD' }, kind: 'unused', say: '正しいけれど、この2つの三角形の辺ではありません。' },
        { id: 'h', fact: { kind: 'side', l: 'AB', r: 'CB' }, kind: 'wrong', say: 'ABとCBが等しいと書いてあるかな？ 仮定を読み直そう。' },
        { id: 'i', fact: { kind: 'side', l: 'BC', r: 'AC' }, kind: 'wrong', say: 'BCと等しい辺はどれかな？ 仮定を読み直そう。' },
        { id: 'j', fact: { kind: 'side', l: 'AC', r: 'BD' }, kind: 'wrong', say: '2本の対角線が等しいとは、どこにもありません。' }
      ],
      reasonPool: ['hyp', 'common-side', 'cong-side', 'vertical', 'common-angle'],
      reasonSay: {
        s1: {
          'common-side': { kind: 'badReason', say: 'ABとADは別々の辺です。' },
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' }
        },
        s2: {
          'common-side': { kind: 'badReason', say: '点Cは同じでも、BCとDCは別の辺です。' },
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' }
        },
        s3: {
          'hyp': { kind: 'badReason', say: '問題文には書いてありません。図をよく見よう。' },
          'cong-side': { kind: 'circular', say: '合同は、まだ示していません。' },
          'vertical': { kind: 'badReason', say: '対頂角は、角が等しいことを言う理由です。' },
          'common-angle': { kind: 'badReason', say: 'ACは、角ではなく辺です。' }
        }
      },
      condChoices: [
        { id: 'a', cond: 'SSS' },
        { id: 'b', cond: 'SAS', kind: 'wrong', say: '等しいと示した角は、あったかな？' },
        { id: 'c', cond: 'ASA', kind: 'wrong', say: '等しいと示したのは、辺かな？ 角かな？' }
      ]
    }],

    mixGate: {
      familySay: '仮定を見よう。辺について、何が書いてあるかな？',
      ask: '結論の角だけでは決まりません。仮定からわかるのは、辺の長さが等しいことですか。それとも、辺の比ですか。',
      choices: [
        { id: 'a', text: '2組の辺の長さが等しく、ぴったり重なる三角形になりそうだから', kind: 'ok' },
        { id: 'b', text: '結論が角の大きさについてのことだから', kind: 'wrong', say: '角が等しいことは、合同でも相似でもいえます。' },
        { id: 'c', text: '四角形が2つの三角形に分かれているから', kind: 'wrong', say: '分かれているだけでは、どちらかは決まりません。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['∠ABC', '∠ADC'], dict: 'hyp' },
      'strategy': { ask: '角の大きさが等しいことを言うとき、よく使う方法は？', glow: ['∠ABC', '∠ADC'], dict: 'cong-angle' },
      'tri': { ask: '結論の∠ABCと∠ADCは、それぞれどの三角形の角かな？', glow: ['∠ABC', '∠ADC'], dict: 'def-congruent' },
      'step:s1': { ask: '点Aから出ている辺について、仮定から何がいえるかな？', glow: ['AB', 'AD'], dict: 'hyp' },
      'step:s2': { ask: '点Cから出ている辺について、仮定から何がいえるかな？', glow: ['BC', 'DC'], dict: 'hyp' },
      'step:s3': { ask: '2つの三角形を重ねて見ると、どちらにもふくまれる辺はどれかな？', glow: ['AC'], dict: 'common-side' },
      'cond': { ask: '等しいとわかったのは、辺が何組、角が何組かな？', glow: ['AB', 'BC', 'AC', 'AD', 'DC'], dict: '@cond' },
      'link:k1': { ask: '合同な三角形では、対応する角について何がいえるかな？', glow: ['∠ABC', '∠ADC'], dict: 'cong-angle' }
    },

    watch: {
      notes: {
        strategy: '∠ABCは△ABC、∠ADCは△ADCの角です。この2つに着目します。',
        decl: 'AB=AD、BC=DCだから、点Bと点Dを対応させます。',
        s1: '問題文に書いてあります。',
        s2: '問題文に書いてあります。',
        s3: 'ACは△ABCの辺でもあり、△ADCの辺でもあります。',
        cond: '辺が3組とも等しくなっています。',
        k1: '△ABC≡△ADCで、∠ABCに対応する角は∠ADCです。'
      },
      predict: [
        {
          before: 's3', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: 'AC=AC', kind: 'ok' },
            { id: 'b', text: 'BD=BD', kind: 'unused', say: '正しいけれど、この2つの三角形の辺ではありません。' },
            { id: 'c', text: 'AC=BD', kind: 'wrong', say: '2本の対角線が等しいとは、どこにもありません。' }
          ]
        },
        {
          before: 'k1', q: '結論を言うための理由は？', choices: [
            { id: 'a', text: '合同な図形の対応する角は等しい', kind: 'ok' },
            { id: 'b', text: '合同な図形の対応する辺は等しい', kind: 'badReason', say: '結論で言いたいのは、辺かな？ 角かな？' },
            { id: 'c', text: '仮定', kind: 'badReason', say: '∠ABCと∠ADCのことは、仮定には書いてありません。' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
