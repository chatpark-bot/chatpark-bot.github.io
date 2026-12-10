// Shoutout (overlay): kanal kartı (profil resmi, ad, kategori, kick.com adresi).
Chatpark.register('shoutout', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, zaman = null;
  C.stil('shoutout', `
    .so { display: flex; align-items: center; gap: 20px; padding: 18px 26px 18px 18px; border-radius: 22px; min-width: 520px; max-width: 760px; }
    .so-r { width: 104px; height: 104px; border-radius: 50%; flex-shrink: 0; background: #24272c center / cover; display: flex; align-items: center; justify-content: center; font-size: 46px; font-weight: 900; color: #0b0e0f; border: 4px solid; }
    .so-u { font-size: 15px; font-weight: 850; letter-spacing: 2px; opacity: .75; }
    .so-a { font-size: 36px; font-weight: 950; line-height: 1.1; margin: 2px 0 4px; }
    .so-k { font-size: 18px; font-weight: 650; opacity: .85; }
    .so-l { display: inline-block; margin-top: 8px; font-size: 17px; font-weight: 850; padding: 4px 12px; border-radius: 8px; color: #0b0e0f; }
    .so.gir { animation: soGir .6s cubic-bezier(.2,.9,.3,1.2) both; }
    .so.cik { transition: opacity .5s, transform .5s; opacity: 0; transform: translateY(20px); }
    @keyframes soGir { from { opacity: 0; transform: translateX(-80px) scale(.9); } }
  `);
  const kutu = document.createElement('div'); kutu.style.display = 'none'; api.kok.appendChild(kutu);
  function goster(k) {
    const renk = S.renk || '#53fc18';
    kutu.style.display = ''; kutu.className = 'so cw-tema-' + (S.tema || 'koyu') + ' gir';
    kutu.innerHTML = `<div class="so-r" style="border-color:${renk};${k.resim ? `background-image:url('${C.esc(k.resim)}')` : `background-color:${renk}`}">${k.resim ? '' : C.esc((k.ad || '?')[0].toUpperCase())}</div>
      <div><div class="so-u" style="color:${renk}">${C.esc(C.cevir('GÖZ ATIN'))}</div><div class="so-a" data-cevirme>${C.esc(k.ad)}</div>
      ${k.kategori ? `<div class="so-k"><span>${C.esc(C.cevir('Son yayın:'))}</span> <span data-cevirme>${C.esc(k.kategori)}</span></div>` : ''}
      <span class="so-l" style="background:${renk}" data-cevirme>kick.com/${C.esc(k.slug)}</span></div>`;
    C.konum(kutu, S, 'sol-alt');
    clearTimeout(zaman); zaman = setTimeout(() => { kutu.classList.add('cik'); setTimeout(() => { kutu.style.display = 'none'; }, 500); }, (Number(S.sure) || 12) * 1000);
  }
  return { onGame(pub) { S = pub.settings || {}; if (kutu.style.display !== 'none') C.konum(kutu, S, 'sol-alt'); }, onEvent(type, data) { if (type === 'goster') goster(data); } };
});
