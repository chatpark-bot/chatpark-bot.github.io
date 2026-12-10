// Seçili dil Türkçe değilse sayfadaki yazıları (DOM ve canvas) sözlükten çevirir.
// Önce /dil.js (CHATPARK_DIL, CHATPARK_SOZLUK) ve /overlay-files/dil.js yüklenmiş olmalı.
(function () {
  const dil = window.CHATPARK_DIL || 'tr';
  if (dil === 'tr' || !window.ChatparkDil) { window.ChatparkCevir = t => t; return; }
  const c = window.ChatparkDil.olustur(window.CHATPARK_SOZLUK || {});
  window.ChatparkCevir = c;
  document.documentElement.lang = dil;

  // Canvas: oyunların ekrana çizdiği bütün yazılar (ölçüm de çevrilmiş metinle yapılır)
  if (window.CanvasRenderingContext2D) {
    const P = CanvasRenderingContext2D.prototype;
    for (const f of ['fillText', 'strokeText', 'measureText']) {
      const asil = P[f];
      P[f] = function (t, ...r) { return asil.call(this, typeof t === 'string' ? c(t) : t, ...r); };
    }
  }

  // DOM
  const ATR = ['placeholder', 'title', 'aria-label'];
  const SATIR_ICI = /^(B|CODE|I|STRONG|BR)$/;
  const SECICI = 'p,div,span,li,label,small,h1,h2,h3';
  const atla = el => !el || !el.closest || !!el.closest('[data-cevirme],script,style,textarea');
  function metin(n) {
    const v = n.nodeValue;
    if (!v || !v.trim() || n._cv === v || atla(n.parentNode)) return;
    const r = c(v); n._cv = r; if (r !== v) n.nodeValue = r;
  }
  function nitelik(el) {
    if (!el.closest) return;
    // data-cevirme yazılan değeri korur; kutunun kendi ipucu/başlığı yine çevrilir
    const korumali = el.closest('[data-cevirme]');
    if (korumali && !(korumali === el && /^(INPUT|TEXTAREA)$/.test(el.nodeName))) return;
    for (const a of ATR) { const v = el.getAttribute(a); if (v) { const r = c(v); if (r !== v) el.setAttribute(a, r); } }
  }
  // içinde <b>, <code> olan paragraflar bütün olarak çevrilir
  function karisik(el) {
    if (atla(el)) return;
    const h = el.innerHTML.replace(/\s+/g, ' ').trim();
    if (el._ch === h) return;
    const r = c('html:' + h); el._ch = h;
    if (r !== 'html:' + h) { el.innerHTML = r.replace(/^html:/, ''); el._ch = el.innerHTML.replace(/\s+/g, ' ').trim(); }
  }
  const karisikMi = e => e.children.length > 0 && [...e.children].every(x => SATIR_ICI.test(x.nodeName)) && [...e.childNodes].some(x => x.nodeType === 3 && x.nodeValue.trim());
  function isle(kok) {
    if (kok.nodeType === 3) return metin(kok);
    if (kok.nodeType !== 1) return;
    const adaylar = kok.matches(SECICI) ? [kok, ...kok.querySelectorAll(SECICI)] : [...kok.querySelectorAll(SECICI)];
    for (const e of adaylar) if (karisikMi(e)) karisik(e);
    const tw = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) metin(n);
    nitelik(kok); kok.querySelectorAll('[placeholder],[title],[aria-label]').forEach(nitelik);
  }
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') metin(m.target);
      else if (m.type === 'attributes') nitelik(m.target);
      else m.addedNodes.forEach(isle);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATR });
  const basla = () => { if (document.body) isle(document.body); document.title = c(document.title); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();

  for (const f of ['alert', 'confirm', 'prompt']) { const asil = window[f]; if (asil) window[f] = (t, ...r) => asil.call(window, c(String(t)), ...r); }
})();
