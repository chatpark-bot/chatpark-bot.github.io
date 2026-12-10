// İzleyici Sayacı (overlay)
Chatpark.register('izleyici', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, V = {};
  C.stil('izleyici', `
    .iz { display: inline-flex; align-items: center; gap: 12px; padding: 10px 20px; border-radius: 999px; font-size: 26px; font-weight: 850; font-variant-numeric: tabular-nums; }
    .iz svg { width: 28px; height: 28px; }
    .iz-n { width: 14px; height: 14px; border-radius: 50%; animation: izNabiz 1.4s ease-in-out infinite; }
    .iz small { font-size: 20px; font-weight: 650; opacity: .8; }
    @keyframes izNabiz { 50% { opacity: .35; transform: scale(.8); } }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  function ciz() {
    const renk = S.renk || '#ff4d5e';
    const gizle = S.kapaliGizle !== false && !V.canli && !window.CHATPARK_SESSIZ;
    kutu.style.display = gizle ? 'none' : '';
    kutu.className = 'iz cw-tema-' + (S.tema || 'koyu');
    kutu.innerHTML = (S.canliNokta !== false && V.canli ? `<span class="iz-n" style="background:${renk}"></span>` : '')
      + `<svg viewBox="0 0 24 24" fill="none" stroke="${renk}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>`
      + `<span>${V.izleyici == null ? '—' : C.sayi(V.izleyici)}</span>${S.etiket ? `<small>${C.esc(S.etiket)}</small>` : ''}`;
    C.konum(kutu, S, 'sag-ust');
  }
  return { onGame(pub) { S = pub.settings || {}; V = pub.overlay || {}; ciz(); } };
});
