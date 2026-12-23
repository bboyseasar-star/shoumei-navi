// P07 三角形の中に引いた平行な線分（結論が ∽ の式）
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { lerp } = PN.geom.at;
  const A = [3, 6.6], B = [1, 1.5], C = [9.2, 2.4];
  const D = lerp(C, B, 0.6), E = lerp(C, A, 0.6);
  const CORR = 'DE // BAより、平行線の同位角は等しいから';

  (PN.problemData = PN.problemData || []).push({
    id: 'P07', rev: 1,
    title: '三角形の中に引いた平行な線分',
    family: 'sim', star: 1, grade: 3, scope: 'sim',
    tags: { chapter: '相似', type: 'parallel-mountain', steps: 1, circle: false },

    statement: {
      text: '図の△ABCで、{g0}、{g1}である。{goal}を証明しなさい。',
      given: ['辺BC上に点D、辺AC上に点Eがあり', 'DE // BA'],
      goal: '△CDE∽△CBAであること',
      goalMasked: '△CDEと△CBAの間に成り立つ関係'
    },
    conclusion: { kind: 'tri', l: 'CDE', r: 'CBA', rel: 'sim' },

    fig: {
      desc: '三角形ABCの辺BC上に点D、辺AC上に点Eがあり、DとEを結んでいる。',
      pts: { A, B, C, D, E },
      segs: ['AB', 'BC', 'CA', 'DE'],
      lines: ['BDC', 'AEC'],
      circles: [], hidden: [],
      given: [{ t: 'par', l: 'DE', r: 'BA' }]
    },

    strategy: {
      q: '△CDE∽△CBA を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: '2つの三角形で、等しい角や、比の等しい辺が見つかること', kind: 'ok' },
        { id: 'b', text: '2つの三角形の、辺の長さが等しいこと', kind: 'wrong', say: '大きさのちがう三角形です。形に注目しよう。' },
        { id: 'c', text: 'DEとBAの長さが等しいこと', kind: 'wrong', say: '平行ですが、長さは等しくありません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['CDE', 'CBA'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['CDE', 'CAB'], kind: 'misorder', say: 'DEと平行な辺の、どちらの端が点Dに対応するかな？' },
      { id: 'c', tri: ['CDE', 'ABC'], kind: 'misorder', say: '2つの三角形が重なっている頂点に注目しよう。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'CDE', R: 'CBA' }, turn: 'rotate',
      steps: [
        { id: 's1', fact: { kind: 'angle', l: '∠DCE', r: '∠BCA' }, reasons: [{ id: 'common-angle', text: '共通な角だから' }], needs: [] },
        { id: 's2', fact: { kind: 'angle', l: '∠CDE', r: '∠CBA' }, reasons: [{ id: 'corr', text: CORR }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠CED', r: '∠CAB' }, reasons: [{ id: 'corr', text: CORR }], needs: [] }
      ],
      routes: [
        { id: 'r1', cond: 'sAA', uses: ['s1', 's2'] },
        { id: 'r2', cond: 'sAA', uses: ['s1', 's3'] },
        { id: 'r3', cond: 'sAA', uses: ['s2', 's3'] }
      ],
      links: [],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's2', rev: true },
        { id: 'e', fact: { kind: 'angle', l: '∠DCE', r: '∠BAC' }, kind: 'misorder', say: '点Cに対応する点は、どこかな？' },
        { id: 'f', fact: { kind: 'angle', l: '∠CDE', r: '∠CAB' }, kind: 'misorder', say: '点Dに対応する点を、三角形の名前で確かめよう。' },
        { id: 'g', fact: { kind: 'angle', l: '∠CDE', r: '∠BCA' }, kind: 'misorder', say: '同じ頂点にある角どうしを比べよう。' },
        { id: 'h', fact: { kind: 'angle', l: '∠CDE', r: '∠EDB' }, kind: 'wrong', say: '平行な線分DEとBAの、両方にできる角を比べよう。' }
      ],
      reasonPool: ['common-angle', 'corr', 'hyp', 'vertical', 'alt'],
      reasonSay: {
        s1: {
          'hyp': { kind: 'badReason', say: '問題文には書いてありません。図をよく見よう。' },
          'corr': { kind: 'badReason', say: '平行線を使わなくても、同じ場所にある角です。' },
          'vertical': { kind: 'badReason', say: '向かい合う角ではありません。角の重なりを見よう。' }
        },
        s2: {
          'alt': { kind: 'badReason', say: '2つの角は、直線BCの同じ側にあるかな？' },
          'vertical': { kind: 'badReason', say: '1つの点で向かい合う角ではありません。' },
          'hyp': { kind: 'badReason', say: '問題文にあるのは「平行」です。角のことではありません。' }
        }
      },
      condChoices: [
        { id: 'a', cond: 'sAA' },
        { id: 'b', cond: 'sSAS', kind: 'wrong', say: '辺の比が等しいことは、もう示したかな？' },
        { id: 'c', cond: 'ASA', kind: 'wrong', say: 'それは合同条件です。等しい辺は示していません。' }
      ]
    }],

    mixGate: {
      familySay: '図の2つの三角形を見よう。大きさは同じかな？',
      ask: '点D、Eは、辺BC、ACの途中にあります。2つの三角形は、大きさも同じですか。',
      choices: [
        { id: 'a', text: '平行な線分で切ると、形が同じで大きさのちがう三角形ができるから', kind: 'ok' },
        { id: 'b', text: '重なっている角があるから', kind: 'wrong', say: '共通な角は、合同でも相似でも使います。' },
        { id: 'c', text: '2つの三角形の向きが同じだから', kind: 'wrong', say: '向きだけでは、合同か相似かは決まりません。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['△CDE', '△CBA'], dict: 'hyp' },
      'strategy': { ask: '形が同じで大きさのちがう三角形だと言うには、何を調べる？', glow: ['△CDE', '△CBA'], dict: 'def-similar' },
      'tri': { ask: '小さい三角形と、大きい三角形を見つけよう。重なる頂点は？', glow: ['DE', 'BA', '∠DCE'], dict: 'def-similar' },
      'step:s1': { ask: '2つの三角形が重なっている頂点の角は、どうなっているかな？', glow: ['∠DCE'], dict: 'common-angle' },
      'step:s2': { ask: '平行なDEとBAに、直線BCが交わっています。等しい角はどれかな？', glow: ['∠CDE', '∠CBA', 'DE', 'BA', 'BC'], dict: 'corr' },
      'step:s3': { ask: '平行線に交わる直線は、もう1本あります。同じ位置の角は？', glow: ['∠CED', '∠CAB'], dict: 'corr' },
      'cond': { ask: '等しいとわかったのは、辺かな？ 角かな？ 何組あるかな？', glow: ['∠DCE', '∠CDE', '∠BCA', '∠CBA'], dict: '@cond' }
    },

    watch: {
      notes: {
        strategy: '点Cは、2つの三角形に共通な頂点です。',
        decl: 'DE // BAだから、DとB、EとAが対応します。',
        s1: '点Dは辺BC上、点Eは辺AC上にあるので、同じ角です。',
        s2: 'DE // BAで、直線BCが交わってできる同位角だからです。',
        cond: '等しい角が2組そろっています。'
      },
      predict: [
        {
          before: 's1', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠DCE=∠BCA', kind: 'ok' },
            { id: 'b', text: '∠DCE=∠BAC', kind: 'misorder', say: '点Cに対応する点は、どこかな？' },
            { id: 'c', text: '∠CDE=∠BCA', kind: 'misorder', say: '同じ頂点にある角どうしを比べよう。' }
          ]
        },
        {
          before: 's2', q: '∠CDE=∠CBA と言える理由は？', choices: [
            { id: 'a', text: '平行線の同位角は等しい', kind: 'ok' },
            { id: 'b', text: '平行線の錯角は等しい', kind: 'badReason', say: '2つの角は、直線BCの同じ側にあるかな？' },
            { id: 'c', text: '対頂角は等しい', kind: 'badReason', say: '1つの点で向かい合う角ではありません。' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
