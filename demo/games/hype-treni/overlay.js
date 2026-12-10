// Hype Treni (overlay): seviye rozeti, ilerleme rayı üstünde giden tren, kalan süre ve son katkılar.
Chatpark.register('hype-treni', function (api) {
  const C = window.ChatparkWidget, O = window.ChatparkOrtak;
  const parca = O.parcaciklar(), ses = O.sesMotoru(() => ({ ses: true, sesSeviyesi: .45 }), 'hype');
  let S = {}, T = null, sayac = null;
  C.stil('hype-treni', `
    .ht { width: 720px; border-radius: 20px; padding: 16px 20px; }
    .ht-u { display: flex; align-items: center; gap: 14px; }
    .ht-sv { width: 64px; height: 64px; border-radius: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #0b0e0f; font-weight: 950; line-height: 1; flex-shrink: 0; }
    .ht-sv small { font-size: 11px; letter-spacing: 1px; }
    .ht-sv b { font-size: 30px; }
    .ht-b { flex: 1; min-width: 0; }
    .ht-b strong { display: block; font-size: 22px; font-weight: 900; }
    .ht-b span { font-size: 15px; font-weight: 650; opacity: .8; }
    .ht-z { font-size: 30px; font-weight: 900; font-variant-numeric: tabular-nums; }
    .ht-ray { position: relative; height: 22px; margin-top: 14px; border-radius: 11px; background: rgba(127,127,127,.22); }
    .ht-dolu { position: absolute; inset: 0 auto 0 0; border-radius: 11px; transition: width .7s cubic-bezier(.2,.8,.3,1); }
    .ht-tren { position: absolute; top: -26px; font-size: 34px; transition: left .7s cubic-bezier(.2,.8,.3,1); transform: translateX(-50%) scaleX(-1); filter: drop-shadow(0 3px 4px rgba(0,0,0,.5)); }
    .ht-son { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; font-size: 14px; font-weight: 700; }
    .ht-son span { padding: 3px 10px; border-radius: 99px; background: rgba(127,127,127,.2); }
    .ht.gir { animation: htGir .6s cubic-bezier(.2,.9,.3,1.2) both; }
    .ht.zipla .ht-sv { animation: htZip .6s cubic-bezier(.3,1.6,.5,1); }
    @keyframes htGir { from { opacity: 0; transform: translateY(-40px); } }
    @keyframes htZip { 0% { transform: scale(1.5) rotate(-8deg); } }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  function ciz(gir) {
    if (!T) { kutu.style.display = 'none'; return; }
    const renk = S.renk || '#ff7a1a', y = Math.min(100, T.puan / Math.max(1, T.hedef) * 100);
    const kalan = T.bitti ? 0 : Math.max(0, Math.ceil((T.bitis - Date.now()) / 1000));
    kutu.style.display = ''; kutu.className = 'ht cw-tema-' + (S.tema || 'koyu') + (gir ? ' gir' : '');
    kutu.innerHTML = `<div class="ht-u"><div class="ht-sv" style="background:${renk}"><small>${C.esc(C.cevir('SEVİYE'))}</small><b>${T.seviye}</b></div>
      <div class="ht-b"><strong>${C.esc(C.cevir(T.bitti ? 'Hype treni durdu!' : 'Hype treni yolda!'))}</strong><span>${T.bitti ? C.esc(C.cevir('Destek için teşekkürler')) : `${Math.floor(T.puan)} / ${T.hedef} ` + C.esc(C.cevir('puan'))}</span></div>
      <div class="ht-z" style="color:${renk}">${T.bitti ? '' : C.sure(kalan)}</div></div>
      <div class="ht-ray"><div class="ht-dolu" style="width:${y}%;background:${renk}"></div><span class="ht-tren" style="left:${Math.max(3, y)}%">🚂</span></div>
      ${T.son && T.son.length ? `<div class="ht-son" data-cevirme>${T.son.map(s => `<span>${C.esc(s.kim)} +${Math.round(s.puan * 10) / 10}</span>`).join('')}</div>` : ''}`;
    C.konum(kutu, S, 'ust');
  }
  return {
    onGame(pub) { S = pub.settings || {}; const yeni = pub.overlay && pub.overlay.tren; const gir = yeni && !T; T = yeni; ciz(gir); clearInterval(sayac); if (T && !T.bitti) sayac = setInterval(() => ciz(false), 1000); },
    onEvent(type) {
      if (type === 'seviye' || type === 'kalkis') { ses(type === 'seviye' ? 'kazanan' : 'nadir'); kutu.classList.remove('zipla'); void kutu.offsetWidth; kutu.classList.add('zipla'); if (kutu.style.display !== 'none') { const p = C.sahneNokta(kutu); parca.konfeti(p.x, p.y, 70, 1.1); } }
    },
    update: dt => parca.guncelle(dt),
    draw: ctx => parca.ciz(ctx)
  };
});
