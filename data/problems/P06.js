// P06 平行四辺形と延長線（三角形の組が2つある）
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const { lerp } = PN.geom.at;
  const A = [2, 7.4], B = [2.6, 4.2], C = [8, 2.6], D = [7.4, 5.8], O = [5, 5];
  const E = lerp(A, B, 2.15), F = lerp(C, D, 2.15);

  const TXT = {
    diag: '平行四辺形の対角線はそれぞれの中点で交わるから',
    vert: '対頂角は等しいから',
    alt: 'AB // DCより、平行線の錯角は等しいから',
    side: '合同な図形では、対応する辺はそれぞれ等しいから'
  };
  const REASONS = ['pg-diag', 'vertical', 'alt', 'hyp', 'pg-side', 'common-angle'];
  const CONDS = [
    { id: 'a', cond: 'ASA' },
    { id: 'b', cond: 'SAS', kind: 'wrong', say: '等しいと示した辺は、何組あったかな？' },
    { id: 'c', cond: 'SSS', kind: 'wrong', say: '等しいと示した辺は、何組あったかな？' }
  ];
  const LINK_REASON_SAY = {
    'cong-angle': { kind: 'badReason', say: '結論で言いたいのは、角かな？ 辺かな？' },
    'pg-diag': { kind: 'badReason', say: 'EFは、平行四辺形の対角線ではありません。' }
  };

  (PN.problemData = PN.problemData || []).push({
    id: 'P06', rev: 1,
    title: '平行四辺形と延長線',
    family: 'cong', star: 3, grade: 2, scope: 'shape',
    tags: { chapter: '三角形と四角形', type: 'parallelogram', steps: 2, circle: false },

    statement: {
      text: '図の{g0}。{g1}。{goal}であることを証明しなさい。',
      given: ['▱ABCDで、対角線の交点をOとする', '点Oを通る直線が、辺AB、CDの延長と交わる点を、それぞれE、Fとする'],
      goal: 'OE=OF',
      goalMasked: null
    },
    conclusion: { kind: 'side', l: 'OE', r: 'OF' },

    fig: {
      desc: '平行四辺形ABCDの2本の対角線が、点Oで交わっている。Oを通る直線が、辺ABをBの先へ延ばした線と点Eで、辺CDをDの先へ延ばした線と点Fで交わっている。',
      pts: { A, B, C, D, O, E, F },
      segs: ['AE', 'BC', 'CF', 'DA', 'AC', 'BD', 'EF'],
      lines: ['ABE', 'CDF', 'AOC', 'BOD', 'EOF'],
      circles: [], hidden: [],
      given: [{ t: 'par', l: 'AB', r: 'DC' }, { t: 'par', l: 'AD', r: 'BC' }]
    },

    strategy: {
      q: 'OE=OF を言うには、何が言えればよい？',
      choices: [
        { id: 'a', text: 'OEとOFを辺にもつ2つの三角形が合同であること', kind: 'ok' },
        { id: 'b', text: '点OがEFの中点であること', kind: 'circular', say: '中点であることは、OE=OFと同じこと。これから示します。' },
        { id: 'c', text: 'ABとCDが平行であること', kind: 'unused', say: '正しいけれど、平行なだけではOEとOFのことは言えません。' }
      ]
    },

    triChoices: [
      { id: 'a', tri: ['BEO', 'DFO'], kind: 'ok', plan: 'p1' },
      { id: 'b', tri: ['AEO', 'CFO'], kind: 'ok', plan: 'p2' },
      { id: 'c', tri: ['BEO', 'FDO'], kind: 'misorder', say: '点Bに対応する点を考えよう。対角線BDを見てみよう。' },
      { id: 'd', tri: ['ABO', 'CDO'], kind: 'unused', say: '合同ですが、結論のOE、OFをふくんでいません。' }
    ],

    plans: [{
      id: 'p1', tri: { L: 'BEO', R: 'DFO' }, turn: 'rotate',
      steps: [
        { id: 's1', fact: { kind: 'side', l: 'BO', r: 'DO' }, reasons: [{ id: 'pg-diag', text: TXT.diag }], needs: [] },
        { id: 's2', fact: { kind: 'angle', l: '∠BOE', r: '∠DOF' }, reasons: [{ id: 'vertical', text: TXT.vert }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠OBE', r: '∠ODF' }, reasons: [{ id: 'alt', text: TXT.alt }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'ASA', uses: ['s1', 's2', 's3'] }],
      links: [{
        id: 'k1', fact: { kind: 'side', l: 'OE', r: 'OF' },
        reasons: [{ id: 'cong-side', text: TXT.side }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'side', l: 'OE', r: 'OD' }, kind: 'misorder', say: 'OEに対応する辺を、合同の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'side', l: 'OB', r: 'OD' }, kind: 'unused', say: '正しいけれど、示したい辺ではありません。' }
        ],
        reasonPool: ['cong-side', 'cong-angle', 'pg-diag'],
        reasonSay: LINK_REASON_SAY
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's1', rev: true },
        { id: 'e', fact: { kind: 'side', l: 'AO', r: 'CO' }, kind: 'unused', say: '正しいけれど、2つの三角形の辺ではありません。' },
        { id: 'f', fact: { kind: 'angle', l: '∠BOE', r: '∠DFO' }, kind: 'misorder', say: '角の頂点どうしが対応しているかな？' },
        { id: 'g', fact: { kind: 'angle', l: '∠OEB', r: '∠OFD' }, kind: 'unused', say: '正しいけれど、等しい辺BO、DOの端にある角ではありません。' },
        { id: 'h', fact: { kind: 'side', l: 'BO', r: 'AO' }, kind: 'wrong', say: '2本の対角線の長さが等しいとはいえません。' },
        { id: 'i', fact: { kind: 'angle', l: '∠BOC', r: '∠DOA' }, kind: 'unused', say: '正しいけれど、2つの三角形の角ではありません。' },
        { id: 'j', fact: { kind: 'angle', l: '∠OBE', r: '∠OFD' }, kind: 'misorder', say: '点Bに対応する点を、三角形の名前で確かめよう。' }
      ],
      reasonPool: REASONS,
      reasonSay: {
        s1: {
          'pg-side': { kind: 'badReason', say: 'それは向かい合う辺の性質です。BDは対角線です。' },
          'hyp': { kind: 'badReason', say: '問題文に、BO=DOとは書いてありません。' }
        },
        s2: {
          'alt': { kind: 'badReason', say: '平行線ではなく、点Oで交わる2直線に注目しよう。' },
          'common-angle': { kind: 'badReason', say: '同じ角ではなく、向かい合う別の角です。' },
          'hyp': { kind: 'badReason', say: 'この角のことは、問題文に書いてありません。' }
        },
        s3: {
          'vertical': { kind: 'badReason', say: '1つの点で向かい合う角ではありません。' },
          'hyp': { kind: 'badReason', say: '平行四辺形からわかることですが、理由がもう1歩必要です。' }
        }
      },
      condChoices: CONDS
    }, {
      id: 'p2', tri: { L: 'AEO', R: 'CFO' }, turn: 'rotate',
      steps: [
        { id: 's1', fact: { kind: 'side', l: 'AO', r: 'CO' }, reasons: [{ id: 'pg-diag', text: TXT.diag }], needs: [] },
        { id: 's2', fact: { kind: 'angle', l: '∠AOE', r: '∠COF' }, reasons: [{ id: 'vertical', text: TXT.vert }], needs: [] },
        { id: 's3', fact: { kind: 'angle', l: '∠OAE', r: '∠OCF' }, reasons: [{ id: 'alt', text: TXT.alt }], needs: [] }
      ],
      routes: [{ id: 'r1', cond: 'ASA', uses: ['s1', 's2', 's3'] }],
      links: [{
        id: 'k1', fact: { kind: 'side', l: 'OE', r: 'OF' },
        reasons: [{ id: 'cong-side', text: TXT.side }],
        factChoices: [
          { id: 'a', kind: 'ok' },
          { id: 'b', fact: { kind: 'side', l: 'OE', r: 'OC' }, kind: 'misorder', say: 'OEに対応する辺を、合同の式の順で確かめよう。' },
          { id: 'c', fact: { kind: 'side', l: 'OA', r: 'OC' }, kind: 'unused', say: '正しいけれど、示したい辺ではありません。' }
        ],
        reasonPool: ['cong-side', 'cong-angle', 'pg-diag'],
        reasonSay: LINK_REASON_SAY
      }],
      eqChoices: [
        { id: 'a', step: 's1' },
        { id: 'b', step: 's2' },
        { id: 'c', step: 's3' },
        { id: 'd', step: 's1', rev: true },
        { id: 'e', fact: { kind: 'side', l: 'BO', r: 'DO' }, kind: 'unused', say: '正しいけれど、2つの三角形の辺ではありません。' },
        { id: 'f', fact: { kind: 'angle', l: '∠AOE', r: '∠CFO' }, kind: 'misorder', say: '角の頂点どうしが対応しているかな？' },
        { id: 'g', fact: { kind: 'angle', l: '∠OEA', r: '∠OFC' }, kind: 'unused', say: '正しいけれど、等しい辺AO、COの端にある角ではありません。' },
        { id: 'h', fact: { kind: 'side', l: 'AO', r: 'BO' }, kind: 'wrong', say: '2本の対角線の長さが等しいとはいえません。' },
        { id: 'i', fact: { kind: 'angle', l: '∠AOB', r: '∠COD' }, kind: 'unused', say: '正しいけれど、2つの三角形の角ではありません。' },
        { id: 'j', fact: { kind: 'angle', l: '∠OAE', r: '∠OCB' }, kind: 'wrong', say: '平行なABとDCに注目しよう。角の辺はどれかな？' }
      ],
      reasonPool: REASONS,
      reasonSay: {
        s1: {
          'pg-side': { kind: 'badReason', say: 'それは向かい合う辺の性質です。ACは対角線です。' },
          'hyp': { kind: 'badReason', say: '問題文に、AO=COとは書いてありません。' }
        },
        s2: {
          'alt': { kind: 'badReason', say: '平行線ではなく、点Oで交わる2直線に注目しよう。' },
          'common-angle': { kind: 'badReason', say: '同じ角ではなく、向かい合う別の角です。' },
          'hyp': { kind: 'badReason', say: 'この角のことは、問題文に書いてありません。' }
        },
        s3: {
          'vertical': { kind: 'badReason', say: '1つの点で向かい合う角ではありません。' },
          'hyp': { kind: 'badReason', say: '平行四辺形からわかることですが、理由がもう1歩必要です。' }
        }
      },
      condChoices: CONDS
    }],

    mixGate: {
      choices: [
        { id: 'a', text: 'OEとOFの長さが等しいことを示したいから', kind: 'ok' },
        { id: 'b', text: '平行な辺があるから', kind: 'wrong', say: '平行線は、合同でも相似でも使います。' },
        { id: 'c', text: '向かい合う角が等しいから', kind: 'wrong', say: '角が等しいだけでは、大きさまではわかりません。' }
      ]
    },

    hints: {
      'read': { ask: '「〜を証明しなさい」の「〜」にあたるのは？', glow: ['OE', 'OF'], dict: 'hyp' },
      'strategy': { ask: '辺の長さが等しいことを言うとき、よく使う方法は？', glow: ['OE', 'OF'], dict: 'cong-side' },
      'tri': { ask: '結論のOEとOFを辺にもつ三角形を、図の中からさがそう。', glow: ['OE', 'OF'], dict: ['def-congruent', 'pg-diag'] },
      'step:s1': { ask: '点Oは、平行四辺形の対角線BDのどんな点かな？', glow: ['BO', 'DO', 'BD'], dict: 'pg-diag' },
      'step:s2': { ask: '直線BDとEFが交わる点Oのまわりで、等しい角はどれかな？', glow: ['∠BOE', '∠DOF'], dict: 'vertical' },
      'step:s3': { ask: '直線ABとDCは平行です。直線BDが交わってできる等しい角は？', glow: ['∠OBE', '∠ODF', 'AB', 'DC', 'BD'], dict: ['alt', 'def-parallelogram'] },
      'cond': { ask: '等しい辺は1組です。等しい2組の角は、その辺のどこにあるかな？', glow: ['BO', '∠BOE', '∠OBE', 'DO', '∠DOF', '∠ODF'], dict: '@cond' },
      'link:k1': { ask: '合同な三角形では、対応する辺について何がいえるかな？', glow: ['OE', 'OF'], dict: 'cong-side' },
      'p2/tri': { ask: '結論のOEとOFを辺にもつ三角形を、図の中からさがそう。', glow: ['OE', 'OF'], dict: ['def-congruent', 'pg-diag'] },
      'p2/step:s1': { ask: '点Oは、平行四辺形の対角線ACのどんな点かな？', glow: ['AO', 'CO', 'AC'], dict: 'pg-diag' },
      'p2/step:s2': { ask: '直線ACとEFが交わる点Oのまわりで、等しい角はどれかな？', glow: ['∠AOE', '∠COF'], dict: 'vertical' },
      'p2/step:s3': { ask: '直線ABとDCは平行です。直線ACが交わってできる等しい角は？', glow: ['∠OAE', '∠OCF', 'AB', 'DC', 'AC'], dict: ['alt', 'def-parallelogram'] },
      'p2/cond': { ask: '等しい辺は1組です。等しい2組の角は、その辺のどこにあるかな？', glow: ['AO', '∠AOE', '∠OAE', 'CO', '∠COF', '∠OCF'], dict: '@cond' },
      'p2/link:k1': { ask: '合同な三角形では、対応する辺について何がいえるかな？', glow: ['OE', 'OF'], dict: 'cong-side' }
    },

    watch: {
      notes: {
        strategy: 'OEは△BEO、OFは△DFOの辺です。この2つに着目します。',
        decl: '向かい合う点BとDを対応させます。',
        s1: 'BDは平行四辺形の対角線で、点Oはその中点です。',
        s2: '直線BDとEFが交わってできる、向かい合う角だからです。',
        s3: 'AB // DCで、直線BDが交わってできる錯角だからです。',
        cond: '辺が1組、その両端の角が2組そろっています。',
        k1: '△BEO≡△DFOで、EOに対応する辺はFOです。'
      },
      predict: [
        {
          before: 's1', q: 'BO=DO と言える理由は？', choices: [
            { id: 'a', text: '平行四辺形の対角線は中点で交わる', kind: 'ok' },
            { id: 'b', text: '平行四辺形の対辺は等しい', kind: 'badReason', say: 'それは向かい合う辺の性質です。BDは対角線です。' },
            { id: 'c', text: '仮定', kind: 'badReason', say: '問題文に、BO=DOとは書いてありません。' }
          ]
        },
        {
          before: 's3', q: '次に使える、等しいものは？', choices: [
            { id: 'a', text: '∠OBE=∠ODF', kind: 'ok' },
            { id: 'b', text: '∠OEB=∠OFD', kind: 'unused', say: '正しいけれど、等しい辺BO、DOの端にある角ではありません。' },
            { id: 'c', text: '∠OBE=∠OFD', kind: 'misorder', say: '点Bに対応する点を、三角形の名前で確かめよう。' }
          ]
        }
      ]
    },
    banned: []
  });
})(typeof window !== 'undefined' ? window : globalThis);
