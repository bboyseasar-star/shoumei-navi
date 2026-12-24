/*
 * model.js — データの読み出し・表示用の文・証明文の組み立て（DOM を使わない）
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const T = PN.terms;

  /* ---------- 読み出し ---------- */
  const problems = () => (PN.problemData || []).slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const problem = id => (PN.problemData || []).find(p => p.id === id) || null;
  const dict = id => (PN.dictData || []).find(d => d.id === id) || null;
  const condOf = id => T.COND[id] || null;
  const planOf = (P, planId) => P.plans.find(p => p.id === planId) || P.plans[0];
  const routeOf = (plan, routeId) => plan.routes.find(r => r.id === routeId) || plan.routes[0];
  const stepOf = (plan, id) => plan.steps.find(s => s.id === id);

  // 学んだ範囲に入るか。scope が無い（まだ選んでいない）ときは、すべて入るとみなす
  function inScope(item, scope) {
    if (!scope) return true;
    const i = T.SCOPES.findIndex(s => s.id === item), j = T.SCOPES.findIndex(s => s.id === scope);
    return i >= 0 && i <= j;
  }

  /* ---------- 文 ---------- */
  function factText(f, swap) {
    const sw = swap && !f.free;
    const [l, r] = sw ? [f.r, f.l] : [f.l, f.r];
    switch (f.kind) {
      case 'side': return `${l}=${r}`;
      case 'angle': return `${l}=${r}` + (f.value ? `=${f.value}°` : '');
      case 'ratio': return f.pairs.map(([a, b]) => (sw ? `${b}:${a}` : `${a}:${b}`)).join('=');
      case 'par': return `${f.l} // ${f.r}`;
      case 'tri': return `△${l}${T.FAMILY[f.rel].rel}△${r}`;
      default: return f.text;
    }
  }
  function reasonLabel(id) {
    const d = dict(id);
    return d ? d.label : (T.RESERVED[id] ? T.RESERVED[id].label : id);
  }
  const reasonDict = id => (T.RESERVED[id] ? T.RESERVED[id].dictId : id);
  // 1行の根拠に出てくる辞書の項目。「仮定より…、〜だから」と書く行は、仮定も入れる
  function dictsOf(item) {
    const r = item.reasons[0], id = reasonDict(r.id);
    return id !== 'hyp' && /^仮定より/.test(r.text) ? [id, 'hyp'] : [id];
  }
  const circled = n => (n >= 1 && n <= 20 ? String.fromCharCode(0x2460 + n - 1) : `(${n})`);

  /* ---------- 道筋 ---------- */
  // uses と、その needs をたどった全部（steps の順）
  function closure(plan, route) {
    const seen = new Set();
    const add = id => { if (seen.has(id)) return; seen.add(id); (stepOf(plan, id).needs || []).forEach(add); };
    route.uses.forEach(add);
    return plan.steps.map(s => s.id).filter(id => seen.has(id));
  }

  // 特別な文（line）を、文と式の部分に分ける
  function lineParts(tpl, reason, eq, nos) {
    // 番号が「、」で続くときは、小さい順に並べる
    const sorted = tpl.replace(/\{no:\w+\}(?:、\{no:\w+\})+/g, m => m.split('、').sort((a, b) => nos[a.slice(4, -1)] - nos[b.slice(4, -1)]).join('、'));
    const s = sorted.replace(/\{reason\}/g, reason).replace(/\{no:(\w+)\}/g, (m, id) => circled(nos[id]));
    const out = [];
    s.split(/(\{eq\})/).forEach(t => {
      if (t === '{eq}') out.push({ text: eq, expr: true });
      else if (t) out.push({ text: t, expr: false });
    });
    return out;
  }

  /* 証明の行を組み立てる（途中まででも作れる）。
   * o = {steps:[stepId]（証明に載せる順）, decl, route, cond, rel, links（何行目まで）, swap, tri} */
  function buildLines(P, plan, o) {
    const lines = [], nos = {};
    const tri = o.tri || (o.swap ? [plan.tri.R, plan.tri.L] : [plan.tri.L, plan.tri.R]);
    o.steps.forEach((id, i) => { nos[id] = i + 1; });
    const push = (key, stage, parts, x) =>
      lines.push(Object.assign({ key, stage, parts, no: null, fact: null, dictIds: [] }, x));
    const eqLine = (key, stage, item, no) => {
      const r = item.reasons[0], eq = factText(item.fact, o.swap);
      const parts = item.line ? lineParts(item.line, r.text, eq, nos)
        : [{ text: r.text + '、', expr: false }, { text: eq, expr: true }];
      push(key, stage, parts, { no, fact: item.fact, dictIds: dictsOf(item) });
    };
    if (o.decl) {
      (plan.pre || []).forEach((p, i) => push('pre:' + i, 2, [{ text: p.text, expr: false }], { dictIds: p.dict ? [p.dict] : [] }));
      push('decl', 2, [{ text: `△${tri[0]}と△${tri[1]}において、`, expr: false }]);
    }
    o.steps.forEach(id => eqLine(id, 3, stepOf(plan, id), nos[id]));
    if (o.cond) {
      const c = condOf(o.route.cond);
      const used = o.route.uses.map(id => nos[id]).sort((a, b) => a - b).map(circled).join('、');
      push('cond', 4, [{ text: used + 'より、', expr: false }, { text: c.text + 'から、', expr: false }], { dictIds: [c.dictId] });
    }
    if (o.rel) {
      const f = { kind: 'tri', l: tri[0], r: tri[1], rel: condOf(o.route.cond).family };
      push('rel', 4, [{ text: factText(f), expr: true }], { fact: f });
    }
    plan.links.slice(0, o.links || 0).forEach(k => eqLine(k.id, 5, k, null));
    return lines;
  }
  // 最後の行に「。」を付ける
  function closeProof(lines) {
    const last = lines[lines.length - 1];
    last.parts = last.parts.concat({ text: '。', expr: false });
    return lines;
  }
  // 証明の全文。opt = {swap, order（根拠の行の順）, tri}
  function proofLines(P, planId, routeId, opt) {
    const o = opt || {}, plan = planOf(P, planId), route = routeOf(plan, routeId);
    const need = closure(plan, route);
    const steps = o.order ? o.order.filter(id => need.includes(id)) : need;
    return closeProof(buildLines(P, plan, {
      steps, decl: true, route, cond: true, rel: true, links: plan.links.length, swap: o.swap, tri: o.tri
    }));
  }

  // その道筋で使う辞書の項目（重複なし・証明に出る順）
  function itemsOf(P, planId, routeId) {
    const plan = planOf(P, planId), route = routeOf(plan, routeId), out = [];
    const add = id => { if (id && !out.includes(id)) out.push(id); };
    (plan.pre || []).forEach(p => add(p.dict));
    closure(plan, route).forEach(id => dictsOf(stepOf(plan, id)).reverse().forEach(add));
    add(condOf(route.cond).dictId);
    plan.links.forEach(k => dictsOf(k).reverse().forEach(add));
    return out;
  }
  const usesItem = (P, dictId) => P.plans.some(pl => pl.routes.some(r => itemsOf(P, pl.id, r.id).includes(dictId)));
  const problemsUsing = (dictId, scope) => problems().filter(P => inScope(P.scope, scope) && usesItem(P, dictId));

  /* 問題文を、仮定・結論の部分に分ける。結論の種類を伏せるときは masked=true */
  function statementParts(P, masked) {
    const st = P.statement;
    return st.text.split(/(\{g\d+\}|\{goal\})/).filter(Boolean).map(t => {
      if (t === '{goal}') return { text: masked && st.goalMasked ? st.goalMasked : st.goal, role: 'goal', id: 'goal' };
      const m = /^\{g(\d+)\}$/.exec(t);
      return m ? { text: st.given[+m[1]], role: 'given', id: 'g' + m[1] } : { text: t, role: null };
    });
  }

  /* 証明の行が、問題文のどの仮定（given の番号）から来ているか。仮定でない根拠の行は []。
   * 仮定と式が同じ文字なら自動でわかる。「垂線をひく」のように文がちがうときは、行に from を書く */
  function givenOf(P, step) {
    if (step.from) return step.from;
    const i = dictsOf(step).includes('hyp') ? P.statement.given.indexOf(factText(step.fact)) : -1;
    return i < 0 ? [] : [i];
  }

  PN.model = {
    givenOf, problems, problem, dict, condOf, planOf, routeOf, stepOf, inScope, factText, reasonLabel, reasonDict, circled,
    closure, buildLines, closeProof, proofLines, itemsOf, usesItem, problemsUsing, statementParts
  };
})(typeof window !== 'undefined' ? window : globalThis);
