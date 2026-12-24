/*
 * view-problem.js — 問題と完了の画面
 * 進み具合は PN.flow の S が持つ。ここは、一覧の開け閉め・開いているヒント・図の見せ方だけを持つ。
 * 証明欄が、そのまま操作する場所になる。いまの行の穴を押す → すぐ下に選択肢 → 選んだら、その場で判定。
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const M = PN.model, F = PN.flow, T = PN.terms, X = PN.extract, U = PN.ui, esc = U.esc, nb = U.nowrap;
  const HOLD_MS = 350, GLOW_MS = 1200; // 続けて押しても、次の穴にまちがって答えないように、少しだけ待つ
  const $ = s => root.document.querySelector(s);
  let V = null;

  /* ---------- 始める ---------- */
  function open(P, opt) {
    X.stop();
    // モードは、住所の指定 → ホームで選んだ進め方 → 前に使ったモード の順に決める
    const st = PN.app.state, o = opt || {}, way = PN.course.way(st.way), mode = o.mode || (way ? way.mode : st.mode) || 'watch';
    const layout = PN.fig.layout(P.fig, PN.fig.allMarks(P));
    V = { P, layout, way, course: o.course || null, no: o.no || 0, fromUrl: !!o.fromUrl, tip: !st.mode && !o.mode && !way, timer: 0 };
    begin(mode, false, mode === 'watch');
    st.mode = mode; PN.app.save();
  }
  // begun: 「証明をはじめる」を押した後か
  function begin(mode, gateDone, begun) {
    root.clearTimeout(V.timer);
    V.S = F.start(V.P, { mode, gate: !!(V.course && V.course.gate), gateDone, auto: !V.way || V.way.autoHint, extra: !!V.way && !!V.way.hard });
    Object.assign(V, { begun, moved: false, lock: false, open: false, pick: null, note: null, hint: null, fig: 'orig', tri: 'both', glow: [], fresh: 0, news: [], enter: false, hot: null, done: null, hintPlan: null });
  }
  const render = () => (V.done ? donePage() : `<div class="page prob"><div id="r-top"></div><div id="r-steps"></div>
    <div class="prob-b"><div class="left"><section class="card cond" id="r-cond" aria-label="問題"></section><section class="card figc" id="r-fig" aria-label="図"></section></div>
    <section class="card right" aria-label="証明"><div class="paper" id="r-proof"></div></section></div><p class="sr" id="r-live" aria-live="polite"></p></div>`);
  function mount() {
    if (V.done) { root.requestAnimationFrame(() => { const r = $('.road'); if (r) r.classList.add('go'); }); return; }
    draw();
    const p = $('#r-proof'); p.addEventListener('scroll', () => p.classList.toggle('cut', p.scrollTop > 4), { passive: true });
    toNext() || U.focus(p, 'begin'); // 開いたら、Enter だけでも進める
  }
  // いま押す所（つぎの行・できあがり・穴）へ、フォーカスを移す
  const toNext = () => ['next', 'finish', 'hole'].some(id => U.focus($('#r-proof'), id));
  function draw() {
    U.setHTML($('#r-top'), topHtml()); U.setHTML($('#r-steps'), stepsHtml()); U.setHTML($('#r-cond'), condHtml());
    if (U.setHTML($('#r-fig'), figHtml())) X.stop();
    if (U.setHTML($('#r-proof'), proofHtml())) reveal();
  }
  const say = t => { $('#r-live').textContent = t; };
  // いまの行（光らせた行があれば、その行）が見えるように、証明欄だけを送る。縦に積む画面では、画面ごと送る
  function reveal() {
    const p = $('#r-proof'), el = p.querySelector(V.hot ? '.row.hot' : '.work'); if (!el) return;
    // 全部が入らないときは、いまの行の始めをそろえる。ただし、次へ進むボタンは、いつも見えるようにする
    const cur = !V.hot && p.querySelector('.cur') || el; // いま出た行から、その下のボタンまでを見せる
    const go = !V.hot && el.querySelector('.go-b'), below = go ? el.getBoundingClientRect().bottom - go.getBoundingClientRect().bottom : Infinity;
    const behavior = U.reduced() ? 'auto' : 'smooth', near = (a, b, top, view) => Math.max(Math.min(Math.max(0, b + 12 - top - view), a - 8 - top), b - below + 12 - top - view);
    if (root.getComputedStyle(p).overflowY !== 'visible') {
      const by = near(cur.offsetTop, el.offsetTop + el.offsetHeight, p.scrollTop, p.clientHeight);
      if (by) p.scrollTo({ top: p.scrollTop + by, behavior });
      p.classList.toggle('cut', p.scrollTop > 4);
    } else {
      const f = $('#r-fig'), head = root.getComputedStyle(f).position === 'sticky' ? f.offsetHeight : 0, r = el.getBoundingClientRect();
      const by = near(cur.getBoundingClientRect().top, r.bottom, head, root.innerHeight - head);
      if (by) root.scrollBy({ top: by, behavior });
    }
  }

  /* ---------- 上の帯・進みぐあい ---------- */
  function topHtml() {
    const { P, S } = V, h = F.header(P, S, V.course, V.no);
    const modes = U.seg('mode', [{ id: 'watch', text: '見る' }, { id: 'select', text: 'えらぶ' }], S.mode, '進め方', 'mode');
    const tip = V.tip ? '<div class="tip" role="note"><b>見る</b> 証明を1行ずつ見ます<br><b>えらぶ</b> 自分でえらんで進めます</div>' : '';
    return U.topbar(h.title, `<div class="mode-w">${modes}${tip}</div>${U.guideBtn()}${U.btn('dict', U.icon('book', 18) + '辞書')}`, { act: 'back', text: 'もどる' });
  }
  function stepsHtml() {
    const s = F.stage(V.P, V.S);
    return `<div class="steps" role="img" aria-label="進みぐあい: 6段階のうち${s.now}番目、${T.STAGES[s.now - 1]}">${T.STAGES.map((t, i) => (i === 4 && !s.has5 ? '' : `<i class="${i + 1 < s.now ? 'past' : i + 1 === s.now ? 'cur' : ''}"></i>`)).join('')}</div>`;
  }

  /* ---------- 問題文 ---------- */
  /* 仮定のすぐ後ろに、その仮定を使った行の番号を付ける（図・証明の行と、同じ番号・同じ色）。nos は { g1: [1] } の形。
   * 番号の場所は、証明の行になる仮定にだけ、初めから空けておく（番号が付いても字が動かない）。「一直線上にある」など、行にならない仮定には作らない */
  function stmtHtml(parts, read, nos, cur) {
    const put = (t, cls) => (!t ? '' : cls ? `<span class="${cls}">${nb(t)}</span>` : nb(t));
    let comma = ''; // 番号の後ろにくっつけた「、」「。」
    return parts.map((p, i) => {
      const t = p.text.slice(comma.length), cls = p.role && read ? 'u-' + p.role : ''; comma = '';
      if (!nos[p.id]) return put(t, cls);
      const m = /[A-Za-z0-9=∠△°:/ ]+$/.exec(t), k = m ? m.index : Math.max(0, t.length - 2); // 番号が、次の行の始めに1つだけ落ちないように、終わりの所とまとめる
      if (parts[i + 1] && /^[、。]/.test(parts[i + 1].text)) comma = parts[i + 1].text[0];
      const no = nos[p.id].map(n => `<span class="no ${PN.fig.evClass(n)}${n === cur ? ' cur' : ''}" role="img" aria-label="まる${n}"><i>${n}</i></span>`).join('');
      return `${put(t.slice(0, k), cls && cls + ' h')}<span class="nb">${put(t.slice(k), cls)}<span class="gno${cls && ' ' + cls}">${no}</span>${comma}</span>`;
    }).join('');
  }
  // 証明に出ている行の番号を、もとになった仮定ごとにまとめる。まだ出ていなければ []（場所だけ空ける）
  function givenNos(P, plan, lines) {
    const out = {};
    P.plans.forEach(pl => pl.steps.forEach(s => M.givenOf(P, s).forEach(i => { out['g' + i] = []; })));
    lines.filter(l => l.no).forEach(l => M.givenOf(P, M.stepOf(plan, l.key)).forEach(i => out['g' + i].push(l.no)));
    return out;
  }
  function condHtml() {
    const { P, S } = V, h = F.header(P, S, V.course, V.no), at = F.redoState(P, S);
    return `<p class="stmt">${stmtHtml(h.text, h.readDone, h.readDone ? givenNos(P, at.planId && M.planOf(P, at.planId), at.planId ? F.lines(P, at) : []) : {}, curNo())}</p><p class="c-key">${h.readDone ? '<i class="u-given">仮定</i><i class="u-goal">結論</i>' : ''}</p>`;
  }

  /* ---------- 図 ---------- */
  function triKnown() {
    const S = V.S;
    return F.triShown(V.P, S) && !(S.phase === 'review' && S.redo[0] === 'tri');
  }
  // 図の下の短い説明
  function caption(marks, done) {
    const goal = marks.some(m => m.role === 'goal' && !m.done), num = Math.max(0, ...marks.filter(m => m.part !== undefined).map(m => m.n));
    return [goal && !done ? '？は、これから示すこと' : '', num ? `四角の${['ア', 'イ', 'ウ'].slice(0, num).join('・')}は、対応する辺の組です` : ''].filter(Boolean).map(t => `<span>${t}</span>`).join('');
  }
  // 「2つをならべる」で使う計画。まだ見せないときは null
  const pairPlan = () => { const id = triKnown() ? V.S.planId : V.hintPlan; return id ? M.planOf(V.P, id) : null; };
  // 2つの三角形の色。「選ぶ」では、三角形を決めた後だけ（決める前は答えになる）
  const colored = () => pairPlan() && (V.S.mode === 'watch' ? V.S.phase !== 'review' : triKnown() || !!V.hint && V.hint.at >= 2 && !!V.hint.tris);
  // 図の印。もう一度考える間は、その行をはじめに考えたときの印だけにする。理由の穴のヒントでは、ほかの行の印を出さない
  const curMarks = () => F.marks(V.P, F.redoState(V.P, V.S), { given: !!V.hint && V.hint.at >= 2 && !F.isEarly(V.hint.place) && !/\/why$/.test(V.hint.place) });
  function triList(plan) {
    if (!colored()) return [];
    const S = V.S, names = S.tri || [plan.tri.L, plan.tri.R], sw = S.swap;
    return [0, 1].map(i => ({ v: names[i], name: names[i], cls: i ? 'b' : 'a', slot: sw ? 1 - i : i })).filter((t, i) => V.tri === 'both' || V.tri === (i ? 'b' : 'a'));
  }
  // 2つの三角形が重なっているか（点を細かく置いて調べる）
  function overlap(plan) {
    const px = V.layout.px, t = [plan.tri.L, plan.tri.R].map(s => s.split('').map(k => px[k])), G = PN.geom;
    const inside = (p, v) => { const s = [0, 1, 2].map(i => G.cross(v[i], v[(i + 1) % 3], p)); return s.every(x => x > 40) || s.every(x => x < -40); };
    for (let x = 48; x < 512; x += 8) for (let y = 40; y < 360; y += 8) if (inside({ x, y }, t[0]) && inside({ x, y }, t[1])) return true;
    return false;
  }
  function figHtml() {
    const plan = pairPlan(), marks = curMarks(), pair = plan && V.fig === 'pair', tris = plan ? triList(plan) : [];
    const box = pair ? X.svg(V.P, plan, 1, marks, { swap: V.S.swap, cur: curNo() })
      : PN.fig.svg(V.P.fig, V.layout, { marks, plan: plan ? plan.id : V.P.plans[0].id, tris, glow: V.glow, fresh: V.fresh, cur: curNo() });
    const tabs = plan ? `<div class="fig-tabs">${U.seg('fig', [{ id: 'orig', text: 'もとの図' }, { id: 'pair', text: '2つをならべる' }], V.fig, '図の見せ方')}${pair ? U.btn('replay', U.icon('retry', 18) + 'もう一度動かす') : ''}</div>` : '';
    const over = !pair && colored() && overlap(plan) ? U.seg('tri', [{ id: 'a', text: '1つ目だけ' }, { id: 'b', text: '2つ目だけ' }, { id: 'both', text: '両方' }], V.tri, '色を付ける三角形', 'tri-seg') : '';
    const cap = caption(pair ? marks.filter(m => m.part !== undefined && m.n) : marks); // ならべた図に出るのは、比の印だけ
    return `${tabs}<div class="figbox">${box}</div><div class="fig-f"><small>${cap}</small>${over}</div>`;
  }
  function playPair() {
    const plan = pairPlan(), ps = X.pose(V.P, plan), marks = curMarks(), box = $('#r-fig .figbox');
    if (!box) return;
    X.play(ps, t => { box.innerHTML = X.svg(V.P, plan, t, marks, { pose: ps, swap: V.S.swap, cur: curNo() }); });
  }

  /* ---------- いまの行と、その穴 ---------- */
  const textOf = (h, name) => h.q.groups.find(g => g.name === name).choices.find(c => c.id === h.filled[name]).text;
  // 穴1つ。埋まっていれば文字、いまの穴ならボタン、まだ先の穴ならうすい枠
  function slot(h, name, ask) {
    if (name in h.filled) return `<span class="filled">${nb(textOf(h, name))}</span>`;
    if (name !== h.at) return '<span class="hole later" aria-hidden="true"></span>';
    return `<button type="button" class="hole" data-act="hole" data-fid="hole" aria-haspopup="listbox" aria-expanded="${V.open}">${ask}${U.icon('down', 18)}</button>`;
  }
  const noTag = n => `<span class="no ${PN.fig.evClass(n)}"><i>${n}</i></span>`;
  function sentence(h) {
    const { P, S } = V, key = h.q.redo || (/^predict:/.test(h.q.qid) ? 'predict' : /^link:/.test(h.q.qid) ? 'link' : h.q.qid);
    const plan = S.planId && M.planOf(P, S.planId), kind = h.q.redo && !['tri', 'cond'].includes(key) ? (M.stepOf(plan, key) ? 'eq' : 'link') : key;
    const later = h.at !== h.order[0]; // 前の穴が埋まったか
    switch (kind) {
      case 'read': return `<span>結論（示すこと）は、</span>${slot(h, 'main', 'どれ？')}`;
      case 'gate': return `<span>使うのは、</span><span>${slot(h, 'family', '合同？ 相似？')}${later ? '。' : ''}</span>${later ? `<span>そう考えた理由は、</span>${slot(h, 'reason', 'どうして？')}` : ''}`;
      case 'strategy': return `<span>そのために、</span>${slot(h, 'main', '何が言えればいい？')}<span>を示す。</span>`;
      case 'tri': return `${slot(h, 'main', 'どの三角形とどの三角形？')}<span>において、</span>${S.extra ? '' : '<small>対応する頂点の順に</small>'}`;
      case 'eq': {
        const n = h.q.redo ? F.shown(P, S).steps.indexOf(key) + 1 : S.rows.length + 1;
        return `${later ? `${slot(h, 'reason', '理由は？')}<span>、</span>` : ''}${slot(h, 'eq', P.family === 'sim' ? '等しい角や比は？' : '等しいものは？')}${noTag(n)}`;
      }
      case 'cond': return `<span>${condNos(plan)}より、</span>${slot(h, 'main', 'どの条件？')}<span>から、</span>${slot(h, 'rel', '何が言える？')}`;
      case 'link': return `${slot(h, 'reason', '理由は？')}<span>から、</span>${slot(h, 'eq', '何が言える？')}`;
      default: return V.pick ? `<span class="filled">${nb(h.q.groups[0].choices.find(c => c.id === V.pick).text)}</span>` : slot(h, 'main', '予想してみよう');
    }
  }
  // 「①、②、③」。使う行がまだ決まらないときは、番号を出さない
  function condNos(plan) {
    const { P, S } = V, main = S.phase === 'cond' && S.part && S.part.by.main;
    const route = S.routeId ? M.routeOf(plan, S.routeId) : main ? F.routeFor(P, S, main) : F.completeRoutes(P, S).find(r => S.rows.every(x => r.uses.includes(x.step)));
    if (!route) return '集めた根拠';
    const steps = F.shown(P, S).steps;
    return route.uses.map(id => steps.indexOf(id) + 1).sort((a, b) => a - b).map(M.circled).join('、');
  }

  const isMath = t => /[=≡∽]|\/\//.test(t) && t.length < 24;
  // 長い式（∠BDP=∠CEQ=90° など）は、せまいときに、最後の「=」の前だけで折り返す
  const mathHtml = t => { const k = t.lastIndexOf('='); return t.length > 12 && k > 4 ? `<span class="nb">${esc(t.slice(0, k))}</span><wbr><span class="nb">${esc(t.slice(k))}</span>` : nb(t); };
  function listHtml(h) {
    const g = h.group, math = g.choices.every(c => isMath(c.text) || /^△/.test(c.text)), long = math && g.choices.some(c => c.text.length > 12);
    const first = (g.choices.find(c => !c.missed) || g.choices[0]).id;
    return `<div class="opts${!math && g.choices.length <= 3 && g.choices.some(c => c.text.length > 4) ? ' one' : ''}${math ? '' : ' words'}${long ? ' long' : ''}" role="listbox" aria-label="選択肢">${g.choices.map(c => {
      const k = c.missed && T.KINDS[c.missed];
      return `<button type="button" role="option" aria-selected="false" class="tile${math ? ' math' : ''}${k ? ' missed' : ''}" tabindex="${c.id === first ? 0 : -1}" data-act="opt" data-v="${c.id}" data-fid="o-${c.id}"${k ? ` aria-label="${esc(c.text)}（前にえらんだ）"` : ''}>${math ? mathHtml(c.text) : nb(c.text)}${k ? `<span class="tm ${k.tone}">${U.icon(k.icon, 16)}</span>` : ''}</button>`;
    }).join('')}</div>`;
  }
  function noteHtml() {
    const n = V.note; if (!n) return '';
    const k = T.KINDS[n.kind], S = V.S;
    const more = n.kind === 'lack' ? U.btn('to-eq', '根拠をたす') : S.phase === 'review' && F.missCount(V.P, S) >= 2 ? U.btn('skip', '答えを見て進む') : '';
    return `<div class="note ${k.tone}">${U.icon(k.icon, 20)}<p>${esc(n.say)}</p>${more}</div>`;
  }
  // いまの行のまとまり: 文 → 一言 → 選択肢 → ヒント
  function nowHtml() {
    const { P, S } = V, cls = `work${V.enter ? ' in' : ''}`;
    if (!V.begun) return `<div class="${cls} start"><p>図を見ながら、証明を1行ずつ作っていこう。</p><div class="go-row">${goBtn('begin', '証明をはじめる', true)}</div></div>`;
    const h = F.holes(P, S);
    if (!h) return S.phase === 'review' ? reviewHtml(cls) : tellHtml(cls);
    const hintable = S.mode === 'select' && S.phase !== 'review', n = F.hintLevel(P, S), loud = n < 4 && F.missCount(P, S) >= 3;
    const hint = hintable ? `<button type="button" class="btn hint-b${loud ? ' loud' : ''}" data-act="hint" data-fid="hint"${n === 4 ? ' disabled' : ''}>${U.icon('bulb', 18)}${loud ? 'ヒントを見る' : 'ヒント'}<span class="dots" role="img" aria-label="4段階のうち${n}段階まで使用">${[1, 2, 3, 4].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span></button>` : '';
    const lead = h.q.redo || /^predict:/.test(h.q.qid) ? `<p class="lead-q">${nb(h.q.text)}</p>`
      : S.phase === 'eq' && S.more ? `<div class="more-r"><p class="lead-q">足りない根拠を、1つたそう</p>${U.btn('to-cond', '条件の行にもどる')}</div>` : '';
    return `<div class="${cls}">${lead}<div class="work-r"><div class="sent">${sentence(h)}</div>${hint}</div>${noteHtml()}${V.open && h.at ? listHtml(h) : ''}${V.hint ? hintHtml() : ''}${goHtml()}</div>`;
  }
  // 「見る」の、いま出た行のキー。予想の問いの間と、できあがった後は無い（そのときは、問いや、証明の全体が主役）
  const curKey = () => { const { P, S } = V; return S.mode === 'watch' && S.phase !== 'review' && !F.question(P, S) ? keysOf(S).pop() || null : null; };
  // いま出た行の番号（図の、同じ番号の印も強くする）
  const curNo = () => { const k = curKey(), l = k && F.lines(V.P, V.S).find(x => x.key === k); return l && l.no || 0; };
  // 「見る」の説明。いま出た行にぶら下がる、小さな注。理由があれば理由だけを見せ、行のくり返しになる文は読み上げ用に残す
  function tellHtml(cls) {
    const t = F.watchText(V.P, V.S);
    return `<div class="${cls} tell">${t.why ? `<p class="sr">${esc(t.main)}</p>` : ''}<p class="w-note">${nb(t.why || t.main)}</p>${goHtml()}</div>`;
  }
  function reviewHtml(cls) {
    const { P, S } = V, items = M.itemsOf(P, S.planId, S.routeId), un = F.unusedRows(P, S), plan = M.planOf(P, S.planId);
    return `<div class="${cls} tell"><p class="w-main">${S.mode === 'watch' ? '証明ができあがりました。' : '証明がつながりました。'}はじめから読んでみよう。</p>${goHtml()}<p>使った根拠を押すと、証明の行と図の印が光ります。</p><div class="chips">${items.map(id => `<button type="button" class="btn" data-act="item" data-v="${id}" data-fid="item-${id}">${U.icon(T.DICT_KINDS[M.dict(id).kind].icon, 16)}${esc(M.dict(id).label)}</button>`).join('')}</div>${un.length ? `<p class="un">使わなかった根拠: ${un.map(id => nb(M.factText(M.stepOf(plan, id).fact, S.swap))).join('、')}（正しいけれど、この条件には必要ありませんでした）</p>` : ''}</div>`;
  }
  // 次へ進むボタン。いつも、いま出ている最後の行のすぐ下（いまの行のまとまりの中）に1つだけ。hey は、最初の画面だけの色と小さな動き。その後は、証明の行より目立たないように、白地に枠だけ
  const goBtn = (act, text, hey) => `<button type="button" class="btn go-b${hey ? ' primary hey' : ''}" data-act="${act}" data-fid="${act}">${text}</button>`;
  // 「見る」の進む・もどると、「完成」。予想の問いの間は、選択肢が代わりになるので、進むボタンは出さない
  function goHtml() {
    const { P, S } = V, watch = S.mode === 'watch', q = F.question(P, S), end = S.phase === 'review' && !q;
    if (!watch) return end ? `<div class="go-row">${goBtn('finish', '完成')}</div>` : '';
    const main = end ? goBtn('finish', 'できあがりを見て、次へ') : q && !q.answered ? '' : goBtn('next', (q ? '続きを見る' : '次の1行を見る') + U.icon('down', 20), !V.moved && !S.line && !S.predicting);
    const prev = S.line || S.predicting ? U.btn('prev', U.icon('back', 14) + '前の行', '', 'go-prev') : '';
    return main || prev ? `<div class="go-row">${main}${prev}</div>` : '';
  }

  /* ---------- 証明欄 ---------- */
  const keyOf = l => (l.key === 'decl' ? 'tri' : l.key);
  const isNew = key => (key === curKey() ? ' cur' : '') + (V.news.includes(key) ? ' fresh' : '');
  // 1行の文。live なら、理由の所を押すと辞書が開く
  function textHtml(l, live) {
    const link = (p, i) => l.dictIds.length && !p.expr && !(l.key === 'cond' && !i) && p.text.length > 1;
    // 式のすぐ後の「。」は、式と同じかたまりに入れる（句点だけが次の行に落ちないように）
    const dot = i => l.parts[i] && l.parts[i].text === '。';
    return l.parts.map((p, i) => (p.expr ? `<span class="expr">${esc(p.text)}${dot(i + 1) ? '。' : ''}</span>` : i && dot(i) && l.parts[i - 1].expr ? ''
      : link(p, i) ? `<span class="rs"${live ? ` role="button" tabindex="0" data-act="dict-open" data-id="${l.dictIds[0]}" data-fid="rs-${l.key}-${i}"` : ''}>${nb(p.text)}</span>` : `<span>${nb(p.text)}</span>`)).join('');
  }
  // 押せない1行（「証明のつくり」のページでも使う）
  const lineHtml = l => `<div class="row${l.key === 'rel' ? ' only' : ''}"><div class="rt">${textHtml(l, false)}</div>${l.no ? `<span class="no ${PN.fig.evClass(l.no)}"><i>${l.no}</i></span>` : ''}</div>`;
  function rowHtml(l, S, live) {
    const k = keyOf(l), sawn = S.h4.includes(k), again = S.redone.some(r => r.key === k && r.ok), text = textHtml(l, live);
    const no = l.no ? `<${live ? `button type="button" data-act="row" data-v="${l.key}" data-fid="row-${l.key}" aria-label="${l.no}番の印を図で見る"` : 'span'} class="no ${PN.fig.evClass(l.no)}"><i>${l.no}</i></${live ? 'button' : 'span'}>` : '';
    const tag = sawn && S.phase !== 'done' ? `<span class="h4tag${again ? ' ok' : ''}">${again ? U.icon('check', 14) + 'もう一度できた' : 'ヒントで表示'}</span>` : '';
    return `<div class="row${l.key === 'rel' ? ' only' : ''}${sawn && !again && S.phase !== 'done' ? ' h4' : ''}${V.hot === l.key ? ' hot' : ''}${live ? isNew(l.key) : ''}"><div class="rt">${text}</div>${tag}${no}</div>`;
  }
  const planRow = l => `<p class="pl${isNew(l.key)}">${l.head}<b>${nb(l.text)}</b>${l.tail}</p>`;
  function proofHtml() {
    // もう一度考える間は、その行より後をかくす（後の行から答えがわかるため）
    const { P, S } = V, at = F.redoState(P, S), lines = F.lines(P, at), plan = F.planLines(P, S).map(planRow).join('');
    const started = lines.length || S.mode === 'select' && at.phase === 'tri';
    return `<div class="rows">${plan ? `<div class="plans">${plan}</div>` : ''}${started ? '<p class="pf-h">証明</p>' : ''}${lines.map(l => rowHtml(l, S, true)).join('')}${nowHtml()}${at === S ? '' : '<p class="rest">この後の行は、答えるともどります</p>'}</div>`;
  }

  /* ---------- ヒント ---------- */
  function hintHtml() {
    const h = V.hint, view = F.hintView(V.P, h.S, h.place, h.at);
    const nums = h.max > 1 ? `<div class="hns">${[1, 2, 3, 4].slice(0, h.max).map(n => `<button type="button" class="hn${n === h.at ? ' now' : ''}" data-act="hint-n" data-v="${n}" data-fid="hn-${n}" aria-label="ヒント${n}"${n === h.at ? ' aria-current="true"' : ''}>${n}</button>`).join('')}</div>` : '';
    const dict = view.dictIds.map(id => `<button type="button" class="btn" data-act="dict-open" data-id="${id}" data-fid="hd-${id}">${U.icon('book', 18)}${esc(M.dict(id).label)}</button>`).join('');
    // 「図の光っている所」の言葉に、図の光と同じ色を付ける。縦に積む画面では、図へもどるボタンも出す
    const mark = t => t.split(T.HINT_SEE).map(nb).join(`<mark>${T.HINT_SEE}</mark>`);
    const look = view.glow.length || view.tris ? U.btn('see-fig', '↑ 図を見よう', '', 'see-fig') : '';
    const card = x => (x.dictId ? `<li><button type="button" data-act="dict-open" data-id="${x.dictId}" data-fid="hc-${x.dictId}">${esc(x.text)}</button></li>` : `<li><b>${esc(x.text)}</b>${x.sub ? `<small>${nb(x.sub)}</small>` : ''}</li>`);
    const cards = view.list.map(g => `<div class="hs"><p>${nb(g.head)}</p><ul${g.items.some(x => x.sub) ? ' class="sub"' : ''}>${g.items.map(card).join('')}</ul></div>`).join('');
    return `<div class="hint"><div class="hint-t"><p><b>${U.icon('bulb', 18)}${view.title}</b>${mark(view.text)}</p>${look}${cards}${view.ask ? `<p>${mark(view.ask)}</p>` : ''}${dict}</div>${nums}</div>`;
  }
  // ヒントを出す。r は F.hint の結果（level・place・S・tris・glow・text）
  function showHint(r) {
    if (!r.level) return;
    const before = V.S;
    V.S = r.S; say('ヒント。' + F.hintSpeech(r));
    if (r.level === 4 && !F.isEarly(r.place)) { // 答えの行が、そのまま証明に入る
      settled(before); draw(); U.focus($('#r-proof'), 'hole');
      return;
    }
    Object.assign(V, { enter: false, news: [], hint: { S: r.S, place: r.place, at: r.level, max: r.level, tris: null } });
    applyHint(r, true);
  }
  function applyHint(view, play) {
    // 三角形を決める段階のヒント3では、色と名前を出さない（組と対応の答えになるため）
    V.glow = V.hint.glow = view.glow; V.hint.tris = view.tris || (view.level > 2 && !F.isEarly(view.place) && !(view.place === 'tri' && view.level === 3));
    if (view.tris) { if (!triKnown()) V.hintPlan = view.tris; V.fig = 'pair'; } else if (view.glow.length) V.fig = 'orig';
    draw(); showHintBox();
    if (view.tris && play) playPair();
  }
  // 出したヒントの全部が見えるように送る（入りきらないときは、ヒントの始めから）
  function showHintBox() {
    const p = $('#r-proof'), el = p.querySelector('.hint'); if (!el) return;
    const box = p.getBoundingClientRect(), r = el.getBoundingClientRect(), own = root.getComputedStyle(p).overflowY !== 'visible';
    const by = Math.min(r.bottom + 10 - (own ? box.bottom : root.innerHeight), r.top - 8 - (own ? box.top : 0));
    if (by > 0) (own ? p : root).scrollTo({ top: (own ? p.scrollTop : root.scrollY) + by, behavior: U.reduced() ? 'auto' : 'smooth' });
  }
  async function raise() {
    const { P, S } = V, h = F.hintPlace(P, S);
    if (!h.place ||F.hintLevel(P, S) === 4) return;
    if (F.nextIsAnswer(P, S)) {
      const ok = await PN.app.ask(F.isEarly(h.place) ? '答えを見たら、自分で穴に入れて進もう。' : '見た行は、最後にもう一度考えます。', { title: 'この行の答えを見ますか？', cancelLabel: 'もう少し考える', okLabel: '答えを見る', tone: 'warn' });
      if (!ok || !V || V.S !== S) return;
    }
    showHint(F.hint(P, S));
  }

  /* ---------- 操作 ---------- */
  const keysOf = S => F.planLines(V.P, S).concat(F.lines(V.P, S)).map(l => l.key);
  // 行が進んだ後の片づけ。before は、進む前の S
  function settled(before) {
    const old = keysOf(before), n = F.shown(V.P, V.S).steps.length, more = n > F.shown(V.P, before).steps.length;
    if (V.hint || V.S.phase !== before.phase) V.fig = 'orig'; // 新しい印が見えるように、もとの図へもどす
    Object.assign(V, { open: false, pick: null, note: null, hint: null, hintPlan: null, glow: [], hot: null, enter: true, news: keysOf(V.S).filter(k => !old.includes(k)), fresh: more ? n : 0 });
    if (!pairPlan()) V.fig = 'orig';
  }
  function hold() { V.lock = true; root.clearTimeout(V.timer); V.timer = root.setTimeout(() => { if (V) V.lock = false; }, HOLD_MS); }
  function toggle(on) {
    const h = F.holes(V.P, V.S);
    if (V.lock || !h || !h.at || on === V.open) return;
    Object.assign(V, { open: on, enter: false, news: [], fresh: 0 });
    draw();
    const o = on && $('#r-proof .tile[tabindex="0"]'); U.focus($('#r-proof'), o ? o.dataset.fid : 'hole');
  }
  // 選んだ瞬間に判定する
  function choose(id) {
    const { P, S } = V;
    if (V.lock || !V.open) return;
    const r = F.fill(P, S, id); if (!r.verdict) return;
    V.S = r.S; hold();
    if (S.predicting) { Object.assign(V, { open: false, pick: id, note: r.verdict, enter: false, news: [], fresh: 0 }); say(r.verdict.say); draw(); toNext(); return; }
    if (r.verdict.kind === 'ok') {
      settled(S);
      V.open = !r.row; // 同じ行に続きの穴があるときは、そのまま一覧を開く
      say(r.verdict.say); draw();
      const o = V.open && $('#r-proof .tile[tabindex="0"]');
      if (!o || !U.focus($('#r-proof'), o.dataset.fid)) toNext();
      return;
    }
    Object.assign(V, { note: r.verdict, enter: false, news: [], fresh: 0 });
    if (r.auto) { // 1回目はヒント1、2回目はヒント2を、一言といっしょに出す
      const place = F.hintPlace(P, V.S).place, at = F.missCount(P, V.S), view = F.hintView(P, V.S, place, at);
      V.hint = { S: V.S, place, at, max: F.hintLevel(P, V.S), tris: null };
      say(r.verdict.say + ' ヒント。' + F.hintSpeech(view)); applyHint(view, true);
    } else { say(r.verdict.say); draw(); }
  }
  function step(fn) { // 「見る」を1つ進める・戻す
    const before = V.S, S = fn(V.P, before);
    if (S === before) return;
    const q = F.question(V.P, S), h = q && F.holes(V.P, S);
    V.S = S; settled(before); V.moved = true;
    if (h && h.at) { V.open = true; hold(); } // 予想の問いは、選択肢を開いて出す
    draw(); say(q ? q.text : F.watchText(V.P, S).main);
    const p = $('#r-proof'), o = V.open && p.querySelector('.tile[tabindex="0"]');
    if (o) U.focus(p, o.dataset.fid); else if (fn !== F.prevLine || !U.focus(p, 'prev')) toNext();
  }
  function jump(S) { // ボタンで進む（根拠をたす・答えを見て進む）
    const before = V.S; if (V.lock || S === before) return;
    V.S = S; settled(before); draw(); toNext();
  }
  function glowRow(keys) {
    const plan = M.planOf(V.P, V.S.planId), els = [];
    keys.forEach(k => {
      const it = M.stepOf(plan, k) || plan.links.find(x => x.id === k);
      if (!it) return;
      if (it.fact.kind === 'ratio') els.push(...[].concat(...it.fact.pairs)); else els.push(it.fact.l, it.fact.r);
      els.push(...(it.arcs || []));
    });
    Object.assign(V, { enter: false, news: [], fresh: 0 });
    V.glow = [...new Set(els)].filter(e => /^(∠[A-Z]{3}|[A-Z]{2})$/.test(e) || PN.fig.isArc(e)); V.hot = keys[0]; V.fig = 'orig'; draw();
    const G = V.glow;
    root.setTimeout(() => { if (V && V.glow === G) { V.glow = (V.hint && V.hint.glow) || []; V.hot = null; /* ヒントの光は、ヒントが出ている間は消さない */ if (!V.done && $('#r-fig')) draw(); } }, GLOW_MS);
  }
  async function setMode(mode) {
    const S = V.S;
    if (S.mode === mode) return;
    if (F.progressed(S)) {
      const ok = await PN.app.ask('この問題を最初から始めます。', { title: `「${mode === 'watch' ? '見る' : 'えらぶ'}」に切りかえますか？`, cancelLabel: 'このまま続ける', okLabel: '切りかえる' });
      if (!ok || !V || V.S !== S) return;
    }
    restart(mode, S.gateDone);
  }
  function restart(mode, gateDone) {
    X.stop(); begin(mode, gateDone, true); PN.app.state.mode = mode; PN.app.save(); PN.app.render(true);
  }

  /* ---------- 完了 ---------- */
  function complete() {
    const app = PN.app, st = app.state, S = F.finish(V.P, V.S);
    if (S === V.S) return;
    X.stop(); V.S = S;
    const r = F.result(V.P, S), old = st.problems[V.P.id], cid = V.course ? V.course.id : 'pick', c = PN.course.course(cid);
    const was = c.clear && st.scope ? PN.course.clear(c, st).cleared : false;
    V.done = { r, prev: old ? old.hintLast : null, first: r.mode === 'select' ? r.dictIds.filter(id => !st.items[id]) : [] };
    app.state = PN.store.recordResult(st, cid, r);
    app.state.rounds = PN.course.finish(PN.course.roundKey(c, V.way), app.state, V.P.id); app.save();
    // チャレンジで、ヒントを使わず、1回も外さずにできたとき。この場で見せるだけで、記録には入れない
    V.done.clean = !!V.way && !!V.way.hard && r.mode === 'select' && !r.maxHint && !S.slips;
    V.done.cleared = !was && c.clear && st.scope && PN.course.clear(c, app.state).cleared ? c.name : '';
    app.usedNow = r.dictIds;
    app.render(true);
    U.focus($('#app'), 'done-title');
  }
  // 完了の後の一歩。「見る」の後は、同じ問題を「選ぶ」の進め方で。そのほかは、ホームと同じおすすめが先に進んでいれば、それをすすめる
  function nextStep() {
    const st = PN.app.state, C = PN.course, now = V.way || C.recommend(st), r = V.done.r;
    if (r.mode === 'watch') return { way: now.mode === 'select' ? now : PN.wayData.find(w => w.mode === 'select'), up: false, hard: false };
    const rec = C.recommend(st), up = !!wayCourse() && PN.wayData.indexOf(rec) > PN.wayData.indexOf(V.way);
    return { way: up || !V.way ? rec : now, up, hard: r.maxHint >= 3 };
  }
  // 「次へ」で開くコース。一覧やURLから来たときは、同じ種類のコース
  function wayCourse() {
    const C = PN.course, scope = PN.app.state.scope;
    if (V.course && V.course.pick === 'random') return V.course;
    return (scope && PN.courseData.find(c => c.pick === 'random' && !c.hideKind && C.pool(c, scope).includes(V.P))) || null;
  }
  // 一覧やURLから来たときの「次の問題」。一覧の並びで1つ後（最後の次は、始め）
  function nextInList(P) {
    const scope = PN.app.state.scope, l = scope ? PN.course.pool(PN.course.course('pick'), scope) : M.problems();
    return l[(l.indexOf(P) + 1) % l.length].id;
  }
  function toWay(id, same) { // same: いまの問題のまま、進め方だけを変える
    const C = PN.course, app = PN.app, st = app.state, c = same ? V.course : wayCourse();
    V.way = C.way(id); st.way = id;
    if (same) { if (c) st.rounds = C.enter(C.roundKey(c, V.way), st, V.P.id); restart(V.way.mode, V.S.gateDone); return; }
    st.current = null; app.save();
    if (c === V.course) app.reopen(); else app.go('#/run/' + c.id);
  }
  function donePage() {
    const { P, S, done: d, course: c } = V, r = d.r, watch = r.mode === 'watch', lines = F.lines(P, S), nos = lines.filter(l => l.no).map(l => l.no);
    const stateText = watch ? '証明を見終わった' : r.status === 2 ? `最後までつながった（ヒント${r.maxHint}まで）` : 'えらんでできた';
    const plan = M.planOf(P, S.planId), marks = F.marks(P, S), fig = PN.fig.svg(P.fig, V.layout, { marks, plan: plan.id }), cap = caption(marks, true);
    // 主ボタンは、いつも「次の問題へ」（いまの進め方のまま）。すすめたいことは、2つ目のボタンにして色を付ける
    const random = c && c.pick === 'random', nextB = random ? ['next-problem', '次の問題へ', ''] : ['go', '次の問題へ', '#/q/' + nextInList(P)];
    const { way, up, hard } = nextStep(), again = ['again', 'もう一度やってみる', ''], upB = ['next-way', `「${way.name}」で次へ`, way.id];
    const rec = watch ? ['to-select', `「${way.name}」でやってみる`, way.id] : hard ? again : up ? upB : null;
    const rest = [hard && up ? upB : null, watch || hard ? null : again, ['go', 'つながりを見る', '#/map'], ['go', '問題をえらぶ', '#/list']];
    const order = [nextB, rec].concat(rest).filter(Boolean).slice(0, 4);
    const lead = watch ? '同じ問題を、自分で作ってみるのもおすすめ' : hard ? '覚えているうちに、もう一度やるのもおすすめ' : up ? `「${way.name}」に進むのもおすすめ` : `次も「${way.name}」で進もう`;
    const b = (x, i) => `<button type="button" class="btn${i ? x === rec ? ' rec-n' : '' : ' primary'}" data-act="${x[0]}" data-v="${x[2]}" data-fid="next-${i}">${x[1]}</button>`;
    const hn = n => (n ? 'ヒント' + n : 'ヒントなし');
    const grow = watch ? '' : d.prev === null || d.prev === undefined ? `<p>今回は${r.maxHint ? `ヒント${r.maxHint}まで使いました` : 'ヒントなしで進めました'}</p>` : r.maxHint > d.prev ? `<p>今回はヒント${r.maxHint}まで使いました</p>` : `<p class="grow">前回 ${hn(d.prev)} → 今回 ${hn(r.maxHint)}</p>`;
    const un = r.unusedRows.length ? `<p class="un">使わなかった根拠: ${r.unusedRows.map(id => nb(M.factText(M.stepOf(plan, id).fact, S.swap))).join('、')}</p>` : '';
    return `<div class="page done-page">${U.topbar('できあがった証明', `<span class="count">${P.id} ${esc(P.title)}</span>${U.guideBtn()}`, { act: 'home', text: 'ホームへ' })}
      <div class="done-b"><section class="card road${U.reduced() ? ' still' : ''}" aria-label="${stateText}"><b class="tagc given">仮定</b><div class="track"><i class="fill"></i>${nos.map((n, i) => `<span class="no ${PN.fig.evClass(n)}" style="left:${(i + 1) * 100 / (nos.length + 1)}%;--d:${Math.round((i + 1) * 900 / (nos.length + 1))}ms"><i>${n}</i></span>`).join('')}<span class="end"><em>？</em>${U.icon('check', 18)}</span></div><b class="tagc goal">結論</b><h2 class="road-t" tabindex="-1" data-fid="done-title">${stateText}</h2></section>
      ${d.clean ? '<p class="reach clean"><i aria-hidden="true">★</i>ヒントなし・ノーミスで完成！</p>' : ''}${d.cleared ? `<p class="reach">${U.icon('check', 18)}${d.cleared}コースの目安に届きました</p>` : ''}
      <div class="done-g"><section class="card d-fig"><div class="figbox">${fig}</div>${cap ? `<div class="fig-f"><small>${cap}</small></div>` : ''}</section><section class="card paper d-proof" aria-label="完成した証明"><div class="rows">${lines.map(l => rowHtml(l, S, false)).join('')}</div></section>
      <section class="card d-side"><h2>使った根拠</h2><div class="uses">${r.dictIds.map(id => `<button type="button" class="btn" data-act="dict-open" data-id="${id}" data-fid="u-${id}">${U.icon(T.DICT_KINDS[M.dict(id).kind].icon, 16)}<span>${esc(M.dict(id).label)}</span>${d.first.includes(id) ? '<em>はじめて</em>' : ''}</button>`).join('')}</div>${grow ? `<h2>自分の伸び</h2>${grow}` : ''}${un}</section></div>
      <section class="card d-next"><span class="lead">${lead}</span>${order.map(b).join('')}</section></div></div>`;
  }

  function act(name, el) {
    if (!V) return false;
    const v = el.dataset.v;
    if (V.tip) { V.tip = false; if (!V.done) draw(); }
    switch (name) {
      case 'begin': Object.assign(V, { begun: true, enter: true }); draw(); U.focus($('#r-proof'), 'hole'); return true;
      case 'hole': toggle(!V.open); return true;
      case 'hole-close': toggle(false); return true;
      case 'opt': choose(v); return true;
      case 'mode': setMode(v); return true;
      case 'hint': raise(); return true;
      case 'hint-n': Object.assign(V, { enter: false, news: [], fresh: 0 }); V.hint.at = Number(v); applyHint(F.hintView(V.P, V.hint.S, V.hint.place, V.hint.at), true); return true;
      case 'dict': PN.dict.openOverlay(null, { from: 'problem' }); return true;
      case 'dict-open': PN.dict.openOverlay(el.dataset.id, { from: 'problem' }); return true;
      case 'fig': if (V.fig !== v) { V.fig = v; draw(); if (v === 'pair') playPair(); } return true;
      case 'replay': playPair(); return true;
      case 'see-fig': $('#r-fig').scrollIntoView({ block: 'start', behavior: U.reduced() ? 'auto' : 'smooth' }); return true;
      case 'tri': V.tri = v; draw(); return true;
      case 'row': glowRow([v]); return true;
      case 'item': glowRow(F.lines(V.P, V.S).filter(l => l.dictIds.includes(v)).map(l => l.key)); return true;
      case 'to-eq': jump(F.toEq(V.S)); return true;
      case 'to-cond': jump(F.toCond(V.S)); return true;
      case 'skip': jump(F.skipRedo(V.P, V.S)); return true;
      case 'next': step(F.nextLine); return true;
      case 'prev': step(F.prevLine); return true;
      case 'finish': complete(); return true;
      case 'again': restart('select', V.S.gateDone); return true;
      case 'to-select': toWay(v, true); return true;
      case 'next-way': toWay(v, false); return true;
      case 'next-problem': PN.app.state.current = null; PN.app.save(); PN.app.reopen(); return true;
    }
    return false;
  }
  const busy = () => !!V && !V.done && F.progressed(V.S);
  function close() { if (V) root.clearTimeout(V.timer); X.stop(); V = null; }

  PN.problem = { open, render, mount, act, busy, close, lineHtml, stmtHtml, givenNos, _view: () => V, _cond: condHtml, _fig: figHtml, _proof: proofHtml };
})(typeof window !== 'undefined' ? window : globalThis);
