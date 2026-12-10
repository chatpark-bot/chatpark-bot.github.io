// Subathon (overlay): büyük geri sayım ve eklenen süre baloncukları.
Chatpark.register('subathon', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, Z = null;
  C.stil('subathon', `
    .sa { position: relative; text-align: center; border-radius: 22px; padding: 14px 34px 18px; }
    .sa-b { font-size: 18px; font-weight: 900; letter-spacing: 4px; }
    .sa-z { font-size: 78px; font-weight: 950; font-variant-numeric: tabular-nums; line-height: 1.05; }
    .sa-d { font-size: 15px; font-weight: 800; letter-spacing: 2px; opacity: .75; }
    .sa-ek { position: absolute; left: 50%; bottom: -10px; transform: translateX(-50%); white-space: nowrap; font-size: 22px; font-weight: 900; padding: 4px 14px; border-radius: 99px; color: #0b0e0f; animation: saEk 3.2s ease forwards; }
    @keyframes saEk { 0% { opacity: 0; transform: translate(-50%, 0) scale(.6); } 12% { opacity: 1; transform: translate(-50%, 40px) scale(1.1); } 80% { opacity: 1; transform: translate(-50%, 40px) scale(1); } 100% { opacity: 0; transform: translate(-50%, 70px); } }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  const kalan = () => !Z ? 0 : Z.duraklatildi ? Z.kalan : Math.max(0, Z.bitis - Date.now());
  function ciz() {
    if (!Z) { kutu.style.display = 'none'; return; }
    kutu.style.display = ''; const renk = S.renk || '#53fc18';
    kutu.className = 'sa cw-tema-' + (S.tema || 'koyu');
    let z = kutu.querySelector('.sa-z');
    if (!z) { kutu.innerHTML = `<div class="sa-b"></div><div class="sa-z"></div><div class="sa-d"></div>`; z = kutu.querySelector('.sa-z'); }
    kutu.querySelector('.sa-b').textContent = S.baslik || ''; kutu.querySelector('.sa-b').style.color = renk;
    const sn = Math.ceil(kalan() / 1000);
    z.textContent = C.sure(sn);
    kutu.querySelector('.sa-d').textContent = Z.duraklatildi ? C.cevir('DURAKLATILDI') : sn <= 0 ? C.cevir('SÜRE DOLDU') : '';
    C.konum(kutu, S, 'ust');
  }
  setInterval(ciz, 500);
  return {
    onGame(pub) { S = pub.settings || {}; Z = pub.overlay && pub.overlay.z; ciz(); },
    onEvent(type, d) {
      if (type !== 'ek') return;
      const e = document.createElement('div'); e.className = 'sa-ek'; e.style.background = S.renk || '#53fc18'; e.setAttribute('data-cevirme', '');
      e.textContent = `+${C.sure(Math.round(d.ms / 1000))} · ${d.kim}`;
      kutu.appendChild(e); setTimeout(() => e.remove(), 3300);
    }
  };
});
