// Şu An Çalan (overlay)
Chatpark.register('spotify-calan', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, c = null, baz = 0, bazZaman = 0, cerceve = null;
  C.stil('spotify-calan', `
    .sc { display: flex; align-items: center; gap: 16px; padding: 12px 18px 12px 12px; border-radius: 18px; min-width: 340px; max-width: 560px; transition: opacity .4s, transform .4s; }
    .sc.sc-yok { opacity: 0; transform: translateY(12px); }
    .sc.sc-soluk { opacity: .55; }
    .sc img { width: 78px; height: 78px; border-radius: 12px; object-fit: cover; flex-shrink: 0; box-shadow: 0 6px 18px rgba(0,0,0,.4); }
    .sc-m { min-width: 0; flex: 1; display: grid; gap: 3px; }
    .sc-u { font-size: 14px; font-weight: 750; text-transform: uppercase; letter-spacing: .08em; display: flex; align-items: center; gap: 8px; }
    .sc-u i { display: inline-flex; gap: 3px; align-items: flex-end; height: 14px; }
    .sc-u i b { width: 3px; background: currentColor; border-radius: 2px; animation: scBar 1s ease-in-out infinite; }
    .sc-u i b:nth-child(2) { animation-delay: .2s; } .sc-u i b:nth-child(3) { animation-delay: .4s; }
    .sc-dur .sc-u i b { animation: none; height: 4px; }
    @keyframes scBar { 0%,100% { height: 4px; } 50% { height: 14px; } }
    .sc-a { font-size: 24px; font-weight: 850; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sc-s { font-size: 18px; opacity: .8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sc-c { height: 5px; border-radius: 5px; background: rgba(127,127,127,.3); margin-top: 6px; overflow: hidden; }
    .sc-c span { display: block; height: 100%; border-radius: 5px; }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  function cubuk() {
    const el = kutu.querySelector('.sc-c span'); if (!el || !c) return;
    const p = c.caliyor ? baz + (Date.now() - bazZaman) : baz;
    el.style.width = Math.min(100, (p / (c.sure || 1)) * 100) + '%';
  }
  function ciz() {
    const renk = S.renk || '#1ed760', yok = !c || (!c.caliyor && (S.durunca || 'gizle') === 'gizle');
    kutu.className = 'sc cw-tema-' + (S.tema || 'koyu') + (yok && !window.CHATPARK_SESSIZ ? ' sc-yok' : '') + (c && !c.caliyor && S.durunca === 'soluk' ? ' sc-soluk' : '') + (c && !c.caliyor ? ' sc-dur' : '');
    const g = c || (window.CHATPARK_SESSIZ ? { ad: 'Şarkı adı', sanatci: 'Sanatçı', sure: 1, caliyor: true } : null);
    kutu.innerHTML = !g ? '' : (S.kapak !== false && g.resim ? `<img src="${C.esc(g.resim)}" alt="">` : '')
      + `<div class="sc-m" data-cevirme>${S.baslik ? `<div class="sc-u" style="color:${renk}"><i><b></b><b></b><b></b></i>${C.esc(S.baslik)}</div>` : ''}<div class="sc-a">${C.esc(g.ad)}</div><div class="sc-s">${C.esc(g.sanatci)}</div>${S.ilerleme !== false ? `<div class="sc-c"><span style="background:${renk}"></span></div>` : ''}</div>`;
    C.konum(kutu, S, 'sol-alt'); cubuk();
  }
  function dongu() { cubuk(); cerceve = requestAnimationFrame(dongu); }
  dongu();
  return {
    onGame(pub) {
      S = pub.settings || {}; const v = pub.overlay || {};
      c = v.calan || null; if (c) { baz = c.ilerleme || 0; bazZaman = Date.now(); }
      ciz();
    },
    onEvent(type, d) { if (type === 'ilerleme' && c) { baz = d.ilerleme; bazZaman = Date.now(); } }
  };
});
