/*
 * ui.js — 画面で何度も使う小さな部品（印・ボタン・切り替え・書きかえ）
 */
(function (root) {
  'use strict';
  const PN = root.PN = root.PN || {};
  const T = PN.terms, esc = PN.fig.esc;

  // 24×24 の枠に、線だけで描く印
  const ICONS = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    retry: '<path d="M19 12a7 7 0 1 1-2.2-5.1"/><path d="M19.5 3.5v4.2h-4.2"/>',
    swap: '<path d="M4 8.5h15M15.5 5l3.5 3.5-3.5 3.5"/><path d="M20 15.5H5M8.5 12L5 15.5 8.5 19"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
    bulb: '<path d="M9 17.5h6M10 20.5h4"/><path d="M9 17.5c0-2.2-3-3.7-3-7.3a6 6 0 0 1 12 0c0 3.6-3 5.1-3 7.3"/>',
    book: '<path d="M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.500 5-1.900 8-1.500V5c-3-.4-6 0-8 1.500z"/><path d="M12 6.500v13"/>',
    tri: '<path d="M12 5L20.500 19H3.500z"/>',
    merge: '<path d="M4 6c5 0 5 6 9 6M4 18c5 0 5-6 9-6h7M16.500 8.500L20 12l-3.500 3.500"/>',
    base: '<path d="M4 10h16M4 16h16"/>',
    map: '<rect x="8.500" y="3.500" width="7" height="5" rx="1.500"/><rect x="3" y="15.500" width="7" height="5" rx="1.500"/><rect x="14" y="15.500" width="7" height="5" rx="1.500"/><path d="M12 8.500V12M6.500 15.500V12h11v3.500"/>',
    parts: '<path d="M4 5h9M4 10h16M4 15h16M4 20h9"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    back: '<path d="M14.500 5.500L8 12l6.500 6.500"/>',
    next: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
    down: '<path d="M6 9.500l6 6 6-6"/>',
    search: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>'
  };
  const icon = (name, size) => `<svg class="ic" width="${size || 20}" height="${size || 20}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  const iconAt = (name, x, y, size) => `<g class="ic" transform="translate(${x} ${y}) scale(${size / 24})">${ICONS[name]}</g>`;
  // 問題の状態の印（色だけでなく、形でも見分ける）
  function statusIcon(n) {
    const c = '<circle cx="12" cy="12" r="9.500"';
    const body = [
      `${c} class="dash"/>`, `${c}/><path class="fill" d="M12 2.500a9.500 9.500 0 0 0 0 19z"/>`,
      `${c}/><path d="M10 15.800h4M10.800 18h2.400"/><path d="M10 15.800c0-1.500-2-2.400-2-4.900a4 4 0 0 1 8 0c0 2.500-2 3.400-2 4.900"/>`,
      `${c} class="fill"/><path class="inv" d="M7.500 12.300l3 3 6-6.300"/>`
    ][n];
    return `<svg class="ic st st${n}" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  const attr = x => (x ? ' ' + x : '');
  const btn = (act, text, x, cls) => `<button type="button" class="btn${cls ? ' ' + cls : ''}" data-act="${act}" data-fid="${act}"${attr(x)}>${text}</button>`;
  const iconBtn = (act, name, label, x) => `<button type="button" class="btn icon-btn" data-act="${act}" data-fid="${act}-${name}" aria-label="${label}"${attr(x)}>${icon(name)}</button>`;
  // 並んだ切り替え
  function seg(act, items, now, label, cls) {
    return `<div class="seg${cls ? ' ' + cls : ''}" role="group" aria-label="${label}">${items.map(i =>
      `<button type="button" data-act="${act}" data-v="${i.id}" data-fid="${act}-${i.id}" aria-pressed="${i.id === now}">${i.id === now && i.check ? icon('check', 14) : ''}${esc(i.text)}</button>`).join('')}</div>`;
  }
  const topbar = (title, right, back) => `<header class="top">${back ? `<button type="button" class="btn back" data-act="${back.act}" data-fid="back">${icon('back', 18)}${esc(back.text)}</button>` : ''}<h1>${esc(title)}</h1><div class="top-r">${right || ''}</div></header>`;
  // 「証明のつくり」の入口。いまの画面の上に、板で開く
  const guideBtn = () => btn('guide-open', icon('parts', 18) + '証明のつくり', 'aria-haspopup="dialog"');
  const kindTag =(kind, full) => { const k = T.DICT_KINDS[kind]; return `<span class="kind k-${kind}">${icon(k.icon, 16)}${full ? k.name : k.short}</span>`; };
  const stars = n => `<span class="stars" role="img" aria-label="難しさ${n}">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span>`;

  // 中身が変わったときだけ書きかえ、focus を同じ部品へ戻す
  function setHTML(el, html) {
    if (!el || el._html === html) return false;
    const a = root.document.activeElement, fid = a && el.contains(a) && a.closest('[data-fid]') ? a.closest('[data-fid]').dataset.fid : null;
    const typing = fid && a.tagName === 'INPUT' ? [a.selectionStart, a.selectionEnd] : null;
    el.innerHTML = html; el._html = html;
    if (fid) focus(el, fid, typing);
    return true;
  }
  function focus(el, fid, range) {
    const t = [...el.querySelectorAll('[data-fid]')].find(x => x.dataset.fid === fid);
    if (!t) return false;
    t.focus({ preventScroll: true });
    if (range && t.setSelectionRange) t.setSelectionRange(range[0], range[1]);
    return true;
  }
  const reduced = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // 平行四辺形の記号は、書体によって小さく出るので、線で描く
  const PG = '<svg class="pg" viewBox="0 0 20 16" role="img" aria-label="平行四辺形"><path d="M6 2h13l-5 12H1z"/></svg>';
  // 式（AB=CD など）を、途中で折れないようにする
  const nowrap = s => esc(s).replace(/(?:[△∠]?[A-Z]{1,3}(?:cm)?|\d+(?:cm|°)?)(?:(?:=| \/\/ |:|≡|∽|⊥)(?:[△∠]?[A-Z]{1,3}|\d+(?:cm|°)?))+|[△∠][A-Z]{1,3}/g, m => `<span class="nb">${m}</span>`).replace(/▱/g, PG);

  // 「|」で区切った文を、区切りの所だけで折り返す（言葉の途中で折れないように）
  const phrase = s => s.split('|').map(x => `<span class="nb">${esc(x)}</span>`).join('<wbr>');

  PN.ui = { esc, icon, iconAt, statusIcon, btn, iconBtn, seg, topbar, guideBtn, kindTag, stars, setHTML, focus, reduced, nowrap, phrase };
})(typeof window !== 'undefined' ? window : globalThis);
