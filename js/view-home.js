/*
 * view-home.js — ホームと問題一覧
 * ホームの主役は「はじめる」の1つだけ。進め方と内容は、変えたい人だけが、下の小さな切りかえで変える
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const M = PN.model, C = PN.course, T = PN.terms, U = PN.ui, esc = U.esc;

  const star = '<em class="rcm">おすすめ</em>';
  let menu = null; // 「学んだ範囲」の板。{ want: 押した内容（「変える」から開いたときは null） }。閉じていれば null
  const countBest = (st, n) => M.problems().filter(P => C.bestOf(st, P.id) === n).length;

  /* ---------- クリアの目安 ---------- */
  // {marks: 丸2つと星, text: 言葉}
  function goalMark(c, st) {
    const r = C.clear(c, st), star = r.star2 >= 1, dots = Math.min(2, r.done - (star ? 1 : 0)), left = Math.max(0, 2 - dots) + (star ? 0 : 1);
    const ck = '<path class="gck" d="M7.500 12.300l3 3 6-6.300"/>';
    const dot = on => `<svg class="gs${on ? ' on' : ''}" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/>${on ? ck : ''}</svg>`;
    const st5 = `<svg class="gs${star ? ' on' : ''}" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.400 7 1-5.100 4.900 1.200 7L12 17.800l-6.200 3.300 1.200-7L1.900 9.200l7-1z"/>${star ? ck : ''}</svg>`;
    const bar = on => `<i class="gb${on ? ' on' : ''}"></i>`;
    const text = r.cleared ? `<span class="cleared">${U.icon('check', 16)}クリア</span>`
      : `<span class="goal-t">${r.done === 0 ? '3問できたらクリア（★2以上を1問）' : `あと${left}問${star ? '' : '（★2以上を1問）'}`}</span>`;
    return { marks: `<span class="goal-m">${dot(dots > 0)}${bar(dots > 1)}${dot(dots > 1)}${bar(star && dots > 1)}${st5}</span>`, text };
  }

  /* ---------- ホームの部品 ---------- */
  // 小さな切りかえの1つ。note は、名前の下の小さな字
  const tab = (act, id, text, on, o) => `<button type="button" class="ht" data-act="${act}" data-v="${id}" data-fid="${act}-${id}" ${o.lock ? 'data-lock aria-haspopup="dialog"' : `aria-pressed="${on}"`}${o.off ? ' disabled' : ''}>${o.star ? star : ''}<b>${U.phrase(text)}</b>${o.note ? `<small>${o.note}</small>` : ''}</button>`;
  // lock: まだ学んでいない内容。うすく見せるが、押せる（押すと、「学んだ範囲」の板が開く）
  function courseTab(c, st, now, way) {
    const lock = !C.isOpen(c, st.scope), off = !lock && !C.pool(c, st.scope).length;
    return tab('course', c.id, c.name, c === now, { lock, off, star: !lock && !off && way.pickup === c.id, note: lock ? `${esc(T.SCOPES.find(s => s.id === c.minScope).tab)}を学んだら<span>えらべます</span>` : off ? 'まだありません' : '' });
  }
  const toStart = fid => { if (root.document) U.focus(root.document.getElementById('app'), fid); };
  const link = (act, v, ic, name) => `<button type="button" class="btn" data-act="${act}"${v ? ` data-v="${v}"` : ''} data-fid="entry-${ic}">${U.icon(ic, 20)}${name}</button>`;
  // 内容の切りかえのすぐ上に出す、いまの「学んだ範囲」
  const scopeRow = st => `<p class="scope-r"><span>学んだ範囲：<b>${esc(T.SCOPES.find(x => x.id === st.scope).short)}</b></span><button type="button" class="btn scope-b" data-act="scope-open" data-fid="scope-open" aria-haspopup="dialog" aria-label="学んだ範囲を変える">変える</button></p>`;
  // 「学んだ範囲」の板。開いている間は、うしろを押せなくする（inert）
  function scopeBoard(st) {
    return `<div class="scope"><div class="scope-x" data-act="scope-close"></div><div class="card scope-m" role="dialog" aria-modal="true" aria-labelledby="scope-t"><h2 id="scope-t">どこまで学びましたか？</h2><p>${U.phrase('相似まで学んでいれば、|相似と混合がえらべます。')}</p>
      ${T.SCOPES.map(x => `<button type="button" class="scope-i" data-act="scope" data-v="${x.id}" data-fid="scope-${x.id}" aria-pressed="${x.id === st.scope}">${x.id === st.scope ? U.icon('check', 18) : ''}<small>${x.grade}</small>${esc(x.short)}</button>`).join('')}
      <button type="button" class="btn text" data-act="scope-close" data-fid="scope-close">やめる</button></div></div>`;
  }

  function home() {
    const st = PN.app.state, first = !st.scope;
    const bg = '<svg class="home-bg" width="700" height="560" viewBox="0 0 700 560" aria-hidden="true"><path d="M150 540L330 228 510 540z"/><path d="M180 545L440 95 700 545z"/></svg>';
    const head = `<header class="home-h"><h1>証明ナビ</h1></header>`, back = menu ? ' inert' : '';
    if (first) return `<div class="page home">${bg}${head}<section class="ask-scope"><h2>どこまで学びましたか？</h2><div class="scope-cards">${T.SCOPES.map(s =>
      `<button type="button" class="card scope-card" data-act="scope" data-v="${s.id}" data-fid="scope-${s.id}"><small>${s.grade}</small><b>${esc(s.short)}</b><span>${esc(s.sub)}</span></button>`).join('')}</div><p>あとから変えられます</p></section></div>`;
    const way = C.nowWay(st), rec = C.recommend(st), c = C.nowCourse(st), g = goalMark(c, st);
    return `<div class="page home">${bg}${head}<section class="hero" aria-label="練習を始める"${back}>
      <button type="button" class="hero-go" data-act="start" data-fid="start"><b>${Object.keys(st.problems).length ? 'つづきから' : 'はじめる'}</b><span>${esc(c.name)} ・ ${esc(way.name)}</span></button>
      <p class="goal-row">${g.marks}${g.text}</p>
      <div class="hts" role="group" aria-label="進め方">${PN.wayData.map(w => tab('way', w.id, w.name,w === way, { star: w === rec })).join('')}</div>
      <p class="way-d">${U.phrase(way.desc)}</p><p class="way-n">いつでも変えられます</p>
      <div class="scoped">${scopeRow(st)}<div class="hts" role="group" aria-label="内容">${PN.courseData.filter(x => x.pick === 'random').map(x => courseTab(x, st, c, way)).join('')}</div></div>
      <button type="button" class="btn text" data-act="course" data-v="pick" data-fid="pick">問題を自分でえらぶ</button></section>
      <nav class="home-f" aria-label="ほかのページ"${back}>${link('go', '#/guide', 'parts', '証明のつくり')}${link('go', '#/dict', 'book', '辞書')}${link('go', '#/map', 'map', '相関図')}${link('record', '', 'check', '自分の記録')}</nav>${menu ? scopeBoard(st) : ''}</div>`;
  }
  // 開いたとき、最初に選ばれているのは主役のボタン
  const mount = () => { if (menu) { menu = null; PN.app.render(); } U.focus(root.document.getElementById('app'), 'start'); };

  /* ---------- 自分の記録（まん中の板） ---------- */
  function recordText(st) {
    const n = [1, 2, 3].map(k => countBest(st, k)), items = PN.dictData.filter(d => st.items[d.id]).length;
    const last = st.problems[st.lastPid], lastP = M.problem(st.lastPid), change = last && lastP && last.hintPrev !== null && last.hintLast !== null
      ? `${lastP.id}: 前回 ヒント${last.hintPrev || 'なし'} → 今回 ヒント${last.hintLast || 'なし'}` : '';
    return [].concat(n[0] + n[1] + n[2] === 0 ? 'まだありません。' : [`えらんでできた: ${n[2]}問`, `ヒントあり: ${n[1]}問`, `見た: ${n[0]}問`, `使ったことのある根拠: ${items}個`], change || [], '',
      PN.store.persistent ? '記録は、このパソコンの中だけに残ります。' : 'このパソコンでは記録を残せません。閉じると消えます。').join('\n');
  }
  async function record() {
    if (await PN.app.ask(recordText(PN.app.state), { title: '自分の記録', okLabel: '相関図で見る', cancelLabel: '閉じる' })) PN.app.go('#/map');
  }

  /* ---------- 問題一覧 ---------- */
  const blank = () => ({ family: 'all', star: [], use: '', status: '' });
  let f = blank();
  function shownList(st) {
    const c = C.course('pick'), all = C.pool(c, st.scope);
    const list = all.filter(P => (f.family === 'all' || P.family === f.family) && (!f.star.length || f.star.includes(P.star)) &&
      (!f.use || M.usesItem(P, f.use)) && (f.status === '' || C.bestOf(st, P.id) === Number(f.status)));
    return { all, list };
  }
  function problemCard(P, st) {
    const b = C.bestOf(st, P.id), r = st.problems[P.id], h = b === 2 && r.hintLast >= 3 ? `ヒント${r.hintLast}まで` : T.STATUS[b].name;
    return `<button type="button" class="card pcard" data-act="go" data-v="#/q/${P.id}" data-fid="p-${P.id}">${PN.fig.thumb(P.fig)}<span class="pc"><small>${P.id}</small><b>${esc(P.title)}</b>
      <span class="pc-s">${U.stars(P.star)}<span>${T.FAMILY[P.family].name}</span></span><span class="pc-st s${b}">${U.statusIcon(b)}${h}</span></span></button>`;
  }
  function list() {
    const st = PN.app.state, { all, list: l } = shownList(st), on = f.family !== 'all' || f.star.length || f.use || f.status !== '';
    const fams = [{ id: 'all', text: 'すべて' }, { id: 'cong', text: '合同' }, { id: 'sim', text: '相似' }];
    const uses = PN.dictData.filter(d => all.some(P => M.usesItem(P, d.id)));
    const way = C.way(st.way);
    return `<div class="page list-page">${U.topbar('問題をえらぶ', `<span class="count">${way ? `「${esc(way.name)}」で始まります　` : ''}${all.length}問中 ${l.length}問を表示</span>${U.guideBtn()}`, { act: 'back', text: 'もどる' })}
      <div class="filters">${U.seg('f-family', fams, f.family, '種類')}<div class="starf" role="group" aria-label="難しさ">${[1, 2, 3].map(n => `<button type="button" class="chip-b" data-act="f-star" data-v="${n}" data-fid="f-star-${n}" aria-pressed="${f.star.includes(n)}">${f.star.includes(n) ? U.icon('check', 14) : ''}★${n}</button>`).join('')}</div>
        <label class="sel">使う定理 <select data-change="f-use" data-fid="f-use"><option value="">すべて</option>${uses.map(d => `<option value="${d.id}"${f.use === d.id ? ' selected' : ''}>${esc(d.label)}</option>`).join('')}</select></label>
        <label class="sel">状態 <select data-change="f-status" data-fid="f-status"><option value="">すべて</option>${T.STATUS.map((s, i) => `<option value="${i}"${f.status === String(i) ? ' selected' : ''}>${s.name}</option>`).join('')}</select></label>
        ${on ? U.btn('f-clear', 'しぼりこみを消す', '', 'text') : ''}</div>
      <div class="plist">${l.length ? `<div class="pgrid">${l.map(P => problemCard(P, st)).join('')}</div>` : `<div class="empty"><p>あてはまる問題がありません</p>${on ? U.btn('f-clear', 'しぼりこみを消す') : ''}</div>`}</div></div>`;
  }

  function act(name, el) {
    const v = el && el.dataset.v, app = PN.app, st = app.state;
    const openBoard = want => { menu = { want }; app.render(); toStart('scope-' + st.scope); };
    if (name === 'scope') { // 押した内容が使える範囲なら、それをえらぶ。使えなくなった内容は、えらんだままにしない
      const want = menu && menu.want; menu = null; st.scope = v;
      if (want && C.isOpen(C.course(want), v)) { st.course = want; st.current = null; }
      if (st.course && !C.isOpen(C.course(st.course), v)) { st.course = null; st.current = null; }
      app.save(); app.render(); toStart('start'); return true;
    }
    if (name === 'scope-open') { openBoard(null); return true; }
    if (name === 'scope-close') { if (menu) { const to = menu.want ? 'course-' + menu.want : 'scope-open'; menu = null; app.render(); toStart(to); } return true; }
    if (name === 'way') { st.way = v; st.current = null; app.save(); app.render(); return true; }
    if (name === 'course' && v === 'pick') { st.way = C.nowWay(st).id; app.save(); app.go('#/list'); return true; }
    if (name === 'course' && !C.isOpen(C.course(v), st.scope)) { openBoard(v); return true; }
    if (name === 'course') { st.course = v; st.current = null; app.save(); app.render(); return true; }
    if (name === 'start') {
      const c = C.nowCourse(st);
      st.way = C.nowWay(st).id; st.course = c.id; st.current = null; app.save(); app.go('#/run/' + c.id);
      return true;
    }
    if (name === 'record') { record(); return true; }
    if (name === 'f-family') { f.family = v; app.render(); return true; }
    if (name === 'f-star') { const n = Number(v); f.star = f.star.includes(n) ? f.star.filter(x => x !== n) : f.star.concat(n); app.render(); return true; }
    if (name === 'f-clear') { f = blank(); app.render(); return true; }
    return false;
  }
  function change(name, v) {
    if (name === 'f-use') f.use = v; else if (name === 'f-status') f.status = v; else return;
    PN.app.render();
  }

  PN.home = { home, list, act, change, mount, recordText, problemCard };
})(typeof window !== 'undefined' ? window : globalThis);
