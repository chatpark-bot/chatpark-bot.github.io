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

    /* Dönen plak */
    .sc.s-plak { padding-left: 16px; gap: 20px; }
    .sc-plak { position: relative; width: 112px; height: 112px; flex-shrink: 0; }
    .sc-plak .disk { position: absolute; inset: 0; border-radius: 50%; background: repeating-radial-gradient(circle, #141418 0 2px, #222228 2px 4px); box-shadow: 0 8px 20px rgba(0,0,0,.5), inset 0 0 0 2px #0a0a0c; animation: scDon 3.2s linear infinite; }
    .sc-plak .disk::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from 20deg, transparent 0 40deg, rgba(255,255,255,.12) 55deg, transparent 70deg 210deg, rgba(255,255,255,.1) 225deg, transparent 240deg); }
    .sc-plak .etiket { position: absolute; inset: 32%; border-radius: 50%; overflow: hidden; background: var(--sc-renk); box-shadow: 0 0 0 3px #0a0a0c; }
    .sc-plak .etiket img { width: 100%; height: 100%; object-fit: cover; border-radius: 0; box-shadow: none; }
    .sc-plak .etiket::after { content: ""; position: absolute; left: 50%; top: 50%; width: 8px; height: 8px; margin: -4px; border-radius: 50%; background: #0a0a0c; }
    .sc-plak .kol { position: absolute; right: -14px; top: -6px; width: 48px; height: 86px; transform-origin: 38px 10px; transform: rotate(18deg); transition: transform .6s; }
    .sc-dur .sc-plak .kol { transform: rotate(-4deg); }
    .sc-dur .sc-plak .disk, .sc-dur .sc-mini.yuvarlak { animation-play-state: paused; }
    @keyframes scDon { to { transform: rotate(360deg); } }
    /* Kaset */
    .sc.s-kaset { flex-direction: column; align-items: stretch; gap: 10px; padding: 14px; min-width: 0; width: 340px; }
    .sc-kaset { position: relative; height: 200px; border-radius: 16px; background: linear-gradient(180deg, #3a3f4f, #23262f); box-shadow: inset 0 2px 0 rgba(255,255,255,.12), 0 10px 24px rgba(0,0,0,.4); padding: 14px; box-sizing: border-box; }
    .sc-kaset .etiket { height: 100%; border-radius: 10px; background: linear-gradient(180deg, #f6ecd5 0 30%, var(--sc-renk) 30% 36%, #f6ecd5 36%); display: flex; flex-direction: column; align-items: center; padding: 10px 14px 0; box-sizing: border-box; }
    .sc-kaset .ad { width: 100%; color: #3a2f2a; font: 700 22px 'Caveat', 'Segoe Print', cursive; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: none; }
    .sc-kaset .pencere { position: relative; display: flex; justify-content: space-between; align-items: center; width: 78%; height: 62px; margin-top: 16px; padding: 0 16px; border-radius: 31px; background: #1a1c23; box-shadow: inset 0 3px 8px rgba(0,0,0,.6); box-sizing: border-box; }
    .sc-kaset .bant { position: absolute; left: 50%; top: 50%; width: 46%; height: 26px; margin: -13px 0 0 -23%; background: #4a2f22; border-radius: 4px; opacity: .9; }
    .sc-kaset .makara { position: relative; z-index: 1; width: 46px; height: 46px; border-radius: 50%; background: radial-gradient(circle, #1a1c23 0 22%, #f2f2f2 23% 60%, #cfcfd6 61%); animation: scDon 2.4s linear infinite; }
    .sc-kaset .makara::before { content: ""; position: absolute; inset: 30%; background: conic-gradient(#1a1c23 0 30deg, transparent 30deg 120deg, #1a1c23 120deg 150deg, transparent 150deg 240deg, #1a1c23 240deg 270deg, transparent 270deg); border-radius: 50%; }
    .sc-dur .sc-kaset .makara { animation-play-state: paused; }
    .sc-kaset .vida { position: absolute; width: 8px; height: 8px; border-radius: 50%; background: #8b90a0; box-shadow: inset -1px -1px 0 rgba(0,0,0,.4); }
    .sc.s-kaset .sc-m { padding: 0 4px; }
    /* Mini oynatıcı */
    .sc.s-mini { min-width: 0; max-width: 460px; padding: 6px 20px 6px 6px; border-radius: 999px; gap: 12px; }
    .sc-mini.yuvarlak { width: 48px; height: 48px; border-radius: 50%; overflow: hidden; flex-shrink: 0; background: var(--sc-renk); animation: scDon 6s linear infinite; box-shadow: 0 0 0 3px rgba(255,255,255,.12); }
    .sc-mini.yuvarlak img { width: 100%; height: 100%; border-radius: 0; box-shadow: none; }
    .sc-mini.kayan { min-width: 0; flex: 1; overflow: hidden; white-space: nowrap; font-size: 20px; font-weight: 750; -webkit-mask: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); mask: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
    .sc-mini.kayan span { display: inline-block; padding-left: 6%; }
    .sc-mini.kayan.kay span { animation: scKay 12s linear infinite; }
    .sc-mini.kayan small { opacity: .7; font-weight: 600; }
    @keyframes scKay { from { transform: translateX(0); } to { transform: translateX(-50%); } }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  function cubuk() {
    const el = kutu.querySelector('.sc-c span'); if (!el || !c) return;
    const p = c.caliyor ? baz + (Date.now() - bazZaman) : baz;
    el.style.width = Math.min(100, (p / (c.sure || 1)) * 100) + '%';
  }
  function ciz() {
    const renk = S.renk || '#1ed760', yok = !c || (!c.caliyor && (S.durunca || 'gizle') === 'gizle');
    const stil = ['kart', 'plak', 'kaset', 'mini'].includes(S.scStil) ? S.scStil : 'kart';
    if (stil === 'kaset') C.fontYukle('Caveat');
    kutu.className = 'sc cw-tema-' + (S.tema || 'koyu') + ' s-' + stil + (yok && !window.CHATPARK_SESSIZ ? ' sc-yok' : '') + (c && !c.caliyor && S.durunca === 'soluk' ? ' sc-soluk' : '') + (c && !c.caliyor ? ' sc-dur' : '');
    kutu.style.setProperty('--sc-renk', renk);
    const g = c || (window.CHATPARK_SESSIZ ? { ad: C.cevir('Şarkı adı'), sanatci: C.cevir('Sanatçı'), sure: 1, caliyor: true } : null);
    if (!g) { kutu.innerHTML = ''; C.konum(kutu, S, 'sol-alt'); return; }
    const kapak = g.resim && S.kapak !== false ? `<img src="${C.esc(g.resim)}" alt="">` : '';
    const ust = S.baslik ? `<div class="sc-u" style="color:${renk}"><i><b></b><b></b><b></b></i>${C.esc(S.baslik)}</div>` : '';
    const cub = S.ilerleme !== false ? `<div class="sc-c"><span style="background:${renk}"></span></div>` : '';
    const bilgi = `<div class="sc-m" data-cevirme>${ust}<div class="sc-a">${C.esc(g.ad)}</div><div class="sc-s">${C.esc(g.sanatci)}</div>${cub}</div>`;
    if (stil === 'plak') kutu.innerHTML = `<div class="sc-plak"><div class="disk"></div><div class="etiket">${kapak}</div><svg class="kol" viewBox="0 0 48 86" aria-hidden="true"><circle cx="38" cy="10" r="9" fill="#c9ced8" stroke="#8b90a0" stroke-width="2"/><path d="M38 12 L36 62 L24 78" stroke="#d9dde4" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="16" y="74" width="14" height="10" rx="2" fill="#8b90a0" transform="rotate(-35 23 79)"/></svg></div>` + bilgi;
    else if (stil === 'kaset') kutu.innerHTML = `<div class="sc-kaset"><i class="vida" style="left:6px;top:6px"></i><i class="vida" style="right:6px;top:6px"></i><i class="vida" style="left:6px;bottom:6px"></i><i class="vida" style="right:6px;bottom:6px"></i><div class="etiket"><div class="ad" data-cevirme>${C.esc(g.ad)}</div><div class="pencere"><span class="bant"></span><span class="makara"></span><span class="makara"></span></div></div></div>` + bilgi;
    else if (stil === 'mini') { const m = `${C.esc(g.ad)} <small>· ${C.esc(g.sanatci)}</small>`, uzun = (g.ad + g.sanatci).length > 30; kutu.innerHTML = `<div class="sc-mini yuvarlak">${kapak}</div><div class="sc-mini kayan${uzun ? ' kay' : ''}" data-cevirme><span>${m}${uzun ? '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;' + m + '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;' : ''}</span></div>`; }
    else kutu.innerHTML = (kapak ? kapak : '') + bilgi;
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
