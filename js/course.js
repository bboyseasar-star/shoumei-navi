/*
 * course.js — コース・出題・クリアの計算（DOM を使わない）
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const M = PN.model;

  const course = id => PN.courseData.find(c => c.id === id) || null;
  const bestOf = (state, pid) => (state.problems[pid] ? state.problems[pid].best : 0);

  function match(P, f) {
    return (!f.family || f.family.includes(P.family)) &&
      (!f.star || f.star.includes(P.star)) &&
      (!f.type || f.type.includes(P.tags.type)) &&
      (f.circle === undefined || f.circle === !!P.tags.circle) &&
      (!f.uses || f.uses.some(id => M.usesItem(P, id))) &&
      (!f.ids || f.ids.includes(P.id));
  }
  const isOpen = (c, scope) => M.inScope(c.minScope, scope);
  const pool = (c, scope) => (isOpen(c, scope) ? M.problems().filter(P => M.inScope(P.scope, scope) && match(P, c.filter || {})) : []);

  /* ---------- 進め方 ---------- */
  const way = id => PN.wayData.find(w => w.id === id) || null;
  // 記録から、次の一歩をえらぶ
  function recommend(state) {
    const n = b => M.problems().filter(P => bestOf(state, P.id) === b).length, have = { seen: n(1), hinted: n(2), done: n(3) };
    return PN.wayData.filter((w, i) => !i || w.suggest && Object.entries(w.suggest).some(([k, need]) => have[k] >= need)).pop();
  }
  // いまの進め方。まだ選んでいなければ、おすすめ
  const nowWay = state => way(state.way) || recommend(state);
  // いまの内容。まだ選んでいない・いまの範囲では使えないときは、使える最初の内容
  function nowCourse(state) {
    const can = PN.courseData.filter(c => c.pick === 'random' && pool(c, state.scope).length);
    return can.find(c => c.id === state.course) || can[0] || null;
  }
  // 一巡の記録の名前。進め方ごとに分けて数える
  const roundKey = (c, w) => (w ? c.id + ':' + w.id : c.id);

  // 次の1問。未挑戦 → 見た・ヒントあり → えらんでできた の順に優先し、同じ型が続くのを避ける
  // 進め方 w があれば、その★の中から。order が 'star' なら、まだ終えていない問題を、★の少ない順に
  function next(c, state, rng, w) {
    const rand = rng || Math.random, key = roundKey(c, w), byStar = !!w && w.order === 'star';
    let all = pool(c, state.scope);
    if (!all.length) return null;
    if (w && w.stars && all.some(P => w.stars.includes(P.star))) all = all.filter(P => w.stars.includes(P.star));
    const round = state.rounds[key] || { seen: [], last: null };
    let seen = round.seen.filter(id => all.some(P => P.id === id));
    let rest = all.filter(P => !seen.includes(P.id));
    const again = !rest.length;
    if (again) { seen = []; rest = all; }
    // 途中でやめた問題も、すぐ次には出さない。★の順のときは、順をとばさないように、もう一度出す
    if (rest.length > 1 && (again || !byStar)) rest = rest.filter(P => P.id !== round.last);
    const was = P => [0, 1, 1, 2][bestOf(state, P.id)];
    const tier = byStar ? P => (bestOf(state, P.id) >= w.goal ? 100 : 0) + P.star * 10 + was(P) : was;
    const low = Math.min(...rest.map(tier));
    rest = rest.filter(P => tier(P) === low);
    const last = M.problem(round.last);
    if (last) {
      const other = rest.filter(P => P.tags.type !== last.tags.type);
      if (other.length) rest = other;
    }
    const P = rest[Math.min(rest.length - 1, Math.floor(rand() * rest.length))];
    return { pid: P.id, rounds: Object.assign({}, state.rounds, { [key]: { seen, last: P.id } }) };
  }
  // 同じ問題のまま進め方を変えたとき、新しい進め方の一巡に入れる
  function enter(key, state, pid) {
    const r = state.rounds[key] || { seen: [] };
    return Object.assign({}, state.rounds, { [key]: { seen: r.seen, last: pid } });
  }
  // 最後まで終えた問題を、一巡に数える（途中でやめた問題は数えない）。key は roundKey
  function finish(key, state, pid) {
    const r = state.rounds[key];
    if (!r || r.seen.includes(pid)) return state.rounds;
    return Object.assign({}, state.rounds, { [key]: { seen: r.seen.concat(pid), last: r.last } });
  }
  // いま開いている問題が、一巡の何問目か
  function turnOf(key, state, pid) {
    const seen = (state.rounds[key] || { seen: [] }).seen, i = seen.indexOf(pid);
    return (i < 0 ? seen.length : i) + 1;
  }

  // クリアの目安
  function clear(c, state) {
    if (!c.clear) return null;
    const done = pool(c, state.scope).filter(P => {
      const r = state.problems[P.id];
      return r && (c.clear.count === 'self' ? r.doneIn.includes(c.id) : r.best === 3);
    });
    const star2 = done.filter(P => P.star >= 2).length;
    const { need, needStar2 } = c.clear;
    return { done: done.length, star2, need, needStar2, cleared: done.length >= need && star2 >= needStar2 };
  }

  PN.course = { course, isOpen, match, pool, way, nowWay, nowCourse, recommend, roundKey, next, enter, finish, turnOf, clear, bestOf };
})(typeof window !== 'undefined' ? window : globalThis);
