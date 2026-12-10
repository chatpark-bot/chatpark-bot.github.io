// Bilgi bandı (overlay): 8 stil; renkler, yazı tipleri ve zemin temadan ya da widget ayarından gelir.
Chatpark.register('bilgi-bandi', function (api) {
  const C = window.ChatparkWidget;
  const SOSYAL = { kick: 'KICK', discord: 'DISCORD', youtube: 'YOUTUBE', instagram: 'INSTAGRAM', tiktok: 'TIKTOK', x: 'X' };
  C.stil('bilgi-bandi', `
    .bb { --h: 58px; position: relative; display: flex; align-items: stretch; height: var(--h); box-sizing: border-box; color: var(--y); font: 600 calc(var(--h) * .34)/1 var(--f2), Inter, sans-serif; overflow: hidden; }
    .bb > * { display: flex; align-items: center; }
    .bb-kanal { gap: calc(var(--h) * .2); padding: 0 calc(var(--h) * .42); font: 800 calc(var(--h) * .4)/1 var(--f1), Inter, sans-serif; letter-spacing: .02em; white-space: nowrap; }
    .bb-kanal img { height: calc(var(--h) * .66); width: auto; max-width: calc(var(--h) * 2.4); object-fit: contain; }
    .bb-orta { flex: 1; min-width: 0; position: relative; overflow: hidden; padding: 0 calc(var(--h) * .35); }
    .bb-kay { white-space: nowrap; display: inline-block; padding-left: 100%; animation: bbKay var(--sure, 20s) linear infinite; }
    @keyframes bbKay { to { transform: translateX(-100%); } }
    .bb-sos { display: flex; align-items: center; gap: calc(var(--h) * .22); white-space: nowrap; animation: bbGel .5s cubic-bezier(.2,.9,.3,1.2) both; }
    @keyframes bbGel { from { opacity: 0; transform: translateY(60%); } }
    .bb-sos b { font-size: .62em; letter-spacing: .14em; padding: .35em .6em; border-radius: 6px; background: var(--a); color: var(--z1); }
    .bb-blok { gap: calc(var(--h) * .18); padding: 0 calc(var(--h) * .36); white-space: nowrap; }
    .bb-blok small { font-size: .56em; letter-spacing: .14em; text-transform: uppercase; opacity: .72; font-weight: 800; }
    .bb-blok span { font-weight: 800; color: var(--a); max-width: 260px; overflow: hidden; text-overflow: ellipsis; }
    .bb-saat { font: 800 calc(var(--h) * .38)/1 var(--f1), Inter, sans-serif; padding: 0 calc(var(--h) * .42); font-variant-numeric: tabular-nums; }

    /* 1) buzlu cam */
    .bb.st-cam { background: var(--z); backdrop-filter: blur(14px); border-radius: calc(var(--h) * .3); border: 1px solid rgba(255,255,255,.12); box-shadow: 0 10px 34px rgba(0,0,0,.35); }
    .bb.st-cam .bb-kanal { background: linear-gradient(90deg, color-mix(in srgb, var(--a) 28%, transparent), transparent); }
    .bb.st-cam .bb-blok + .bb-blok, .bb.st-cam .bb-saat { border-left: 1px solid rgba(255,255,255,.12); }
    /* 2) renkli şerit */
    .bb.st-serit { background: var(--z); }
    .bb.st-serit .bb-kanal { background: var(--a); color: var(--z1); clip-path: polygon(0 0, 100% 0, calc(100% - var(--h) * .4) 100%, 0 100%); padding-right: calc(var(--h) * .8); }
    .bb.st-serit .bb-saat { background: var(--b); color: var(--z1); clip-path: polygon(calc(var(--h) * .4) 0, 100% 0, 100% 100%, 0 100%); padding-left: calc(var(--h) * .7); }
    .bb.st-serit::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: linear-gradient(90deg, var(--a), var(--b)); }
    /* 3) neon */
    .bb.st-neon { background: var(--z); border: 2px solid var(--a); border-radius: calc(var(--h) * .22); box-shadow: 0 0 18px var(--a), inset 0 0 14px color-mix(in srgb, var(--a) 35%, transparent); }
    .bb.st-neon .bb-kanal, .bb.st-neon .bb-blok span, .bb.st-neon .bb-saat { color: var(--a); text-shadow: 0 0 10px var(--a), 0 0 22px var(--a); }
    .bb.st-neon .bb-blok + .bb-blok, .bb.st-neon .bb-saat { border-left: 1px solid color-mix(in srgb, var(--a) 50%, transparent); }
    .bb.st-neon .bb-sos b { box-shadow: 0 0 12px var(--a); }
    /* 4) piksel */
    .bb.st-piksel { background: var(--z); font-family: 'Press Start 2P', 'Pixelify Sans', monospace; font-size: calc(var(--h) * .24); image-rendering: pixelated;
      box-shadow: 0 -4px 0 0 var(--a), 0 4px 0 0 var(--a), -4px 0 0 0 var(--a), 4px 0 0 0 var(--a), 0 8px 0 0 rgba(0,0,0,.45); margin: 4px; height: calc(var(--h) - 8px); }
    .bb.st-piksel .bb-kanal, .bb.st-piksel .bb-saat { font-family: inherit; font-size: calc(var(--h) * .28); background: var(--a); color: var(--z1); }
    .bb.st-piksel .bb-sos b { border-radius: 0; }
    .bb.st-piksel .bb-blok span { color: var(--b); }
    /* 5) skor tabelası */
    .bb.st-skor { background: linear-gradient(180deg, color-mix(in srgb, var(--z) 100%, #fff 6%), var(--z)); font-style: italic; text-transform: uppercase; border-top: 4px solid var(--a); }
    .bb.st-skor .bb-kanal { background: var(--a); color: var(--z1); font-style: italic; transform: skewX(-12deg); margin-left: calc(var(--h) * -.2); padding-left: calc(var(--h) * .7); }
    .bb.st-skor .bb-kanal > * { transform: skewX(12deg); }
    .bb.st-skor .bb-blok { border-left: 3px solid color-mix(in srgb, var(--y) 16%, transparent); }
    .bb.st-skor .bb-saat { background: var(--b); color: var(--z1); font-style: normal; }
    /* 6) yarış */
    .bb.st-hiz { background: var(--z); transform: skewX(-14deg); margin: 0 calc(var(--h) * .4); }
    .bb.st-hiz > * { transform: skewX(14deg); }
    .bb.st-hiz .bb-kanal { background: var(--a); color: var(--z1); transform: none; }
    .bb.st-hiz .bb-kanal > * { transform: skewX(14deg); }
    .bb.st-hiz::before { content: ''; position: absolute; right: 0; top: 0; bottom: 0; width: calc(var(--h) * 1.2); background: conic-gradient(#fff 25%, #111 0 50%, #fff 0 75%, #111 0) 0 0 / calc(var(--h) * .3) calc(var(--h) * .3); opacity: .9; }
    .bb.st-hiz .bb-saat { margin-right: calc(var(--h) * 1.2); }
    .bb.st-hiz::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: var(--b); }
    /* 7) anime */
    .bb.st-anime { background: var(--z); border-radius: 999px; border: 3px solid #fff; box-shadow: 0 6px 0 var(--a), 0 14px 30px rgba(0,0,0,.25); font-family: var(--f2), 'M PLUS Rounded 1c', sans-serif; }
    .bb.st-anime .bb-kanal { background: linear-gradient(90deg, var(--a), var(--b)); color: #fff; border-radius: 999px; margin: 5px; text-shadow: 0 2px 0 rgba(0,0,0,.18); }
    .bb.st-anime .bb-kanal::after { content: '✦'; font-size: .7em; }
    .bb.st-anime .bb-blok span { color: var(--a); }
    .bb.st-anime .bb-saat { background: #fff; color: var(--a); border-radius: 999px; margin: 5px; }
    .bb.st-anime .bb-sos b { border-radius: 999px; }
    /* 8) açık / sade */
    .bb.st-kagit { background: var(--z); color: var(--y); border-radius: calc(var(--h) * .18); box-shadow: 0 8px 24px rgba(0,0,0,.18); }
    .bb.st-kagit .bb-kanal { border-right: 2px solid color-mix(in srgb, var(--y) 12%, transparent); }
    .bb.st-kagit .bb-blok span { color: var(--a); }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  let S = {}, O = {}, sosI = 0, sosZaman = null, saatZaman = null, sonImza = '';
  const ORNEK = { takip: 'yeni_izleyici', abone: 'deniz' };
  const sosyaller = () => Object.keys(SOSYAL).filter(k => String(S[k] || '').trim()).map(k => [SOSYAL[k], String(S[k]).trim()]);
  const saat = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())}${S.saniye ? ':' + p(d.getSeconds()) : ''}`; };
  function ortaHtml() {
    if (S.kayanYazi) { const uz = String(S.kayanYazi).length * (Number(S.yukseklik) || 58) * .2 + 1920; return `<span class="bb-kay" style="--sure:${Math.max(6, uz / (Number(S.kayanHiz) || 60))}s" data-cevirme>${C.esc(S.kayanYazi)}</span>`; }
    const l = S.sosyalGoster !== false ? sosyaller() : [];
    if (!l.length) return '';
    const [ad, h] = l[sosI % l.length];
    return `<span class="bb-sos"><b>${ad}</b><span data-cevirme>${C.esc(h)}</span></span>`;
  }
  function ciz() {
    const h = Number(S.yukseklik) || 58, z = C.renkRgba ? C.renkRgba(S.zemin || '#0b0d14', (Number(S.opak ?? 88)) / 100) : S.zemin;
    C.fontYukle(S.yaziTipi || 'Inter'); C.fontYukle(S.baslikTipi || 'Space Grotesk');
    if (S.stil === 'piksel') C.fontYukle('Press Start 2P');
    kutu.className = `bb st-${S.stil || 'cam'}`;
    Object.assign(kutu.style, { width: (Number(S.genislik) || 1920) - 2 * (Number(S.kenar) || 0) + 'px' });
    for (const [k, v] of [['--h', h + 'px'], ['--a', S.renk || '#53fc18'], ['--b', S.renk2 || '#ffcc3d'], ['--z', z], ['--z1', S.zemin || '#0b0d14'], ['--y', S.yazi || '#f3f5fa'], ['--f1', `'${S.baslikTipi || 'Space Grotesk'}'`], ['--f2', `'${S.yaziTipi || 'Inter'}'`]]) kutu.style.setProperty(k, v);
    const son = { takip: (O.son && O.son.takip) || (window.CHATPARK_SESSIZ ? ORNEK.takip : ''), abone: (O.son && O.son.abone) || (window.CHATPARK_SESSIZ ? ORNEK.abone : '') };
    const ad = S.kanalAdi || O.kanal || 'kanaladi';
    kutu.innerHTML = [
      S.kanalGoster !== false ? `<div class="bb-kanal">${S.logo ? `<img src="${C.esc(S.logo)}" alt="">` : ''}<span data-cevirme>${C.esc(ad)}</span></div>` : '',
      `<div class="bb-orta">${ortaHtml()}</div>`,
      S.sonTakip !== false ? `<div class="bb-blok"><small>${C.cevir('Son takipçi')}</small><span data-cevirme>${C.esc(son.takip || '—')}</span></div>` : '',
      S.sonAbone !== false ? `<div class="bb-blok"><small>${C.cevir('Son abone')}</small><span data-cevirme>${C.esc(son.abone || '—')}</span></div>` : '',
      S.saat !== false ? `<div class="bb-saat">${saat()}</div>` : ''
    ].join('');
    C.konum(kutu, { ...S, konum: S.yer === 'ust' ? 'ust' : 'alt', kenar: Number(S.kenar) || 0 }, S.yer === 'ust' ? 'ust' : 'alt');
  }
  function zamanla() {
    clearInterval(sosZaman); clearInterval(saatZaman);
    if (!S.kayanYazi && S.sosyalGoster !== false && sosyaller().length > 1) sosZaman = setInterval(() => { sosI++; const o = kutu.querySelector('.bb-orta'); if (o) o.innerHTML = ortaHtml(); }, Math.max(3, Number(S.sosyalSure) || 6) * 1000);
    if (S.saat !== false) saatZaman = setInterval(() => { const s = kutu.querySelector('.bb-saat'); if (s) s.textContent = saat(); }, S.saniye ? 1000 : 10000);
  }
  return {
    onGame(pub) {
      S = pub.settings || {}; O = pub.overlay || {};
      const imza = JSON.stringify([S, O]); if (imza === sonImza) return; sonImza = imza;
      ciz(); zamanla();
    }
  };
});
