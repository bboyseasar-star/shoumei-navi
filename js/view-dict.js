/*
 * view-dict.js — 辞書（全画面と、問題の途中に重ねる板。中身を描く関数は同じ）
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const M = PN.model, T = PN.terms, U = PN.ui, esc = U.esc;
  const doc = () => root.document;

  let page = { q: '', kind: 'all', id: null }; // 全画面のとき
  let sheet = null;                             // 板 { q, kind, id, from, onClose, dlg, back }

  const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/\s/g, '');
  function found(v) {
    const q = norm(v.q);
    return PN.dictData.filter(d => (v.kind === 'all' || d.kind === v.kind) && (!q || norm(d.name + '\n' + d.label + '\n' + d.statement).includes(q)));
  }

  /* ---------- 一覧 ---------- */
  function rows(v) {
    const st = PN.app.state, list = found(v), units = [...new Set(list.map(d => d.unit))];
    if (!list.length) return '<p class="empty">あてはまる項目がありません</p>';
    return units.map(u => `<h3>${esc(u)}</h3>${list.filter(d => d.unit === u).map(d => {
      const future = !M.inScope(d.scope, st.scope);
      return `<button type="button" class="drow${future ? ' future' : ''}" data-act="dict-item" data-id="${d.id}" data-fid="d-${d.id}"${v.id === d.id ? ' aria-current="true"' : ''}>${U.icon(T.DICT_KINDS[d.kind].icon, 16)}<b>${esc(d.name)}</b>${future ? '<span class="fut">これから学ぶ</span>' : st.items[d.id] ? `<span class="usedck">${U.icon('check', 14)}使った</span>` : ''}</button>`;
    }).join('')}`).join('');
  }
  function filters(v) {
    const ks = [['all', 'すべて']].concat(Object.entries(T.DICT_KINDS).map(([k, x]) => [k, x.short]));
    return `<div class="kinds" role="group" aria-label="種別">${ks.map(([k, t]) => `<button type="button" class="chip-b" data-act="dict-kind" data-v="${k}" data-fid="kind-${k}" aria-pressed="${v.kind === k}">${t}</button>`).join('')}</div>`;
  }
  const search = v => `<label class="search">${U.icon('search', 18)}<input type="search" data-input="dict-q" data-fid="dict-q" value="${esc(v.q)}" placeholder="ことばでさがす" aria-label="ことばでさがす" autocomplete="off"></label>`;

  /* ---------- 1項目 ---------- */
  // 「〇〇より、□□だから、△△」の、はじめ（わかっていること）と終わり（言えること）に線を引く
  function phrase(t) {
    const p = t.split('、'), last = p.length - 1;
    if (!last) return U.nowrap(t);
    return p.map((s, i) => (i === last ? `<span class="u-goal">${U.nowrap(s)}</span>` : i === 0 && (last > 1 || /より$/.test(s)) ? `<span class="u-given">${U.nowrap(s)}</span>` : U.nowrap(s))).join('、');
  }
  function item(d, over) {
    const st = PN.app.state, future = !M.inScope(d.scope, st.scope), probs = over ? [] : M.problemsUsing(d.id, st.scope);
    const mis = d.misuse.map(m => `<dl><dt>ちがう書き方</dt><dd>${U.nowrap(m.ng)}</dd><dt>正しい書き方</dt><dd><b>${U.nowrap(m.ok)}</b></dd></dl><p>${U.nowrap(m.why)}</p>`).join('');
    return `<article class="ditem"><p class="dmeta">${U.kindTag(d.kind, true)}<span>中${d.grade}・${esc(d.unit)}</span>${future ? '<span class="fut">これから学ぶ</span>' : ''}</p>
      <h2 tabindex="-1" data-fid="dict-title">${esc(d.name)}</h2>
      <div class="dbody${d.fig ? '' : ' nofig'}">${d.fig ? `<div class="dfig">${PN.fig.dictSvg(d.fig, 'dict', d.name + 'の図')}</div>` : ''}
        <div class="dtext"><p>${U.nowrap(d.statement)}</p></div></div>
      <section class="dphrase"><h3>証明での書き方</h3>${d.phrases.map(p => `<p>${phrase(p)}</p>`).join('')}<small>実線はわかっていること、波線は言えること</small></section>
      <section class="dmis"><h3>よくある誤用</h3>${mis}</section>
      ${over ? '<p class="dnote">使う問題は、ホームの辞書から見られます</p>' : `<section class="duse"><h3>この定理を使う問題</h3>${probs.length ? `<div class="chips">${probs.map(P => `<button type="button" class="btn" data-act="go" data-v="#/q/${P.id}" data-fid="use-${P.id}">${P.id} ${esc(P.title)}</button>`).join('')}</div>` : '<p>いまの範囲には、まだありません</p>'}</section>
      <button type="button" class="btn dmap" data-act="dict-map" data-id="${d.id}" data-fid="dict-map">${U.icon('map', 18)}つながりを見る</button>`}</article>`;
  }

  /* ---------- 全画面 ---------- */
  function render(id) {
    const d = M.dict(id);
    page.id = d ? d.id : null;
    const pick = d || (root.innerWidth > 900 ? found(page)[0] : null);
    return `<div class="page dict-page${d ? ' has-item' : ''}">${U.topbar('辞書', search(page) + `<button type="button" class="btn" data-act="go" data-v="#/guide" data-fid="to-guide">${U.icon('parts', 18)}証明のつくり</button>` + U.btn('go', U.icon('map', 18) + '相関図を見る', 'data-v="#/map"'), { act: 'back', text: 'もどる' })}
      <div class="dict-b"><nav class="card dlist" aria-label="項目">${filters(page)}<div class="drows" id="drows">${rows(Object.assign({}, page, { id: pick && pick.id }))}</div></nav>
      <div class="card dpane" id="dpane"><button type="button" class="btn to-list" data-act="go" data-v="#/dict" data-fid="to-list">${U.icon('back', 18)}一覧にもどる</button>${pick ? item(pick) : ''}</div></div></div>`;
  }
  function mount() { const r = doc().querySelector('.drow[aria-current]'); if (r) r.scrollIntoView({ block: 'nearest' }); }

  /* ---------- 重ねて開く板 ---------- */
  // from: 'problem' は問題の途中か完了、'map' は相関図の札（せまい板）、'page' はそのほかの画面の「証明のつくり」
  function sheetHtml() {
    const map = sheet.from === 'map', v = sheet.from === 'problem' && PN.problem._view(), close = `<button type="button" class="btn primary" data-act="dict-close" data-fid="dict-close">${v && !v.done ? '問題にもどる' : '閉じる'}</button>`;
    if (sheet.guide) return `<header class="sheet-h"><h2>${esc(PN.guideData.title)}</h2>${U.btn('dict-list', U.icon('back', 18) + '辞書')}${close}</header><div class="sheet-b" tabindex="0" role="region" aria-label="${esc(PN.guideData.title)}">${PN.guide.body(true)}</div>`;
    return `<header class="sheet-h"><h2>辞書</h2>${!sheet.id && !map ? U.btn('dict-guide', U.icon('parts', 18) + '証明のつくり') : ''}${sheet.id && !map ? U.btn('dict-list', U.icon('back', 18) + '一覧を見る') : ''}${close}</header>
      <div class="sheet-b">${sheet.id ? item(M.dict(sheet.id), true) : `<div class="sheet-f">${search(sheet)}${filters(sheet)}</div><div class="drows" id="srows">${rows(sheet)}</div>`}</div>`;
  }
  function openOverlay(id, opt) {
    if (sheet || (root.AppModal && root.AppModal.isOpen())) return;
    const a = doc().activeElement, d = doc().createElement('dialog');
    sheet = Object.assign({ q: '', kind: 'all', id: M.dict(id) ? id : null, dlg: d, back: a && a.closest('[data-fid]') ? a.closest('[data-fid]').dataset.fid : null }, opt);
    d.className = 'sheet' + (sheet.from === 'map' ? ' narrow' : '');
    if (sheet.guide) PN.guide.reset();
    d.innerHTML = '<div class="sheet-in"></div>';
    doc().getElementById('overlay').append(d);
    draw();
    d.addEventListener('cancel', e => { e.preventDefault(); close(); });
    d.addEventListener('click', e => { if (e.target === d) close(); });
    if (d.showModal) d.showModal(); else { d.setAttribute('open', ''); d.classList.add('plain'); doc().getElementById('app').inert = true; }
    U.focus(d, sheet.guide ? 'guide-next' : sheet.id ? 'dict-title' : 'dict-q');
  }
  function draw() {
    sheet.dlg.classList.toggle('wide', !!sheet.guide); // 「証明のつくり」は、ページと同じならびが入る大きな板
    sheet.dlg.setAttribute('aria-label', sheet.guide ? PN.guideData.title : '辞書');
    U.setHTML(sheet.dlg.firstChild, sheetHtml());
  }
  function close() {
    if (!sheet) return;
    const s = sheet; sheet = null;
    doc().getElementById('app').inert = false;
    const end = () => { if (s.dlg.open && s.dlg.close) s.dlg.close(); s.dlg.remove(); if (s.back) U.focus(doc().getElementById('app'), s.back); };
    s.dlg.classList.add('closing');
    if (s.onClose) s.onClose();
    if (U.reduced()) end(); else root.setTimeout(end, 160);
  }

  function act(name, el) {
    const inSheet = sheet && sheet.dlg.contains(el), v = inSheet ? sheet : page;
    switch (name) {
      case 'dict-item': if (inSheet) { sheet.id = el.dataset.id; draw(); sheet.dlg.querySelector('.sheet-b').scrollTop = 0; U.focus(sheet.dlg, 'dict-title'); } else PN.app.go('#/dict/' + el.dataset.id); return true;
      case 'dict-kind': v.kind = el.dataset.v; if (inSheet) draw(); else PN.app.render(); return true;
      case 'guide-open': openOverlay(null, { from: PN.problem._view() ? 'problem' : 'page', guide: true }); return true;
      case 'dict-guide': sheet.guide = true; PN.guide.reset(); draw(); U.focus(sheet.dlg, 'dict-list'); return true;
      case 'dict-list': sheet.id = null; sheet.guide = false; draw(); U.focus(sheet.dlg, 'dict-q'); return true;
      case 'dict-close': close(); return true;
      case 'dict-map': PN.app.mapFocus = el.dataset.id; PN.app.go('#/map'); return true;
    }
    return false;
  }
  function input(name, value, el) {
    if (name !== 'dict-q') return;
    const over = sheet && sheet.dlg.contains(el), v = over ? sheet : page;
    v.q = value;
    U.setHTML(doc().getElementById(over ? 'srows' : 'drows'), rows(v));
  }

  PN.dict = { render, mount, openOverlay, close, isOpen: () => !!sheet, act, input, reset() { page = { q: '', kind: 'all', id: null }; } };
})(typeof window !== 'undefined' ? window : globalThis);
