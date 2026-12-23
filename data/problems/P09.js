// P09 三角形の辺の上の2点（裏返しが必要な組）
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { lerp, len } = PN.geom.at;
  const A = [7.2, 7], B = [1.4, 3], C = [9.2, 1.4];
  const D = lerp(A, B, 0.7 * len(A, C) / len(A, B)), E = lerp(A, C, 0.7 * len(A, B) / len(A, C));

  (PN.problemData = PN.problemData || []).push({
    id: 'P09', rev: 1,
    title: '三角形の辺の上の2点',
    family: 'sim', star: 2, grade: 3, scope: 'sim',
    tags: { chapter: '相似', type: 'common-angle', steps: 2, circle: false },

    statement: {
      text: '図の△ABCで、{g0}、{g1}である。{goal}であることを証明しなさい。',
      given: ['辺AB上に点D、辺AC上に点Eがあり', '∠AED=∠ABC'],
      goal: 'AE:AB=AD:AC',
      goalMasked: null
    },
    conclusion: { kind: 'ratio', pairs: [['AE', 'AB'], ['AD', 'AC']] },

    fig: {
      desc: '三角形ABCの辺AB上に点D、辺AC上に点Eがあり、DとEを結んでいる。',
      pts: { A, B, C, D, E },
      segs: ['AB', 'BC', 'CA', 'DE'],
      lines: ['ADB', 'AEC'],
      circles: [], hidden: [],
      given: [{ t: 'angle', l: '∠AED', r: '∠ABC' }]
    },

    strategy: {
      q: 'AE:AB=AD:AC を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'AE、ADと、AB、ACを辺にもつ2つの三角形が相似であること', kind: 'ok' },
        { id: 'b', text: 'AEとADの長さが等しいこと', kind: 'wrong', say: '長さではなく、比について示す問題です。' },
        { id: 'c', text: 'DEとBCが平行であること', kind: 'wrong', say: '平行とは、問題文に書いてありません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['AED', 'ABC'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['ADE', 'ABC'], kind: 'misorder', say: '仮定の等しい角の頂点は、どれとどれかな？' },
      { id: 'c', tri: ['EAD', 'ABC'], kind: 'misorder', say: '2つの三角形が重なっている頂点に注目しよう。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'AED', R: 'ABC' }, turn: 'mirror',
      steps: [
        { id: 's1', fact: { kind: 'angle', l: '∠AED', r: '∠ABC' }, reasons: [{ id: 'hyp', text: '仮定より' }], needs: [] },
        { id: 's2', fact: { kind: 'angle', l: '∠EAD', r: '∠BAC' }, reasons: [{ id: 'common-angle', text: '共通な角だから' }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'sAA', uses: ['s1', 's2'] }],
      links: [{
        id: 'k1', fact: { kind: 'ratio', pairs: [['AE', 'AB'], ['AD', 'AC']] },
        reasons: [{ id: 'sim-ratio', text: '相似な図形では、対応する辺の比はすべて等しいから' }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'ratio', pairs: [['AD', 'AB'], ['AE', 'AC']] }, kind: 'misorder', say: '平行のときの形です。相似の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'ratio', pairs: [['AE', 'AD'], ['AC', 'AB']] }, kind: 'misorder', say: '点Eに対応する点は、BとCのどちらかな？' }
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
        { id: 'd', fact: { kind: 'angle', l: '∠ADE', r: '∠ABC' }, kind: 'misorder', say: '仮定で等しい角の頂点は、どれとどれかな？' },
        { id: 'e', fact: { kind: 'angle', l: '∠ADE', r: '∠ACB' }, kind: 'unused', say: '正しいけれど、2組の角で足りるので使いません。' },
        { id: 'f', fact: { kind: 'angle', l: '∠AED', r: '∠ACB' }, kind: 'misorder', say: '点Eに対応する点を、仮定で確かめよう。' },
        { id: 'g', fact: { kind: 'angle', l: '∠EAD', r: '∠ACB' }, kind: 'misorder', say: '同じ頂点にある角どうしを比べよう。' }
      ],
      reasonPool: ['hyp', 'common-angle', 'corr', 'vertical', 'sim-angle'],
      reasonSay: {
        s1: {
          'corr': { kind: 'badReason', say: 'DEとBCが平行とは、問題文に書いてありません。' },
          'common-angle': { kind: 'badReason', say: '2つの角は、別の場所にある角です。' }
        },
        s2: {
          'hyp': { kind: 'badReason', say: '問題文には書いてありません。図をよく見よう。' },
          'vertical': { kind: 'badReason', say: '向かい合う角ではありません。角の重なりを見よう。' },
          'sim-angle': { kind: 'circular', say: '相似は、まだ示していません。' }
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
        { id: 'b', text: '重なっている角があるから', kind: 'wrong', say: '共通な角は、合同でも相似でも使います。' },
        { id: 'c', text: '角が等しいことが仮定にあるから', kind: 'wrong', say: '等しい角は、合同でも相似でも使います。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['AE', 'AB', 'AD', 'AC'], dict: 'hyp' },
      'strategy': { ask: '辺の比が等しいことを言うとき、よく使う方法は？', glow: ['AE', 'AB', 'AD', 'AC'], dict: 'sim-ratio' },
      'tri': { ask: '仮定の等しい角の頂点は、どれとどれかな？ 重なる頂点は？', glow: ['AE', 'AB', 'AD', 'AC'], dict: 'def-similar' },
      'step:s1': { ask: '問題文に、角について何が書いてあるかな？', glow: ['∠AED', '∠ABC'], dict: 'hyp' },
      'step:s2': { ask: '2つの三角形が重なっている頂点の角は、どうなっているかな？', glow: ['∠EAD'], dict: 'common-angle' },
      'cond': { ask: '等しいとわかったのは、辺かな？ 角かな？ 何組あるかな？', glow: ['∠AED', '∠EAD', '∠ABC', '∠BAC'], dict: '@cond' },
      'link:k1': { ask: '相似な三角形では、対応する辺の比について何がいえるかな？', glow: ['AE', 'AB', 'AD', 'AC'], dict: 'sim-ratio' }
    },

    watch: {
      notes: {
        // strategy は書かない（すぐ後の予想「どの2つの三角形に注目する？」の答えになるため）
        decl: '点Aは共通。∠AED=∠ABCだから、EとBを対応させます。',
        s1: '問題文に書いてあります。',
        s2: '点Dは辺AB上、点Eは辺AC上にあるので、同じ角です。',
        cond: '等しい角が2組そろっています。',
        k1: '△AED∽△ABCで、AEとAB、ADとACが対応する辺です。'
      },
      predict: [
        {
          before: 'decl', q: 'どの2つの三角形に注目する？', choices: [
            { id: 'a', text: '△AED と △ABC', kind: 'ok' },
            { id: 'b', text: '△ADE と △ABC', kind: 'misorder', say: '仮定の等しい角の頂点は、どれとどれかな？' },
            { id: 'c', text: '△EAD と △ABC', kind: 'misorder', say: '2つの三角形が重なっている頂点に注目しよう。' }
          ]
        },
        {
          before: 's2', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠EAD=∠BAC', kind: 'ok' },
            { id: 'b', text: '∠ADE=∠ACB', kind: 'unused', say: '2組の角がそろった後にいえることです。' },
            { id: 'c', text: '∠EAD=∠ACB', kind: 'misorder', say: '同じ頂点にある角どうしを比べよう。' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
