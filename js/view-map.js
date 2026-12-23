/*
 * view-map.js — 相関図「定理のつながり」
 * はじめは札（帯ごとの地図）だけ。札をえらぶと、その札につながる線だけを出す。
 * 場所と線の計算（geom・linesFor）は、画面にさわらない。
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const M = PN.model, T = PN.terms;
  const f1 = n => Math.round(n * 10) / 10;
  const BREAK_WIDE = { 3: 22, 4: 22 }; // 広い画面で、帯の見出しが入る段

  /* ---------- 札の場所 ---------- */
  function geom(o) {
    const { bands } = PN.mapData, narrow = !!o.narrow, at = narrow ? PN.mapData.narrow : PN.mapData.layout, w = o.w;
    const cols = narrow ? 3 : 6, side = 8, gxMin = narrow ? 14 : 16;
    const cw = Math.min(narrow ? 200 : 150, Math.floor((w - side * 2 - (cols - 1) * gxMin) / cols));
    const gx = Math.min(44, (w - side * 2 - cols * cw) / (cols - 1)), x0 = (w - cols * cw - (cols - 1) * gx) / 2;
    const ch = !narrow && o.h < 560 ? 44 : 50, top = 27, rows = 1 + Math.max(...Object.values(at).map(p => p.row));
    const extra = narrow ? {} : BREAK_WIDE;
    if (narrow) bands.forEach(b => { const r = Math.min(...b.items.map(id => at[id].row)); if (r) extra[r] = 24; });
    const sum = Object.values(extra).reduce((a, b) => a + b, 0);
    const g = narrow ? 20 : Math.max(16, Math.min(38, (o.h - top - rows * ch - sum - 8) / (rows - 1)));
    const y = []; for (let r = 0; r < rows; r++) y[r] = r ? y[r - 1] + ch + g + (extra[r] || 0) : top;
    const cards = {};
    Object.entries(at).forEach(([id, p]) => { cards[id] = { id, row: p.row, col: p.col, x: x0 + p.col * (cw + gx), y: y[p.row], w: cw, h: ch }; });
    const box = bands.map(b => {
      const c = b.items.map(id => cards[id]), l = Math.min(...c.map(k => k.x)), r = Math.max(...c.map(k => k.x + cw)), t = Math.min(...c.map(k => k.y)), e = Math.max(...c.map(k => k.y + ch));
      return narrow ? { id: b.id, name: b.name, x: 0, y: t - 25, w, h: e - t + 32 } : { id: b.id, name: b.name, x: l - 7, y: t - 25, w: r - l + 14, h: e - t + 32 };
    });
    const tall = y[rows - 1] + ch + 8;
    // 広い画面の空いた所に、図の見方を書く
    const memo = narrow ? null : [5, 6].map(r => ({ x: x0 + 4 * (cw + gx) - 6, y: y[r], w: cw + 12, h: ch })); // 線の通る段の間はさける
    return {
      narrow, w, h: tall, cw, ch, g, rows, cols, cards, bands: box, memo,
      lane: r => y[r] + ch + (extra[r + 1] ? 11 : Math.min(g * 0.42, 14)), // 段 r のすぐ下の、横の通路
      gapX: k => x0 + k * (cw + gx) - gx / 2, // 列 k の左どなりの、たての通路（両はしもある）
      sideX: k => (k === 0 ? x0 - 5 : k === cols ? x0 + cols * (cw + gx) - gx + 5 : null)
    };
  }
  const taken = (G, row, col) => Object.values(G.cards).some(c => c.row === row && c.col === col) || !!G.memo && col === 4 && row >= 4;

  /* ---------- 線の道すじ（札と札の間だけを通す） ---------- */
  const SHIFT = { derive: 0, converse: 1, special: -1, similar: -1 };
  function ways(G, e) {
    const a = G.cards[e.from], b = G.cards[e.to], s = SHIFT[e.type], down = a.row <= b.row, [u, v] = down ? [a, b] : [b, a];
    const px = s * Math.min(18, G.cw / 5), ly = s * 4, lx = s * Math.min(5, 5), ux = u.x + u.w / 2 + px, vx = v.x + v.w / 2 + px, ub = u.y + u.h, out = [];
    const add = pts => out.push(down ? pts : pts.slice().reverse());
    if (u.row === v.row) {
      const [l, r] = u.col < v.col ? [u, v] : [v, u], my = u.y + u.h / 2;
      if (r.col - l.col === 1) add(u === l ? [[l.x + l.w, my], [r.x, my]] : [[r.x, my], [l.x + l.w, my]]);
      else { const y = G.lane(u.row) + ly; add([[ux, ub], [ux, y], [vx, y], [vx, ub]]); }
      return out;
    }
    const y1 = G.lane(u.row) + ly, y2 = G.lane(v.row - 1) + ly;
    if (v.row - u.row === 1) { add([[ux, ub], [ux, y1], [vx, y1], [vx, v.y]]); return out; }
    const xs = [];
    for (let k = 0; k <= G.cols; k++) xs.push(k === 0 || k === G.cols ? G.sideX(k) : G.gapX(k) + lx);
    for (let c = 0; c < G.cols; c++) { // 途中の段が空いている列は、まっすぐ通れる
      let free = true; for (let r = u.row + 1; r < v.row; r++) if (taken(G, r, c)) free = false;
      if (free) xs.push(c === u.col ? ux : c === v.col ? vx : Object.values(G.cards).find(k => k.col === c).x + G.cw / 2);
    }
    xs.forEach(x => add([[ux, ub], [ux, y1], [x, y1], [x, y2], [vx, y2], [vx, v.y]]));
    return out;
  }
  const segs = pts => pts.slice(1).map((p, i) => [pts[i], p]).filter(([p, q]) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 0.5);
  const len = pts => segs(pts).reduce((n, [p, q]) => n + Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]), 0) + segs(pts).length * 12;
  const hit = ([p, q], [r, s]) => [0, 1].every(i => Math.max(Math.min(p[i], q[i]), Math.min(r[i], s[i])) <= Math.min(Math.max(p[i], q[i]), Math.max(r[i], s[i])) + 1.5);
  // 出どころも行き先もちがう線どうしが、重なる・交わる数
  function tangles(l, m) {
    if (l.e.from === m.e.from || l.e.to === m.e.to) return 0;
    return segs(l.pts).reduce((n, a) => n + segs(m.pts).filter(b => hit(a, b)).length, 0);
  }
  function route(G, edges) {
    const done = [];
    edges.forEach(e => {
      const cost = pts => len(pts) + done.reduce((n, l) => n + tangles(l, { e, pts }), 0) * 1000;
      const pts = ways(G, e).map(p => [cost(p), p]).sort((p, q) => p[0] - q[0])[0][1];
      done.push({ e, pts });
    });
    return done;
  }

  /* ---------- いま出す線 ---------- */
  const bandOf = id => PN.mapData.bands.find(b => b.items.includes(id));
  const shown = (o, id) => (!o.grade || M.dict(id).grade === o.grade) && (!o.unit || bandOf(id).id === o.unit);
  const touching = id => PN.mapData.edges.filter(e => e.from === id || e.to === id);
  // 札をえらんだ時は、その札の線だけ。しぼりこんだ時は、からまなければ、その中の「導く」線。ほかは線なし
  function linesFor(o, G) {
    if (o.focus) return route(G, touching(o.focus));
    if (!o.grade && !o.unit) return [];
    const l = route(G, PN.mapData.edges.filter(e => e.type === 'derive' && shown(o, e.from) && shown(o, e.to)));
    const n = l.reduce((k, a, i) => k + l.slice(i + 1).filter(b => tangles(a, b)).length, 0);
    return n > 1 ? [] : l;
  }
  // つながっていない札の上を通る線（点検用）
  function crossings(lines, G) {
    const out = [];
    lines.forEach(({ e, pts }) => Object.values(G.cards).filter(c => c.id !== e.from && c.id !== e.to).forEach(c => {
      if (segs(pts).some(s => hit(s, [[c.x + 2, c.y + 2], [c.x + c.w - 2, c.y + c.h - 2]]))) out.push(`${e.from}→${e.to}: ${c.id}`);
    }));
    return out;
  }

  /* ---------- 描く ---------- */
  function pathOf(p) {
    const pts = p.filter((q, i) => !i || Math.abs(q[0] - p[i - 1][0]) + Math.abs(q[1] - p[i - 1][1]) > 0.5);
    let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      if (!c) { d += ` L${f1(b[0])} ${f1(b[1])}`; break; }
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(7, l1 / 2, l2 / 2);
      const t = (q, l) => `${f1(b[0] + (q[0] - b[0]) * r / l)} ${f1(b[1] + (q[1] - b[1]) * r / l)}`;
      d += ` L${t(a, l1)} Q${f1(b[0])} ${f1(b[1])} ${t(c, l2)}`;
    }
    return d;
  }
  // 端の形。導く: 塗った三角／逆: 両端に開いた山形／特別な場合: 一般の側に白い三角／似ている: なし
  function head(type, p, from) {
    const l = Math.hypot(p[0] - from[0], p[1] - from[1]) || 1, dx = (p[0] - from[0]) / l, dy = (p[1] - from[1]) / l;
    const at = (b, s) => `${f1(p[0] - dx * b - dy * s)} ${f1(p[1] - dy * b + dx * s)}`;
    const [b, s] = l < 24 ? [5.5, 4] : [8, 5]; // 短い線では、両端の山がくっつかないように小さく
    if (type === 'converse') return `<path class="hd open" d="M${at(b, s)} L${at(1, 0)} L${at(b, -s)}"/>`;
    return `<path class="hd${type === 'special' ? ' hollow' : ''}" d="M${at(10, 6)} L${at(0, 0)} L${at(10, -6)}Z"/>`;
  }
  function lineSvg({ e, pts }, focus) {
    const s = segs(pts), a = s[0], b = s[s.length - 1], d = pathOf(pts), dir = e.type === 'derive' && focus ? (e.to === focus ? ' in' : ' out') : '';
    return `<g class="edge e-${e.type}${dir}" data-from="${e.from}" data-to="${e.to}"><path d="${d}"/>${e.type === 'special' ? `<path class="gap" d="${d}"/>` : ''}` +
      `${e.type === 'similar' ? '' : head(e.type, b[1], b[0])}${e.type === 'converse' ? head(e.type, a[0], a[1]) : ''}</g>`;
  }
  const REL = { in: '使うもの', out: 'これで証明できるもの', converse: '逆の関係', special: '特別な場合の関係', similar: '似ているもの' };
  const relOf = (e, id) => (e.type === 'derive' ? (e.to === id ? 'in' : 'out') : e.type);

  function render(o, G) {
    const U = PN.ui, used = o.usedCount || {}, now = o.usedNow || [], lines = linesFor(o, G);
    const rel = {}; if (o.focus) touching(o.focus).forEach(e => { rel[e.from === o.focus ? e.to : e.from] = relOf(e, o.focus); });
    const px = b => `left:${f1(b.x)}px;top:${f1(b.y)}px;width:${f1(b.w)}px;height:${f1(b.h)}px`;
    const order = PN.mapData.bands.map(b => {
      const box = G.bands.find(x => x.id === b.id), off = b.items.every(id => !shown(o, id));
      const cards = b.items.slice().sort((p, q) => G.cards[p].row - G.cards[q].row || G.cards[p].col - G.cards[q].col).map(id => {
        const d = M.dict(id), me = o.focus === id, dim = o.focus ? !me && !rel[id] : !shown(o, id), future = !M.inScope(d.scope, o.scope), isNow = now.includes(id);
        const say = [d.label, rel[id] ? REL[rel[id]] : '', future ? 'これから学ぶ' : '', used[id] ? '使ったことがある' : '', isNow ? '今回使った' : ''].filter(Boolean).join('、');
        const cls = `mc${me ? ' me' : ''}${rel[id] ? ' r-' + rel[id] : ''}${dim ? ' dim' : ''}${future ? ' future' : ''}${isNow ? ' now' : ''}`;
        return `<button type="button" class="${cls}" style="${px(G.cards[id])}" data-act="map-pick" data-id="${id}" data-fid="map-${id}" aria-pressed="${me}" aria-label="${U.esc(say)}"><span>${U.phrase(PN.mapData.short[id])}</span>${used[id] ? `<i class="mck">${U.icon('check', 12)}</i>` : ''}</button>`;
      }).join('');
      return `<div class="mband b-${b.id}${off ? ' dim' : ''}" style="${px(box)}" aria-hidden="true"><b>${U.esc(b.name)}</b></div><div role="group" aria-label="${U.esc(b.name)}">${cards}</div>`;
    }).join('');
    const memo = G.memo ? ['上ほど基本。|下ほど、上から|導かれるもの。', '教科書の|流れに沿った|一例です。'].map((t, i) => `<p class="mmemo" style="${px(G.memo[i])}"><span>${U.phrase(t)}</span></p>`).join('') : '';
    return `<div class="mapin" style="width:${f1(G.w)}px;height:${f1(G.h)}px">${memo}${order}<svg class="mlines" width="${f1(G.w)}" height="${f1(G.h)}" aria-hidden="true">${lines.map(l => lineSvg(l, o.focus)).join('')}</svg></div>`;
  }

  /* 札の説明の板 */
  function panel(id, o) {
    const U = PN.ui, d = M.dict(id), es = touching(id), now = (o.usedNow || []).includes(id);
    const key = (t, extra) => `<svg class="mkey" width="30" height="14" viewBox="0 0 30 14" aria-hidden="true"><g class="edge e-${t}${extra || ''}"><path d="M2 7H27"/>${t === 'special' ? '<path class="gap" d="M2 7H27"/>' : ''}${t === 'similar' ? '' : head(t, [29, 7], [0, 7])}${t === 'converse' ? head(t, [1, 7], [29, 7]) : ''}</g></svg>`;
    const group = (title, list, mark) => (list.length ? `<section><h3>${mark}${title}</h3><ul>${list.map(e => {
      const to = e.from === id ? e.to : e.from;
      return `<li><button type="button" class="mi" data-act="map-pick" data-id="${to}" data-fid="mi-${to}"><b>${U.esc(M.dict(to).label)}</b><span>${U.esc(e.note)}</span></button></li>`;
    }).join('')}</ul></section>` : '');
    const by = f => es.filter(f), special = by(e => e.type === 'special');
    const body = group('証明するのに使うもの', by(e => e.type === 'derive' && e.to === id), key('derive', ' in')) + group('これを使って証明できるもの', by(e => e.type === 'derive' && e.from === id), key('derive', ' out')) +
      group('逆', by(e => e.type === 'converse'), key('converse')) + group(special.length && special[0].from === id ? 'これを特別な場合とするもの' : '特別な場合', special, key('special')) +
      group('似ているもの（証明のつながりではない）', by(e => e.type === 'similar'), key('similar'));
    return `<div class="mp-h"><h2 tabindex="-1" data-fid="mp-title">${U.esc(d.label)}</h2>${U.iconBtn('map-clear', 'close', 'えらぶのをやめる')}</div>
      <p class="mp-s">${U.nowrap(d.statement)}</p><p class="mp-k"><button type="button" class="btn text" data-act="map-dict" data-id="${id}" data-fid="map-dict">${U.icon('book', 18)}辞書でくわしく</button>${now ? '<em>今回使った</em>' : M.inScope(d.scope, o.scope) ? '' : '<em>これから学ぶ</em>'}</p>
      ${body || '<p class="mp-n">つながる線は、ここにはありません。いろいろな証明の中で使います。</p>'}`;
  }
  const guide = o => `<div class="mp-0">${PN.ui.icon('map', 40)}<h2>${PN.ui.phrase('札を押すと、|つながりが|見えます')}</h2>${(o.usedNow || []).length ? '<p>黄色いふちの札が、今回使ったものです。</p>' : ''}
    ${PN.ui.btn('map-pick', '「二等辺三角形の底角」を見てみる', 'data-id="base-angles"')}</div>`;

  /* ---------- 画面 ---------- */
  let ui = null;
  const NARROW = 1000, doc = () => root.document;
  const el = id => doc().getElementById(id);
  const opt = () => ({ scope: PN.app.state.scope, grade: ui.grade, unit: ui.unit, focus: ui.focus, usedNow: PN.app.usedNow || [], usedCount: PN.app.state.items });
  function page() {
    const U = PN.ui, { bands } = PN.mapData;
    ui = ui || { grade: 0, unit: '', focus: null };
    const units = bands.filter(b => !ui.grade || b.items.some(id => M.dict(id).grade === ui.grade));
    return `<div class="page map-page">${U.topbar('定理のつながり', U.guideBtn(), { act: 'back', text: 'もどる' })}
      <div class="mapbar">${U.seg('map-grade', [{ id: '0', text: 'すべて' }, { id: '1', text: '中1' }, { id: '2', text: '中2' }, { id: '3', text: '中3' }], String(ui.grade), '学年')}
        <label class="sel">まとまり <select data-change="map-unit" data-fid="map-unit"><option value="">すべて</option>${units.map(b => `<option value="${b.id}"${b.id === ui.unit ? ' selected' : ''}>${U.esc(b.name)}</option>`).join('')}</select></label>
        <p class="maphint">札を押すと、つながりが見えます</p></div>
      <div class="map-b"><div class="mapview" id="mapview" data-act="map-clear"></div><aside class="mpanel" id="mpanel" aria-label="えらんだ札の説明"></aside></div>
      <p class="mapnote">上ほど基本、下ほど、上から導かれるものです。教科書の流れに沿った一例です。</p></div>`;
  }
  function paint() {
    const v = el('mapview'); if (!v) return;
    const narrow = root.innerWidth < NARROW, pg = v.closest('.map-page');
    pg.classList.toggle('stack', narrow); pg.classList.toggle('picked', !!ui.focus);
    PN.ui.setHTML(v, render(opt(), geom({ w: v.clientWidth, h: v.clientHeight, narrow })));
    if (PN.ui.setHTML(el('mpanel'), ui.focus ? panel(ui.focus, opt()) : guide(opt()))) el('mpanel').scrollTop = 0;
  }
  // せまい画面では、えらんだ札が、下の板にかくれない所まで動かす
  function reveal() {
    if (!ui.focus || !el('mapview').closest('.stack')) return;
    const c = doc().querySelector('.mc.me').getBoundingClientRect(), low = el('mpanel').getBoundingClientRect().top;
    if (c.top < 8 || c.bottom > low - 24) root.scrollBy({ top: c.top - Math.max(16, (low - c.height) / 2), behavior: PN.ui.reduced() ? 'auto' : 'smooth' });
  }
  function mount() {
    if (PN.app.mapFocus) { ui.focus = PN.app.mapFocus; PN.app.mapFocus = null; paint(); reveal(); PN.ui.focus(el('mpanel'), 'mp-title'); return; }
    paint();
  }
  function pick(id) {
    const was = ui.focus;
    ui.focus = id && id !== was ? id : null;
    paint(); reveal();
    if (ui.focus) PN.ui.focus(el('mpanel'), 'mp-title'); else if (was) PN.ui.focus(el('mapview'), 'map-' + was);
  }
  function act(name, t) {
    if (name === 'map-pick') { pick(t.dataset.id); return true; }
    if (name === 'map-clear') { if (ui && ui.focus) pick(null); return true; }
    if (name === 'map-dict') { PN.dict.openOverlay(t.dataset.id, { from: 'map' }); return true; }
    if (name === 'map-grade') { ui = { grade: Number(t.dataset.v), unit: '', focus: null }; PN.app.render(); return true; }
    return false;
  }
  const change = (name, v) => { if (name === 'map-unit') { ui.unit = v; ui.focus = null; paint(); } };
  const reset = () => { ui = null; };

  PN.map = { geom, linesFor, crossings, tangles, render, panel, page, mount, act, change, reset };
})(typeof window !== 'undefined' ? window : globalThis);
