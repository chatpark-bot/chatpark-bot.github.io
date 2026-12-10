// Aktivite Akışı (overlay): son olaylar listesi. 6 tema; olay renkleri, metinler ve animasyonlar ayarlardan.
Chatpark.register('aktivite', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, liste = [];
  const IKON = {
    takip: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
    abone: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    hediye: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
    raid: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    kicks: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
    bagis: '<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 16 6 6"/><circle cx="16" cy="9" r="2.9"/><circle cx="6" cy="5" r="3"/>'
  };
  const VR = { takip: '#3ddc84', abone: '#b36bff', hediye: '#ffcc3d', raid: '#ff8a3d', kicks: '#53fc18', bagis: '#4cc2ff' };
  const VM = { takip: '{isim} takip etti', abone: '{isim} abone oldu', hediye: '{isim} {adet} abonelik hediye etti', raid: '{isim} {izleyici} kişiyle raid attı', kicks: '{isim} {miktar} KICKs gönderdi', bagis: '{isim} {miktar} bağış yaptı' };
  const TEMALAR = ['kart', 'serit', 'temiz', 'liste', 'neon', 'kompakt'];
  C.stil('aktivite', `
    .ak { display: flex; flex-direction: column; gap: var(--ak-aralik); color: var(--cw-yazi); font-family: var(--cw-font); }
    .ak-l { display: flex; flex-direction: column; gap: var(--ak-aralik); }
    .ak.alt .ak-l { flex-direction: column-reverse; }
    .ak-b { font-size: .62em; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; opacity: .7; }
    .ak-s { display: flex; align-items: center; gap: .6em; text-shadow: var(--cw-kontur); }
    .ak-ik { width: 2em; height: 2em; border-radius: .55em; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: color-mix(in srgb, var(--r) 18%, transparent); color: var(--r); }
    .ak-ik svg { width: 1.05em; height: 1.05em; }
    .ak-y { flex: 1; min-width: 0; }
    .ak-y b { display: block; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ak-y small { display: block; font-size: .74em; opacity: .8; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ak-z { font-size: .68em; opacity: .6; font-weight: 600; flex-shrink: 0; }
    .ak.t-kart .ak-s, .ak.t-serit .ak-s, .ak.t-neon .ak-s, .ak.t-kompakt .ak-s { background: var(--cw-arka); border-radius: var(--cw-kose); padding: .5em .75em; box-shadow: var(--cw-golge); }
    .ak.t-serit .ak-s { border-left: 5px solid var(--r); }
    .ak.t-neon .ak-s { border: 2px solid var(--r); box-shadow: 0 0 14px var(--r), inset 0 0 10px rgba(0,0,0,.5); }
    .ak.t-neon .ak-y b { text-shadow: 0 0 8px var(--r); }
    .ak.t-liste { background: var(--cw-arka); border-radius: var(--cw-kose); padding: 14px 16px; box-shadow: var(--cw-golge); }
    .ak.t-kompakt .ak-s { padding: .3em .65em; gap: .45em; }
    .ak.t-kompakt .ak-ik { width: 1.4em; height: 1.4em; border-radius: .4em; }
    .ak.t-kompakt .ak-y { display: flex; gap: .35em; align-items: baseline; }
    .ak.t-kompakt .ak-y b { display: inline; flex-shrink: 0; max-width: 55%; }
    .ak.t-kompakt .ak-y small { display: inline; font-size: .86em; }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  const once = z => { const s = Math.floor((Date.now() - z) / 1000); return s < 60 ? C.cevir('şimdi') : s < 3600 ? Math.floor(s / 60) + C.cevir(' dk') : Math.floor(s / 3600) + C.cevir(' sa'); };
  const renk = t => S[t + 'Renk'] || VR[t] || '#53fc18';
  // ayardaki metin şablonu: "{isim}" kısmı büyük satıra, gerisi altına
  function satir(o) {
    const tpl = String(S[o.tip + 'Metin'] || C.cevir(VM[o.tip]) || '{isim}');
    const v = { adet: o.adet || 1, izleyici: o.izleyici || '?', miktar: (o.para || '') + C.sayi(o.miktar || 0) };
    const geri = C.sablon(tpl.replace(/\{isim\}\s*/, ''), v).trim();
    return { ad: o.ad, alt: geri ? geri.charAt(0).toLocaleUpperCase('tr') + geri.slice(1) : '' };
  }
  const ORNEK = [{ tip: 'takip', ad: 'yeni_izleyici' }, { tip: 'abone', ad: 'deniz' }, { tip: 'hediye', ad: 'comert_can', adet: 5 }, { tip: 'bagis', ad: 'bagisci', miktar: 50, para: '₺' }];
  function ciz() {
    const tema = TEMALAR.includes(S.akTema) ? S.akTema : 'kart';
    C.gorunumUygula(kutu, S);
    kutu.className = `ak t-${tema}${S.siralama === 'alt' ? ' alt' : ''}`;
    kutu.style.width = (Number(S.genislik) || 420) + 'px';
    kutu.style.fontSize = (Number(S.yaziBoyu) || 19) + 'px';
    kutu.style.setProperty('--ak-aralik', (Number(S.aralik ?? 8)) + 'px');
    const sure = Number(S.sure) || 0, n = Date.now();
    let l = liste.filter(o => S[o.tip] !== false && (!sure || n - o.zaman < sure * 1000)).slice(0, Number(S.enCok) || 6);
    if (!l.length && window.CHATPARK_SESSIZ && !liste.length) l = ORNEK.map((o, i) => ({ ...o, id: 'ornek' + i, zaman: n - i * 90000 }));
    const varolan = new Set([...kutu.querySelectorAll('.ak-s')].map(e => e.dataset.id));
    const gir = S.animasyon && S.animasyon !== 'yok' ? 'cw-gir-' + S.animasyon : '';
    kutu.innerHTML = (tema === 'liste' && S.baslikGoster !== false && S.baslikMetni ? `<div class="ak-b" data-cevirme>${C.esc(S.baslikMetni)}</div>` : '') + `<div class="ak-l">${l.map(o => {
      const y = satir(o);
      return `<div class="ak-s ${varolan.has(o.id) || !gir ? '' : gir}" data-id="${o.id}" style="--r:${renk(o.tip)}">
        ${S.ikonGoster !== false ? `<span class="ak-ik"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${IKON[o.tip] || IKON.takip}</svg></span>` : ''}
        <span class="ak-y"><b data-cevirme>${C.esc(y.ad)}</b>${y.alt ? `<small data-cevirme>${C.esc(y.alt)}</small>` : ''}</span>
        ${S.saatGoster !== false ? `<span class="ak-z">${once(o.zaman)}</span>` : ''}</div>`;
    }).join('')}</div>`;
    C.konum(kutu, S, 'sag-ust');
  }
  // süresi dolan satırları çıkış animasyonuyla kaldır, "ne kadar önce" yazısını tazele
  setInterval(() => {
    const sure = Number(S.sure) || 0;
    if (sure) { const n = Date.now(); const bitti = liste.filter(o => n - o.zaman >= sure * 1000).map(o => o.id); kutu.querySelectorAll('.ak-s').forEach(el => { if (bitti.includes(el.dataset.id)) C.cikar(el, S.cikis || 'belir'); }); }
  }, 1000);
  setInterval(() => { if (!kutu.querySelector('[data-cikiyor]')) ciz(); }, 15000);
  return {
    onGame(pub) { S = pub.settings || {}; if (pub.overlay && pub.overlay.liste) liste = pub.overlay.liste; ciz(); },
    onEvent(type, data) {
      if (type === 'olay') { liste.unshift(data); liste = liste.slice(0, 15); ciz(); }
      if (type === 'temizle') { liste = []; ciz(); }
    }
  };
});
