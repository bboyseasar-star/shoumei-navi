/*
 * view-home.js — ホームと問題一覧
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const M = PN.model, C = PN.course, T = PN.terms, U = PN.ui, esc = U.esc;

  // コースの線画（種類がわからないよう、4枚とも同じ色）
  const ART = {
    cong: '<path d="M6 52L24 14 44 52z"/><path d="M52 52L70 14 90 52z"/>',
    sim: '<path d="M6 52L17 28 30 52z"/><path d="M38 52L60 6 90 52z"/>',
    mix: '<path d="M6 32H34C50 32 46 14 62 14H84M34 32C50 32 46 50 62 50H84"/><path d="M78 8l7 6-7 6M78 44l7 6-7 6"/>',
    pick: '<rect x="8" y="16" width="30" height="38" rx="4"/><path d="M42 18l22-6 8 36-22 5"/><path d="M74 20l12 5-9 30-4-1"/><path d="M16 28h14M16 36h14"/>'
  };
  const art = a => `<svg class="art" width="58" height="36" viewBox="0 0 96 60" aria-hidden="true">${ART[a] || ART.pick}</svg>`;
  // 進め方の線画: 見る（目）・作る（証明の行と穴）・ためす（山と旗）
  const WAY_ART = {
    look: '<path d="M4 24C10 13 17 9 24 9s14 4 20 15c-6 11-13 15-20 15S10 35 4 24z"/><circle cx="24" cy="24" r="7"/>',
    make: '<path d="M7 10h26M7 38h18"/><rect x="7" y="18" width="34" height="12" rx="3" stroke-dasharray="4 3"/><path d="M34 26l5 14 2.500-5.500L47 32z"/>',
    try: '<path d="M3 41L19 17l9 13 5-7 12 18z"/><path d="M19 17V5l10 4-10 4"/>'
  };
  const star = '<em class="rcm">おすすめ</em>';
  const countBest = (st, n) => M.problems().filter(P => C.bestOf(st, P.id) === n).length;

  /* ---------- クリアの目安 ---------- */
  // {marks: 丸2つと星, text: 言葉}
  function goalMark(c, st) {
    const r = C.clear(c, st);
    if (!r) return { marks: '', text: `<span class="goal-t">えらんでできた ${C.pool(c, st.scope).filter(P => C.bestOf(st, P.id) === 3).length}問</span>` };
    const star = r.star2 >= 1, dots = Math.min(2, r.done - (star ? 1 : 0)), left = Math.max(0, 2 - dots) + (star ? 0 : 1);
    const ck = '<path class="gck" d="M7.500 12.300l3 3 6-6.300"/>';
    const dot = on => `<svg class="gs${on ? ' on' : ''}" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/>${on ? ck : ''}</svg>`;
    const st5 = `<svg class="gs${star ? ' on' : ''}" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.400 7 1-5.100 4.900 1.200 7L12 17.800l-6.200 3.300 1.200-7L1.900 9.200l7-1z"/>${star ? ck : ''}</svg>`;
    const bar = on => `<i class="gb${on ? ' on' : ''}"></i>`;
    const text = r.cleared ? `<span class="cleared">${U.icon('check', 16)}クリア</span>`
      : `<span class="goal-t">${r.done === 0 ? '3問できたらクリア（★2以上を1問）' : `あと${left}問${star ? '' : '（★2以上を1問）'}`}</span>`;
    return { marks: `<span class="goal-m">${dot(dots > 0)}${bar(dots > 1)}${dot(dots > 1)}${bar(star && dots > 1)}${st5}</span>`, text };
  }
  function courseCard(c, st, way) {
    const open = C.isOpen(c, st.scope), n = open ? C.pool(c, st.scope).length : 0;
    const locked = !open ? `${T.SCOPES.find(s => s.id === c.minScope).tab}を習ったら使えます` : n ? '' : 'この範囲には、まだ問題がありません';
    const g = locked ? { marks: '', text: `<span class="goal-t">${locked}</span>` } : goalMark(c, st);
    return `<button type="button" class="card course${locked ? ' locked' : ''}" data-act="course" data-v="${c.id}" data-fid="course-${c.id}"${locked ? ' disabled' : ''}>
      ${!locked && way.pickup === c.id ? star : ''}<span class="course-h"><b>${esc(c.name)}</b>${art(c.art)}</span><span class="course-d">${U.phrase(c.desc)}</span><span class="goal-row">${g.marks}${g.text}</span></button>`;
  }

  /* ---------- 進め方 ---------- */
  function wayCard(w, now, rec) {
    const on = w === now;
    return `<button type="button" class="card way" data-act="way" data-v="${w.id}" data-fid="way-${w.id}" aria-pressed="${on}">
      ${w === rec ? star : ''}<svg class="way-a" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">${WAY_ART[w.art] || WAY_ART.look}</svg>
      <span class="way-t"><b>${esc(w.name)}</b><span class="way-w">${U.phrase(w.who)}</span><span class="way-d">${U.phrase(w.desc)}</span></span><i class="way-c">${on ? U.icon('check', 18) : ''}</i></button>`;
  }

  /* ---------- 自分の記録 ---------- */
  function record(st) {
    const n3 = countBest(st, 3), n2 = countBest(st, 2), n1 = countBest(st, 1), items = PN.dictData.filter(d => st.items[d.id]).length;
    const last = st.problems[st.lastPid], lastP = M.problem(st.lastPid), change = last && lastP && last.hintPrev !== null && last.hintLast !== null
      ? `${lastP.id}: 前回 ヒント${last.hintPrev || 'なし'} → 今回 ヒント${last.hintLast || 'なし'}` : '';
    return `<section class="card rec"><div class="rec-l"><p class="rec-s"><b class="rec-h">自分の記録</b>${n1 + n2 + n3 === 0 ? '<span>まだありません</span>'
      : `<span class="s3">${U.statusIcon(3)}えらんでできた <b>${n3}</b>問</span><span>${U.statusIcon(2)}ヒントあり ${n2}問</span><span>${U.statusIcon(1)}見た ${n1}問</span>`}</p>
      <p class="rec-c">${change || '同じ問題にもう一度取り組むと、変化が見られます'}</p>
      <p class="rec-c">${PN.store.persistent ? '記録は、このパソコンの中だけに残ります' : 'このパソコンでは記録を残せません。閉じると消えます'}</p></div>
      <button type="button" class="btn rec-b" data-act="go" data-v="#/map" data-fid="rec-map"><span>使ったことのある<br>根拠 <b>${items}</b>個</span>${U.icon('next', 18)}</button></section>`;
  }
  const entry = (to, ic, name, sub) => `<button type="button" class="card entry" data-act="go" data-v="${to}" data-fid="entry-${ic}">${U.icon(ic, 28)}<span><b>${name}</b><small>${sub}</small></span>${U.icon('next', 20)}</button>`;

  function home() {
    const st = PN.app.state, first = !st.scope;
    const bg = '<svg class="home-bg" width="700" height="560" viewBox="0 0 700 560" aria-hidden="true"><path d="M150 540L330 228 510 540z"/><path d="M180 545L440 95 700 545z"/></svg>';
    const head = `<header class="home-h"><div><h1>証明ナビ</h1><p>仮定から結論まで、道すじを見つけよう</p></div>${first ? '' :
      `<div class="scope"><span>習った範囲</span>${U.seg('scope', T.SCOPES.map(s => ({ id: s.id, text: s.tab })), st.scope, '習った範囲')}</div>`}</header>`;
    if (first) return `<div class="page home">${bg}${head}<section class="ask-scope"><h2>どこまで習いましたか？</h2><div class="scope-cards">${T.SCOPES.map(s =>
      `<button type="button" class="card scope-card" data-act="scope" data-v="${s.id}" data-fid="scope-${s.id}"><small>${s.grade}</small><b>${esc(s.short)}</b><span>${esc(s.sub)}</span></button>`).join('')}</div><p>あとから変えられます</p></section></div>`;
    const now = C.nowWay(st), rec = C.recommend(st), none = rec === PN.wayData[0];
    return `<div class="page home">${bg}${head}<div class="home-b">
      <section class="ways" aria-label="進め方"><h2><i>1</i>いまの自分に合う進め方をえらぼう<small>${none ? 'はじめは' : 'いまは'}「${esc(rec.name)}」がおすすめです。どれをえらんでもかまいません</small></h2>
        <div class="way-g">${PN.wayData.map(w => wayCard(w, now, rec)).join('')}</div></section>
      <section class="courses" aria-label="内容"><h2><i>2</i>内容をえらぼう<small>押すと「${esc(now.name)}」で始まります</small></h2><div class="course-g">${PN.courseData.map(c => courseCard(c, st, now)).join('')}</div></section>
      <aside class="home-r">${record(st)}${entry('#/guide', 'parts', '証明のつくり', '組み立てを知る')}${entry('#/dict', 'book', '辞書', '定義や定理を調べる')}${entry('#/map', 'map', '相関図', '定理のつながりを見る')}</aside></div></div>`;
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
    return `<div class="page list-page">${U.topbar('問題をえらぶ', `<span class="count">${way ? `「${esc(way.name)}」で始まります　` : ''}${all.length}問中 ${l.length}問を表示</span>`, { act: 'back', text: 'もどる' })}
      <div class="filters">${U.seg('f-family', fams, f.family, '種類')}<div class="starf" role="group" aria-label="難しさ">${[1, 2, 3].map(n => `<button type="button" class="chip-b" data-act="f-star" data-v="${n}" data-fid="f-star-${n}" aria-pressed="${f.star.includes(n)}">${f.star.includes(n) ? U.icon('check', 14) : ''}★${n}</button>`).join('')}</div>
        <label class="sel">使う定理 <select data-change="f-use" data-fid="f-use"><option value="">すべて</option>${uses.map(d => `<option value="${d.id}"${f.use === d.id ? ' selected' : ''}>${esc(d.label)}</option>`).join('')}</select></label>
        <label class="sel">状態 <select data-change="f-status" data-fid="f-status"><option value="">すべて</option>${T.STATUS.map((s, i) => `<option value="${i}"${f.status === String(i) ? ' selected' : ''}>${s.name}</option>`).join('')}</select></label>
        ${on ? U.btn('f-clear', 'しぼりこみを消す', '', 'text') : ''}</div>
      <div class="plist">${l.length ? `<div class="pgrid">${l.map(P => problemCard(P, st)).join('')}</div>` : `<div class="empty"><p>あてはまる問題がありません</p>${on ? U.btn('f-clear', 'しぼりこみを消す') : ''}</div>`}</div></div>`;
  }
  function act(name, el) {
    const v = el.dataset.v, app = PN.app;
    if (name === 'scope') { app.state.scope = v; app.save(); app.render(); return true; }
    if (name === 'way') { app.state.way = v; app.state.current = null; app.save(); app.render(); return true; }
    if (name === 'course') {
      const c = C.course(v); app.state.way = C.nowWay(app.state).id; app.save();
      if (c.pick === 'list') app.go('#/list'); else { app.state.current = null; app.save(); app.go('#/run/' + c.id); }
      return true;
    }
    if (name === 'f-family') { f.family = v; app.render(); return true; }
    if (name === 'f-star') { const n = Number(v); f.star = f.star.includes(n) ? f.star.filter(x => x !== n) : f.star.concat(n); app.render(); return true; }
    if (name === 'f-clear') { f = blank(); app.render(); return true; }
    return false;
  }
  function change(name, v) {
    if (name === 'f-use') f.use = v; else if (name === 'f-status') f.status = v; else return;
    PN.app.render();
  }

  PN.home = { home, list, act, change, problemCard };
})(typeof window !== 'undefined' ? window : globalThis);
