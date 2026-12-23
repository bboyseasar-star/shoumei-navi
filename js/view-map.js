/*
 * view-map.js — 相関図（render は SVG の文字列を返す。画面の操作は下のほう）
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const M = PN.model, T = PN.terms, F = PN.fig;
  const BW = 168, BH = 48, GX = 24, TOP = 6, BOT = 18, PADX = 7; // BOT: いちばん下の箱の「今回使った」の札が入る高さ

  const gapFor = h => Math.max(34, Math.min(64, Math.floor((h - 6 * BH - TOP - BOT) / 5)));
  const boxOf = (id, gap) => { const p = PN.mapData.layout[id]; return { x: PADX + p.col * (BW + GX), y: TOP + p.row * (BH + gap), row: p.row, col: p.col }; };
  const sizeOf = gap => ({ w: PADX * 2 + 7 * BW + 6 * GX, h: TOP + BOT + 6 * BH + 5 * gap });
  const passable = (row, x) => !Object.values(PN.mapData.layout).some(p => { const b = PADX + p.col * (BW + GX); return p.row === row && x > b - 5 && x < b + BW + 5; });

  /* 線の道すじ。途中の段は、箱と箱の間（すき間）を通す */
  function routes(gap) {
    const { edges } = PN.mapData, ports = {}, lanes = {};
    const list = edges.map((e, i) => {
      const a = boxOf(e.from, gap), b = boxOf(e.to, gap), down = a.row < b.row;
      const [u, v] = down ? [a, b] : [b, a], ends = down ? [e.from, e.to] : [e.to, e.from];
      return { e, i, u, v, down, ends };
    });
    // 1つの箱に付く線を、行き先の左右の順に少しずつずらす
    list.forEach(r => { (ports[r.ends[0] + '/b'] = ports[r.ends[0] + '/b'] || []).push([r, r.v.x]); (ports[r.ends[1] + '/t'] = ports[r.ends[1] + '/t'] || []).push([r, r.u.x]); });
    Object.entries(ports).forEach(([k, l]) => {
      l.sort((p, q) => p[1] - q[1] || p[0].i - q[0].i);
      const step = Math.min(16, 130 / Math.max(1, l.length));
      l.forEach(([r], i) => { r[/b$/.test(k) ? 'x0' : 'x1'] = (/b$/.test(k) ? r.u.x : r.v.x) + BW / 2 + (i - (l.length - 1) / 2) * step; });
    });
    return list.map(r => {
      const pts = [{ x: r.x0, y: r.u.y + BH }];
      for (let row = r.u.row + 1; row < r.v.row; row++) {
        const prev = pts[pts.length - 1].x, left = r.v.row - row + 1, aim = prev + (r.x1 - prev) / left, cand = [];
        for (let c = -1; c < 7; c++) for (const o of [0, 5, -5, 9, -9]) { const x = PADX + c * (BW + GX) + BW + GX / 2 + o; if (x > 1 && x < sizeOf(gap).w - 1 && passable(row, x)) cand.push(x); }
        for (let c = 0; c < 7; c++) for (const o of [-48, -32, -16, 0, 16, 32, 48]) { const x = PADX + c * (BW + GX) + BW / 2 + o; if (passable(row, x)) cand.push(x); }
        const taken = lanes[row] = lanes[row] || [];
        const cost = x => Math.abs(x - aim) + (taken.some(t => Math.abs(t - x) < 4) ? 60 : 0);
        const x = cand.sort((p, q) => cost(p) - cost(q))[0];
        taken.push(x);
        const y = TOP + row * (BH + gap);
        pts.push({ x, y: y - 2 }, { x, y: y + BH + 2 });
      }
      pts.push({ x: r.x1, y: r.v.y });
      if (!r.down) pts.reverse();
      return { e: r.e, pts };
    });
  }
  function pathOf(pts) {
    let d = `M ${F.f1(pts[0].x)} ${F.f1(pts[0].y)}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (Math.abs(a.x - b.x) < 0.1) { d += ` L ${F.f1(b.x)} ${F.f1(b.y)}`; continue; }
      const m = (a.y + b.y) / 2;
      d += ` C ${F.f1(a.x)} ${F.f1(m)} ${F.f1(b.x)} ${F.f1(m)} ${F.f1(b.x)} ${F.f1(b.y)}`;
    }
    return d;
  }
  // つながっていない箱の上を通る線（点検用）
  function crossings() {
    const gap = 34, out = [];
    routes(gap).forEach(({ e, pts }) => {
      for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 20; k++) {
        const u = k / 20, a = pts[i - 1], b = pts[i], w = 1 - u, m = (a.y + b.y) / 2;
        const x = a.x * (w * w * w + 3 * w * w * u) + b.x * (3 * w * u * u + u * u * u), y = w * w * w * a.y + 3 * w * w * u * m + 3 * w * u * u * m + u * u * u * b.y;
        Object.keys(PN.mapData.layout).filter(id => id !== e.from && id !== e.to).forEach(id => {
          const q = boxOf(id, gap), s = `${e.from}→${e.to}: ${id}`;
          if (x > q.x && x < q.x + BW && y > q.y && y < q.y + BH && !out.includes(s)) out.push(s);
        });
      }
    });
    return out;
  }

  /* 箱の文字を2行までに分ける（切れ目のよい所をさがす） */
  function wrap(t, max) {
    if (t.length <= max) return [t];
    const good = [...t].map((c, i) => i).filter(i => i > 0 && i <= max && t.length - i <= max);
    const score = i => Math.abs(i - t.length / 2) + (/[のはと）]/.test(t[i - 1]) && t[i] !== '（' ? 0 : t[i] === '（' ? -6 : 4) + (/[、）。々ー°]/.test(t[i]) ? 20 : 0) + (/[0-9]/.test(t[i - 1]) ? 9 : 0);
    const i = good.length ? good.sort((a, b) => score(a) - score(b))[0] : max;
    return [t.slice(0, i), t.slice(i)];
  }

  function render(opt) {
    const o = opt || {}, gap = o.gap || 36, size = sizeOf(gap), used = o.usedCount || {}, now = o.usedNow || [], esc = F.esc;
    const show = d => (!o.grade || d.grade === o.grade) && (!o.unit || d.unit === o.unit);
    const off = id => !show(M.dict(id));
    const link = PN.mapData.edges.filter(e => o.focus && (e.from === o.focus || e.to === o.focus));
    const near = id => id === o.focus || link.some(e => e.from === id || e.to === id);
    const lines = routes(gap).map(({ e, pts }) => {
      const d = pathOf(pts), hot = o.focus && (e.from === o.focus || e.to === o.focus);
      const cls = `edge e-${e.type}${hot ? ' hot' : o.focus ? ' cold' : ''}${off(e.from) || off(e.to) ? ' off' : ''}`;
      const m = e.type === 'derive' ? ' marker-end="url(#pn-map-derive)"' : e.type === 'converse' ? ' marker-end="url(#pn-map-conv)" marker-start="url(#pn-map-conv)"' : e.type === 'special' ? ' marker-end="url(#pn-map-spec)"' : '';
      return `<g class="${cls}" data-from="${e.from}" data-to="${e.to}"><path d="${d}"${m}/>${e.type === 'special' ? `<path class="gap" d="${d}"/>` : ''}</g>`;
    }).join('');
    const order = PN.dictData.slice().sort((a, b) => { const p = PN.mapData.layout[a.id], q = PN.mapData.layout[b.id]; return p.row - q.row || p.col - q.col; });
    const boxes = order.map(d => {
      const b = boxOf(d.id, gap), future = !M.inScope(d.scope, o.scope), hide = !show(d), n = used[d.id] || 0, isNow = now.includes(d.id);
      const lab = wrap(d.label, 10), tx = b.x + 24 + (BW - 28) / 2, ty = b.y + BH / 2;
      const text = lab.map((s, i) => `<text x="${tx}" y="${ty + (i - (lab.length - 1) / 2) * 18}" text-anchor="middle" dominant-baseline="central">${esc(s)}</text>`).join('');
      const say = [d.label, T.DICT_KINDS[d.kind].name, future ? 'これから学ぶ' : '', n ? '使ったことがある' : '', isNow ? '今回使った' : ''].filter(Boolean).join('、');
      return `<g class="node k-${d.kind}${future ? ' future' : ''}${n ? ' used' : ''}${isNow ? ' now' : ''}${hide ? ' off' : ''}${o.focus && !near(d.id) ? ' far' : ''}${o.focus === d.id ? ' focus' : ''}" ` +
        (hide ? 'aria-hidden="true"' : `role="button" tabindex="0" data-act="map-open" data-id="${d.id}" data-fid="map-${d.id}" aria-label="${esc(say)}"`) + '>' +
        (isNow ? `<rect class="ring" x="${b.x - 4}" y="${b.y - 4}" width="${BW + 8}" height="${BH + 8}" rx="13"/>` : '') +
        `<rect class="bx" x="${b.x}" y="${b.y}" width="${BW}" height="${BH}" rx="10"/>` +
        (future ? '' : PN.ui ? PN.ui.iconAt(T.DICT_KINDS[d.kind].icon, b.x + 6, b.y + 16, 16) : '') + text +
        (future ? `<g class="tag"><rect x="${b.x + BW - 58}" y="${b.y + BH - 7}" width="54" height="18" rx="5"/><text x="${b.x + BW - 31}" y="${b.y + BH + 2}" text-anchor="middle" dominant-baseline="central">これから</text></g>` : '') +
        (isNow ? `<g class="tag nowtag"><rect x="${b.x + 4}" y="${b.y + BH - 4}" width="66" height="18" rx="5"/><text x="${b.x + 37}" y="${b.y + BH + 5}" text-anchor="middle" dominant-baseline="central">今回使った</text></g>` : '') +
        (n ? `<g class="ck"><circle cx="${b.x + BW - 5}" cy="${b.y + 5}" r="9"/><path d="M ${b.x + BW - 9} ${b.y + 5} l 3 3 l 5 -6"/></g>` : '') + '</g>';
    }).join('');
    const mk = (id, w, body, ref) => `<marker id="pn-map-${id}" markerUnits="userSpaceOnUse" markerWidth="${w}" markerHeight="${w}" viewBox="0 0 12 12" refX="${ref}" refY="6" orient="auto-start-reverse">${body}</marker>`;
    return `<svg class="map" width="${size.w}" height="${size.h}" viewBox="0 0 ${size.w} ${size.h}" role="group" aria-label="定義・定理のつながりの図"><defs>` +
      mk('derive', 11, '<path class="md" d="M 0 0 L 12 6 L 0 12 Z"/>', 11) + mk('conv', 11, '<path class="mc" d="M 2 1 L 11 6 L 2 11"/>', 11) + mk('spec', 13, '<path class="ms" d="M 1 1 L 11 6 L 1 11 Z"/>', 11) +
      `</defs>${lines}${boxes}</svg>`;
  }

  /* ---------- 画面 ---------- */
  let ui = null;
  const fresh = () => ({ grade: 0, unit: '', focus: null, zoom: null, x: 0, y: 0 });
  function legend() {
    const l = (t, extra) => `<svg class="map lg" width="36" height="14" viewBox="0 0 36 14" aria-hidden="true"><g class="edge e-${t}"><path d="M 3 7 H 33"/>${extra || ''}</g></svg>`;
    return `<span>${l('derive', '<path class="md" d="M 25 2 L 34 7 L 25 12 Z"/>')}証明に使う</span><span>${l('converse', '<path class="mc" d="M 9 3 L 3 7 L 9 11 M 27 3 L 33 7 L 27 11"/>')}逆</span>` +
      `<span>${l('special', '<path class="gap" d="M 3 7 H 33"/><path class="ms" d="M 24 2 L 34 7 L 24 12 Z"/>')}特別な場合</span><span>${l('similar')}似ている（つながりの証明ではない）</span>`;
  }
  function page() {
    const U = PN.ui, st = PN.app.state;
    ui = ui || fresh();
    const units = [...new Set(PN.dictData.filter(d => !ui.grade || d.grade === ui.grade).map(d => d.unit))];
    return `<div class="page map-page">${U.topbar('定理のつながり', '', { act: 'back', text: 'もどる' })}
      <div class="mapbar">${U.seg('map-grade', [{ id: '0', text: 'すべて' }, { id: '1', text: '中1' }, { id: '2', text: '中2' }, { id: '3', text: '中3' }], String(ui.grade), '学年')}
        <label class="sel">単元 <select data-change="map-unit" data-fid="map-unit"><option value="">すべて</option>${units.map(u => `<option${u === ui.unit ? ' selected' : ''}>${U.esc(u)}</option>`).join('')}</select></label>
        <button type="button" class="btn lg-b" data-act="map-legend" data-fid="map-legend" aria-expanded="${!!ui.legend}" aria-controls="maplegend">線の見方</button>
        <div class="legend${ui.legend ? ' open' : ''}" id="maplegend">${legend()}</div>
        <div class="zoom">${U.iconBtn('map-zoom', 'minus', '小さくする', 'data-v="-1"')}<button class="btn" data-act="map-fit" data-fid="map-fit">全体</button>${U.iconBtn('map-zoom', 'plus', '大きくする', 'data-v="1"')}</div></div>
      <div class="mapview" id="mapview"><div class="mapin" id="mapin">${draw(st)}</div></div>
      <p class="mapnote">上ほど基本、下ほど、上のことから導かれるものです。<b>教科書の流れに沿った一例です。</b></p></div>`;
  }
  function draw(st) {
    return render({ scope: st.scope, grade: ui.grade, unit: ui.unit, usedNow: PN.app.usedNow || [], usedCount: st.items, focus: ui.focus, gap: ui.gap || 36 });
  }
  const view = () => root.document.getElementById('mapview');
  function place(anim) {
    const v = view(); if (!v) return;
    const s = sizeOf(ui.gap), w = v.clientWidth, h = v.clientHeight, z = ui.zoom;
    const lim = (p, len, max) => (len <= max ? (ui.free ? Math.max(-len / 2, Math.min(max - len / 2, p)) : (max - len) / 2) : Math.max(max / 2 - len, Math.min(max / 2, p)));
    if (!ui.free) { ui.x = s.w * z <= w ? (w - s.w * z) / 2 : 0; ui.y = s.h * z <= h ? (h - s.h * z) / 2 : 0; }
    ui.x = lim(ui.x, s.w * z, w); ui.y = lim(ui.y, s.h * z, h);
    const el = root.document.getElementById('mapin');
    el.classList.toggle('anim', !!anim);
    el.style.transform = `translate(${ui.x}px,${ui.y}px) scale(${z})`;
  }
  function redraw() { const el = root.document.getElementById('mapin'); if (el) PN.ui.setHTML(el, draw(PN.app.state)); }
  function mount() {
    const v = view(); if (!v) return;
    ui.gap = gapFor(v.clientHeight);
    if (ui.zoom === null) ui.zoom = 1;
    if (PN.app.mapFocus) { ui.focus = PN.app.mapFocus; PN.app.mapFocus = null; }
    redraw(); place();
    // 指1本で動かす・2本で拡大。6 以上動いたら移動とみなす
    const ps = new Map(); let start = null;
    const snap = () => { const l = [...ps.values()]; start = { x: ui.x, y: ui.y, z: ui.zoom, p: l.map(q => ({ x: q.x, y: q.y })) }; };
    v.addEventListener('pointerdown', e => { ps.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ps.size === 1) ui.moved = false; snap(); });
    v.addEventListener('pointermove', e => {
      if (!ps.has(e.pointerId) || !start) return;
      ps.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const l = [...ps.values()], r = v.getBoundingClientRect();
      if (l.length === 1) {
        const dx = l[0].x - start.p[0].x, dy = l[0].y - start.p[0].y;
        if (!ui.moved && Math.hypot(dx, dy) < 6) return;
        if (!ui.moved) { ui.moved = true; try { v.setPointerCapture(e.pointerId); } catch { /* 使えない端末 */ } }
        ui.free = true; ui.x = start.x + dx; ui.y = start.y + dy; place();
      } else if (l.length === 2 && start.p.length === 2) {
        ui.moved = true;
        const d0 = Math.hypot(start.p[0].x - start.p[1].x, start.p[0].y - start.p[1].y) || 1, d1 = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y);
        const cx = (l[0].x + l[1].x) / 2 - r.left, cy = (l[0].y + l[1].y) / 2 - r.top;
        zoomTo(start.z * d1 / d0, cx, cy, { x: start.x, y: start.y, z: start.z });
      }
    });
    const up = e => { ps.delete(e.pointerId); if (ps.size) snap(); else start = null; };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => v.addEventListener(t, up));
    v.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); const r = v.getBoundingClientRect(); zoomTo(ui.zoom * (e.deltaY < 0 ? 1.1 : 0.9), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    v.addEventListener('focusin', e => { const n = e.target.closest('.node'); if (n) reveal(n.dataset.id, 0); });
  }
  function zoomTo(z, cx, cy, from) {
    const f = from || { x: ui.x, y: ui.y, z: ui.zoom }, v = view();
    z = Math.max(0.5, Math.min(2, z));
    if (cx === undefined) { cx = v.clientWidth / 2; cy = v.clientHeight / 2; }
    ui.free = true; ui.x = cx - (cx - f.x) * z / f.z; ui.y = cy - (cy - f.y) * z / f.z; ui.zoom = z; place();
  }
  // 箱が見える所まで動かす。right は、右側の板でかくれる幅
  function reveal(id, right) {
    const v = view(), b = boxOf(id, ui.gap), z = ui.zoom, W = v.clientWidth - right, x = ui.x + b.x * z, y = ui.y + b.y * z;
    let dx = 0, dy = 0;
    if (x + BW * z > W - 16) dx = W - 16 - (x + BW * z);
    if (x + dx < 8) dx = 8 - x;
    if (y + BH * z > v.clientHeight - 8) dy = v.clientHeight - 8 - (y + BH * z);
    if (y + dy < 8) dy = 8 - y;
    if (dx || dy) { ui.free = true; ui.x += dx; ui.y += dy; place(true); }
  }
  function act(name, el) {
    if (name === 'map-open') {
      if (ui.moved) { ui.moved = false; return true; }
      const back = { x: ui.x, y: ui.y, free: ui.free };
      ui.focus = el.dataset.id; redraw(); reveal(ui.focus, Math.min(520, root.innerWidth));
      PN.dict.openOverlay(ui.focus, { from: 'map', onClose() { Object.assign(ui, back, { focus: null }); redraw(); place(true); } });
      return true;
    }
    if (name === 'map-legend') { // せまい画面で、線の説明を開く・閉じる
      ui.legend = !ui.legend; el.setAttribute('aria-expanded', String(ui.legend));
      root.document.getElementById('maplegend').classList.toggle('open', ui.legend);
      return true;
    }
    if (name === 'map-zoom') { zoomTo(ui.zoom + 0.25 * Number(el.dataset.v)); return true; }
    if (name === 'map-fit') { const v = view(), s = sizeOf(ui.gap); ui.zoom = Math.max(0.5, Math.min(1, v.clientWidth / s.w, v.clientHeight / s.h)); ui.free = false; place(true); return true; }
    if (name === 'map-grade') { ui.grade = Number(el.dataset.v); ui.unit = ''; PN.app.render(); return true; }
    return false;
  }
  const change = (name, v) => { if (name === 'map-unit') { ui.unit = v; redraw(); } };
  const reset = () => { ui = null; };

  PN.map = { render, routes, crossings, page, mount, act, change, reset };
})(typeof window !== 'undefined' ? window : globalThis);
