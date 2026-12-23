/*
 * courses.js — 進め方と、内容（コース）の設定。増やすときは、配列に1つ足すだけ
 * who・desc の「|」は、折り返してよい所（言葉の途中で折れないように）。画面には出ない
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  /*
   * 進め方。並びは、次の一歩の順（後ろほど先）
   *   tab: ホームの切りかえに出す、短い名前
   *   mode: 問題の始めのモード　order: 'star' は★の少ない順、'random' は順不同　stars: 出す★（無ければ全部）
   *   goal: この状態（1 見た／2 ヒントあり／3 えらんでできた）になったら、その問題は後回し
   *   autoHint: まちがえたときに、ヒントを自動で出すか　pickup: 「おすすめ」を付けるコース
   *   suggest: どれか1つでも届いたら、おすすめにする（seen 見た・hinted ヒントあり・done えらんでできた の問題数）
   */
  PN.wayData = [
    {
      id: 'look', name: 'まずは見てみる', tab: '見てみる', who: 'はじめて・|まだ不安な人に', desc: '証明が|1行ずつ|できていくのを|見ます。', art: 'look',
      mode: 'watch', order: 'star', goal: 1, autoHint: true, suggest: null
    },
    {
      id: 'make', name: 'いっしょに作る', tab: 'いっしょに|作る', who: '少し|わかってきた人に', desc: '穴をえらんで|証明を作ります。|つまずいたら|ヒントが出ます。', art: 'make',
      mode: 'select', order: 'star', stars: [1, 2], goal: 3, autoHint: true, suggest: { seen: 2, hinted: 1, done: 1 }
    },
    {
      id: 'try', name: 'チャレンジする', tab: 'チャレンジ', who: '自分の力を|ためしたい人に', desc: 'むずかしめの問題に|取り組みます。|ヒントは、|自分で押したときだけ|出ます。', art: 'try',
      mode: 'select', order: 'random', stars: [2, 3], goal: 3, autoHint: false, pickup: 'mix', suggest: { done: 3 }
    }
  ];
  PN.courseData = [
    {
      id: 'cong', name: '合同', desc: '三角形の合同を|使って|証明します', art: 'cong', pick: 'random',
      filter: { family: ['cong'] }, minScope: 'cong', gate: false, hideKind: false, clear: { need: 3, needStar2: 1, count: 'any' }
    },
    {
      id: 'sim', name: '相似', desc: '三角形の相似を|使って|証明します', art: 'sim', pick: 'random',
      filter: { family: ['sim'] }, minScope: 'sim', gate: false, hideKind: false, clear: { need: 3, needStar2: 1, count: 'any' }
    },
    {
      id: 'mix', name: '混合', desc: '合同か相似かも、|自分で考えます', art: 'mix', pick: 'random',
      filter: {}, minScope: 'sim', gate: true, hideKind: true, clear: { need: 3, needStar2: 1, count: 'self' }
    },
    {
      id: 'pick', name: '自分でえらぶ', desc: '一覧から|問題をえらびます', art: 'pick', pick: 'list',
      filter: {}, minScope: 'cong', gate: false, hideKind: false, clear: null
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
