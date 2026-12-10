// Kamera çerçevesi (overlay): içi boş çerçeve; kamera OBS'te bu sayfanın altında durur. 9 stil (temalarla gelir).
Chatpark.register('kamera-cercevesi', function (api) {
  const C = window.ChatparkWidget;
  const STILLER = ['duz', 'gecis', 'koseler', 'neon', 'cam', 'piksel', 'anime', 'skor', 'hiz'];
  C.stil('kamera-cercevesi', `
    .kc { position: relative; box-sizing: border-box; }
    .kc-c { position: absolute; inset: 0; box-sizing: border-box; border-radius: var(--r); }
    .kc.duz .kc-c { border: var(--k) solid var(--a); }
    .kc.gecis .kc-c, .kc.anime .kc-c { padding: var(--k); background: linear-gradient(135deg, var(--a), var(--b)); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; }
    .kc.parla .kc-c { filter: drop-shadow(0 0 calc(var(--k) * 2.5) var(--a)); }
    .kc.koseler .kc-c { border: 0; }
    .kc.hiz .kc-c { border: max(2px, calc(var(--k) * .4)) solid color-mix(in srgb, var(--a) 55%, transparent); border-radius: 0; }
    .kc i.ks { position: absolute; width: 22%; height: 22%; max-width: 90px; max-height: 90px; border: var(--k) solid var(--a); }
    .kc i.ks:nth-child(1) { left: 0; top: 0; border-right: 0; border-bottom: 0; border-top-left-radius: var(--r); }
    .kc i.ks:nth-child(2) { right: 0; top: 0; border-left: 0; border-bottom: 0; border-top-right-radius: var(--r); }
    .kc i.ks:nth-child(3) { left: 0; bottom: 0; border-right: 0; border-top: 0; border-bottom-left-radius: var(--r); }
    .kc i.ks:nth-child(4) { right: 0; bottom: 0; border-left: 0; border-top: 0; border-bottom-right-radius: var(--r); }
    .kc.parla i.ks { filter: drop-shadow(0 0 calc(var(--k) * 2) var(--a)); }
    /* neon: çift çizgi, iki renkli parıltı */
    .kc.neon .kc-c { border: var(--k) solid var(--a); box-shadow: 0 0 calc(var(--k) * 3) var(--a), inset 0 0 calc(var(--k) * 3) var(--a), 0 0 0 calc(var(--k) * 1.6) var(--z), 0 0 0 calc(var(--k) * 2.1) var(--b), 0 0 calc(var(--k) * 6) var(--b); }
    /* kalın cam */
    .kc.cam .kc-c { border: calc(var(--k) * 2.4) solid color-mix(in srgb, var(--z) 72%, transparent); backdrop-filter: blur(8px); box-shadow: inset 0 0 0 1px rgba(255,255,255,.25), 0 18px 50px rgba(0,0,0,.45); }
    .kc.cam .kc-c::after { content: ''; position: absolute; inset: calc(var(--k) * -2.4); border-radius: inherit; border: 2px solid var(--a); opacity: .9; }
    /* piksel: kademeli köşeler */
    .kc.piksel .kc-c { border-radius: 0; border: var(--k) solid var(--a); box-shadow: calc(var(--k) * 1) calc(var(--k) * 1) 0 0 var(--b), calc(var(--k) * 2) calc(var(--k) * 2) 0 0 rgba(0,0,0,.45);
      clip-path: polygon(0 var(--k2), var(--k) var(--k2), var(--k) var(--k), var(--k2) var(--k), var(--k2) 0, calc(100% - var(--k2)) 0, calc(100% - var(--k2)) var(--k), calc(100% - var(--k)) var(--k), calc(100% - var(--k)) var(--k2), 100% var(--k2), 100% calc(100% - var(--k2)), calc(100% - var(--k)) calc(100% - var(--k2)), calc(100% - var(--k)) calc(100% - var(--k)), calc(100% - var(--k2)) calc(100% - var(--k)), calc(100% - var(--k2)) 100%, var(--k2) 100%, var(--k2) calc(100% - var(--k)), var(--k) calc(100% - var(--k)), var(--k) calc(100% - var(--k2)), 0 calc(100% - var(--k2))); }
    /* anime: yumuşak geçişli çerçeve + köşe yıldızları */
    .kc.anime .kc-c { border-radius: max(var(--r), 22px); }
    .kc.anime .yz { position: absolute; font: 900 34px/1 sans-serif; color: #fff; text-shadow: 0 0 10px var(--a), 0 3px 0 var(--b); animation: kcPar 2.4s ease-in-out infinite; }
    .kc.anime .yz:nth-of-type(1) { left: -16px; top: -18px; } .kc.anime .yz:nth-of-type(2) { right: -14px; bottom: -16px; animation-delay: -1.2s; font-size: 26px; }
    @keyframes kcPar { 50% { transform: scale(.75) rotate(20deg); opacity: .7; } }
    /* yayın / spor: alt köşede CANLI tabelası, kalın üst çizgi */
    .kc.skor .kc-c { border: var(--k) solid var(--z); border-top: calc(var(--k) * 1.6) solid var(--a); box-shadow: 0 14px 40px rgba(0,0,0,.4); }
    .kc.skor .canli { position: absolute; left: calc(var(--k) * -1); top: calc(var(--k) * -1.6 - 30px); padding: 4px 14px 4px 12px; background: var(--a); color: var(--z); font: italic 900 18px/1.2 'Teko', 'Oswald', sans-serif; letter-spacing: .08em; transform: skewX(-12deg); }
    .kc.skor .canli::before { content: ''; display: inline-block; width: 9px; height: 9px; margin-right: 8px; border-radius: 50%; background: #ff2d48; box-shadow: 0 0 8px #ff2d48; animation: kcNabiz 1.2s infinite; }
    @keyframes kcNabiz { 50% { opacity: .35; } }
    /* yarış: eğik köşeler + damalı şerit */
    .kc.hiz i.hz { position: absolute; height: var(--k); background: var(--a); transform: skewX(-30deg); }
    .kc.hiz i.hz:nth-of-type(1) { left: -6px; top: 0; width: 38%; } .kc.hiz i.hz:nth-of-type(2) { right: -6px; bottom: 0; width: 38%; background: var(--b); }
    .kc.hiz i.hz:nth-of-type(3) { left: 0; top: 0; width: var(--k); height: 40%; transform: none; } .kc.hiz i.hz:nth-of-type(4) { right: 0; bottom: 0; width: var(--k); height: 40%; transform: none; background: var(--b); }
    .kc.hiz .dama { position: absolute; left: 0; bottom: calc(var(--k) * -1 - 14px); width: 42%; height: 12px; background: conic-gradient(#fff 25%, #111 0 50%, #fff 0 75%, #111 0) 0 0 / 12px 12px; }
    .kc-e { position: absolute; left: 50%; transform: translateX(-50%); padding: 6px 18px; border-radius: 10px; background: var(--a); color: var(--et, #0b0d14); font: 800 22px/1.2 var(--ef), Inter, sans-serif; white-space: nowrap; letter-spacing: .02em; }
    .kc-e.alt { bottom: calc(var(--k) * -1 - 18px); } .kc-e.ust { top: calc(var(--k) * -1 - 18px); }
    .kc.neon .kc-e { background: var(--z); color: var(--a); border: 2px solid var(--a); box-shadow: 0 0 14px var(--a); text-shadow: 0 0 8px var(--a); }
    .kc.piksel .kc-e { border-radius: 0; box-shadow: 4px 4px 0 var(--b); }
    .kc.anime .kc-e { border-radius: 999px; background: linear-gradient(90deg, var(--a), var(--b)); color: #fff; border: 3px solid #fff; }
    .kc.skor .kc-e, .kc.hiz .kc-e { border-radius: 0; transform: translateX(-50%) skewX(-12deg); font-style: italic; text-transform: uppercase; }
    .kc.skor .kc-e.alt, .kc.hiz .kc-e.alt { left: auto; right: 0; transform: skewX(-12deg); }
    .kc.cam .kc-e { background: color-mix(in srgb, var(--z) 80%, transparent); color: #fff; border: 1px solid rgba(255,255,255,.2); backdrop-filter: blur(8px); }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  return {
    onGame(pub) {
      const S = pub.settings || {}, stil = STILLER.includes(S.stil) ? S.stil : 'duz', k = Number(S.kalinlik) || 6;
      C.fontYukle(S.etiketFont || 'Inter'); if (stil === 'skor') C.fontYukle('Teko');
      kutu.className = `kc ${stil}${S.parlama !== false && ['duz', 'gecis', 'koseler', 'piksel', 'anime'].includes(stil) ? ' parla' : ''}`;
      kutu.style.width = (Number(S.genislik) || 480) + 'px'; kutu.style.height = (Number(S.yukseklik) || 270) + 'px';
      for (const [a, v] of [['--a', S.renk || '#53fc18'], ['--b', S.renk2 || '#ffcc3d'], ['--z', S.zemin || '#0b0d14'], ['--k', k + 'px'], ['--k2', k * 2 + 'px'], ['--r', (Number(S.kose) || 0) + 'px'], ['--ef', `'${S.etiketFont || 'Inter'}'`]]) kutu.style.setProperty(a, v);
      const ek = stil === 'koseler' ? '<i class="ks"></i><i class="ks"></i><i class="ks"></i><i class="ks"></i>'
        : stil === 'anime' ? '<b class="yz">✦</b><b class="yz">✧</b>'
        : stil === 'skor' ? `<span class="canli">${C.cevir('CANLI')}</span>`
        : stil === 'hiz' ? '<i class="hz"></i><i class="hz"></i><i class="hz"></i><i class="hz"></i><span class="dama"></span>' : '';
      kutu.innerHTML = `<div class="kc-c"></div>${ek}${S.etiket ? `<span class="kc-e ${S.etiketYer === 'ust' ? 'ust' : 'alt'}" data-cevirme>${C.esc(S.etiket)}</span>` : ''}`;
      C.konum(kutu, S, S.konum || 'sag-alt');
    }
  };
});
