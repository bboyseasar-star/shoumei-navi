/*
 * view-guide.js — 「証明のつくり」のページ（全画面と、問題の途中の辞書の板の中。中身を描く関数は同じ）
 * 組み立て（つぎへ）・証拠をぬく・左右の比べ・ならべかえゲーム。文は data/guide.js、証明と図は問題のデータから作る
 * ここでの操作は、どこにも残さない
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const M = PN.model, F = PN.flow, U = PN.ui, esc = U.esc, nb = U.nowrap;
  const D = PN.guideData;
  const STAGE = 10, PROOFS = 60, MARU = '①②③④⑤⑥⑦⑧⑨'; // メーター: 舞台で10、証拠が全部で60、決まりに当てはまると100

  let pid = D.pid; // いまの見本
  const solving = () => { const v = PN.problem && PN.problem._view(); return !!v && !v.done && v.P.id === D.pid; }; // 見本の問題を解いている途中か
  const P = () => M.problem(pid), plan = () => P().plans[0];
  const need = () => M.closure(plan(), plan().routes[0]);
  const part = id => D.parts.find(p => p.id === id);
  const lines = () => M.proofLines(P(), plan().id, plan().routes[0].id);
  // 証明の行が、4つの部分のどれか
  function partOf(l) {
    const kind = M.stepOf(plan(), l.key) ? 'step' : plan().links.some(k => k.id === l.key) ? 'link' : l.key;
    return D.parts.find(p => p.rows.includes(kind));
  }
  const linesOf = id => lines().filter(l => partOf(l).id === id);
  // 積む段。証拠は、等式1つを1段にする
  const rows = () => [].concat(...D.parts.map(p => (p.id === 'proof' ? linesOf('proof').map((l, i) => ({ id: 'proof' + i, part: p, i, lines: [l] })) : [{ id: p.id, part: p, i: -1, lines: linesOf(p.id) }])));

  /* ---------- 状態 ---------- */
  let S = null, G = null, layout = null;
  // step: 積んだ段の数  out: ぬいた証拠  lit: 光らせている段  news: いま動かす所（描いたら消す）  from: メーターの前の値
  const fresh = ex => ({ ex, step: 0, out: [], lit: null, news: null, from: 0, msg: D.start });
  function reset() { pid = solving() ? D.spare : D.pid; layout = null; S =fresh(D.examples[0].id); G = { ex: D.examples[0].id, sets: {} }; }
  const example = id => D.examples.find(x => x.id === id);
  const full = () => S.step === rows().length;
  const ruled = () => S.step > need().length + 1 && !S.out.length; // 決まりに当てはまっているか
  function meter() {
    if (!S.step) return 0;
    const n = need().length, have = Math.min(S.step - 1, n) - S.out.length;
    return ruled() ? 100 : STAGE + Math.round(PROOFS * have / n);
  }

  /* ---------- 図 ---------- */
  const sides = f => (f.kind === 'ratio' ? [].concat(...f.pairs) : [f.l, f.r]).filter(Boolean);
  function glowOf(row) {
    if (!row) return [];
    if (row.part.id === 'proof') return S.out.includes(row.i) ? [] : sides(M.stepOf(plan(), need()[row.i]).fact);
    return row.part.id === 'goal' ? (S.out.length ? [] : sides(P().conclusion)) : ['△' + plan().tri.L, '△' + plan().tri.R];
  }
  // ぬいた証拠の印は消す。残った印の番号は、証明の番号のまま
  function marks() {
    const pl = plan(), n = need(), kept = n.map((x, i) => i).filter(i => i < S.step - 1 && !S.out.includes(i));
    const st = Object.assign(F.start(P(), { mode: 'select' }), {
      phase: 'review', readDone: true, planId: pl.id, tri: [pl.tri.L, pl.tri.R], rows: kept.map(i => ({ step: n[i] })),
      routeId: ruled() ? pl.routes[0].id : null, linkIdx: ruled() && full() ? pl.links.length : 0
    });
    return F.marks(P(), st).map(m => (typeof m.no === 'number' ? Object.assign({}, m, { no: kept[m.no - 1] + 1 }) : m));
  }
  function figHtml() {
    const pl = plan();
    layout = layout || PN.fig.layout(P().fig, PN.fig.allMarks(P()));
    return PN.fig.svg(P().fig, layout, { marks: marks(), plan: pl.id, tris: S.step ? [pl.tri.L, pl.tri.R].map(v => ({ v, name: v })) : [], glow: glowOf(rows().find(r => r.id === S.lit)), idPrefix: 'guide', label: '証明の図' });
  }

  /* ---------- 左右で比べる ---------- */
  const tag = (p, i) => `<b class="pt">${esc(p.name)}</b>${i >= 0 ? `<span class="no ${PN.fig.evClass(i + 1)}"><i>${i + 1}</i></span>` : ''}`;
  const condText = () => linesOf('rule')[0].parts.map(p => p.text).sort((a, b) => b.length - a.length)[0].replace(/(だ)?から、?$/, '');
  function cell(side, row, x, built) {
    const p = row.part.id, isOut = S.out.includes(row.i), down = S.out.length > 0 && (p === 'rule' || p === 'goal');
    const text = side === 'math' ? row.lines.map(PN.problem.lineHtml).join('') : `<p>${esc(p === 'proof' ? x.proof[row.i] : x[p])}</p>`;
    // 結論の下の1行。ふだんの話の札は、出さないときも場所を取っておく（ぬいたときに、段の高さが変わらないように）
    const plus = p === 'rule' ? `<small class="g-sure">${U.icon('check', 14)}${esc(side === 'math' ? D.sure : D.fit)}</small>`
      : p !== 'goal' ? '' : side === 'math' ? `<small class="g-note">${esc(D.goalNote[P().conclusion.kind])}</small>` : `<small class="g-weak"${down ? '' : ' aria-hidden="true"'}>${esc(D.weak)}</small>`;
    if (!built) return `<div class="g-cell g-${side} wait" aria-hidden="true"><div class="g-t">${text}${plus}</div></div>`;
    // 数学の側は、はっきり止まる。ふだんの話の側は、結論がうすくなって残る
    const over = isOut ? `${MARU[row.i]}をぬいた（押すと、もどる）` : !down || p === 'goal' && side === 'talk' ? '' : p === 'goal' ? D.verdict[0] : side === 'math' ? `「${condText()}」とは、まだ言えない。` : D.unfit;
    const news = S.news === row.id || S.news === 'back' && p !== 'stage' && (p !== 'proof' || S.lit === row.id);
    const cls = [isOut ? ' out' : '', down ? ' down' : '', news ? ' news' : '', S.news === 'out' && down && side === 'talk' ? ' shake' : ''].join('');
    return `<div class="g-cell g-${side}${cls}" role="button" tabindex="0" data-act="guide-cell" data-v="${row.id}" data-fid="${side}-${row.id}" aria-pressed="${p === 'proof' && full() ? isOut : S.lit === row.id}">
      <div class="g-t"${over ? ' aria-hidden="true"' : ''}>${text}${plus}</div>${over ? `<p class="g-over">${nb(over)}</p>` : ''}</div>`;
  }
  function rowHtml(row, k, x) {
    const built = S.step > k;
    return `<div class="g-row pt-${row.part.id}${S.lit === row.id ? ' lit' : ''}${built ? '' : ' wait'}" data-row="${row.id}">${cell('math', row, x, built)}<div class="g-tag">${tag(row.part, row.i)}</div>${cell('talk', row, x, built)}</div>`;
  }
  function mainHtml() {
    const x = example(S.ex), m = meter(), end = full();
    const shown = linesOf('proof').filter((l, i) => i < S.step - 1 && !S.out.includes(i)); // 積んであって、ぬいていない証拠
    return `<div class="g-cmp"><div class="card g-prob"><p class="g-stmt">${PN.problem.stmtHtml(M.statementParts(P(), false), false, PN.problem.givenNos(P(), plan(), shown), 0)}</p><div class="g-fig">${figHtml()}</div></div><div class="g-rows">
      <div class="g-head"><div><b>数学の証明</b><small>${nb(M.factText(P().conclusion) + ' を示す')}</small></div><div>${U.seg('guide-ex', D.examples.map(e => ({ id: e.id, text: e.tab })), S.ex, 'ふだんの話の例')}<small>${esc(x.title)}</small></div></div>
      ${rows().map((r, k) => rowHtml(r, k, x)).join('')}${footHtml(m)}</div>
      <div class="g-bar card"><p class="g-msg">${esc(S.msg)}</p><button type="button" class="btn${end ? '' : ' primary'}" data-act="${end ? 'guide-again' : 'guide-next'}" data-fid="guide-next">${end ? U.icon('retry', 18) + '最初から' : 'つぎへ'}</button></div></div>`;
  }
  // それぞれの列の下。数学は「まだ言えない／必ず言える」の2つだけ、ふだんの話はメーター（量）
  function footHtml(m) {
    const ok = ruled(), news = /^(rule|back)$/.test(S.news) && m === 100;
    return `<div class="g-foot"><div class="g-verdict${news ? ' news' : ''}" role="img" aria-label="${esc(D.verdictName + '：' + D.verdict[+ok])}"><b>${esc(D.verdictName)}</b><span>${D.verdict.map((t, i) => `<i class="${i === +ok ? 'on' : ''}">${esc(t)}</i>`).join('')}</span></div>
      <div class="g-meter${m === 100 ? ' max' : ''}${news ? ' news' : ''}"><b>${esc(D.meterName)}</b><div class="g-gauge" role="meter" aria-label="${esc(D.meterName)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${m}"><i style="--from:${S.from / 100};--to:${m / 100}"></i></div></div></div>`;
  }

  function next() {
    if (full()) return;
    const row = rows()[S.step++];
    S.news = S.lit = row.id; S.msg = row.part.say;
  }
  function press(id) {
    const k = rows().findIndex(r => r.id === id), row = rows()[k];
    if (!row || S.step <= k) return;
    if (row.i < 0 || !full()) { S.lit = S.lit === id ? null : id; return; }
    S.out = S.out.includes(row.i) ? S.out.filter(i => i !== row.i) : S.out.concat(row.i).sort((a, b) => a - b);
    S.lit = id; S.news = S.out.length ? 'out' : 'back';
    S.msg = S.out.length ? '証拠' + S.out.map(i => MARU[i]).join('、') + D.broken : D.back;
  }

  /* ---------- ならべかえゲーム ---------- */
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.some((v, i) => v !== list[i]) ? a : a.reverse(); // 答えの順のままでは出さない
  }
  const cardsOf = id => example(id).game.cards;
  function gameSet() {
    return G.sets[G.ex] || (G.sets[G.ex] = { order: shuffle(cardsOf(G.ex).map((c, i) => i)), put: [], pick: null, lit: null, news: null, msg: D.game.lead });
  }
  const gameDone = id => !!G.sets[id] && G.sets[id].put.length === cardsOf(id).length;
  // えらんだカードを、部分 slot に入れる。合えば true。合わないときは、問いを出して、カードはそのまま
  function put(slot) {
    const g = gameSet(), i = g.pick;
    if (gameDone(G.ex)) return false;
    if (i === null) { g.msg = D.game.first; return false; }
    if (cardsOf(G.ex)[i][0] !== slot) { g.lit = null; g.msg = part(slot).ask; return false; }
    g.put.push(i); g.pick = null; g.lit = g.news = slot;
    g.msg = gameDone(G.ex) ? D.game.done : `「${part(slot).name}」${D.game.ok}`;
    return true;
  }
  function gameHtml() {
    const g = gameSet(), cards = cardsOf(G.ex), done = gameDone(G.ex), rest = D.examples.find(x => !gameDone(x.id));
    const slot = p => {
      const mine = g.put.filter(i => cards[i][0] === p.id), left = cards.filter(c => c[0] === p.id).length - mine.length, on = done || g.lit === p.id;
      return `<div class="g-row pt-${p.id}${on ? ' lit' : ''}"><div class="g-cell g-math${on && g.news ? ' news' : ''}"><div class="g-t">${linesOf(p.id).map(PN.problem.lineHtml).join('')}</div></div><div class="g-tag">${tag(p, -1)}</div>
        <div class="g-cell g-talk g-slot${left ? '' : ' fill'}" role="button" tabindex="0" data-act="guide-put" data-v="${p.id}" data-fid="slot-${p.id}" aria-label="${esc(p.name + '。' + mine.map(i => cards[i][1]).join('') + (left ? `あと${left}枚` : ''))}">${mine.map(i => `<p${g.news === p.id && i === g.put[g.put.length - 1] ? ' class="news"' : ''}>${esc(cards[i][1])}</p>`).join('')}${left ? `<small>あと${left}枚</small>` : ''}</div></div>`;
    };
    return `<div class="g-gh"><h2>${esc(D.game.title)}</h2>${U.seg('guide-game', D.examples.map(e => ({ id: e.id, text: e.tab + (gameDone(e.id) ? '（完成）' : '') })), G.ex, 'ゲームの話')}</div>
      <p class="g-place">${esc(example(G.ex).game.title)}</p>
      ${done ? `<div class="g-done${g.news ? ' news' : ''}">${g.news ? '<i></i>'.repeat(10) : ''}<p class="g-ask">${esc(g.msg)}</p><div class="chips"><button type="button" class="btn" data-act="guide-replay" data-fid="guide-replay">${U.icon('retry', 18)}もう一度ならべる</button>${rest ? `<button type="button" class="btn primary" data-act="guide-game" data-v="${rest.id}" data-fid="guide-more">次の話へ</button>` : ''}</div></div>`
        : `<div class="g-pool" role="group" aria-label="カード">${g.order.filter(i => !g.put.includes(i)).map(i => `<button type="button" class="g-card" data-act="guide-pick" data-v="${i}" data-fid="card-${i}" aria-pressed="${g.pick === i}">${esc(cards[i][1])}</button>`).join('')}</div><p class="g-ask">${esc(g.msg)}</p>`}
      <div class="g-rows">${D.parts.map(slot).join('')}</div>`;
  }

  /* ---------- ページ ---------- */
  // over: 問題の途中の板の中（ほかの画面へ行くボタンを出さない）
  function body(over) {
    S.from = meter();
    return `<div class="guide-in${over ? ' over' : ''}"><p class="g-lead">${pid === D.pid ? esc(D.lead) : `<b>${esc(D.spareNote)}</b>`}</p><p class="sr g-live" role="status"></p><section class="g-main" aria-label="2つの話を組み立てる">${mainHtml()}</section><p class="g-words">${esc(D.words)}</p>
      <section class="card g-diff"><h2>${esc(D.diffTitle)}</h2><dl>${D.diff.map(d => `<div><dt>${esc(d.name)}</dt>${d.texts.map(t => `<dd>${esc(t)}</dd>`).join('')}</div>`).join('')}</dl></section>
      <section class="card g-game" aria-label="${esc(D.game.title)}">${gameHtml()}</section>
      ${over ? '' : `<section class="g-end"><p>${esc(D.end)}</p><div class="chips"><button type="button" class="btn primary" data-act="go" data-v="#/q/${D.pid}" data-fid="guide-try">この証明を作ってみる</button>${U.btn('home', 'ホームへ')}</div></section>`}</div>`;
  }
  const render = () => `<div class="page guide">${U.topbar(D.title, U.btn('go', U.icon('book', 18) + '辞書', 'data-v="#/dict"'), { act: 'back', text: 'もどる' })}<div class="guide-b" tabindex="0" role="region" aria-label="${esc(D.title)}">${body(false)}</div></div>`;

  // 送った場所が動かないように、操作した所だけを書きかえる
  function draw(el, cls, html, msg) {
    const box = el.closest(cls), live = box.parentNode && box.parentNode.querySelector('.g-live');
    U.setHTML(box, html);
    if (live) live.textContent = msg;
    return box;
  }
  function act(name, el) {
    const v = el.dataset.v;
    if (/^guide-(next|again|cell|ex)$/.test(name)) {
      S.from = meter();
      if (name === 'guide-next') next();
      else if (name === 'guide-cell') press(v);
      else if (name === 'guide-ex') S.ex = v;
      else S = Object.assign(fresh(S.ex), { from: S.from });
      const box = draw(el, '.g-main', mainHtml(), S.msg), row = name === 'guide-next' && box.querySelector(`[data-row="${S.lit}"]`);
      S.news = null;
      if (row) row.scrollIntoView({ block: 'nearest', behavior: U.reduced() ? 'auto' : 'smooth' });
      return true;
    }
    if (!/^guide-(pick|put|game|replay)$/.test(name)) return false;
    const g = gameSet();
    let to = null; // 次に押す所へ、フォーカスを移す
    if (name === 'guide-pick') { g.pick = g.pick === +v ? null : +v; g.lit = null; g.msg = g.pick === null ? D.game.lead : D.game.picked; }
    else if (name === 'guide-put') { if (put(v)) to = !gameDone(G.ex) ? 'card-' + g.order.find(i => !g.put.includes(i)) : D.examples.some(x => !gameDone(x.id)) ? 'guide-more' : 'guide-replay'; }
    else if (name === 'guide-game') { G.ex = v; to = 'guide-game-' + v; }
    else { delete G.sets[G.ex]; to = 'card-' + gameSet().order[0]; }
    const box = draw(el, '.g-game', gameHtml(), gameSet().msg);
    gameSet().news = null;
    if (to) U.focus(box, to);
    return true;
  }
  reset();
  PN.guide = { render, body, act, reset, partOf, lines, _s: () => S, _set: gameSet, _done: gameDone, _meter: meter, _ruled: ruled, _marks: marks, _main: mainHtml, _game: gameHtml };
})(typeof window !== 'undefined' ? window : globalThis);
