// Çekilişler (overlay): katılım kartı ve kazanan çekme animasyonu.
Chatpark.register('cekilis', function (api) {
  const C = window.ChatparkWidget, O = window.ChatparkOrtak;
  const parca = O.parcaciklar(), ses = O.sesMotoru(() => ({ ses: true, sesSeviyesi: .5 }), 'cekilis');
  let S = {}, D = null, cekim = null, sayac = null;
  C.stil('cekilis', `
    .ce { width: 560px; border-radius: 20px; padding: 22px 24px; text-align: center; }
    .ce-u { font-size: 15px; font-weight: 800; letter-spacing: 2px; opacity: .75; }
    .ce-o { font-size: 32px; font-weight: 900; margin: 4px 0 12px; }
    .ce-k { font-size: 20px; font-weight: 700; }
    .ce-k code { font: inherit; padding: 2px 10px; border-radius: 8px; color: #0b0e0f; }
    .ce-n { font-size: 46px; font-weight: 950; margin-top: 10px; font-variant-numeric: tabular-nums; }
    .ce-s { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 10px; min-height: 30px; }
    .ce-s span { font-size: 15px; font-weight: 700; padding: 3px 10px; border-radius: 99px; background: rgba(127,127,127,.2); animation: ceGir .3s ease both; }
    .ce-cek { font-size: 52px; font-weight: 950; margin: 18px 0 8px; min-height: 64px; }
    .ce-cek.tamam { animation: ceKaz .6s cubic-bezier(.3,1.6,.5,1); }
    @keyframes ceGir { from { opacity: 0; transform: scale(.7); } }
    @keyframes ceKaz { 0% { transform: scale(.6); } 100% { transform: scale(1); } }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  function ciz() {
    if (!D && !cekim) { kutu.style.display = 'none'; return; }
    kutu.style.display = ''; const renk = S.renk || '#ffcc3d';
    kutu.className = 'ce cw-tema-' + (S.tema || 'koyu');
    const d = D || {};
    if (cekim || d.kazanan) {
      const ad = cekim ? cekim.goster : d.kazanan;
      kutu.innerHTML = `<div class="ce-u">${C.esc(C.cevir('ÇEKİLİŞ'))} · <span data-cevirme>${C.esc(d.odul || '')}</span></div><div class="ce-cek${cekim && cekim.bitti ? ' tamam' : ''}" style="color:${renk}" data-cevirme>${C.esc(ad || '')}</div><div class="ce-k">${C.esc(C.cevir(cekim && !cekim.bitti ? 'Kazanan seçiliyor…' : 'Kazanan!'))}</div>`;
    } else {
      const kalan = d.bitis ? Math.max(0, Math.ceil((d.bitis - Date.now()) / 1000)) : null;
      kutu.innerHTML = `<div class="ce-u">${C.esc(C.cevir('ÇEKİLİŞ'))}</div><div class="ce-o" data-cevirme>${C.esc(d.odul || '')}</div>
        <div class="ce-k">${d.acik ? `${C.esc(C.cevir('Katılmak için yaz:'))} <code style="background:${renk}" data-cevirme>${C.esc(d.kelime || '')}</code>${kalan != null ? ' · ' + C.sure(kalan) : ''}` : C.esc(C.cevir('Katılım kapandı'))}</div>
        <div class="ce-n" style="color:${renk}">${C.sayi(d.sayi || 0)} <span style="font-size:22px;font-weight:700">${C.esc(C.cevir('katılımcı'))}</span></div>
        <div class="ce-s" data-cevirme>${(d.son || []).map(a => `<span>${C.esc(a)}</span>`).join('')}</div>`;
    }
    C.konum(kutu, S, 'orta');
  }
  function cek(veri) {
    const adaylar = veri.adaylar.length ? veri.adaylar : [veri.kazanan];
    cekim = { goster: adaylar[0], bitti: false };
    let t = 0, adim = 0;
    const don = () => {
      if (!cekim) return;
      adim++; t += 60 + adim * adim * 0.9;
      if (t < 3800) { cekim.goster = adaylar[Math.floor(Math.random() * adaylar.length)]; ses('tik'); ciz(); setTimeout(don, 60 + adim * adim * 0.9); }
      else { cekim.goster = veri.kazanan; cekim.bitti = true; ciz(); ses('kazanan'); const p = C.sahneNokta(kutu); parca.konfeti(p.x, p.y - 60, 120, 1.3); setTimeout(() => { cekim = null; ciz(); }, 9000); }
    };
    don();
  }
  return {
    onGame(pub) { S = pub.settings || {}; D = pub.overlay && pub.overlay.cekilis; clearInterval(sayac); if (D && D.acik && D.bitis) sayac = setInterval(ciz, 1000); ciz(); },
    onEvent(type, data) { if (type === 'cek') cek(data); },
    update: dt => parca.guncelle(dt),
    draw: ctx => parca.ciz(ctx)
  };
});
