/*
 * app.js — 起動・画面の切り替え・操作の受け口
 */
(function (root) {
  'use strict';
  const PN = root.PN, M = PN.model, C = PN.course, U = PN.ui, doc = root.document;
  const app = PN.app = { state: PN.store.load(), usedNow: [], mapFocus: null };
  const el = () => doc.getElementById('app');
  let cur = null, passing = false, started = null, urlMode = false; // いまの住所・確かめずに通す印・問題を開いた住所・住所の mode を使ったか（始めの1回だけ使う）

  app.save = () => PN.store.save(app.state);
  const modalOpen = () => !!(root.AppModal && root.AppModal.isOpen());
  // 確かめる。部品が読めないときは、止めずに進める
  app.ask = (text, opt) => (root.AppModal ? root.AppModal.confirm(text, opt) : Promise.resolve(true));

  /* ---------- 住所 ---------- */
  const parse = h => { const p = String(h).replace(/^#\/?/, '').split('/'); return { name: p[0] || 'home', arg: p[1] || null }; };
  app.go = h => { if (root.location.hash === h) app.render(true); else root.location.hash = h; };
  const query = () => { try { return new URLSearchParams(root.location.search); } catch { return { get: () => null }; } };
  // 全角・小文字・p6 も P06 に直す
  function pid(s) {
    const m = /^P?0*(\d{1,3})$/.exec(String(s || '').normalize('NFKC').trim().toUpperCase());
    return m ? 'P' + m[1].padStart(2, '0') : null;
  }
  const notice = (text, buttons) => `<div class="page notice"><div class="card"><p>${text}</p><div class="chips">${buttons}</div></div></div>`;
  const homeBtn = U.btn('home', 'ホームへ');

  /* ---------- 描く ---------- */
  function openProblem(r) { // 開けたら null、開けなければ案内の画面
    const key = r.name + '/' + r.arg, st = app.state;
    if (started === key) return null;
    let P, opt;
    if (r.name === 'q') {
      P = M.problem(pid(r.arg));
      if (!P) return notice('この番号の問題は見つかりませんでした。番号を確かめてください。', homeBtn);
      if (st.scope && !M.inScope(P.scope, st.scope) && app.allowed !== P.id) {
        const s = PN.terms.SCOPES.find(x => x.id === P.scope);
        return notice(`この問題は『${s.short}』の範囲です。このまま始めますか？`, homeBtn + U.btn('start-anyway', '始める', `data-v="${P.id}"`, 'primary'));
      }
      const q = query(), mine = pid(q.get('q')) === P.id, mode = mine && !urlMode && /^(watch|select)$/.test(q.get('mode')) ? q.get('mode') : null;
      if (mode) urlMode = true;
      opt = { fromUrl: mine, mode };
    } else {
      const c = C.course(r.arg), list = c && st.scope ? C.pool(c, st.scope) : [];
      if (!c || c.pick !== 'random' || !list.length) return notice(c && st.scope ? 'この範囲には、まだ問題がありません。' : 'コースが見つかりませんでした。', homeBtn);
      const w = C.nowWay(st); st.way = w.id;
      if (!st.current || st.current.course !== c.id || !list.some(x => x.id === st.current.pid)) {
        const n = C.next(c, st, null, w); st.rounds = n.rounds; st.current = { course: c.id, pid: n.pid }; app.save();
      }
      P = M.problem(st.current.pid);
      opt = { course: c, no: C.turnOf(C.roundKey(c, w), st, P.id) };
    }
    PN.problem.open(P, opt);
    started = key;
    return null;
  }
  app.render = enter => {
    let r = parse(cur), html, mount = null;
    if (!app.state.scope && (r.name === 'list' || r.name === 'run')) r = { name: 'home' };
    if (r.name === 'q' || r.name === 'run') {
      html = openProblem(r);
      if (html === null) { html = PN.problem.render(); mount = PN.problem.mount; }
    } else {
      if (started) { PN.problem.close(); started = null; }
      if (r.name === 'list') html = PN.home.list();
      else if (r.name === 'dict') { html = PN.dict.render(r.arg); mount = PN.dict.mount; }
      else if (r.name === 'map') { html = PN.map.page(); mount = PN.map.mount; }
      else if (r.name === 'guide') { if (enter) PN.guide.reset(); html = PN.guide.render(); }
      else { html = PN.home.home(); if (enter) mount = PN.home.mount; }
    }
    const box = el(), keep = [...doc.querySelectorAll('.drows,.plist')].map(x => x.scrollTop);
    if (enter) box._html = null;
    U.setHTML(box, html);
    if (!enter) [...doc.querySelectorAll('.drows,.plist')].forEach((x, i) => { x.scrollTop = keep[i] || 0; });
    if (enter && box.firstElementChild) { box.firstElementChild.classList.add('enter'); root.scrollTo(0, 0); }
    if (mount) mount();
  };
  app.reopen = () => { started = null; app.render(true); };

  async function onHash() {
    const to = root.location.hash || '#/home';
    if (to === cur) return;
    const same = parse(to).name === parse(cur).name && parse(to).name === 'dict';
    if (!passing) {
      if (PN.dict.isOpen()) { PN.dict.close(); restore(); return; }
      if (PN.problem.busy()) {
        restore();
        if (modalOpen()) return;
        const ok = await app.ask('途中までの答えは残りません。', { title: 'この問題をやめますか？', cancelLabel: '続ける', okLabel: 'やめる' });
        if (ok) { passing = true; root.location.hash = to; }
        return;
      }
    }
    passing = false;
    if (parse(to).name !== parse(cur).name) { if (parse(to).name === 'map') PN.map.reset(); if (parse(to).name !== 'q' && parse(to).name !== 'run') app.allowed = null; }
    if (parse(to).name === 'home') app.usedNow = [];
    if (started && started !== parse(to).name + '/' + parse(to).arg) { PN.problem.close(); started = null; }
    cur = to;
    app.render(!same);
  }
  const restore = () => { root.location.replace(root.location.href.split('#')[0] + cur); };

  /* ---------- 操作の受け口 ---------- */
  const BACK = { list: '#/home', dict: '#/home', map: '#/home', q: '#/list', run: '#/home' };
  function act(name, t) {
    if (modalOpen()) return;
    if (name === 'go') { app.go(t.dataset.v); return; }
    if (name === 'home') { app.go('#/home'); return; }
    if (name === 'back') { app.go(parse(cur).name === 'q' && !app.state.scope ? '#/home' : BACK[parse(cur).name] || '#/home'); return; }
    if (name === 'start-anyway') { app.allowed = t.dataset.v; app.render(true); return; }
    if (PN.dict.act(name, t) || PN.guide.act(name, t) || PN.home.act(name, t)) return;
    if (parse(cur).name === 'map') { PN.map.act(name, t); return; }
    PN.problem.act(name, t);
  }
  doc.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-act]');
    if (t && !t.disabled) act(t.dataset.act, t);
  });
  doc.addEventListener('change', e => {
    const n = e.target.dataset && e.target.dataset.change; if (!n) return;
    PN.home.change(n, e.target.value); PN.map.change(n, e.target.value);
  });
  doc.addEventListener('input', e => { const n = e.target.dataset && e.target.dataset.input; if (n) PN.dict.input(n, e.target.value, e.target); });
  doc.addEventListener('keydown', e => {
    if (modalOpen() || e.isComposing) return;
    const t = e.target, opt = t.closest && t.closest('[role=option]'), hole = t.closest && t.closest('[data-act=hole]');
    if (opt || hole) { // 証明欄の穴と、その選択肢。Enter・Space は、ふつうのボタンと同じ
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; } // 押したままで、次々に答えないように
      if (e.key === 'Escape') { e.preventDefault(); act('hole-close', t); return; }
      if (hole) { if (e.key === 'ArrowDown') { e.preventDefault(); if (hole.getAttribute('aria-expanded') === 'false') act('hole', hole); } return; }
      const list = [...opt.closest('[role=listbox]').querySelectorAll('[role=option]')], i = list.indexOf(opt), cols = list.filter(x => x.offsetTop === list[0].offsetTop).length;
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: list.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      if (list[to]) { list.forEach((x, k) => { x.tabIndex = k === to ? 0 : -1; }); list[to].focus(); }
      return;
    }
    if (e.repeat && e.key === 'Enter' && t.closest && t.closest('.go-b')) { e.preventDefault(); return; } // 押したままで、証明が次々に進まないように
    if (e.key === 'Escape' && !PN.dict.isOpen()) { // 相関図でえらんだ札・ホームの「習った範囲」を閉じる
      if (parse(cur).name === 'map') PN.map.act('map-clear'); else if (parse(cur).name === 'home') PN.home.act('scope-close', t);
      return;
    }
    const b = t.closest && t.closest('[role=button]');
    if (b && b.tagName.toLowerCase() !== 'button' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) act(b.dataset.act, b); }
  });
  root.addEventListener('hashchange', onHash);
  let rs = 0;
  root.addEventListener('resize', () => { root.clearTimeout(rs); rs = root.setTimeout(() => { if (parse(cur).name === 'map' && !PN.dict.isOpen()) app.render(); }, 150); });

  /* ---------- 起動 ---------- */
  const q0 = query().get('q');
  if (!root.location.hash && q0) root.location.replace(root.location.href.split('#')[0] + '#/q/' + (pid(q0) || 'none'));
  cur = root.location.hash || '#/home';
  app.render(true);
})(window);
