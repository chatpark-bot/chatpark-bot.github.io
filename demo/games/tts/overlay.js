// TTS (overlay): sunucunun ürettiği sesi çalar, istenirse mesajı ekranda gösterir; bitince haber verir.
Chatpark.register('tts', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, ses = null;
  C.stil('tts', `
    .tt { display: flex; align-items: center; gap: 16px; max-width: 900px; padding: 16px 22px; border-radius: 20px; font-size: 24px; line-height: 1.35; opacity: 0; transform: translateY(20px); transition: opacity .35s, transform .35s; }
    .tt.acik { opacity: 1; transform: none; }
    .tt-d { display: flex; gap: 4px; align-items: center; height: 34px; flex-shrink: 0; }
    .tt-d i { width: 5px; border-radius: 3px; animation: ttDalga .9s ease-in-out infinite; }
    .tt-d i:nth-child(2) { animation-delay: .15s; } .tt-d i:nth-child(3) { animation-delay: .3s; } .tt-d i:nth-child(4) { animation-delay: .45s; }
    .tt b { font-weight: 850; margin-right: .3em; }
    @keyframes ttDalga { 0%, 100% { height: 8px; } 50% { height: 32px; } }
  `);
  const kutu = document.createElement('div'); kutu.className = 'tt'; api.kok.appendChild(kutu);
  function bitir() { kutu.classList.remove('acik'); if (ses) { ses.onended = ses.onerror = null; ses.pause(); ses = null; } }
  function oku(d) {
    bitir();
    const renk = S.renk || '#53fc18';
    kutu.className = 'tt cw-tema-' + (S.tema || 'koyu');
    kutu.innerHTML = `<span class="tt-d">${'<i style="background:' + renk + '"></i>'.repeat(4)}</span><span data-cevirme><b style="color:${renk}">${C.esc(d.isim)}:</b>${C.esc(d.mesaj)}</span>`;
    C.konum(kutu, S, 'alt');
    if (S.ekrandaGoster !== false) requestAnimationFrame(() => kutu.classList.add('acik'));
    // panel önizlemesi sessizdir: sesi yalnız OBS'teki sayfa çalar ve bitişi bildirir
    if (window.CHATPARK_SESSIZ) { setTimeout(() => kutu.classList.remove('acik'), 4000); return; }
    ses = new Audio(d.url); ses.volume = Math.max(0, Math.min(1, d.ses ?? .9));
    const son = () => { bitir(); api.send('bitti', {}); };
    ses.onended = son; ses.onerror = son;
    ses.play().catch(son);
  }
  return { onGame(pub) { S = pub.settings || {}; }, onEvent(type, data) { if (type === 'oku') oku(data); if (type === 'durdur') bitir(); } };
});
