/*
 * store.js — 端末の中の記録（ブラウザの保存領域。使えないときはメモリ）
 * createStore は、自作の入試向けアプリの main.js から写した。
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const KEY = 'shoumei-navi:v1', VERSION = 1;

  function createStore(storageGetter) {
    const memory = new Map();
    const ls = () => { try { return storageGetter(); } catch { return null; } };
    return {
      get(k) { try { const s = ls(); if (!s) throw 0; const v = s.getItem(k); return v === null && memory.has(k) ? memory.get(k) : v; } catch { return memory.has(k) ? memory.get(k) : null; } },
      set(k, v) { try { const s = ls(); if (!s) throw 0; s.setItem(k, v); memory.delete(k); return true; } catch { memory.set(k, v); return false; } }
    };
  }
  let store = createStore(() => root.localStorage);

  const fresh = () => ({ v: VERSION, scope: null, problems: {}, items: {}, rounds: {}, current: null, way: null, course: null, mode: null, lastPid: null });
  const freshProblem = () => ({ best: 0, hintLast: null, hintPrev: null, nSelect: 0, nWatch: 0, doneIn: [] });
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);

  // 壊れた値・ちがう版は使わず、新しい記録で始める
  function clean(d) {
    const s = fresh();
    if (!isObj(d) || d.v !== VERSION) return s;
    if (PN.terms.SCOPES.some(x => x.id === d.scope)) s.scope = d.scope;
    if (PN.wayData.some(w => w.id === d.way)) s.way = d.way;
    if (PN.courseData.some(c => c.id === d.course && c.pick === 'random')) s.course = d.course;
    if (d.mode === 'watch' || d.mode === 'select') s.mode = d.mode;
    if (typeof d.lastPid === 'string') s.lastPid = d.lastPid;
    if (isObj(d.problems)) for (const [id, r] of Object.entries(d.problems)) {
      if (!isObj(r)) continue;
      const p = Object.assign(freshProblem(), r);
      p.best = [0, 1, 2, 3].includes(r.best) ? r.best : 0;
      ['hintLast', 'hintPrev'].forEach(k => { if (![0, 1, 2, 3, 4].includes(p[k])) p[k] = null; });
      ['nSelect', 'nWatch'].forEach(k => { if (!Number.isInteger(p[k]) || p[k] < 0) p[k] = 0; });
      p.doneIn = Array.isArray(r.doneIn) ? r.doneIn.filter(x => typeof x === 'string') : [];
      s.problems[id] = p;
    }
    if (isObj(d.items)) for (const [id, n] of Object.entries(d.items)) if (Number.isInteger(n) && n > 0) s.items[id] = n;
    if (isObj(d.rounds)) for (const [id, r] of Object.entries(d.rounds)) {
      if (isObj(r) && Array.isArray(r.seen)) s.rounds[id] = { seen: r.seen.filter(x => typeof x === 'string'), last: typeof r.last === 'string' ? r.last : null };
    }
    if (isObj(d.current) && typeof d.current.course === 'string' && typeof d.current.pid === 'string') s.current = { course: d.current.course, pid: d.current.pid };
    return s;
  }
  function load() {
    try { return clean(JSON.parse(store.get(KEY))); } catch { return fresh(); }
  }
  // 端末に残せたら true
  function save(state) {
    PN.store.persistent = store.set(KEY, JSON.stringify(state));
    return PN.store.persistent;
  }

  // 1問を終えたときの記録（保存はしない。元の値は変えない）
  function recordResult(state, courseId, result) {
    const s = JSON.parse(JSON.stringify(state));
    const p = s.problems[result.pid] = Object.assign(freshProblem(), s.problems[result.pid]);
    p.best = Math.max(p.best, result.status);
    if (result.mode === 'watch') { p.nWatch++; return s; }
    p.nSelect++;
    p.hintPrev = p.hintLast;
    p.hintLast = result.maxHint;
    if (result.status === 3 && courseId && !p.doneIn.includes(courseId)) p.doneIn.push(courseId);
    result.dictIds.forEach(id => { s.items[id] = (s.items[id] || 0) + 1; });
    s.lastPid = result.pid;
    return s;
  }

  PN.store = {
    KEY, load, save, recordResult, fresh, persistent: true,
    _use(getter) { store = createStore(getter); } // テスト用
  };
})(typeof window !== 'undefined' ? window : globalThis);
