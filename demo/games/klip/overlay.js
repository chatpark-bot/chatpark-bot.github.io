// Klip (overlay): klip alınınca kısa bildirim
Chatpark.register('klip', function (api) {
  const C = window.ChatparkWidget;
  let S = {};
  C.stil('klip', `
    .kl { display: flex; align-items: center; gap: 12px; padding: 12px 18px 12px 12px; border-radius: 16px; background: rgba(12,14,20,.9); color: #fff; font: 800 22px Inter, sans-serif; box-shadow: 0 14px 40px rgba(0,0,0,.45); border: 1px solid rgba(255,255,255,.1); }
    .kl i { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; background: #ff4d5e; font-style: normal; font-size: 24px; animation: klNabiz 1s ease-in-out infinite; }
    .kl small { display: block; font-size: 15px; font-weight: 650; opacity: .75; }
    @keyframes klNabiz { 50% { transform: scale(1.08); } }
  `);
  const kok = document.createElement('div'); api.kok.appendChild(kok);
  let zaman = null;
  function goster(d) {
    kok.innerHTML = `<div class="kl"><i>${d.tur === 'video' ? '🎬' : '📍'}</i><div>${d.tur === 'video' ? 'Klip alındı!' : 'An işaretlendi!'}<small data-cevirme>${C.esc(d.kim)} · ${C.esc(d.sure)}</small></div></div>`;
    C.konum(kok, S, 'ust');
    const el = kok.firstElementChild;
    el.animate([{ opacity: 0, transform: 'translateY(-20px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'both' });
    clearTimeout(zaman);
    zaman = setTimeout(() => { const a = el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 300, fill: 'both' }); a.onfinish = () => { kok.innerHTML = ''; }; }, 3500);
  }
  return {
    onGame(pub) { S = pub.settings || {}; },
    onEvent(type, d) { if (type === 'klip') goster(d); }
  };
});
