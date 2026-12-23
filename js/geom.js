/*
 * geom.js — 点・辺・角のそろえ方と計算（DOM を使わない）
 * 自作の入試向けアプリの domain-model.js から写して直した。
 *
 * - 辺のキー: 's:' + 2点を並べかえたもの（AB と BA は同じ）。
 * - 角のキー: 頂点＋2本の「半直線」。同じ直線上・同じ向きの点は同じ半直線なので、
 *   ∠OAE と ∠CAB（O が AC 上、E が AB 上）は同じキーになる。
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const REL_TOL = 1e-6;

  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  function angleDeg(A, V, B) {
    const a1 = Math.atan2(A.y - V.y, A.x - V.x), a2 = Math.atan2(B.y - V.y, B.x - V.x);
    let d = Math.abs(a1 - a2) * 180 / Math.PI;
    if (d > 180) d = 360 - d;
    return d;
  }
  function lineIntersect(p1, p2, p3, p4) {
    const d = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
    if (Math.abs(d) < 1e-12) return null;
    const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / d;
    return { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
  }
  function relEq(a, b) { return Math.abs(a - b) <= REL_TOL * Math.max(1, Math.abs(a), Math.abs(b)); }

  // 要素の書き方: 'AB'（辺）、'∠ABC'（角）
  function parseEl(s) {
    const str = String(s);
    if (str[0] === '∠') return { kind: 'angle', a: str[1], v: str[2], b: str[3] };
    return { kind: 'side', p: str[0], q: str[1] };
  }
  const sideKey = (p, q) => 's:' + [p, q].sort().join('');

  // V から P へ向かう半直線の名前。同じ直線上・同じ向きの点は同じ名前になる
  function rayId(model, V, P) {
    for (let i = 0; i < model.lines.length; i++) {
      const ln = model.lines[i];
      if (ln.indexOf(V) < 0 || ln.indexOf(P) < 0) continue;
      const a = model.pts[ln[0]], b = model.pts[ln[ln.length - 1]];
      const v = model.pts[V], p = model.pts[P];
      const s = (p.x - v.x) * (b.x - a.x) + (p.y - v.y) * (b.y - a.y);
      return 'L' + i + (s > 0 ? '+' : '-');
    }
    return 'P' + P;
  }
  function angleKey(model, A, V, B) {
    return 'a:' + V + ':' + [rayId(model, V, A), rayId(model, V, B)].sort().join(',');
  }
  function elKey(model, s) {
    const e = parseEl(s);
    return e.kind === 'side' ? sideKey(e.p, e.q) : angleKey(model, e.a, e.v, e.b);
  }
  // 大きさ: 辺は長さ、角は度
  function measure(model, s) {
    const e = parseEl(s), P = model.pts;
    if (e.kind === 'side') return { dim: 'len', val: dist(P[e.p], P[e.q]) };
    return { dim: 'deg', val: angleDeg(P[e.a], P[e.v], P[e.b]) };
  }
  function numericEqual(model, s1, s2) {
    const m1 = measure(model, s1), m2 = measure(model, s2);
    return m1.dim === m2.dim && relEq(m1.val, m2.val);
  }
  // 三角形（点3つ）の辺・角のキー。i 番目の角は頂点 X[i] の角、辺 (i,j) は X[i]X[j]
  function triElems(model, X) {
    return {
      side: (i, j) => sideKey(X[i], X[j]),
      angle: i => angleKey(model, X[(i + 1) % 3], X[i], X[(i + 2) % 3])
    };
  }

  // 同じものの仲間分け
  class UnionFind {
    constructor() { this.p = new Map(); }
    find(x) {
      if (!this.p.has(x)) this.p.set(x, x);
      let r = x;
      while (this.p.get(r) !== r) r = this.p.get(r);
      return r;
    }
    union(a, b) { const ra = this.find(a), rb = this.find(b); if (ra !== rb) this.p.set(rb, ra); }
    same(a, b) { return a === b || this.find(a) === this.find(b); }
  }

  // データの図を、計算の関数が使う形に直す
  function modelOf(fig) {
    const pts = {};
    for (const k of Object.keys(fig.pts)) pts[k] = { x: fig.pts[k][0], y: fig.pts[k][1] };
    return { pts, lines: (fig.lines || []).map(s => s.split('')) };
  }

  /* データで、点の座標を式で書くための道具（点は [x, y]、y は上向き） */
  const at = {
    pol: (O, r, deg) => [O[0] + r * Math.cos(deg * Math.PI / 180), O[1] + r * Math.sin(deg * Math.PI / 180)],
    lerp: (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t],
    foot: (P, A, B) => {
      const dx = B[0] - A[0], dy = B[1] - A[1];
      const t = ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / (dx * dx + dy * dy);
      return [A[0] + dx * t, A[1] + dy * t];
    },
    inter: (A, B, C, D) => {
      const o = p => ({ x: p[0], y: p[1] }), r = lineIntersect(o(A), o(B), o(C), o(D));
      return [r.x, r.y];
    },
    len: (A, B) => Math.hypot(A[0] - B[0], A[1] - B[1])
  };

  PN.geom = {
    dist, cross, angleDeg, lineIntersect, relEq, parseEl, sideKey, rayId, angleKey, elKey,
    measure, numericEqual, triElems, UnionFind, modelOf, at
  };
})(typeof window !== 'undefined' ? window : globalThis);
