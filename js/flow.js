/*
 * flow.js — 1問の進行と判定（DOM を使わない）
 *
 * S（進行状態）は書きかえず、いつも新しい S を返す。選びかけのタイルは画面の側で持つ。
 * 選択肢の並びは、始めに決めた S.seed と設問の名前から計算する。だから描き直しても変わらない。
 * 画面は「穴」を1つずつ埋める（holes・fill）。式と理由の組をまとめて判定する answer は、その土台とテスト用。
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const M = PN.model, T = PN.terms;
  const EQ_MAX = 6;

  const copy = S => JSON.parse(JSON.stringify(S));
  const planOf = (P, S) => M.planOf(P, S.planId);
  const kindSay = (kind, say) => ({ kind, say: say || T.KINDS[kind].say });

  /* ---------- 並べ替え ---------- */
  function seeded(seed, name) {
    let h = seed >>> 0;
    for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    return () => { // mulberry32
      h = (h + 0x6D2B79F5) >>> 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, S, name) { // Fisher–Yates
    const a = list.slice(), rng = seeded(S.seed, name);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------- 始める ---------- */
  const AUTO_MAX = 2; // まちがえたときに自動で出すヒントは、2段階目まで（opt.auto が false なら出さない）
  function start(P, opt) {
    const o = opt || {}, rng = o.rng || Math.random, first = P.plans[0];
    const S = {
      pid: P.id, mode: o.mode === 'watch' ? 'watch' : 'select', gate: !!o.gate, gateDone: !!o.gateDone,
      seed: Math.floor(rng() * 4294967296), phase: 'read', readDone: false,
      planId: null, routeId: null, tri: null, triId: null, swap: false, rows: [], linkIdx: 0, linkBy: {},
      h4: [], redo: [], redone: [], hints: {}, hintAt: null, hintStep: null, misses: {}, missed: {}, part: null, more: false,
      autoMax: o.auto === false ? 0 : AUTO_MAX,
      line: 0, predictDone: [], predicting: null, predictAnswered: false
    };
    if (S.mode === 'watch') Object.assign(S, { planId: first.id, routeId: first.routes[0].id, tri: [first.tri.L, first.tri.R], readDone: true });
    return S;
  }
  // 種類（合同か相似か）を、まだ伏せておくか
  const hidden = S => S.gate && !S.gateDone;
  // 1つでも進んだか（途中でやめるときの確かめに使う）
  const progressed = S => S.phase !== 'done' && (S.mode === 'watch' ? S.line > 0 || S.gateDone && S.gate : S.phase !== 'read');

  /* ---------- 「見る」の行 ---------- */
  function sequence(P, S) {
    const plan = planOf(P, S), route = M.routeOf(plan, S.routeId);
    const seq = [{ key: 'read', stage: 1 }];
    if (S.gate) seq.push({ key: 'gate', stage: 2 });
    seq.push({ key: 'strategy', stage: 2 });
    M.proofLines(P, plan.id, route.id).forEach(l => seq.push({ key: l.key, stage: l.stage }));
    seq.push({ key: 'review', stage: 6 });
    return seq;
  }

  /* ---------- いままでに示したもの ---------- */
  function shown(P, S) {
    const none = { steps: [], decl: false, cond: false, rel: false, links: 0 };
    if (S.mode === 'watch') {
      const keys = sequence(P, S).slice(0, S.line + 1).map(x => x.key), plan = planOf(P, S);
      return {
        steps: plan.steps.map(s => s.id).filter(id => keys.includes(id)), decl: keys.includes('decl'), pre: keys.filter(k => /^pre:/.test(k)).length,
        cond: keys.includes('cond'), rel: keys.includes('rel'), links: plan.links.filter(k => keys.includes(k.id)).length
      };
    }
    if (!S.planId) return none;
    const plan = planOf(P, S), done = !!S.routeId;
    let steps = S.rows.map(r => r.step);
    if (done) { const need = M.closure(plan, M.routeOf(plan, S.routeId)); steps = steps.filter(id => need.includes(id)); }
    return { steps, decl: true, cond: done, rel: done, links: S.linkIdx };
  }
  // 注目する2つの三角形を、もう見せてよいか。三角形を予想させる問題では、予想に答えるまで見せない
  function triShown(P, S) {
    if (S.mode !== 'watch') return !!S.tri;
    const keys = sequence(P, S).slice(0, S.line + 1).map(x => x.key);
    const ask = P.watch.predict.find(p => p.before === 'decl' || p.before === 'strategy' || /^pre:/.test(p.before));
    return keys.includes('strategy') && (!ask || S.predictDone.includes(ask.before));
  }
  // 集めたが、証明に使わなかった行
  function unusedRows(P, S) {
    if (!S.routeId || S.mode === 'watch') return [];
    const plan = planOf(P, S), need = M.closure(plan, M.routeOf(plan, S.routeId));
    return S.rows.map(r => r.step).filter(id => !need.includes(id));
  }
  // いま証明の紙に出す行
  function lines(P, S) {
    if (!S.planId) return [];
    const plan = planOf(P, S), sh = shown(P, S);
    let out = M.buildLines(P, plan, Object.assign({ route: M.routeOf(plan, S.routeId), swap: S.swap, tri: S.tri }, sh));
    if (sh.pre && !sh.decl) out = M.buildLines(P, plan, { steps: [], decl: true }).slice(0, sh.pre);
    if (sh.rel && sh.links === plan.links.length) M.closeProof(out);
    return out;
  }

  /* ---------- 設問 ---------- */
  const missedOf = (S, qid, group, id) => (S.missed[qid] || {})[group + '/' + id] || null;
  function choicesOf(S, qid, group, list, text) {
    return list.map(c => ({ id: c.id, text: text ? text(c) : c.text, missed: missedOf(S, qid, group, c.id) }));
  }
  const reasonChoices = (S, qid, pool, name) =>
    choicesOf(S, qid, 'reason', shuffle(pool.map(id => ({ id })), S, name), c => M.reasonLabel(c.id));

  // 「等しいもの」に、いま出す選択肢（一度に6つまで）
  function visibleEq(P, S, only) {
    const plan = planOf(P, S), done = S.rows.map(r => r.step);
    const ok = plan.eqChoices.filter(c => c.step && !c.rev && (only ? c.step === only : !done.includes(c.step)));
    const rest = plan.eqChoices.filter(c => (c.rev ? (only ? c.step === only : !done.includes(c.step)) : !c.step));
    const use = ok.concat(rest.slice(0, Math.max(0, EQ_MAX - ok.length)));
    return shuffle(plan.eqChoices, S, 'eq:' + plan.id).filter(c => use.includes(c));
  }
  const eqText = (plan, S) => c => {
    const f = c.step ? M.stepOf(plan, c.step).fact : c.fact;
    return M.factText(f, c.rev ? !S.swap : S.swap);
  };
  const famOf = P => (P.family === 'sim');
  const eqAsk = P => (famOf(P) ? '等しい角や辺の比と、その理由をえらぼう' : '等しいものと、その理由をえらぼう');

  function selectQuestion(P, S, qid, phase, redoKey) {
    const Q = (stage, text, groups) => ({ qid, stage, text, groups });
    const plan = S.planId ? planOf(P, S) : null;
    switch (phase) {
      case 'read':
        return Q(1, 'この問題で示すこと（結論）はどれですか',
          [{ name: 'main', choices: choicesOf(S, qid, 'main', shuffle(M.statementParts(P, hidden(S)).filter(p => p.role), S, 'read')) }]);
      case 'gate':
        return Q(2, '合同と相似、どちらを使いますか', [
          { name: 'family', label: 'どちらを使う', choices: choicesOf(S, qid, 'family', [{ id: 'cong', text: '合同' }, { id: 'sim', text: '相似' }]) },
          { name: 'reason', label: 'そう考えた理由', choices: choicesOf(S, qid, 'reason', shuffle(P.mixGate.choices, S, 'gate')) }
        ]);
      case 'strategy':
        return Q(2, P.strategy.q || '結論を言うには、何が言えればよいですか',
          [{ name: 'main', choices: choicesOf(S, qid, 'main', shuffle(P.strategy.choices, S, 'strategy')) }]);
      case 'tri': {
        let list = shuffle(P.triChoices, S, 'tri');
        if (redoKey) list = list.filter(c => c.kind !== 'ok' || c.id === S.triId);
        return Q(2, 'どの三角形とどの三角形ですか（対応の順に）',
          [{ name: 'main', choices: choicesOf(S, qid, 'main', list, c => `△${c.tri[0]} と △${c.tri[1]}`) }]);
      }
      case 'eq':
        return Q(3, eqAsk(P), [
          { name: 'eq', label: '等しいもの', choices: choicesOf(S, qid, 'eq', visibleEq(P, S, redoKey), eqText(plan, S)) },
          { name: 'reason', label: 'その理由', choices: reasonChoices(S, qid, plan.reasonPool, 'eqr:' + plan.id) }
        ]);
      case 'cond': {
        let list = shuffle(plan.condChoices, S, 'cond:' + plan.id);
        if (redoKey) { const c0 = M.routeOf(plan, S.routeId).cond; list = list.filter(c => c.kind || c.cond === c0); }
        return Q(4, 'どの条件が使えますか', [{ name: 'main', choices: choicesOf(S, qid, 'main', list, c => M.condOf(c.cond).text) }]);
      }
      default: { // link
        const k = redoKey ? plan.links.find(x => x.id === redoKey) : plan.links[S.linkIdx];
        return Q(5, 'ここから何が言えますか', [
          { name: 'eq', label: '言えること', choices: choicesOf(S, qid, 'eq', shuffle(k.factChoices, S, k.id + plan.id), c => M.factText(c.kind === 'ok' ? k.fact : c.fact, S.swap)) },
          { name: 'reason', label: 'その理由', choices: reasonChoices(S, qid, k.reasonPool, k.id + 'r' + plan.id) }
        ]);
      }
    }
  }
  // やり直しの行の種類
  const redoPhase = (P, S, key) => (key === 'tri' || key === 'cond' ? key : M.stepOf(planOf(P, S), key) ? 'eq' : 'link');

  // いま出す設問。無ければ null
  function question(P, S) {
    if (S.mode === 'watch') {
      if (S.predicting) {
        const p = P.watch.predict.find(x => x.before === S.predicting), qid = 'predict:' + S.predicting;
        const at = sequence(P, S).find(x => x.key === S.predicting);
        return {
          qid, stage: at.stage, text: p.q || '次の根拠は何だと思いますか？', answered: S.predictAnswered,
          groups: [{ name: 'main', choices: choicesOf(S, qid, 'main', shuffle(p.choices, S, qid)) }]
        };
      }
      return S.gate && !S.gateDone && S.line === 1 ? selectQuestion(P, S, 'gate', 'gate') : null;
    }
    if (S.phase === 'review') {
      if (!S.redo.length) return null;
      const key = S.redo[0], ph = redoPhase(P, S, key), total = S.redo.length + S.redone.length;
      const q = selectQuestion(P, S, 'redo:' + key, ph, key);
      return Object.assign(q, { stage: 6, redo: key, text: `ヒントで見た行を、もう一度考えよう（${S.redone.length + 1}／${total}）` });
    }
    if (S.phase === 'done') return null;
    return selectQuestion(P, S, S.phase === 'link' ? 'link:' + planOf(P, S).links[S.linkIdx].id : S.phase, S.phase);
  }

  /* ---------- 判定 ---------- */
  function judgeReason(pick, item, says) {
    if (item.reasons.some(r => r.id === pick)) return kindSay('ok');
    const x = (says || {})[pick];
    return Object.assign(kindSay(x ? x.kind : 'badReason', x && x.say), { group: 'reason' });
  }
  // 「合同か相似か」の既定の文。結論だけでは決まらない問題は、mixGate の familySay・ask に書く
  const GATE = {
    say: '結論だけでなく、仮定も見よう。長さのことかな？ 比のことかな？',
    ask: '結論だけでなく、仮定も見よう。辺の長さが等しいことですか。それとも、辺の比のことですか。'
  };
  // 穴1つ（name）だけの判定。理由の判定は、式の穴に正しい答えが入っているときに使う
  function judge(P, S, qid, input) {
    let v = null;
    for (const name of ['family', 'main', 'eq', 'reason']) {
      if (input[name] === undefined) continue;
      const x = judgeOne(P, S, qid, name, input);
      if (x.kind !== 'ok') return x;
      v = Object.assign(v || {}, x);
    }
    return v;
  }
  function judgeOne(P, S, qid, name, input) {
    const plan = S.planId ? planOf(P, S) : null;
    const redoKey = /^redo:/.test(qid) ? qid.slice(5) : null;
    const base = redoKey ? redoPhase(P, S, redoKey) : /^link:/.test(qid) ? 'link' : /^predict:/.test(qid) ? 'predict' : qid;
    const byKind = (c, group) => Object.assign(kindSay(c.kind || 'ok', c.say), { group: group || 'main', choice: c });
    switch (base) {
      case 'read':
        return input.main === 'goal' ? kindSay('ok') : Object.assign(kindSay('wrong', '与えられていることが仮定、これから示すことが結論です。'), { group: 'main' });
      case 'gate':
        if (name === 'family') return input.family === P.family ? kindSay('ok') : Object.assign(kindSay('wrong', P.mixGate.familySay || GATE.say), { group: 'family' });
        return byKind(P.mixGate.choices.find(c => c.id === input.reason), 'reason');
      case 'strategy': return byKind(P.strategy.choices.find(c => c.id === input.main));
      case 'tri': return byKind(P.triChoices.find(c => c.id === input.main));
      case 'predict': return byKind(P.watch.predict.find(x => x.before === S.predicting).choices.find(c => c.id === input.main));
      case 'eq': {
        const c = plan.eqChoices.find(x => x.id === input.eq);
        if (!c.step) return byKind(c, 'eq');
        if (c.rev) return Object.assign(kindSay('reversed'), { group: 'eq' });
        const step = M.stepOf(plan, c.step), have = S.rows.map(r => r.step);
        if (name === 'reason') return Object.assign(judgeReason(input.reason, step, (plan.reasonSay || {})[step.id]), { step: step.id });
        if (!redoKey && (step.needs || []).some(id => !have.includes(id))) return Object.assign(kindSay('notYet'), { group: 'eq' });
        return Object.assign(kindSay('ok'), { step: step.id });
      }
      case 'cond': {
        const c = plan.condChoices.find(x => x.id === input.main);
        if (c.kind) return byKind(c);
        if (redoKey) return kindSay('ok');
        const r = completeRoutes(P, S).find(x => x.cond === c.cond);
        return r ? Object.assign(kindSay('ok'), { route: r.id }) : Object.assign(kindSay('lack'), { group: 'main' });
      }
      default: {
        const k = plan.links.find(x => x.id === (redoKey || qid.slice(5)));
        return name === 'reason' ? judgeReason(input.reason, k, k.reasonSay) : byKind(k.factChoices.find(x => x.id === input.eq), 'eq');
      }
    }
  }
  // 集めた行で、そろっている道筋
  function completeRoutes(P, S) {
    const plan = planOf(P, S), have = S.rows.map(r => r.step);
    return plan.routes.filter(r => M.closure(plan, r).every(id => have.includes(id)));
  }

  /* ---------- 進める ---------- */
  function clearMarks(S, qid) { delete S.misses[qid]; delete S.missed[qid]; }
  function pickTri(P, S, c) {
    const plan = M.planOf(P, c.plan), same = (a, b) => a.split('').sort().join('') === b.split('').sort().join('');
    S.planId = plan.id; S.triId = c.id; S.tri = c.tri.slice();
    S.swap = !same(c.tri[0], plan.tri.L) && same(c.tri[0], plan.tri.R);
    S.phase = 'eq';
  }
  function addRow(S, step, by) {
    S.rows.push({ step, by });
    clearMarks(S, 'eq');
    if (S.hintStep === step) S.hintStep = null;
  }
  function pickRoute(P, S, routeId) {
    S.routeId = routeId;
    if (planOf(P, S).links.length) S.phase = 'link'; else enterReview(P, S);
  }
  function nextLink(P, S, by) {
    const links = planOf(P, S).links;
    S.linkBy[links[S.linkIdx].id] = by;
    S.linkIdx++;
    if (S.linkIdx >= links.length) enterReview(P, S);
  }
  function enterReview(P, S) {
    S.phase = 'review';
    const order = ['tri'].concat(shown(P, S).steps, 'cond', planOf(P, S).links.map(k => k.id));
    S.redo = order.filter(k => S.h4.includes(k));
  }
  function advance(P, S, qid, v, input) {
    S.part = null;
    if (/^redo:/.test(qid)) { S.redone.push({ key: S.redo.shift(), ok: true }); return; }
    if (/^link:/.test(qid)) { nextLink(P, S, 'self'); return; }
    switch (qid) {
      case 'read': S.readDone = true; S.phase = hidden(S) ? 'gate' : 'strategy'; break;
      case 'gate': S.gateDone = true; if (S.mode === 'watch') S.line++; else S.phase = 'strategy'; break;
      case 'strategy': S.phase = 'tri'; break;
      case 'tri': pickTri(P, S, P.triChoices.find(c => c.id === input.main)); break;
      case 'eq': addRow(S, v.step, 'self'); break;
      case 'cond': pickRoute(P, S, v.route); break;
    }
  }

  /* ---------- 証明欄の穴 ---------- */
  // いまの行の穴。order は埋める順、at はいまの穴、filled は埋まった穴の答え。無ければ null
  function holes(P, S) {
    const q = question(P, S); if (!q) return null;
    const names = q.groups.map(g => g.name), link = q.redo ? redoPhase(P, S, q.redo) === 'link' : S.phase === 'link' && S.mode === 'select';
    const order = link ? ['reason', 'eq'] : names; // 「〜から、AC=ED」は、文の順に埋める
    const filled = S.part && S.part.qid === q.qid ? S.part.by : {};
    const at = q.answered ? null : order.find(n => !(n in filled));
    return { q, order, at, filled, group: q.groups.find(g => g.name === at) || null };
  }
  // 根拠がそろったら、条件の行へ進む
  function settle(P, S) {
    if (S.phase === 'eq' && completeRoutes(P, S).length) { S.phase = 'cond'; S.more = false; S.hintStep = null; }
  }
  // いまの穴に答える。{S, verdict, name, row（行ができたか）, auto（自動でヒントを出すか）}
  function fill(P, S0, id) {
    const h = holes(P, S0), none = { S: S0, verdict: null, name: null, row: false, auto: false };
    if (!h || !h.at || !h.group.choices.some(c => c.id === id)) return none;
    if (h.q.qid.startsWith('predict:')) return Object.assign(none, answer(P, S0, { main: id }), { name: 'main' });
    const S = copy(S0), qid = h.q.qid, input = Object.assign({}, h.filled, { [h.at]: id });
    const v = judgeOne(P, S, qid, h.at, input), K = T.KINDS[v.kind], verdict = { kind: v.kind, say: v.say, group: h.at };
    const out = { S, verdict, name: h.at, row: false, auto: false };
    if (v.kind === 'ok') {
      delete S.misses[qid]; // 回数は、穴ごとに数え直す
      if (h.order.every(n => n in input)) { advance(P, S, qid, v, input); settle(P, S); out.row = true; }
      else S.part = { qid, by: input };
      return out;
    }
    if (K.mark) { const m = S.missed[qid] = S.missed[qid] || {}; m[h.at + '/' + id] = v.kind; }
    if (!K.count) return out;
    const n = S.misses[qid] = (S.misses[qid] || 0) + 1, at = hintPlace(P, S);
    if (n <= S.autoMax && at.place) {
      out.auto = true;
      if ((S.hints[at.place] || 0) < n) out.S = hint(P, S, n).S;
    }
    return out;
  }

  // 式と理由を、まとめて判定する
  function answer(P, S0, input) {
    const q = question(P, S0), S = copy(S0);
    if (!q || q.answered) return { S: S0, verdict: null };
    if (q.groups.some(g => !g.choices.some(c => c.id === (input || {})[g.name]))) return { S: S0, verdict: null };
    const v = judge(P, S, q.qid, input), K = T.KINDS[v.kind];
    const verdict = { kind: v.kind, say: v.say, group: v.group || null };
    if (q.qid.startsWith('predict:')) {
      S.predictAnswered = true;
      S.predictDone.push(S.predicting);
      if (v.kind !== 'ok') S.missed[q.qid] = { ['main/' + input.main]: v.kind };
      return { S, verdict };
    }
    if (v.kind === 'ok') { advance(P, S, q.qid, v, input); return { S, verdict }; }
    if (K.count) S.misses[q.qid] = (S.misses[q.qid] || 0) + 1;
    if (K.mark) {
      const m = S.missed[q.qid] = S.missed[q.qid] || {};
      m[v.group + '/' + input[v.group]] = v.kind;
    }
    return { S, verdict };
  }
  const missCount = (P, S) => { const q = question(P, S); return q ? S.misses[q.qid] || 0 : 0; };

  // 条件の行へ進む。「根拠をたす」を押したあとに、たさないで条件の行へもどるときも使う
  function toCond(S0) { if (S0.phase !== 'eq' || !S0.rows.length) return S0; const S = copy(S0); S.phase = 'cond'; S.more = false; S.part = null; return S; }
  // 選んだ条件に足りない根拠をたす（1行たすと、また条件の行へ進む）
  function toEq(S0) { if (S0.phase !== 'cond') return S0; const S = copy(S0); S.phase = 'eq'; S.more = true; clearMarks(S, 'cond'); return S; }
  // もう一度考える行を、はじめに考えたときの状態。後の行や図の印から答えがわからないように、画面はこれを見せる
  function redoState(P, S) {
    if (S.phase !== 'review' || !S.redo.length) return S;
    const key = S.redo[0], steps = shown(P, S).steps, i = steps.indexOf(key), rows = n => S.rows.length ? steps.slice(0, n).map(step => ({ step, by: 'self' })) : [];
    const at = o => Object.assign({}, S, { redo: [], routeId: null, linkIdx: 0 }, o);
    if (key === 'tri') return at({ phase: 'tri', planId: null, tri: null, triId: null, swap: false, rows: [] });
    if (i >= 0) return at({ phase: 'eq', rows: rows(i) });
    if (key === 'cond') return at({ phase: 'cond', rows: rows(steps.length) });
    return at({ phase: 'link', routeId: S.routeId, linkIdx: planOf(P, S).links.findIndex(k => k.id === key) });
  }
  // やり直しで、答えを見て進む
  function skipRedo(P, S0) {
    if (S0.phase !== 'review' || !S0.redo.length) return S0;
    const S = copy(S0); S.redone.push({ key: S.redo.shift(), ok: false }); S.part = null; return S;
  }
  function finish(P, S0) {
    if (S0.phase !== 'review' || S0.redo.length) return S0;
    const S = copy(S0); S.phase = 'done'; return S;
  }

  /* ---------- 「見る」 ---------- */
  function nextLine(P, S0) {
    if (S0.mode !== 'watch' || S0.phase === 'done') return S0;
    const seq = sequence(P, S0), nx = seq[S0.line + 1];
    if (!nx || (seq[S0.line].key === 'gate' && !S0.gateDone) || (S0.predicting && !S0.predictAnswered)) return S0;
    const S = copy(S0);
    if (!S.predicting && !S.predictDone.includes(nx.key) && P.watch.predict.some(p => p.before === nx.key)) {
      S.predicting = nx.key; S.predictAnswered = false; return S;
    }
    S.predicting = null; S.predictAnswered = false;
    S.line++;
    if (seq[S.line].key === 'gate' && S.gateDone) S.line++;
    S.phase = seq[S.line].key === 'review' ? 'review' : 'read';
    return S;
  }
  function prevLine(P, S0) {
    if (S0.mode !== 'watch' || S0.phase === 'done' || (!S0.line && !S0.predicting)) return S0;
    const S = copy(S0);
    if (S.predicting) { S.predicting = null; S.predictAnswered = false; return S; }
    S.line--;
    if (sequence(P, S)[S.line].key === 'gate' && S.gateDone) S.line--;
    S.phase = 'read';
    return S;
  }
  // 「見る」の下の枠に出す説明
  function watchText(P, S) {
    const it = sequence(P, S)[S.line], plan = planOf(P, S), fam = T.FAMILY[P.family].name;
    const line = lines(P, S).find(l => l.key === it.key), why = (P.watch.notes || {})[it.key] || '';
    const eq = line && line.fact ? M.factText(line.fact, S.swap) : '';
    const main = {
      read: 'まず、わかっていること（仮定）と、これから示すこと（結論）に分けます。',
      gate: '次に、合同と相似のどちらを使うかを考えます。',
      strategy: triShown(P, S) ? `次に、方針を立てます。△${S.tri[0]} と △${S.tri[1]} に注目します。` : '次に、方針を立てます。結論に出てくる辺や角をふくむ、2つの三角形をさがします。',
      decl: '注目する2つの三角形を、対応する頂点の順に書きます。',
      cond: `使える${fam}条件は「${M.condOf(M.routeOf(plan, S.routeId).cond).text}」です。`,
      rel: `これで、2つの三角形の${fam}が言えました。`,
      review: '証明ができあがりました。はじめから読んで、使った根拠を確かめよう。'
    }[it.key];
    if (main) return { main, why };
    if (it.stage === 2) return { main: line.parts[0].text, why };
    if (it.stage === 5) return { main: `ここから、${eq} が言えます。`, why };
    return { main: `${eq} が言えます。理由は「${line.parts.filter(p => !p.expr).map(p => p.text).join('').replace(/、$/, '')}」。`, why };
  }

  /* ---------- 画面の見出し ---------- */
  function header(P, S, course, no) {
    const hide = !!(course && course.hideKind), masked = (hide || S.gate) && hidden(S);
    const random = course && course.pick === 'random';
    const title = random ? `${course.name}コース ${no || 1}問目` : `${P.id} ${P.title}`;
    return { title, text: M.statementParts(P, masked), readDone: S.readDone };
  }
  // 証明を書く前に決めること（結論・使う考え・方針）のうち、もう決まった行
  function planLines(P, S) {
    const st = P.statement, ok = list => list.find(c => c.kind === 'ok').text, out = [];
    const seq = S.mode === 'watch' ? sequence(P, S).slice(0, S.line + 1).map(x => x.key) : null;
    if (S.readDone) out.push({ key: 'read', head: '結論（示すこと）は、', text: hidden(S) && st.goalMasked ? st.goalMasked : st.goal, tail: '' });
    if (S.gate && S.gateDone) out.push({ key: 'gate', head: '使うのは、', text: T.FAMILY[P.family].name, tail: `（${ok(P.mixGate.choices)}）` });
    if (seq ? seq.includes('strategy') : !['read', 'gate', 'strategy'].includes(S.phase)) out.push({ key: 'strategy', head: 'そのために、', text: ok(P.strategy.choices), tail: 'を示す。' });
    return out;
  }
  // いまの段階（1〜6）と、段階5があるか
  function stage(P, S) {
    const has5 = P.plans[0].links.length > 0 && !hidden(S) || hidden(S);
    if (S.phase === 'done') return { now: 6, has5 };
    if (S.mode === 'watch') { const q = question(P, S); return { now: q ? q.stage : sequence(P, S)[S.line].stage, has5 }; }
    return { now: { read: 1, gate: 2, strategy: 2, tri: 2, eq: 3, cond: 4, link: 5, review: 6 }[S.phase], has5 };
  }

  /* ---------- ヒント ---------- */
  // いまの場所。eq のときは、どの行を案内するかも決める
  function hintStepOf(P, S) {
    const plan = planOf(P, S), have = S.rows.map(r => r.step);
    if (S.hintStep && !have.includes(S.hintStep)) return S.hintStep;
    let best = null, n = -1;
    const full = completeRoutes(P, S), open = plan.routes.filter(r => !full.includes(r));
    for (const r of open.length ? open : plan.routes) {
      const c = M.closure(plan, r).filter(id => have.includes(id)).length;
      if (c > n) { n = c; best = r; }
    }
    return M.closure(plan, best).find(id => !have.includes(id) && (M.stepOf(plan, id).needs || []).every(x => have.includes(x)));
  }
  // 段階を上げられないときは {stop: 文}
  function hintPlace(P, S) {
    if (S.mode === 'watch' || S.phase === 'review' || S.phase === 'done') return { stop: '' };
    const part = S.part && S.part.by;
    if (S.phase === 'gate' && part) return { place: 'gate/why', key: null };
    if (S.phase === 'eq' && part) { const step = planOf(P, S).eqChoices.find(c => c.id === part.eq).step; return { place: `step:${step}/why`, key: step }; }
    if (S.phase === 'eq') {
      if (completeRoutes(P, S).length && !S.more) return { stop: '集めた根拠で、使える条件がないか考えてみよう。' };
      const step = hintStepOf(P, S);
      return { place: 'step:' + step, key: step };
    }
    if (S.phase === 'cond') return { place: 'cond', key: 'cond', short: !completeRoutes(P, S).length };
    if (S.phase === 'link') { const id = planOf(P, S).links[S.linkIdx].id; return { place: 'link:' + id, key: id }; }
    return { place: S.phase, key: S.phase === 'tri' ? 'tri' : null };
  }
  function hintData(P, S, place0) {
    const place = place0.replace('/why', '');
    if (place0 === 'gate/why') return { ask: `「${T.FAMILY[P.family].name}」をえらんだのは、どうしてかな？ 結論と仮定を、もう一度見よう。`, glow: goalEls(P), dict: null };
    if (place0 !== place) { // 式は合っていて、理由だけを考える所
      const eq = M.factText(M.stepOf(planOf(P, S), place.slice(5)).fact, S.swap);
      return Object.assign({}, hintData(P, S, place), { ask: `${eq} は、どうして言えるかな？ 問題文に書いてあるかな？ それとも、図の形からわかるかな？` });
    }
    if (place === 'gate') return { ask: P.mixGate.ask || GATE.ask, glow: goalEls(P), dict: null };
    const idx = P.plans.findIndex(p => p.id === S.planId);
    return (idx > 0 && P.hints[S.planId + '/' + place]) || P.hints[place];
  }
  // 結論に出てくる辺・角
  function goalEls(P) {
    const c = P.conclusion;
    if (c.kind === 'ratio') return [...new Set([].concat(...c.pairs))];
    if (c.kind === 'tri') return ['△' + c.l, '△' + c.r];
    return c.kind === 'text' ? [] : [c.l, c.r];
  }
  const hintLevel = (P, S) => { const h = hintPlace(P, S); return h.place ? S.hints[h.place] || 0 : 0; };

  // 三角形を決めるより前の所
  const isEarly = place => ['read', 'gate', 'gate/why', 'strategy'].includes(place);

  /* 理由の穴のヒント2で光らせる所。式の辺・角と、理由に関わる線（'~AB' は、うすく光らせる線）。
   * 対頂角は交わる2直線、同位角・錯角は平行な2本とそれに交わる直線、そのほかはヒント3の線や弧を使う */
  function whyGlow(P, S, place) {
    const it = M.stepOf(planOf(P, S), place.slice(5, -4)), f = it.fact, on = P.fig.lines || [], lines = [], arcs = [];
    const main = [...new Set(f.kind === 'ratio' ? [].concat(...f.pairs) : [f.l, f.r].filter(Boolean))], same = (a, b) => a.split('').sort().join('') === b.split('').sort().join('');
    const within = (x, y) => on.some(l => (x + y).split('').every(p => l.includes(p))); // 同じ直線の上にある
    const add = x => { if (x[0] === '⌒') arcs.push(x); else if (/^[A-Z]{2}$/.test(x) && !main.some(y => same(x, y)) && !lines.some(y => same(x, y) || within(x, y))) lines.push(x); };
    (hintData(P, S, place).glow || []).forEach(add);
    if (f.kind === 'angle' && f.r) {
      const [, a, v, b] = f.l, [, c, w, d] = f.r, id = it.reasons[0].id, line = (...ps) => on.find(l => ps.every(p => l.includes(p)));
      if (id === 'vertical') [a, b].forEach(x => [c, d].forEach(y => { if (line(x, v, y)) add(x + y); }));
      if (id === 'alt' || id === 'corr') {
        const cross = line(v, w); // 平行線に交わる直線
        if (cross) { [[v, a], [v, b], [w, c], [w, d]].filter(([p, q]) => !line(p, q, p === v ? w : v)).forEach(([p, q]) => add(p + q)); add(cross[0] + cross[cross.length - 1]); }
      }
    }
    return main.concat(arcs, lines.map(x => '~' + x));
  }
  // ある段階のヒントの中身
  function hintView(P, S, place, level) {
    const h = hintData(P, S, place), early = isEarly(place);
    const v = { place, level, title: ['考えるきっかけ', '図で見てみよう', 'ここに注目', 'この行の答え'][level - 1], text: '', glow: [], tris: null, dictIds: [] };
    const step = /^step:/.test(place), why = step && /\/why$/.test(place), any = step && !why; // any: 根拠の行は、どれから選んでもよい所
    if (level === 1) v.text = any ? `${S.rows.length ? 'ほかに、' : ''}2つの三角形で、等しいとわかる${famOf(P) ? '角や辺の比' : '辺や角'}は、どれかな？ 仮定や図の形から探そう。` : h.ask;
    if (level === 2) {
      if (early) { v.text = '結論に出てくる所を、図で光らせました。'; v.glow = goalEls(P); }
      else if (why) {
        const fact = M.stepOf(planOf(P, S), place.slice(5, -4)).fact;
        v.glow = whyGlow(P, S, place);
        v.text = `${M.factText(fact, S.swap)} の場所を、図で光らせました。どんな位置にあるかな？ 問題文にも出てくるかな？`;
      } else {
        const plan = S.planId ? planOf(P, S) : P.plans[0];
        v.text = S.tri ? `△${S.tri[0]} と △${S.tri[1]} を、向きをそろえてならべました。見くらべてみよう。`
          : '注目する2つの三角形を、向きをそろえてならべました。重なる頂点はどれとどれかな？';
        v.tris = plan.id;
      }
    }
    if (level === 3) {
      v.glow = h.glow || [];
      const plan = S.planId ? planOf(P, S) : P.plans[0], open = plan.routes.find(r => completeRoutes(P, Object.assign({}, S, { planId: plan.id })).includes(r)) || plan.routes[0];
      v.dictIds = [].concat(h.dict || []).map(d => (d === '@cond' ? M.condOf(open.cond).dictId : d));
      v.text = any ? `まだ示していない行の1つです。${h.ask}` : v.dictIds.length ? '光っている所と、下の項目が手がかりです。' : '光っている所に注目しよう。';
    }
    if (level === 4) v.text = answerText(P, S, place);
    return v;
  }
  function answerText(P, S, place) {
    const ok = list => list.find(c => c.kind === 'ok');
    if (place === 'read') return `結論は「${P.statement.goalMasked && hidden(S) ? P.statement.goalMasked : P.statement.goal}」。ほかは仮定です。`;
    if (place === 'gate') return `使うのは「${T.FAMILY[P.family].name}」。理由は「${ok(P.mixGate.choices).text}」。`;
    if (place === 'gate/why') return `理由は「${ok(P.mixGate.choices).text}」。`;
    if (place === 'strategy') return `「${ok(P.strategy.choices).text}」が言えればよいです。`;
    const plan = S.planId ? planOf(P, S) : P.plans[0];
    if (place === 'tri') { const c = ok(P.triChoices); return `「△${c.tri[0]} と △${c.tri[1]}」です。対応する頂点が、同じ順に並んでいます。`; }
    if (place === 'cond') { const r = completeRoutes(P, S)[0] || plan.routes[0]; return `「${M.condOf(r.cond).text}」です。`; }
    const id = place.replace('/why', '').split(':')[1], it = M.stepOf(plan, id) || plan.links.find(k => k.id === id);
    return `「${M.factText(it.fact, S.swap)}」。理由は「${it.reasons[0].text}」。`;
  }

  // 次の段階のヒント。to を渡すと、その段階まで一気に上げる（この行の解説）
  function hint(P, S0, to) {
    const h = hintPlace(P, S0);
    if (h.stop !== undefined) return { S: S0, level: 0, title: 'ヒント', text: h.stop, glow: [], dictIds: [], tris: null, place: null };
    const S = copy(S0), level = Math.min(4, to || (S.hints[h.place] || 0) + 1);
    if (level === 4 && h.short) {
      return { S: S0, level: 0, title: 'ヒント', text: '集めた根拠が、まだ足りないようです。根拠をたそう。', glow: [], dictIds: [], tris: null, place: h.place };
    }
    S.hintAt = h.place;
    S.hints[h.place] = Math.max(S.hints[h.place] || 0, level);
    if (S.phase === 'eq') S.hintStep = h.key;
    const view = hintView(P, S, h.place, level);
    if (level === 4 && h.key) {
      S.part = null;
      if (!S.h4.includes(h.key)) S.h4.push(h.key);
      if (h.key === 'tri') { clearMarks(S, 'tri'); pickTri(P, S, P.triChoices.find(c => c.kind === 'ok')); }
      else if (S.phase === 'eq') addRow(S, h.key, 'h4');
      else if (S.phase === 'cond') pickRoute(P, S, completeRoutes(P, S)[0].id);
      else nextLink(P, S, 'h4');
      settle(P, S);
    }
    return Object.assign(view, { S });
  }
  // 次に押すと、段階4（答え）になるか
  const nextIsAnswer = (P, S) => { const h = hintPlace(P, S); return !!h.place && !h.short && (S.hints[h.place] || 0) === 3; };

  /* ---------- 図の印 ---------- */
  /* 「選ぶ」でも「見る」でも、証明の行になる仮定の印を先に出さない（次の行や、予想の答えになるため）。その行を示したときに付く。
   * 行にならない仮定（平行など）は、結論の穴に答えた後に出す。opt.given は、ヒント2以上で全部出すとき */
  function marks(P, S, opt) {
    const table = PN.fig.markTable(P, S.planId), out = [], given = PN.fig.givenEls(P.fig), g = PN.geom.modelOf(P.fig);
    const key = el => PN.fig.markKey(g, el);
    const plan = S.planId ? planOf(P, S) : null, sh = shown(P, S);
    const all = sh.rel || !!(opt && opt.given), rows = [];
    if (!all) P.plans.forEach(pl => pl.steps.forEach(s => PN.fig.factEls(P, s.fact, table).forEach(m => rows.push(m.look + key(m.el)))));
    given.filter(x => all || S.readDone && !rows.includes(x.look + key(x.el))).forEach(x => out.push(Object.assign({ no: null, role: 'given' }, x, x.look ? {} : table[key(x.el)])));
    const add = (fact, no) => PN.fig.factEls(P, fact, table).forEach(m => {
      const same = out.find(x => x.role === 'given' && x.look === m.look && key(x.el) === key(m.el));
      if (same) out.splice(out.indexOf(same), 1);
      out.push(Object.assign({ no, role: 'row' }, m));
    });
    if (plan) {
      sh.steps.forEach((id, i) => {
        const s = M.stepOf(plan, id);
        add(s.fact, i + 1);
        (s.arcs || []).forEach(el => out.push({ el, look: 'circ', no: i + 1, role: 'row' }));
      });
      plan.links.slice(0, Math.min(sh.links, plan.links.length - 1)).forEach(k => add(k.fact, null));
    }
    if (S.readDone && P.conclusion.kind !== 'text' && !(P.conclusion.kind === 'tri' && hidden(S))) {
      const done = !!plan && sh.rel && sh.links === plan.links.length;
      if (P.conclusion.kind === 'tri') out.push({ el: null, look: 'goalTag', text: M.factText(P.conclusion), done, no: null, role: 'goal' });
      else if (P.conclusion.kind === 'ratio') {
        // 組の番号は三角形の対応を示すので、三角形を決めるまでは出さない（group は置き場所のためだけに使う）
        const open = triShown(P, S);
        PN.fig.ratioEls(P.conclusion).forEach(m => out.push({ el: m.el, look: 'goal', n: open ? m.n : 0, group: m.n, part: m.part, done, no: null, role: 'goal' }));
      } else goalEls(P).forEach(el => out.push({ el, look: 'goal', done, no: null, role: 'goal' }));
    }
    return out;
  }

  /* ---------- 結果 ---------- */
  function result(P, S) {
    if (S.phase !== 'done') return null;
    const watch = S.mode === 'watch', maxHint = watch ? 0 : Math.max(0, ...Object.values(S.hints));
    return {
      pid: P.id, mode: S.mode, maxHint, hintStages: Object.entries(S.hints).map(([place, level]) => ({ place, level })),
      h4: S.h4.slice(), dictIds: M.itemsOf(P, S.planId, S.routeId), planId: S.planId, routeId: S.routeId,
      unusedRows: unusedRows(P, S), status: watch ? 1 : maxHint >= 3 ? 2 : 3
    };
  }

  PN.flow = {
    start, question, answer, holes, fill, header, planLines, stage, hidden, progressed, lines, shown, triShown, unusedRows, missCount, completeRoutes,
    hint, isEarly, hintView, hintPlace, hintLevel, nextIsAnswer, hintData, goalEls,
    toCond, toEq, redoState, skipRedo, finish, nextLine, prevLine, sequence, watchText, marks, result
  };
})(typeof window !== 'undefined' ? window : globalThis);
