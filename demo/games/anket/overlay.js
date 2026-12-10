// Anketler (overlay): soru, seçenek çubukları, geri sayım.
Chatpark.register('anket', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, A = null, sayac = null;
  C.stil('anket', `
    .an { width: 520px; border-radius: 18px; padding: 18px 20px; }
    .an-s { font-size: 24px; font-weight: 850; margin-bottom: 4px; }
    .an-i { font-size: 15px; opacity: .7; font-weight: 600; margin-bottom: 14px; }
    .an-c { position: relative; border-radius: 12px; overflow: hidden; background: rgba(127,127,127,.18); margin-top: 8px; padding: 10px 14px; display: flex; justify-content: space-between; gap: 12px; font-size: 19px; font-weight: 700; }
    .an-c i { position: absolute; inset: 0 auto 0 0; opacity: .38; transition: width .6s cubic-bezier(.2,.8,.3,1); }
    .an-c span { position: relative; }
    .an-c .no { display: inline-flex; width: 26px; height: 26px; border-radius: 7px; align-items: center; justify-content: center; font-size: 15px; font-weight: 900; margin-right: 10px; color: #0b0e0f; }
    .an-c.kazan { outline: 3px solid; }
    .an-z { height: 5px; border-radius: 3px; margin-top: 14px; background: rgba(127,127,127,.25); overflow: hidden; }
    .an-z b { display: block; height: 100%; }
    .an.gir { animation: anGir .45s cubic-bezier(.2,.8,.3,1) both; }
    @keyframes anGir { from { opacity: 0; transform: translateY(20px) scale(.96); } }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  function ciz(gir) {
    if (!A) { kutu.style.display = 'none'; kutu.innerHTML = ''; return; }
    const renk = S.renk || '#53fc18', top = A.toplam || 0;
    kutu.style.display = '';
    kutu.className = 'an cw-tema-' + (S.tema || 'koyu') + (gir ? ' gir' : '');
    const kalan = A.bitis ? Math.max(0, Math.ceil((A.bitis - Date.now()) / 1000)) : null;
    const durum = A.bitti ? C.cevir('Anket bitti') + ` · ${top} ` + C.cevir('oy') : (S.oyBicimi === 'komut' ? C.cevir('Oy vermek için !oy ve numarayı yaz') : C.cevir('Oy vermek için numarayı yaz')) + (kalan != null ? ` · ${C.sure(kalan)}` : '');
    kutu.innerHTML = `<div class="an-s" data-cevirme>${C.esc(A.soru)}</div><div class="an-i">${C.esc(durum)}</div>` +
      A.secenekler.map((x, i) => { const y = top ? A.oylar[i] / top * 100 : 0, k = A.bitti && A.kazanan.includes(i);
        return `<div class="an-c${k ? ' kazan' : ''}" style="${k ? 'outline-color:' + renk : ''}"><i style="width:${y}%;background:${renk}"></i><span><span class="no" style="background:${renk}">${i + 1}</span><span data-cevirme>${C.esc(x)}</span></span><span>%${Math.round(y)}</span></div>`; }).join('') +
      (!A.bitti && A.bitis ? `<div class="an-z"><b style="background:${renk};width:${Math.max(0, (A.bitis - Date.now()) / ((Number(S.sure) || 60) * 1000) * 100)}%"></b></div>` : '');
    C.konum(kutu, S, 'sag');
  }
  return {
    onGame(pub) {
      S = pub.settings || {}; const yeni = pub.overlay && pub.overlay.anket; const gir = yeni && (!A || A.soru !== yeni.soru || (A.bitti && !yeni.bitti));
      A = yeni; ciz(gir);
      clearInterval(sayac); if (A && !A.bitti && A.bitis) sayac = setInterval(() => ciz(false), 1000);
    }
  };
});
