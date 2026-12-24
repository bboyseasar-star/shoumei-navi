/*
 * fig.js — 図（SVG の文字列を返す。DOM を使わない）
 * 文字の箱・重なりの判定・印の形は、自作の入試向けアプリの domain-renderer.js から写して直した。
 *
 * データの座標は y が上向き。画面の座標（y が下向き）への反転は fit の中の1か所だけで行う。
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const G = PN.geom;
  const W = 560, H = 400, BOX = { x0: 48, x1: 512, y0: 40, y1: 360 };
  const FONT = 22, R_NO = 11, R_GOAL = 12, OFF = 20;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f1 = v => Math.round(v * 10) / 10;
  const evClass = no => 'c-ev' + ((no - 1) % 3 + 1);

  /* ---------- 印の割り当て ---------- */
  // 辺・角のキー。平行も辺のキーを使う
  const markKey = (g, el) => G.elKey(g, el);

  // 斜線・弧の本数を、等しいものの仲間ごとに決める
  function tableOf(fig, facts) {
    const g = G.modelOf(fig), uf = new G.UnionFind(), order = [], par = [], table = {};
    const see = k => { if (!order.includes(k)) order.push(k); };
    facts.forEach(f => {
      if (f.kind === 'par') { par.push([markKey(g, f.l), markKey(g, f.r)]); return; }
      if ((f.kind !== 'side' && f.kind !== 'angle') || f.value) return;
      const a = markKey(g, f.l), b = f.r ? markKey(g, f.r) : a;
      if (a === b && f.r) return; // 共通な辺・角は本数を使わない
      see(a); see(b); uf.union(a, b);
    });
    const count = { s: [], a: [] };
    order.forEach(k => {
      const kind = k[0], rootKey = uf.find(k), list = count[kind];
      if (!list.includes(rootKey)) list.push(rootKey);
      const i = list.indexOf(rootKey);
      table[k] = kind === 's' ? { look: i < 3 ? 'tick' : 'ring', n: i < 3 ? i + 1 : i - 2 } : { look: i < 3 ? 'arc' : 'arcbar', n: i < 3 ? i + 1 : i - 2 };
    });
    table.par = {};
    let n = 0;
    par.forEach(([a, b]) => { const i = table.par[a] || table.par[b] || Math.min(++n, 3); table.par[a] = table.par[b] = i; });
    return table;
  }
  // 仮定の印を、事実の形に直す
  function givenFacts(fig) {
    return (fig.given || []).filter(x => x.t !== 'right').map(x => ({ kind: x.t, l: x.l, r: x.r, pairs: x.pairs }));
  }
  // 仮定 → その計画の行 → 結論への行 の順に、本数を決める（計画ごと。途中では変わらない）
  function markTable(P, planId) {
    const pl = P.plans.find(p => p.id === planId) || P.plans[0];
    return tableOf(P.fig, givenFacts(P.fig).concat(pl.steps.map(s => s.fact), pl.links.map(k => k.fact)));
  }
  // 比の辺。n は対応する辺の組の番号、part は比の前（0）か後（1）か
  const ratioEls = f => [].concat(...f.pairs.map((p, i) => p.map((el, part) => ({ el, look: 'ratio', n: i + 1, part }))));
  const ratioKey = (g, m) => markKey(g, m.el) + '/' + m.n;
  // 1つの事実が付ける印
  function factEls(P, f, table) {
    const g = G.modelOf(P.fig || P);
    if (f.kind === 'ratio') return ratioEls(f);
    if (f.kind === 'par') return [f.l, f.r].map(el => ({ el, look: 'par', n: table.par[markKey(g, el)] || 1 }));
    if (f.kind !== 'side' && f.kind !== 'angle') return [];
    const a = markKey(g, f.l), b = f.r ? markKey(g, f.r) : null;
    if (f.value) return (a === b ? [f.l] : [f.l, f.r]).map(el => ({ el, look: 'right', n: 1 }));
    if (a === b) return [{ el: f.l, look: 'common', n: 1 }];
    return (f.r ? [f.l, f.r] : [f.l]).map(el => Object.assign({ el }, table[markKey(g, el)]));
  }
  // 初めから付ける印
  function givenEls(fig, table) {
    const t = table || tableOf(fig, givenFacts(fig)), out = [];
    (fig.given || []).forEach(x => {
      if (x.t === 'right') out.push({ el: x.at, look: 'right', n: 1 });
      else out.push(...factEls(fig, { kind: x.t, l: x.l, r: x.r, pairs: x.pairs }, t));
    });
    return out;
  }
  // その問題で、これから出るかもしれない印の全部（置き場所を先に決めるため）
  function allMarks(P) {
    const c = P.conclusion, plans = {};
    P.plans.forEach(pl => {
      const list = [], table = markTable(P, pl.id);
      pl.steps.forEach(s => factEls(P, s.fact, table).forEach(m => list.push(Object.assign({ no: true }, m))));
      pl.links.slice(0, -1).forEach(k => factEls(P, k.fact, table).forEach(m => list.push(m)));
      plans[pl.id] = { marks: list, tris: [pl.tri.L, pl.tri.R] };
    });
    return {
      given: givenEls(P.fig, markTable(P)), plans,
      goal: ['ratio', 'tri', 'text'].includes(c.kind) ? [] : [c.l, c.r],
      ratio: c.kind === 'ratio' ? ratioEls(c) : [],
      goalTag: c.kind === 'tri' ? PN.model.factText(c) : null
    };
  }

  /* ---------- 座標 ---------- */
  function fit(fig) {
    const g = G.modelOf(fig), hidden = fig.hidden || [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const grow = (x, y) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); };
    Object.keys(g.pts).filter(k => !hidden.includes(k)).forEach(k => grow(g.pts[k].x, g.pts[k].y));
    const rad = c => G.dist(g.pts[c.c], g.pts[c.through]);
    (fig.circles || []).forEach(c => { const o = g.pts[c.c], r = rad(c); grow(o.x - r, o.y - r); grow(o.x + r, o.y + r); });
    const dx = Math.max(maxX - minX, 1e-6), dy = Math.max(maxY - minY, 1e-6);
    const s = Math.min((BOX.x1 - BOX.x0) / dx, (BOX.y1 - BOX.y0) / dy);
    const ox = (W - s * dx) / 2 - s * minX, oy = (H - s * dy) / 2 - s * minY;
    const map = p => ({ x: p.x * s + ox, y: H - (p.y * s + oy) });
    const px = {};
    for (const k of Object.keys(g.pts)) px[k] = map(g.pts[k]);
    return { px, s, map, g, circles: (fig.circles || []).map(c => ({ x: px[c.c].x, y: px[c.c].y, r: rad(c) * s })) };
  }

  /* ---------- 重なりの判定 ---------- */
  const CHIP_GAP = 8; // 三角形の名札と、線・印・ほかの札との空き
  function box(x, y, w, h) { return { x: x - w / 2, y: y - h / 2, w, h, cx: x, cy: y }; }
  const textBox = (x, y, text) => box(x, y, FONT * 0.62 * String(text).length + 4, FONT + 2);
  function boxesOverlap(a, b, gap) {
    const g = gap || 0;
    return a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
  }
  function segCross(a, b, c, d) {
    const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
    return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
  }
  function segHitsBox(p, q, b) {
    const inside = pt => pt.x > b.x && pt.x < b.x + b.w && pt.y > b.y && pt.y < b.y + b.h;
    if (inside(p) || inside(q)) return true;
    const c = [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }];
    for (let i = 0; i < 4; i++) if (segCross(p, q, c[i], c[(i + 1) % 4])) return true;
    return false;
  }
  function circleHitsBox(c, b) {
    const nx = Math.max(b.x, Math.min(c.x, b.x + b.w)), ny = Math.max(b.y, Math.min(c.y, b.y + b.h));
    const near = Math.hypot(nx - c.x, ny - c.y);
    const far = Math.max(...[[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([x, y]) => Math.hypot(x - c.x, y - c.y)));
    return near < c.r && far > c.r;
  }
  // 三角形 v（中もふくむ）が、箱に重なるか
  function triHitsBox(v, b) {
    if ([0, 1, 2].some(i => segHitsBox(v[i], v[(i + 1) % 3], b))) return true;
    const s = [0, 1, 2].map(i => G.cross(v[i], v[(i + 1) % 3], { x: b.cx, y: b.cy }));
    return s.every(x => x > 0) || s.every(x => x < 0);
  }
  const shrink = (b, d) => ({ x: b.x + d, y: b.y + d, w: b.w - 2 * d, h: b.h - 2 * d });
  const inBox = (p, b, m) => p.x > b.x - m && p.x < b.x + b.w + m && p.y > b.y - m && p.y < b.y + b.h + m;
  function segDist(c, p, q) {
    const vx = q.x - p.x, vy = q.y - p.y, L2 = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((c.x - p.x) * vx + (c.y - p.y) * vy) / L2));
    return Math.hypot(c.x - (p.x + vx * t), c.y - (p.y + vy * t));
  }

  /* ---------- 角の形 ---------- */
  function wedge(A, V, B) {
    const a1 = Math.atan2(A.y - V.y, A.x - V.x);
    let d = Math.atan2(B.y - V.y, B.x - V.x) - a1;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    return { a1, d };
  }
  // 弧の半径。角が小さいときは大きく、短い辺からははみ出さない
  function arcR(A, V, B) {
    const deg = Math.abs(wedge(A, V, B).d) * 180 / Math.PI;
    const base = deg < 35 ? 38 : deg >= 100 ? 22 : 28;
    return Math.max(14, Math.min(base, 0.45 * Math.min(G.dist(A, V), G.dist(B, V))));
  }
  // 要素の、画面での形
  function geo(px, el) {
    const e = G.parseEl(el);
    if (e.kind === 'side') return { side: true, a: px[e.p], b: px[e.q] };
    const A = px[e.a], V = px[e.v], B = px[e.b];
    return { side: false, A, V, B, r: arcR(A, V, B) };
  }

  /* 円の弧。'⌒BC' は短いほうの弧、'⌒AB/C' は点Cをふくまないほうの弧（半円は必ずこの形で書く）。
   * 返す d は、始めの点から終わりの点までの角（画面の向き） */
  const isArc = el => /^⌒[A-Z]{2}(\/[A-Z])?$/.test(el || '');
  function arcOf(fig, px, el) {
    const m = /^⌒([A-Z])([A-Z])(?:\/([A-Z]))?$/.exec(el);
    const c = m && (fig.circles || []).find(x => [m[1], m[2], m[3] || m[1]].every(p => p === x.through || x.on.includes(p)));
    if (!c) return null;
    const O = px[c.c], at = p => Math.atan2(px[p].y - O.y, px[p].x - O.x), turn = 2 * Math.PI;
    const w = wedge(px[m[1]], O, px[m[2]]), half = Math.abs(Math.abs(w.d) - Math.PI) < 1e-6;
    let d = w.d;
    if (m[3]) { // 点が、いまの向きの弧の上にあれば、反対まわりにする
      const s = Math.sign(d), x = ((at(m[3]) - w.a1) * s % turn + turn) % turn;
      if (x < Math.abs(d)) d -= s * turn;
    } else if (half) return null;
    return { O, r: G.dist(O, px[m[1]]), a1: w.a1, d };
  }
  function circleArc(a) {
    const p = t => `${f1(a.O.x + a.r * Math.cos(t))} ${f1(a.O.y + a.r * Math.sin(t))}`;
    return `M ${p(a.a1)} A ${f1(a.r)} ${f1(a.r)} 0 ${Math.abs(a.d) > Math.PI + 1e-6 ? 1 : 0} ${a.d > 0 ? 1 : 0} ${p(a.a1 + a.d)}`;
  }

  /* 比の辺を引く場所。同じ直線で重なる辺は、長いほうを外側へずらす */
  function ratioLanes(g, px, visible, marks) {
    const out = {}, list = [], C = { x: 0, y: 0 };
    visible.forEach(k => { C.x += px[k].x / visible.length; C.y += px[k].y / visible.length; });
    marks.forEach(m => {
      const key = ratioKey(g, m); let it = out[key];
      if (!it) { const { a, b } = geo(px, m.el); it = out[key] = { key, n: m.n, a0: a, b0: b, L: G.dist(a, b), wide: false }; list.push(it); }
      if (m.wide) it.wide = true;
    });
    const meet = (p, q) => {
      const ux = (p.b0.x - p.a0.x) / p.L, uy = (p.b0.y - p.a0.y) / p.L, t = v => (v.x - p.a0.x) * ux + (v.y - p.a0.y) * uy;
      const off = v => Math.abs((v.x - p.a0.x) * uy - (v.y - p.a0.y) * ux);
      if (off(q.a0) > 1 || off(q.b0) > 1) return false;
      const s = [t(q.a0), t(q.b0)];
      return Math.min(p.L, Math.max(...s)) - Math.max(0, Math.min(...s)) > 1;
    };
    list.sort((p, q) => p.L - q.L).forEach((p, i) => {
      const used = list.slice(0, i).filter(q => meet(p, q)).map(q => q.lane);
      p.lane = 0; while (used.includes(p.lane)) p.lane++;
      let nx = -(p.b0.y - p.a0.y) / p.L, ny = (p.b0.x - p.a0.x) / p.L;
      const s = (C.x - p.a0.x) * nx + (C.y - p.a0.y) * ny;
      if (s > 0 || (Math.abs(s) < 1e-6 && ny > 0)) { nx = -nx; ny = -ny; }
      p.a = { x: p.a0.x + nx * 10 * p.lane, y: p.a0.y + ny * 10 * p.lane };
      p.b = { x: p.b0.x + nx * 10 * p.lane, y: p.b0.y + ny * 10 * p.lane };
    });
    return { map: out, list };
  }

  /* ---------- 置き場所（問題ごとに1回だけ決める） ---------- */
  function layout(fig, all) {
    const f = fit(fig), px = f.px, g = f.g;
    const segs = fig.segs.map(s => [px[s[0]], px[s[1]]]);
    const visible = Object.keys(px).filter(k => !(fig.hidden || []).includes(k));
    const planList = Object.values(all.plans || {});
    const every = all.given.concat(...planList.map(p => p.marks));
    const inCanvas = b => b.x >= 2 && b.y >= 2 && b.x + b.w <= W - 2 && b.y + b.h <= H - 2;

    // 斜線などの場所（辺の中央。点・ほかの線と重なるときだけずらす）
    const at = {};
    every.filter(m => m.el[0] !== '∠').forEach(m => {
      const k = markKey(g, m.el);
      if (at[k]) return;
      const { a, b } = geo(px, m.el), L = G.dist(a, b);
      const score = t => {
        const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        const near = Math.min(...visible.map(v => G.dist(px[v], p)));
        const other = segs.filter(([s, e]) => Math.abs(G.cross(a, b, s)) / L > 1 || Math.abs(G.cross(a, b, e)) / L > 1).map(([s, e]) => segDist(p, s, e));
        return Math.max(0, 20 - near) * 3 + Math.max(0, 14 - Math.min(99, ...other)) * 3 + Math.abs(t - 0.5) * 30;
      };
      at[k] = [0.5, 0.42, 0.58, 0.35, 0.65].sort((x, y) => score(x) - score(y))[0];
    });
    const parAt = { a: 0.4 };
    const isRatio = m => m.look === 'ratio', wide = m => Object.assign({ wide: true }, m);
    const ratio = ratioLanes(g, px, visible, all.given.filter(isRatio).concat(...planList.map(p => p.marks.filter(isRatio).map(wide)), (all.ratio || []).map(wide)));
    const lanes = ratio.list.filter(r => r.lane).map(r => [r.a, r.b]);

    // 印がふさぐ場所
    function solid(marks) {
      const boxes = [], dots = [];
      marks.forEach(m => {
        const q = geo(px, m.el);
        if (q.side) {
          const par = m.look === 'par', t = par ? parAt.a : at[markKey(g, m.el)];
          const p = { x: q.a.x + (q.b.x - q.a.x) * t, y: q.a.y + (q.b.y - q.a.y) * t };
          if (m.look === 'tick' || m.look === 'ring' || par) boxes.push(box(p.x, p.y, 16 + 5 * m.n, 16 + 5 * m.n));
        } else {
          const w = wedge(q.A, q.V, q.B), out = m.look === 'common' ? 30 : m.look === 'right' ? 21 : q.r + (m.look === 'arc' ? (m.n - 1) * 6 : 3);
          for (let i = 0; i <= 8; i++) for (const r of m.look === 'right' ? [out, 17, out * 0.6, 7] : [out, out * 0.6]) dots.push({ x: q.V.x + r * Math.cos(w.a1 + w.d * i / 8), y: q.V.y + r * Math.sin(w.a1 + w.d * i / 8) });
        }
      });
      return { boxes, dots };
    }

    const tag = all.goalTag ? (() => { const w = 15 * 1.02 * (all.goalTag.length + 2) + 16; return box(536 - w / 2, 28, w, 28); })() : null;
    const placed = tag ? [tag] : [];

    // 点の名前: 線からいちばん離れた向きから順に試す
    const S0 = solid(every), names = [];
    const blocked = b => !inCanvas(b) || placed.some(x => boxesOverlap(x, b, 3)) || segs.concat(lanes).some(([p, q]) => segHitsBox(p, q, shrink(b, 1.5))) ||
      f.circles.some(c => circleHitsBox(c, shrink(b, 1.5))) || S0.boxes.some(x => boxesOverlap(x, b, 1)) || S0.dots.some(d => inBox(d, b, 2)) ||
      visible.some(k => inBox(px[k], b, 3));
    for (const k of visible) {
      const p = px[k], dirs = [];
      segs.forEach(([s, e]) => {
        if (segDist(p, s, e) > 0.5) return;
        if (G.dist(p, s) > 1) dirs.push(Math.atan2(s.y - p.y, s.x - p.x));
        if (G.dist(p, e) > 1) dirs.push(Math.atan2(e.y - p.y, e.x - p.x));
      });
      f.circles.forEach(c => {
        if (Math.abs(G.dist(p, c) - c.r) < 1) { const t = Math.atan2(p.y - c.y, p.x - c.x); dirs.push(t + Math.PI / 2, t - Math.PI / 2); }
      });
      const cands = [];
      for (let i = 0; i < 24; i++) {
        const t = -Math.PI + i * Math.PI / 12;
        const gap = dirs.length ? Math.min(...dirs.map(d => { const x = Math.abs(t - d) % (2 * Math.PI); return x > Math.PI ? 2 * Math.PI - x : x; })) : Math.PI;
        cands.push({ t, gap });
      }
      cands.sort((a, b) => b.gap - a.gap);
      let best = null;
      for (const r of [18, 24, 30, 36]) {
        for (const c of cands) {
          const b = textBox(p.x + Math.cos(c.t) * r, p.y + Math.sin(c.t) * r, k);
          if (!blocked(b)) { best = b; break; }
        }
        if (best) break;
      }
      if (!best) best = Object.assign(textBox(p.x + Math.cos(cands[0].t) * 18, p.y + Math.sin(cands[0].t) * 18, k), { bad: true });
      placed.push(best);
      names.push({ key: k, box: best });
    }

    // 札の置き場所を、いちばん無理のない所に決める
    // 直角の印は弧より小さいので、その番号は角の頂点の近くから探す（r0）
    function pick(el, w, h, busy, sol, bad, r0) {
      const q = geo(px, el), cands = [], rr = Math.max(w, h) / 2;
      if (q.side) {
        const L = G.dist(q.a, q.b), ux = (q.b.x - q.a.x) / L, uy = (q.b.y - q.a.y) / L;
        const k0 = markKey(g, el), t0 = at[k0] || 0.5;
        for (let i = -6; i <= 6; i++) for (const sgn of [1, -1]) for (const ex of [0, 6, 14]) {
          const s = t0 * L + i * 24;
          if (s < L * 0.08 || s > L * 0.92) continue;
          const off = OFF + ex + (w > 30 ? 4 + 8 * Math.abs(uy) : 0);
          cands.push({ x: q.a.x + ux * s - uy * off * sgn, y: q.a.y + uy * s + ux * off * sgn, c: Math.abs(i) * 5 + ex });
        }
      } else {
        const a = wedge(q.A, q.V, q.B);
        for (let ex = -4; ex <= (w > 30 ? 36 : 96); ex += 4) for (const v of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) {
          const r = (r0 || q.r) + OFF + ex + (w > 30 ? 8 : 0), t = a.a1 + a.d * v;
          cands.push({ x: q.V.x + r * Math.cos(t), y: q.V.y + r * Math.sin(t), c: Math.abs(ex) * 0.6 +Math.abs(v - 0.5) * 30 });
        }
        // 番号は必ず角の内側。「共通」の札だけは、入らないときに弧のすぐ外側へ置いてよい
        if (w > 30) for (const ex of [0, 8, 16, 26, 38]) for (const e of [0, 1]) for (const o of [0.35, 0.55, 0.8, 1.1, 1.5]) {
          const r = q.r + ex + 4, t = a.a1 + (e ? a.d + Math.sign(a.d) * o : -Math.sign(a.d) * o);
          cands.push({ x: q.V.x + r * Math.cos(t), y: q.V.y + r * Math.sin(t), c: 34 + ex + o * 10 });
        }
      }
      let best = null;
      cands.forEach(p => {
        const b = box(p.x, p.y, w, h);
        if (!inCanvas(b) || busy.some(x => boxesOverlap(x, b, 2)) || sol.boxes.some(x => boxesOverlap(x, b, 0))) return;
        let c = p.c;
        segs.forEach(([s, e]) => { const d = w > 30 ? (segHitsBox(s, e, b) ? 0 : 99) : segDist(p, s, e); if (d < rr + 1) c += 40; });
        if (w > 30) ratio.list.forEach(r => { if (segHitsBox(r.a, r.b, b)) c += 30; });
        f.circles.forEach(o => { if (circleHitsBox(o, b)) c += 40; });
        sol.dots.forEach(d => { if (inBox(d, b, 0)) c += 12; });
        if (!best || c < best.c) best = Object.assign(b, { c });
      });
      if (!best) { bad.push(el); best = Object.assign(box(cands[0].x, cands[0].y, w, h), { bad: true }); }
      busy.push(best);
      return best;
    }
    // 比の札は、その線の上に置く（どの線の番号かが、はっきりわかる）
    function pickRatio(it, busy, sol, bad) {
      const w = it.wide ? 44 : 22, h = 22, ux = (it.b.x - it.a.x) / it.L, uy = (it.b.y - it.a.y) / it.L, reach = Math.abs(ux) * w / 2 + Math.abs(uy) * h / 2;
      const others = segs.filter(([s, e]) => [s, e].some(v => Math.abs((v.x - it.a0.x) * uy - (v.y - it.a0.y) * ux) > 1));
      const rest = ratio.list.filter(r => r !== it);
      let best = null;
      for (let i = 1; i < 20; i++) for (const off of [0, 16, -16, 24, -24]) {
        const t = i / 20, b = box(it.a.x + ux * it.L * t - uy * off, it.a.y + uy * it.L * t + ux * off, w, h);
        if (!inCanvas(b) || busy.some(x => boxesOverlap(x, b, 2)) || sol.boxes.some(x => boxesOverlap(x, b, 0)) || visible.some(k => inBox(px[k], b, 1))) continue;
        let c = Math.abs(t - 0.5) * 40 + Math.abs(off) * 1.5 + (!off && it.L < reach * 2 + 24 ? 30 : 0);
        others.forEach(([s, e]) => { if (segHitsBox(s, e, b)) c += 40; });
        const foot = { x: it.a.x + ux * it.L * t, y: it.a.y + uy * it.L * t };
        rest.forEach(r => { if (segHitsBox(r.a, r.b, b)) c += 14; if (off && segCross(foot, { x: b.cx, y: b.cy }, r.a, r.b)) c += 40; }); // ほかの組の線の向こう側には置かない
        f.circles.forEach(o => { if (circleHitsBox(o, b)) c += 30; });
        sol.dots.forEach(d => { if (inBox(d, b, 0)) c += 3; });
        if (!best || c < best.c) best = Object.assign(b, { c });
      }
      if (!best) { bad.push('比' + it.key); best = Object.assign(box((it.a.x + it.b.x) / 2, (it.a.y + it.b.y) / 2, w, h), { bad: true }); }
      busy.push(best);
      return best;
    }
    const bad = names.filter(n => n.box.bad).map(n => n.key), goal = {}, plans = {};
    // 置ける場所が少ないものから決める: 角の番号 → 「？」 → 辺の番号 → 比の札 → 「共通」の札
    const ids = Object.keys(all.plans || {}), isAng = m => m.el[0] === '∠';
    const numbers = (pl, busy, sol, badge, on) => pl.marks.filter(m => m.no && !isRatio(m) && isAng(m) === on).forEach(m => { const k = markKey(g, m.el); (badge[k] = badge[k] || []).push(pick(m.el, R_NO * 2, R_NO * 2, busy, sol, bad, m.look === 'right' ? 15 : 0)); });
    const goals = busy => all.goal.forEach(el => { const k = markKey(g, el); if (!goal[k]) placed.push(goal[k] = pick(el, R_GOAL * 2, R_GOAL * 2, busy, S0, bad)); });
    if (!ids.length) goals(placed.slice());
    for (const id of ids) {
      const pl = all.plans[id], busy = placed.slice(), sol = solid(all.given.concat(pl.marks)), badge = {}, tags = {}, chips = [];
      numbers(pl, busy, sol, badge, true); goals(busy); numbers(pl, busy, sol, badge, false);
      const tagsOf = {};
      ratio.list.forEach(it => { tagsOf[it.key] = pickRatio(it, busy, sol, bad); });
      pl.marks.filter(m => m.look === 'common').forEach(m => { tags[markKey(g, m.el)] = pick(m.el, 36, 22, busy, sol, bad); });
      if (pl.tris.length) chips.push(...chipPair(pl.tris, busy, sol, bad));
      plans[id] = { badge, tags, chips, ratio: tagsOf };
    }
    // 三角形の名前の札2つ。どちらの三角形にも重ならず、自分の三角形に近い側へ置く。置く順は、無理の少ないほう
    function chipPair(tris, busy, sol, badList) {
      const at = [[0, 1], [1, 0]].map(order => {
        const used = busy.slice(), out = [];
        order.forEach(i => { used.push(out[i] = chipBox(tris[i], tris[1 - i], used, sol)); });
        return out;
      }).sort((a, b) => a[0].k + a[1].k - b[0].k - b[1].k)[0];
      at.forEach((b, i) => { if (b.bad) badList.push('△' + tris[i]); });
      busy.push(...at);
      return at;
    }
    function chipBox(t, other, busy, sol) {
      const corner = s => s.split('').map(k => px[k]), own = corner(t), opp = corner(other), c = { x: (own[0].x + own[1].x + own[2].x) / 3, y: (own[0].y + own[1].y + own[2].y) / 3 };
      let best = null;
      // 線・印・ほかの札・点から gap 以上はなれているか（比の線は太いので、その半分も足す）
      const roomy = (b, gap) => { const r = shrink(b, -gap), wide = shrink(b, -gap - 2.5);
        return !(segs.some(([s, e]) => segHitsBox(s, e, r)) || ratio.list.some(q => segHitsBox(q.a, q.b, wide)) || busy.some(o => boxesOverlap(o, b, gap)) || sol.boxes.some(o => boxesOverlap(o, b, gap)) || sol.dots.some(d => inBox(d, b, gap)) || f.circles.some(o => circleHitsBox(o, r)) || visible.some(v => inBox(px[v], b, gap))); };
      const tryAt = (x, y, cost, gap) => {
        const b = box(x, y, 68, 26);
        if (gap && !roomy(b, gap)) return;
        if (!inCanvas(b) || busy.some(o => boxesOverlap(o, b, 2)) || sol.boxes.some(o => boxesOverlap(o, b, 0)) || triHitsBox(own, b) || triHitsBox(opp, b) || visible.some(k => inBox(px[k], b, 5))) return;
        const p = { x, y }, near = v => Math.min(...[0, 1, 2].map(i => segDist(p, v[i], v[(i + 1) % 3])));
        let k = cost + Math.max(0, 16 - (near(opp) - near(own))) * 2;
        segs.concat(lanes).forEach(([s, e]) => { if (segHitsBox(s, e, b)) k += 60; });
        f.circles.forEach(o => { if (circleHitsBox(o, b)) k += 30; });
        sol.dots.forEach(d => { if (inBox(d, b, 2)) k += 40; });
        if (!best || k < best.k) best = Object.assign(b, { k });
      };
      // 十分な空き（CHIP_GAP）のある所から選ぶ。無ければ、空きを小さくして探し直す
      for (const gap of [CHIP_GAP, 5, 0]) for (let i = 0; i < 3 && (i || !best); i++) {
        const a = own[i], b = own[(i + 1) % 3], L = G.dist(a, b);
        let nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
        if ((c.x - a.x) * nx + (c.y - a.y) * ny > 0) { nx = -nx; ny = -ny; }
        const half = Math.abs(nx) * 34 + Math.abs(ny) * 13; // 札のふちが、辺にふれない距離
        for (let u = 0.05; u < 1; u += 0.05) for (const d of [5, 9, 14, 20, 24, 28, 33, 38, 44, 50, 57, 64]) tryAt(a.x + (b.x - a.x) * u + nx * (half + d), a.y + (b.y - a.y) * u + ny * (half + d), d + Math.abs(u - 0.5) * 12, gap);
      }
      return best || Object.assign(box(c.x, c.y, 68, 26), { bad: true, k: 999 });
    }
    return { px, map: f.map, s: f.s, g, circles: f.circles, segs, names, at, goal, ratio: ratio.map, goalTag: tag, plans, bad, visible, W, H };
  }

  /* ---------- 図の部品 ---------- */
  const lineEl = (a, b, cls, x) => `<line class="${cls}" x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}"${x || ''}/>`;
  const LEN1 = ' pathLength="1"';
  function tick(a, b, n, t) {
    const L = G.dist(a, b) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, mx = a.x + (b.x - a.x) * t, my = a.y + (b.y - a.y) * t;
    const c = Math.cos(Math.PI / 3) * 9, s = Math.sin(Math.PI / 3) * 9, vx = ux * c - uy * s, vy = uy * c + ux * s;
    let out = '';
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 7, x = mx + ux * o, y = my + uy * o;
      out += lineEl({ x: x - vx, y: y - vy }, { x: x + vx, y: y + vy }, 'mk', LEN1);
    }
    return out;
  }
  function arcPath(A, V, B, r) {
    const { a1, d } = wedge(A, V, B), a3 = a1 + d;
    return `M ${f1(V.x + r * Math.cos(a1))} ${f1(V.y + r * Math.sin(a1))} A ${f1(r)} ${f1(r)} 0 0 ${d > 0 ? 1 : 0} ${f1(V.x + r * Math.cos(a3))} ${f1(V.y + r * Math.sin(a3))}`;
  }
  const sector = (A, V, B, r, cls) => `<path class="${cls}" d="${arcPath(A, V, B, r)} L ${f1(V.x)} ${f1(V.y)} Z"/>`;
  function angleMark(q, n) {
    let s = '';
    for (let i = 0; i < n; i++) s += `<path class="mk"${LEN1} d="${arcPath(q.A, q.V, q.B, q.r + i * 6)}"/>`;
    return s;
  }
  function rightMark(q) {
    const u = P => { const L = G.dist(P, q.V) || 1; return { x: (P.x - q.V.x) / L, y: (P.y - q.V.y) / L }; };
    const s = 15, a = u(q.A), b = u(q.B), V = q.V;
    return `<path class="mk mk-r"${LEN1} d="M ${f1(V.x + a.x * s)} ${f1(V.y + a.y * s)} L ${f1(V.x + (a.x + b.x) * s)} ${f1(V.y + (a.y + b.y) * s)} L ${f1(V.x + b.x * s)} ${f1(V.y + b.y * s)}"/>`;
  }
  function parallelArrow(a, b, n) {
    const ang = Math.atan2(b.y - a.y, b.x - a.x), z = 12, mx = a.x + (b.x - a.x) * 0.4, my = a.y + (b.y - a.y) * 0.4;
    let s = '';
    for (let i = 0; i < n; i++) {
      const cx = mx + Math.cos(ang) * i * 7, cy = my + Math.sin(ang) * i * 7;
      const p = t => `${f1(cx - z * Math.cos(ang + t))} ${f1(cy - z * Math.sin(ang + t))}`;
      s += `<path class="mk"${LEN1} d="M ${p(-Math.PI / 6)} L ${f1(cx)} ${f1(cy)} L ${p(Math.PI / 6)}"/>`;
    }
    return s;
  }
  // 比の辺: 1組目は実線、2組目は破線、3組目は二重線
  function ratioLine(a, b, n) {
    const k = (n - 1) % 3;
    if (k < 2) return lineEl(a, b, 'rt' + (k ? ' rt-dash' : ''));
    const L = G.dist(a, b) || 1, nx = -(b.y - a.y) / L * 3, ny = (b.x - a.x) / L * 3;
    return [1, -1].map(s => lineEl({ x: a.x + nx * s, y: a.y + ny * s }, { x: b.x + nx * s, y: b.y + ny * s }, 'rt rt-dbl')).join('');
  }
  const svgText = (x, y, t, cls) => `<text class="${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="middle" dominant-baseline="central">${esc(t)}</text>`;
  const badge = (b, no) => `<g class="badge ${evClass(no)}"><circle cx="${f1(b.cx)}" cy="${f1(b.cy)}" r="${R_NO}"/>${svgText(b.cx, b.cy, no, 'bt')}</g>`;
  // 対応する辺の組の札。証明の行の番号（丸い①②）とまぎれないように、カタカナと別の色にする
  const GROUP = ['ア', 'イ', 'ウ'];
  const square = (x, y, n) => `<g class="sq c-grp"><rect x="${f1(x - 11)}" y="${f1(y - 11)}" width="22" height="22" rx="5"/>${svgText(x, y, GROUP[n - 1], 'st')}</g>`;
  // 「？」か、示したあとのチェック
  const goalMark = (x, y, done, r) => `<g class="goal-b${done ? ' done' : ''}"><circle cx="${f1(x)}" cy="${f1(y)}" r="${r || R_GOAL}"/>${done ? `<path class="goal-ck" d="M ${f1(x - 5)} ${f1(y)} l 4 4 l 7 -8"/>` : svgText(x, y, '？', 'gq')}</g>`;
  /* 比の札。四角の組の名前（ア・イ）と、行の番号（丸）か「？」をつなげて出す。r = {n, no, goal, done, fresh} */
  function ratioTag(x, y, r) {
    const side = r.no || r.goal, d = r.n && side ? 11 : 0;
    const right = r.goal ? goalMark(x + d, y, r.done, 11) : r.no ? badge({ cx: x + d, cy: y }, r.no) : '';
    return `<g class="rtag${r.fresh ? ' pop' : ''}">${r.n ? square(x - d, y, r.n) : ''}${right}</g>`;
  }
  /* 印のうち比のものを、辺と組ごとに1つへまとめる */
  function ratioMarks(g, marks) {
    const out = {};
    marks.filter(m => m.part !== undefined).forEach(m => {
      const n = m.group || m.n, key = markKey(g, m.el) + '/' + n, r = out[key] = out[key] || { key, el: m.el, part: m.part, slot: n, n: 0 };
      if (m.n) r.n = m.n;
      if (m.look === 'goal') Object.assign(r, { goal: true, done: m.done }); else r.no = m.no;
    });
    return Object.values(out);
  }
  const commonTag = b => `<g class="ctag"><rect x="${f1(b.x)}" y="${f1(b.y)}" width="${b.w}" height="${b.h}" rx="6"/>${svgText(b.cx, b.cy, '共通', 'ct')}</g>`;

  // 1つの印（q は画面での形、t は辺の中での場所）
  function drawMark(m, q, t) {
    switch (m.look) {
      case 'tick': return tick(q.a, q.b, m.n, t);
      case 'ring': return `<circle class="mk" cx="${f1(q.a.x + (q.b.x - q.a.x) * t)}" cy="${f1(q.a.y + (q.b.y - q.a.y) * t)}" r="${4 + 2 * m.n}"/>`;
      case 'arc': return angleMark(q, m.n);
      case 'arcbar': {
        const w = wedge(q.A, q.V, q.B), a = w.a1 + w.d / 2, p = r => ({ x: q.V.x + r * Math.cos(a), y: q.V.y + r * Math.sin(a) });
        return angleMark(q, 1) + lineEl(p(q.r - 5), p(q.r + 5), 'mk', LEN1);
      }
      case 'right': return rightMark(q);
      case 'par': return parallelArrow(q.a, q.b, m.n);
      case 'ratio': return ratioLine(q.a, q.b, m.n);
      case 'common': return q.side ? lineEl(q.a, q.b, 'band') : sector(q.A, q.V, q.B, Math.max(q.r, 26), 'fan');
      default: return '';
    }
  }
  const colorOf = m => (m.no ? evClass(m.no) : m.role === 'row' ? 'c-ink' : 'c-given');

  // 「見る」の、いま出た行の辺や角に引く、うすい色の帯（証明欄の、いまの行の帯と同じ色）
  const curBand = q => (q.a ? lineEl(q.a, q.b, 'cur-ln') : sector(q.A, q.V, q.B, q.r + 9, 'cur-fan'));

  /* 図の全体。opt = {marks, glow:[辺・角・△], tris:[{v, name, slot}], plan, dim, idPrefix, fresh（いま決まった行の番号）, cur（強くする行の番号）, label} */
  function svg(fig, L, opt) {
    const o = opt || {}, px = L.px, id = o.idPrefix || 'fig', marks = o.marks || [];
    const slots = L.plans[o.plan] || { badge: {}, tags: {}, chips: [], ratio: {} }, used = {};
    const poly = t => t.split('').map(k => `${f1(px[k].x)},${f1(px[k].y)}`).join(' ');
    let low = '', edge = '', mid = '', top = '', tagsTop = '', rat = '', ratTags = '';

    // 外わくは、細い黒い線にする（「？」の点線や、比の組の色・破線とまぎれないように。三角形は塗りと札でわかる）
    (o.tris || []).forEach((t, i) => { const c = t.cls || (i ? 'b' : 'a'); low += `<polygon class="tint tri-${c}" points="${poly(t.v)}"/>`; edge += `<polygon class="tri tri-${c} thin edge-only" points="${poly(t.v)}"/>`; });
    (fig.tint || []).forEach((t, i) => { low += `<polygon class="tint tri-${i ? 'b' : 'a'}" points="${poly(t)}"/>`; });
    const glowEls = [].concat(...(o.glow || []).map(e => (e[0] === '△' ? [e[1] + e[2], e[2] + e[3], e[3] + e[1]] : [e])));
    let core = '';
    glowEls.forEach(e => {
      if (e[0] === '•') { const p = px[e[2]], n = +e[1]; low += `<circle class="glow-v v${n}" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${13 + 7 * n}"/>`; return; } // 対応する頂点。組ごとに、色と大きさを変える
      if (e[0] === '~') { low += lineEl(px[e[1]], px[e[2]], 'glow soft'); return; } // 関わる線は、うすく光らせる
      if (isArc(e)) { const d = circleArc(arcOf(fig, px, e)); low += `<path class="glow glow-arcb" d="${d}"/>`; core += `<path class="glow-arc" d="${d}"/>`; return; }
      const q = geo(px, e);
      if (q.side) { low += lineEl(q.a, q.b, 'glow'); core += lineEl(q.a, q.b, 'glow-core'); }
      else { low += sector(q.A, q.V, q.B, q.r + 8, 'glow-fan'); core += `<path class="glow-arc" d="${arcPath(q.A, q.V, q.B, q.r)}"/>`; }
    });
    let shape = L.circles.map(c => `<circle class="circ" cx="${f1(c.x)}" cy="${f1(c.y)}" r="${f1(c.r)}"/>`).join('');
    (fig.arcs || []).forEach(a => { shape += `<path class="arc-bold" d="${arcPath(px[a.from], px[a.c], px[a.to], G.dist(px[a.c], px[a.from]))}"/>`; });
    shape += L.segs.map(([a, b]) => lineEl(a, b, 'ln')).join('');

    marks.forEach(m => {
      const now = !!o.cur && m.no === o.cur, cls = colorOf(m) + (now ? ' cur' : '') + (o.fresh && m.no === o.fresh ? ' fresh' : '');
      if (m.look === 'goalTag') {
        const b = L.goalTag;
        tagsTop += `<g class="gtag${m.done ? ' done' : ''}"><rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${b.h}" rx="8"/>${svgText(b.cx, b.cy, (m.done ? '✓ ' : '？ ') + m.text, 'gt')}</g>`;
        return;
      }
      if (m.part !== undefined) return; // 比の辺は、下でまとめて描く
      if (m.look === 'circ') { mid += `<g class="m ${cls}"><path class="arc-row" d="${circleArc(arcOf(fig, px, m.el))}"/></g>`; return; }
      const k = markKey(L.g, m.el), q = geo(px, m.el);
      if (m.look === 'goal') {
        const b = L.goal[k], c = m.done ? ' done' : '';
        mid += q.side ? lineEl(q.a, q.b, 'goal-ln' + c) : `<path class="goal-ln${c}" d="${arcPath(q.A, q.V, q.B, q.r)}"/>`;
        tagsTop += goalMark(b.cx, b.cy, m.done);
        return;
      }
      const s = `<g class="m ${cls}">${drawMark(m, q, L.at[k] || 0.5)}</g>`;
      if (now) low += curBand(q);
      if (m.look === 'common') mid += s; else top += s;
      if (m.look === 'common') { const b = slots.tags[k]; tagsTop += b ? commonTag(b) : ''; }
      if (m.no) {
        const i = used[k] = (used[k] === undefined ? 0 : used[k] + 1), b = (slots.badge[k] || [])[i];
        // 弧から離れた番号は、細い線で弧とつなぐ
        if (b && !q.side && G.dist(q.V, { x: b.cx, y: b.cy }) > q.r + 36) {
          const D = G.dist(q.V, { x: b.cx, y: b.cy }), u = r => ({ x: q.V.x + (b.cx - q.V.x) / D * r, y: q.V.y + (b.cy - q.V.y) / D * r });
          top += `<g class="m ${evClass(m.no)}">${lineEl(u(q.r + 2), u(D - R_NO), 'lead')}</g>`;
        }
        if (b) tagsTop += badge(b, m.no).replace('class="badge', `class="${o.fresh === m.no ? 'pop ' : ''}badge${now ? ' cur' : ''}`);
      }
    });
    ratioMarks(L.g, marks).forEach(r => {
      const it = L.ratio[r.key], b = slots.ratio[r.key], fresh = !!o.fresh && r.no === o.fresh;
      if (!it || !b) return;
      if (o.cur && r.no === o.cur) low += curBand({ a: it.a, b: it.b });
      rat += r.n ? `<g class="m c-grp${fresh ? ' fresh' : ''}">${ratioLine(it.a, it.b, r.n)}</g>` : lineEl(it.a, it.b, 'goal-ln');
      ratTags += ratioTag(b.cx, b.cy,Object.assign({}, r, { fresh }));
    });
    (o.tris || []).forEach((t, i) => {
      const b = slots.chips[t.slot === undefined ? i : t.slot];
      if (b && t.name) tagsTop += `<g class="chip chip-${t.cls || (i ? 'b' : 'a')}"><rect x="${f1(b.x)}" y="${f1(b.y)}" width="${b.w}" height="${b.h}" rx="6"/>${svgText(b.cx, b.cy, '△' + t.name, 'cht')}</g>`;
    });
    // 点の丸は、辺の途中の点・交点・円の中心だけ
    const ends = new Set(fig.segs.join('').split('')), mids = new Set([].concat(...(fig.lines || []).map(l => l.slice(1, -1).split(''))));
    const drawn = k => (fig.lines || []).some(l => { const i = l.indexOf(k); return i > 0 && i < l.length - 1 && fig.segs.some(g => { const a = l.indexOf(g[0]), b = l.indexOf(g[1]); return a >= 0 && b >= 0 && Math.min(a, b) < i && Math.max(a, b) > i; }); });
    const dots = L.visible.filter(k => (mids.has(k) && (drawn(k) || !ends.has(k))) || !ends.has(k) || (fig.circles || []).some(c => c.c === k))
      .map(k => `<circle class="dot" cx="${f1(px[k].x)}" cy="${f1(px[k].y)}" r="3.5"/>`).join('');
    const names = L.names.map(n => svgText(n.box.cx, n.box.cy, n.key, 'nm')).join('');
    const notes = (fig.notes || []).map(n => { const p = L.map({ x: n.xy[0], y: n.xy[1] }); return svgText(p.x, p.y, n.text, 'note'); }).join('');
    return `<svg class="fig${o.dim ? ' dim' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-t ${id}-d" preserveAspectRatio="xMidYMid meet">` +
      `<title id="${id}-t">${esc(o.label || '問題の図')}</title><desc id="${id}-d">${esc(fig.desc)}</desc>${low}${shape}${edge}${mid}${core}${rat}${top}${dots}${names}${notes}${ratTags}${tagsTop}</svg>`;
  }

  // 辞書の図
  function dictSvg(fig, idPrefix, label) {
    const given = givenEls(fig), L = layout(fig, { given, goal: [], plans: { d: { marks: given.filter(m => m.look === 'common'), tris: [] } } });
    return svg(fig, L, { marks: given.map(m => Object.assign({ role: 'given', no: null }, m)), plan: 'd', idPrefix, label });
  }
  // 一覧の小さい図（線だけ）
  function thumb(fig) {
    const f = fit(fig);
    return `<svg class="thumb" viewBox="30 20 500 360" aria-hidden="true">${f.circles.map(c => `<circle cx="${f1(c.x)}" cy="${f1(c.y)}" r="${f1(c.r)}"/>`).join('')}${fig.segs.map(s => lineEl(f.px[s[0]], f.px[s[1]], '')).join('')}</svg>`;
  }

  PN.fig = {
    W, H, esc, f1, evClass, markKey, markTable, factEls, givenEls, allMarks, fit, layout, svg, dictSvg, thumb,
    boxesOverlap, wedge, arcR, drawMark, svgText, commonTag, lineEl, ratioEls, ratioMarks, ratioLine, ratioTag, isArc, arcOf, curBand
  };
})(typeof window !== 'undefined' ? window : globalThis);
