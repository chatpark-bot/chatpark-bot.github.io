// Kamera çerçevesi (overlay): içi boş çerçeve; kamera OBS'te bu sayfanın altında durur. 9 stil (temalarla gelir).
Chatpark.register('kamera-cercevesi', function (api) {
  const C = window.ChatparkWidget;
  const STILLER = ['duz', 'gecis', 'koseler', 'neon', 'cam', 'piksel', 'anime', 'skor', 'hiz', 'gokkusagi', 'kalpli', 'cicek', 'kulak'];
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

    /* gökkuşağı: dönen renk halkası */
    @property --kcA { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
    .kc.gokkusagi .kc-c { padding: var(--k); border-radius: max(var(--r), 14px); background: conic-gradient(from var(--kcA), #ff4f8b, #ffd23f, #53fc18, #4cc2ff, #b36bff, #ff4f8b); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: kcDon 4s linear infinite; filter: drop-shadow(0 0 calc(var(--k) * 1.6) rgba(255,255,255,.35)); }
    @keyframes kcDon { to { --kcA: 360deg; } }
    .kc.gokkusagi .kc-e { background: linear-gradient(90deg, #ff4f8b, #ffd23f, #53fc18, #4cc2ff, #b36bff); color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,.5); border-radius: 999px; }
    /* kalpli / çiçekli / kedi kulakları */
    .kc.kalpli .kc-c, .kc.cicek .kc-c, .kc.kulak .kc-c { border: var(--k) solid var(--a); border-radius: max(var(--r), 22px); box-shadow: 0 0 calc(var(--k) * 2.5) color-mix(in srgb, var(--a) 70%, transparent); }
    .kc .sus { position: absolute; line-height: 1; pointer-events: none; animation: kcSus 2.6s ease-in-out infinite; }
    .kc.kalpli .sus { color: var(--a); text-shadow: 0 2px 6px rgba(0,0,0,.35); }
    .kc.kalpli .sus:nth-child(even) { color: var(--b); }
    @keyframes kcSus { 50% { transform: translateY(-6px) rotate(-8deg) scale(1.08); } }
    .kc.kulak .kul { position: absolute; top: calc(var(--k) * -1 - 46px); width: 70px; height: 56px; }
    .kc.kulak .kul svg { width: 100%; height: 100%; overflow: visible; }
    .kc.kulak .kul.sol { left: 14%; } .kc.kulak .kul.sag { right: 14%; transform: scaleX(-1); }
    .kc.kulak .kul svg { animation: kcKulak 5s ease-in-out infinite; transform-origin: 50% 100%; }
    @keyframes kcKulak { 0%, 86%, 100% { transform: rotate(0); } 90% { transform: rotate(-14deg); } 94% { transform: rotate(6deg); } }
    .kc.kalpli .kc-e, .kc.cicek .kc-e, .kc.kulak .kc-e { border-radius: 999px; border: 3px solid #fff; }
    /* olay tepkisi: çerçeve parlar, kalpler taşar */
    .kc.tepki .kc-c, .kc.tepki i.ks { animation: kcTepki .5s ease-in-out 4; }
    @keyframes kcTepki { 50% { filter: drop-shadow(0 0 22px var(--a)) brightness(1.5); transform: scale(1.012); } }
    .kc-tasan { position: absolute; font-size: 30px; line-height: 1; pointer-events: none; color: var(--a); text-shadow: 0 2px 6px rgba(0,0,0,.4); }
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
  let tepkiZaman = null;
  function tepki() {
    kutu.classList.remove('tepki'); void kutu.offsetWidth; kutu.classList.add('tepki');
    clearTimeout(tepkiZaman); tepkiZaman = setTimeout(() => kutu.classList.remove('tepki'), 2100);
    const w = kutu.offsetWidth, h = kutu.offsetHeight;
    for (let i = 0; i < 18; i++) {
      const el = document.createElement('b'); el.className = 'kc-tasan'; el.textContent = i % 3 ? '♥' : '✦';
      const kenar = i % 4, x = kenar === 0 ? Math.random() * w : kenar === 1 ? w : kenar === 2 ? Math.random() * w : 0, y = kenar === 0 ? 0 : kenar === 1 ? Math.random() * h : kenar === 2 ? h : Math.random() * h;
      el.style.left = x + 'px'; el.style.top = y + 'px'; if (i % 2) el.style.color = 'var(--b)'; kutu.appendChild(el);
      const dx = (x - w / 2) / (w / 2) * (60 + Math.random() * 80), dy = (y - h / 2) / (h / 2) * (60 + Math.random() * 80) - 40;
      el.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5}px)) scale(1.1)`, opacity: 1, offset: 0.3 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy - 40}px)) scale(.8)`, opacity: 0 }], { duration: 1500 + Math.random() * 600, delay: i * 40, easing: 'ease-out', fill: 'both' }).onfinish = () => el.remove();
    }
  }
  return {
    onEvent(type) { if (type === 'tepki') tepki(); },
    onGame(pub) {
      const S = pub.settings || {}, stil = STILLER.includes(S.stil) ? S.stil : 'duz', k = Number(S.kalinlik) || 6;
      C.fontYukle(S.etiketFont || 'Inter'); if (stil === 'skor') C.fontYukle('Teko');
      kutu.className = `kc ${stil}${S.parlama !== false && ['duz', 'gecis', 'koseler', 'piksel', 'anime'].includes(stil) ? ' parla' : ''}${kutu.classList.contains('tepki') ? ' tepki' : ''}`;
      kutu.style.width = (Number(S.genislik) || 480) + 'px'; kutu.style.height = (Number(S.yukseklik) || 270) + 'px';
      for (const [a, v] of [['--a', S.renk || '#53fc18'], ['--b', S.renk2 || '#ffcc3d'], ['--z', S.zemin || '#0b0d14'], ['--k', k + 'px'], ['--k2', k * 2 + 'px'], ['--r', (Number(S.kose) || 0) + 'px'], ['--ef', `'${S.etiketFont || 'Inter'}'`]]) kutu.style.setProperty(a, v);
      const ek = stil === 'koseler' ? '<i class="ks"></i><i class="ks"></i><i class="ks"></i><i class="ks"></i>'
        : stil === 'anime' ? '<b class="yz">✦</b><b class="yz">✧</b>'
        : stil === 'skor' ? `<span class="canli">${C.cevir('CANLI')}</span>`
        : stil === 'hiz' ? '<i class="hz"></i><i class="hz"></i><i class="hz"></i><i class="hz"></i><span class="dama"></span>'
        : stil === 'kalpli' ? ['left:-20px;top:-24px;font-size:46px', 'right:26px;top:-20px;font-size:26px', 'left:-16px;bottom:-18px;font-size:30px', 'right:-20px;bottom:-24px;font-size:44px', 'right:-14px;top:34%;font-size:22px'].map((st, i) => `<b class="sus" style="${st};animation-delay:${-i * 0.5}s">♥</b>`).join('')
        : stil === 'cicek' ? [['🌸', 'left:-22px;top:-24px;font-size:46px'], ['🌼', 'right:-20px;bottom:-22px;font-size:42px'], ['🌿', 'left:-18px;bottom:-16px;font-size:32px'], ['🌷', 'right:24px;top:-26px;font-size:30px'], ['🌸', 'right:-16px;top:30%;font-size:26px']].map(([e, st], i) => `<b class="sus" style="${st};animation-delay:${-i * 0.6}s">${e}</b>`).join('')
        : stil === 'kulak' ? ['sol', 'sag'].map(y => `<span class="kul ${y}"><svg viewBox="0 0 70 56"><path d="M4 56 L18 4 Q22 -2 28 4 L66 56 Z" fill="var(--a)"/><path d="M16 52 L23 16 L50 52 Z" fill="var(--b)" opacity=".85"/></svg></span>`).join('') : '';
      const tasanlar = [...kutu.querySelectorAll('.kc-tasan')];   // ayar yenilenince uçuşan kalpler kaybolmasın
      kutu.innerHTML = `<div class="kc-c"></div>${ek}${S.etiket ? `<span class="kc-e ${S.etiketYer === 'ust' ? 'ust' : 'alt'}" data-cevirme>${C.esc(S.etiket)}</span>` : ''}`;
      tasanlar.forEach(t => kutu.appendChild(t));
      C.konum(kutu, S, S.konum || 'sag-alt');
    }
  };
});
