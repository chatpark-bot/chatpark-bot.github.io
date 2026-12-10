// Sabitlenmiş Mesajlar (overlay)
Chatpark.register('sabit-mesaj', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, M = null, anahtar = null;
  C.stil('sabit-mesaj', `
    .sb { border-radius: 18px; padding: 16px 20px; line-height: 1.4; }
    .sb-b { display: flex; align-items: center; gap: 8px; font-size: .62em; font-weight: 850; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 6px; }
    .sb-b svg { width: 1.2em; height: 1.2em; }
    .sb-a { font-weight: 850; margin-right: .3em; }
    .sb.gir { animation: sbGir .5s cubic-bezier(.2,.8,.3,1) both; }
    @keyframes sbGir { from { opacity: 0; transform: translateY(30px); } }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  function ciz() {
    if (!M) { kutu.style.display = 'none'; anahtar = null; return; }
    const yeni = anahtar !== M.zaman; anahtar = M.zaman;
    const renk = S.renk || '#53fc18';
    kutu.style.display = ''; kutu.className = 'sb cw-tema-' + (S.tema || 'koyu') + (yeni ? ' gir' : '');
    kutu.style.width = (Number(S.genislik) || 620) + 'px'; kutu.style.fontSize = (Number(S.yaziBoyu) || 24) + 'px';
    kutu.style.borderLeft = `6px solid ${renk}`;
    kutu.innerHTML = `<div class="sb-b" style="color:${renk}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>${C.esc(S.baslik || '')}</div>
      <div data-cevirme>${C.rozetHtml(M.rozetler)}<span class="sb-a" style="color:${C.adRengi(M.ad, M.renk)}">${C.esc(M.ad)}:</span>${C.mesajHtml(M.metin)}</div>`;
    C.konum(kutu, S, 'alt');
  }
  return { onGame(pub) { S = pub.settings || {}; M = pub.overlay && pub.overlay.sabit; ciz(); } };
});
