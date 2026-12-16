// İzleyici Sayacı (overlay): 5 stil, Kick logosu, sayarak geçen sayı
Chatpark.register('izleyici', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, V = {}, gosterilen = null, anim = 0, logo = null, logoIstendi = false;
  C.stil('izleyici', `
    .iz { display: inline-flex; align-items: center; gap: .32em; color: var(--cw-yazi); font-family: var(--cw-font); font-size: var(--iz-boy); font-weight: var(--iz-kalin); line-height: 1; font-variant-numeric: tabular-nums; text-shadow: var(--cw-kontur); white-space: nowrap; }
    .iz-sayi { letter-spacing: -.01em; }
    .iz-ik { width: 1em; height: 1em; flex-shrink: 0; display: block; }
    .iz-ik.goz { width: .9em; height: .9em; }
    .iz small { font-size: .5em; font-weight: 650; opacity: .8; letter-spacing: 0; }
    .iz-n { width: .26em; height: .26em; min-width: 8px; min-height: 8px; border-radius: 50%; background: var(--cw-vurgu); box-shadow: 0 0 .3em var(--cw-vurgu); animation: izNabiz 1.4s ease-in-out infinite; flex-shrink: 0; }
    @keyframes izNabiz { 50% { opacity: .35; transform: scale(.75); } }
    .iz.s-logo .iz-ik { width: 1.05em; height: 1.05em; filter: drop-shadow(0 2px 4px rgba(0,0,0,.45)); }
    .iz.s-logo, .iz.s-kapsul, .iz.s-neon { padding: .28em .6em; border-radius: var(--cw-kose); background: var(--cw-arka); box-shadow: var(--cw-golge); }
    .iz.s-kapsul { gap: .3em; padding: .3em .75em; }
    .iz.s-kapsul .iz-ik { width: .85em; height: .85em; }
    .iz.s-neon { border: 2px solid var(--cw-vurgu); text-shadow: 0 0 .3em var(--cw-vurgu); }
    .iz.s-neon .iz-ik { filter: drop-shadow(0 0 .2em var(--iz-logo)); }
    .iz.s-canli { gap: 0; border-radius: var(--cw-kose); overflow: hidden; box-shadow: var(--cw-golge); align-items: stretch; }
    .iz.s-canli .iz-rozet { display: flex; align-items: center; gap: .25em; padding: .3em .5em; background: #ff2d48; color: #fff; font-size: .72em; letter-spacing: .06em; text-shadow: none; }
    .iz.s-canli .iz-rozet .iz-n { background: #fff; box-shadow: none; }
    .iz.s-canli .iz-govde { display: flex; align-items: center; gap: .3em; padding: .3em .55em; background: var(--cw-arka); }
    .iz.s-canli .iz-ik { width: .8em; height: .8em; }
    .iz.s-kart { flex-direction: column; align-items: flex-start; gap: .12em; padding: .32em .55em .38em; border-radius: var(--cw-kose); background: var(--cw-arka); box-shadow: var(--cw-golge); }
    .iz.s-kart .iz-bas { font-size: .3em; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; opacity: .72; display: flex; align-items: center; gap: .5em; }
    .iz.s-kart .iz-bas .iz-n { width: .7em; height: .7em; min-width: 0; min-height: 0; }
    .iz.s-kart .iz-satir { display: flex; align-items: center; gap: .25em; }
    .iz.s-kart .iz-ik { width: .85em; height: .85em; }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  const GOZ = '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>';
  const renk = (x, y) => (typeof x === 'string' && /^#[0-9a-f]{3,8}$/i.test(x) ? x : y);
  // Kick logosu çekirdeğin logo servisinden (bir kez indirilir, sonra bilgisayarda saklanır); alınamazsa göz simgesi
  function logoAl() {
    if (logoIstendi) return; logoIstendi = true;
    const yolGecerli = d => /^[0-9MmLlHhVvCcSsQqTtAaZzEe.,\s+-]+$/.test(d);
    fetch('/api/logo?ad=kick').then(r => r.ok ? r.json() : null).then(j => (j && j.ok && j.logo && Array.isArray(j.logo.d) ? j.logo.d : null)).catch(() => null)
      // çekirdek yoksa (ör. sitedeki demo) koleksiyondan doğrudan
      .then(d => d || fetch('https://cdn.jsdelivr.net/npm/simple-icons@16/icons/kick.svg').then(r => (r.ok ? r.text() : '')).then(t => [...t.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map(m => m[1])).catch(() => null))
      .then(d => { d = (d || []).filter(yolGecerli); if (d.length) { logo = d; ciz(); } else setTimeout(() => { logoIstendi = false; }, 60000); });
  }
  function simge() {
    const s = S.simge || 'kick';
    if (s === 'yok') return '';
    if (s === 'kick') { logoAl(); if (logo && logo.length) return `<svg class="iz-ik" viewBox="0 0 24 24" aria-hidden="true">${logo.map(d => `<path fill="var(--iz-logo)" d="${d}"/>`).join('')}</svg>`; }
    return `<svg class="iz-ik goz" viewBox="0 0 24 24" fill="none" stroke="var(--iz-logo)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${GOZ}</svg>`;
  }
  const sayiYaz = n => (n == null ? '—' : C.sayi(n));
  function ciz() {
    const stil = ['logo', 'kapsul', 'canli', 'kart', 'neon'].includes(S.izStil) ? S.izStil : 'logo';
    const canli = V.canli || (window.CHATPARK_SESSIZ && V.izleyici == null);   // önizlemede yayın kapalıyken de canlı gibi göster
    const gizle = S.kapaliGizle !== false && !V.canli && !window.CHATPARK_SESSIZ;
    kutu.style.display = gizle ? 'none' : '';
    C.gorunumUygula(kutu, S, { arkaOpak: 0 });
    kutu.style.setProperty('--iz-boy', Math.max(12, Math.min(200, Number(S.yaziBoyu) || 64)) + 'px');
    kutu.style.setProperty('--iz-kalin', [400, 600, 800, 900].includes(Number(S.yaziKalin)) ? Number(S.yaziKalin) : 800);
    kutu.style.setProperty('--iz-logo', S.simge === 'goz' ? renk(S.renk, '#ff4d5e') : renk(S.logoRenk, '#53fc18'));
    kutu.className = 'iz s-' + stil;
    const nokta = S.canliNokta !== false && canli ? '<span class="iz-n"></span>' : '';
    const sayi = `<span class="iz-sayi">${sayiYaz(gosterilen)}</span>`;
    const etiket = S.etiket ? `<small>${C.esc(S.etiket)}</small>` : '';
    if (stil === 'canli') kutu.innerHTML = `<span class="iz-rozet">${nokta}${C.esc(C.cevir(S.canliYazi || 'CANLI'))}</span><span class="iz-govde">${simge()}${sayi}${etiket}</span>`;
    else if (stil === 'kart') kutu.innerHTML = `<span class="iz-bas">${nokta}${C.esc(C.cevir(S.kartBaslik || 'İzleyici'))}</span><span class="iz-satir">${simge()}${sayi}${etiket}</span>`;
    else kutu.innerHTML = (stil === 'kapsul' ? nokta : '') + simge() + sayi + etiket + (stil !== 'kapsul' ? nokta : '');
    C.konum(kutu, S, 'sag-ust');
  }
  // sayı değişince kısa bir sayma animasyonu
  function sayiGuncelle(hedef) {
    cancelAnimationFrame(anim);
    if (hedef == null || gosterilen == null || S.sayiAnim === false || Math.abs(hedef - gosterilen) < 2) { gosterilen = hedef; return ciz(); }
    const bas = gosterilen, t0 = performance.now(), sure = 900;
    const adim = t => { const k = Math.min(1, (t - t0) / sure), e = 1 - Math.pow(1 - k, 3); gosterilen = Math.round(bas + (hedef - bas) * e); const el = kutu.querySelector('.iz-sayi'); if (el) el.textContent = sayiYaz(gosterilen); if (k < 1) anim = requestAnimationFrame(adim); };
    ciz(); anim = requestAnimationFrame(adim);
  }
  return {
    onGame(pub) {
      S = pub.settings || {}; V = pub.overlay || {};
      // önizlemede yayın kapalıysa örnek sayı göster
      const n = V.izleyici == null && window.CHATPARK_SESSIZ ? 50 : V.izleyici;
      if (n !== gosterilen) sayiGuncelle(n); else ciz();
    }
  };
});
