/*
 * extract.js — 三角形の抜き出し（計算は DOM を使わない。動きだけ DOM）
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const G = PN.geom, F = PN.fig;
  const INSET = 14; // 点の名前が、となりの図や枠と重ならないように内側へ縮める
  const FRAME = { L: { x0: 24 + INSET, x1: 264 - INSET }, R: { x0: 296 + INSET, x1: 536 - INSET }, y0: 48 + INSET, y1: 352 - INSET };
  const DUR = { turn: 1400, mirror: 2000 };

  const rot = (p, a) => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });
  const norm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };
  const dir = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const center = v => ({ x: (v[0].x + v[1].x + v[2].x) / 3, y: (v[0].y + v[1].y + v[2].y) / 3 });
  const bounds = v => ({ x0: Math.min(...v.map(p => p.x)), x1: Math.max(...v.map(p => p.x)), y0: Math.min(...v.map(p => p.y)), y1: Math.max(...v.map(p => p.y)) });

  /* 向きと大きさを決める。計算は、もとの座標（y が上向き）で行う。
   * L・R は画面での最後の場所（y が下向き） */
  function pose(P, plan) {
    const pts = G.modelOf(P.fig).pts;
    const l = plan.tri.L.split('').map(k => pts[k]), r = plan.tri.R.split('').map(k => pts[k]);
    const mirror = Math.sign(G.cross(...l)) !== Math.sign(G.cross(...r));
    const T = l.map(p => ({ x: mirror ? -p.x : p.x, y: p.y }));
    const phi = norm(dir(T[0], T[1]) - dir(r[0], r[1]));
    const cl = center(l), cr = center(r);
    const lv = l.map(p => ({ x: p.x - cl.x, y: p.y - cl.y }));
    const turned = r.map(p => rot({ x: p.x - cr.x, y: p.y - cr.y }, phi));
    const rv = turned.map(p => ({ x: mirror ? -p.x : p.x, y: p.y }));
    const bl = bounds(lv), br = bounds(rv);
    const w = FRAME.L.x1 - FRAME.L.x0, h = FRAME.y1 - FRAME.y0;
    const scale = Math.min(w / Math.max(bl.x1 - bl.x0, br.x1 - br.x0), h / Math.max(bl.y1 - bl.y0, br.y1 - br.y0));
    const put = (v, b, f) => { // 枠の中央に置いたときの、中心（重心）の場所。ここで y を反転する
      const cx = (f.x0 + f.x1) / 2 - (b.x0 + b.x1) / 2 * scale, cy = (FRAME.y0 + FRAME.y1) / 2 + (b.y0 + b.y1) / 2 * scale;
      return { c: { x: cx, y: cy }, pts: v.map(p => ({ x: cx + p.x * scale, y: cy - p.y * scale })) };
    };
    const L = put(lv, bl, FRAME.L), R = put(rv, br, FRAME.R);
    const named = (t, v) => Object.fromEntries(t.split('').map((k, i) => [k, v[i]]));
    return { mirror, phi, scale, L: named(plan.tri.L, L.pts), R: named(plan.tri.R, R.pts), cL: L.c, cR: R.c, raw: { l: lv, r: r.map(p => ({ x: p.x - cr.x, y: p.y - cr.y })), cl, cr } };
  }
  const duration = ps => (ps.mirror ? DUR.mirror : DUR.turn);
  const ease = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const part = (ms, a, b) => ease(Math.max(0, Math.min(1, (ms - a) / (b - a))));

  /* 途中の形。t は 0〜1（1 が最後） */
  function frame(P, plan, t, ps) {
    const ms = t * duration(ps), fit = F.fit(P.fig);
    const mv = part(ms, 200, 800), tn = part(ms, 800, 1400), fl = ps.mirror ? part(ms, 1400, 2000) : 0;
    const mix = (a, b) => a + (b - a) * mv, s = mix(fit.s, ps.scale);
    const place = (v, c0, c1, ang, kx) => {
      const o = fit.map(c0), cx = mix(o.x, c1.x), cy = mix(o.y, c1.y);
      return v.map(p => { const q = rot(p, ang); return { x: cx + q.x * s * kx, y: cy - q.y * s }; });
    };
    return {
      L: place(ps.raw.l, ps.raw.cl, ps.cL, 0, 1), R: place(ps.raw.r, ps.raw.cr, ps.cR, ps.phi * tn, Math.cos(Math.PI * fl)),
      dim: ms < 200 ? 1 - 0.88 * (ms / 200) : 0.12 * (1 - part(ms, duration(ps) - 200, duration(ps))), flipping: ps.mirror && ms >= 1400 && t < 1
    };
  }

  /* 抜き出した図。marks は flow.marks の結果 */
  function svg(P, plan, t, marks, opt) {
    const o = opt || {}, ps = o.pose || pose(P, plan), f = frame(P, plan, t, ps), end = t >= 1, g = G.modelOf(P.fig);
    const swap = !!o.swap, id = o.idPrefix || 'pair';
    // 比の組を出すときは、外わくを細い黒い線にする（2つ目の外わくの破線が、組2の破線に見えないように）
    const thin = F.ratioMarks(g, marks).some(r => r.n) ? ' thin' : '';
    const tri = (names, v, cls, cls0) => { // cls0 は、比の前（0）か後（1）の三角形か
      const c = center(v), pt = Object.fromEntries(names.split('').map((k, i) => [k, v[i]])), el = G.triElems(g, names.split(''));
      let s = `<polygon class="tri tri-${cls}${thin}" points="${v.map(p => `${F.f1(p.x)},${F.f1(p.y)}`).join(' ')}"/>`;
      if (!end) return s;
      const sides = [[0, 1], [1, 2], [0, 2]].map(([i, j]) => ({ key: el.side(i, j), a: v[i], b: v[j], side: true }));
      const angs = [0, 1, 2].map(i => {
        const A = v[(i + 1) % 3], V = v[i], B = v[(i + 2) % 3];
        return { key: el.angle(i), A, V, B, r: Math.min(F.arcR(A, V, B), 0.32 * Math.min(G.dist(A, V), G.dist(B, V))), side: false };
      });
      let top = '';
      const away = (p, d) => { const L = Math.hypot(p.x - c.x, p.y - c.y) || 1; return { x: p.x + (p.x - c.x) / L * d, y: p.y + (p.y - c.y) / L * d }; };
      const taken = v.map(p => { const q = away(p, 18); return { x: q.x - 9, y: q.y - 12, w: 18, h: 24 }; }); // 点の名前と札がふさぐ場所
      const inTri = (t, key) => { const e = G.triElems(g, t.split('')); return [[0, 1], [1, 2], [0, 2]].some(([i, j]) => e.side(i, j) === key); };
      F.ratioMarks(g, marks).filter(r => r.n).forEach(r => {
        // 2つの三角形に共通な辺は、比の前後で、どちらの三角形の辺かを見分ける
        const key = F.markKey(g, r.el), q = sides.find(x => x.key === key), mine = cls0 === r.part;
        if (!q || (!mine && inTri(r.part ? plan.tri.R : plan.tri.L, key))) return;
        s += `${o.cur && r.no === o.cur ? F.curBand(q) : ''}<g class="m c-grp">${F.ratioLine(q.a, q.b, r.n)}</g>`;
        // 札は線の上。短い辺では、線がかくれないように外へ出す
        const L = G.dist(q.a, q.b) || 1, w = r.goal ? 44 : 22, mx = (q.a.x + q.b.x) / 2, my = (q.a.y + q.b.y) / 2;
        let nx = -(q.b.y - q.a.y) / L, ny = (q.b.x - q.a.x) / L;
        if ((c.x - mx) * nx + (c.y - my) * ny > 0) { nx = -nx; ny = -ny; }
        const d = L < Math.abs(ny) * w + Math.abs(nx) * 22 + 40 ? Math.abs(nx) * w / 2 + Math.abs(ny) * 11 + 5 : 0;
        taken.push({ x: mx + nx * d - w / 2, y: my + ny * d - 11, w, h: 22 });
        top += F.ratioTag(mx + nx * d, my + ny * d, { n: r.n, goal: r.goal, done: r.done });
      });
      marks.filter(m => m.el && m.part === undefined && !['par', 'goal', 'circ'].includes(m.look)).forEach(m => {
        const q = sides.concat(angs).find(x => x.key === F.markKey(g, m.el));
        if (!q) return;
        const now = !!o.cur && m.no === o.cur;
        s += `${now ? F.curBand(q) : ''}<g class="m ${m.no ? F.evClass(m.no) : 'c-given'}${now ? ' cur' : ''}">${F.drawMark(m, q, 0.5)}</g>`;
        if (m.look === 'common') {
          let p = q.side ? away({ x: (q.a.x + q.b.x) / 2, y: (q.a.y + q.b.y) / 2 }, 24) : { x: q.V.x + (c.x - q.V.x) * 0.62, y: q.V.y + (c.y - q.V.y) * 0.62 };
          const free = z => !taken.some(b => F.boxesOverlap(b, { x: z.x - 18, y: z.y - 11, w: 36, h: 22 }, 1));
          // 小さい三角形では、中に置くと印をかくすので、その角の頂点のまわりの空いた所に出す
          if (!q.side && (G.dist(q.V, c) < 72 || !free(p))) {
            const cands = [];
            for (let r = 30; r <= 70; r += 5) for (let i = 0; i < 24; i++) {
              const z = { x: q.V.x + r * Math.cos(i * Math.PI / 12), y: q.V.y + r * Math.sin(i * Math.PI / 12) }, bx = { x: z.x - 18, y: z.y - 11, w: 36, h: 22 };
              const hit = sides.some(e => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].some(t => { const x = e.a.x + (e.b.x - e.a.x) * t / 10, y = e.a.y + (e.b.y - e.a.y) * t / 10; return x > bx.x - 2 && x < bx.x + 38 && y > bx.y - 2 && y < bx.y + 24; }));
              const half = cls0 ? z.x > 300 && z.x < 540 : z.x > 20 && z.x < 260;
              if (half && !hit && free(z)) cands.push(Object.assign(z, { r }));
            }
            if (cands.length) p = cands[0];
          }
          taken.push({ x: p.x - 18, y: p.y - 11, w: 36, h: 22 });
          top += F.commonTag({ x: p.x - 18, y: p.y - 11, w: 36, h: 22, cx: p.x, cy: p.y });
        }
      });
      const nm = names.split('').map(k => { const p = pt[k], L = Math.hypot(p.x - c.x, p.y - c.y) || 1; return F.svgText(p.x + (p.x - c.x) / L * 18, p.y + (p.y - c.y) / L * 18, k, 'nm'); }).join('');
      return s + top + nm;
    };
    const ghost = !end && f.dim > 0.01 ? `<g opacity="${f.dim.toFixed(2)}">${F.fit(P.fig).circles.map(c => `<circle class="circ" cx="${F.f1(c.x)}" cy="${F.f1(c.y)}" r="${F.f1(c.r)}"/>`).join('')}${P.fig.segs.map(x => { const q = F.fit(P.fig).px; return F.lineEl(q[x[0]], q[x[1]], 'ln'); }).join('')}</g>` : '';
    const flipTag = f.flipping ? note('裏返します') : end && ps.mirror ? note('裏返してあります') : '';
    const sep = `<line class="sep" x1="280" y1="40" x2="280" y2="360"/>`;
    const nameL = plan.tri.L, nameR = plan.tri.R;
    return `<svg class="fig pair" viewBox="0 0 560 400" role="img" aria-labelledby="${id}-t ${id}-d" preserveAspectRatio="xMidYMid meet">` +
      `<title id="${id}-t">2つの三角形をならべた図</title><desc id="${id}-d">三角形${nameL}と三角形${nameR}を、対応する頂点が同じ位置に来るようにならべた図。${ps.mirror ? '2つ目は裏返してあります。' : ''}</desc>` +
      `${ghost}${sep}${tri(nameL, f.L, swap ? 'b' : 'a', 0)}${tri(nameR, f.R, swap ? 'a' : 'b', 1)}${flipTag}</svg>`;
  }
  // 点の名前は、いちばん上でも y=33 より下に来る。札はそれより上に置く
  const note = t => `<g class="flip"><rect x="${416 - 74}" y="2" width="148" height="26" rx="8"/>${F.svgText(416, 15, t, 'flt')}</g>`;

  /* ---------- 動き ---------- */
  let raf = 0;
  function stop() { if (raf) { root.cancelAnimationFrame(raf); raf = 0; } }
  // draw(t) を、時刻に合わせて呼ぶ。動きを減らす設定なら、最後の形だけ
  function play(ps, draw, done) {
    stop();
    if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(1); if (done) done(); return; }
    const t0 = root.performance.now(), D = duration(ps);
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / D));
      draw(t);
      if (t < 1) raf = root.requestAnimationFrame(step); else { raf = 0; if (done) done(); }
    };
    draw(0);
    raf = root.requestAnimationFrame(step);
  }

  PN.extract = { pose, frame, svg, play, stop, duration, FRAME };
})(typeof window !== 'undefined' ? window : globalThis);
