// Uyarılar (overlay): sıraya giren uyarıları tek tek gösterir. Görsel/video, ses, sesli okuma (TTS),
// giriş-çıkış animasyonu, harf harf metin animasyonu, varyantlar ve özel kod.
Chatpark.register('uyarilar', function (api) {
  const C = window.ChatparkWidget, O = window.ChatparkOrtak;
  const sentez = O.sesMotoru(() => ({ ses: true, sesSeviyesi: (Number(S.genelSes) || 1) * 0.5 }), 'uyari');
  let S = {}, kuyruk = [], aktif = null, bekle = null;
  const VARS_SES = { abone: 'nadir', hediye: 'kazanan', takip: 'dogru', raid: 'kazanan', bagis: 'nadir', kicks: 'nadir' };
  const IKON = {
    abone: ['#c084fc', '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>'],
    hediye: ['#ffd05c', '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>'],
    takip: ['#ff7568', '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'],
    raid: ['#ffc46c', '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>'],
    bagis: ['#66ecbe', '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 9.5h4.5a2 2 0 0 1 0 4H10a2 2 0 0 0 0 4h5"/>'],
    kicks: ['#5de3ff', '<path d="M10.5 3 8 9l4 13 4-13-2.5-6"/><path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z"/><path d="M2 9h20"/>']
  };
  const ETIKET = { abone: 'Yeni abone', hediye: 'Hediye abonelik', takip: 'Yeni takipçi', raid: 'Raid', bagis: 'Bağış', kicks: 'KICKs', ses: 'Ses alımı' };
  // giriş animasyonları (çıkışta tersi oynar)
  const ANIM = {
    fadeIn: [{ opacity: 0 }, { opacity: 1 }],
    zoomIn: [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }],
    zoomInLeft: [{ opacity: 0, transform: 'scale(.1) translateX(-1000px)' }, { opacity: 1, transform: 'scale(.475) translateX(10px)', offset: .6 }, { opacity: 1, transform: 'none' }],
    zoomInRight: [{ opacity: 0, transform: 'scale(.1) translateX(1000px)' }, { opacity: 1, transform: 'scale(.475) translateX(-10px)', offset: .6 }, { opacity: 1, transform: 'none' }],
    zoomInUp: [{ opacity: 0, transform: 'scale(.1) translateY(1000px)' }, { opacity: 1, transform: 'scale(.475) translateY(-60px)', offset: .6 }, { opacity: 1, transform: 'none' }],
    zoomInDown: [{ opacity: 0, transform: 'scale(.1) translateY(-1000px)' }, { opacity: 1, transform: 'scale(.475) translateY(60px)', offset: .6 }, { opacity: 1, transform: 'none' }],
    backInDown: [{ opacity: .7, transform: 'translateY(-1200px) scale(.7)' }, { opacity: .7, transform: 'translateY(0) scale(.7)', offset: .8 }, { opacity: 1, transform: 'scale(1)' }],
    backInUp: [{ opacity: .7, transform: 'translateY(1200px) scale(.7)' }, { opacity: .7, transform: 'translateY(0) scale(.7)', offset: .8 }, { opacity: 1, transform: 'scale(1)' }],
    backInLeft: [{ opacity: .7, transform: 'translateX(-2000px) scale(.7)' }, { opacity: .7, transform: 'translateX(0) scale(.7)', offset: .8 }, { opacity: 1, transform: 'scale(1)' }],
    backInRight: [{ opacity: .7, transform: 'translateX(2000px) scale(.7)' }, { opacity: .7, transform: 'translateX(0) scale(.7)', offset: .8 }, { opacity: 1, transform: 'scale(1)' }],
    bounceIn: [{ opacity: 0, transform: 'scale(.3)' }, { transform: 'scale(1.1)', offset: .2 }, { transform: 'scale(.9)', offset: .4 }, { opacity: 1, transform: 'scale(1.03)', offset: .6 }, { transform: 'scale(.97)', offset: .8 }, { opacity: 1, transform: 'scale(1)' }],
    slideInUp: [{ transform: 'translateY(120%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    slideInDown: [{ transform: 'translateY(-120%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    slideInLeft: [{ transform: 'translateX(-120%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    slideInRight: [{ transform: 'translateX(120%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    flipInX: [{ transform: 'perspective(400px) rotateX(90deg)', opacity: 0 }, { transform: 'perspective(400px) rotateX(-20deg)', offset: .4 }, { transform: 'perspective(400px) rotateX(10deg)', opacity: 1, offset: .6 }, { transform: 'perspective(400px) rotateX(-5deg)', offset: .8 }, { transform: 'perspective(400px)', opacity: 1 }],
    lightSpeedInRight: [{ transform: 'translateX(100%) skewX(-30deg)', opacity: 0 }, { transform: 'skewX(20deg)', opacity: 1, offset: .6 }, { transform: 'skewX(-5deg)', offset: .8 }, { transform: 'none', opacity: 1 }],
    rollIn: [{ opacity: 0, transform: 'translateX(-100%) rotate(-120deg)' }, { opacity: 1, transform: 'none' }],
    jackInTheBox: [{ opacity: 0, transform: 'scale(.1) rotate(30deg)', transformOrigin: 'center bottom' }, { transform: 'rotate(-10deg)', offset: .5 }, { transform: 'rotate(3deg)', offset: .7 }, { opacity: 1, transform: 'scale(1)' }],
    rotateIn: [{ transform: 'rotate(-200deg)', opacity: 0 }, { transform: 'none', opacity: 1 }]
  };

  C.stil('uyarilar', `
    .uy-sahne { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    .uy { display: flex; align-items: center; justify-content: center; gap: 22px; max-width: 1500px; }
    .uy.ust { flex-direction: column; } .uy.yan { flex-direction: row; } .uy.arka { display: grid; }
    .uy.arka > * { grid-area: 1 / 1; }
    .uy.kart { background: rgba(12,14,20,.88); border-radius: 26px; padding: 26px 34px; box-shadow: 0 20px 60px rgba(0,0,0,.45); }
    .uy.neon { background: rgba(8,10,14,.82); border-radius: 26px; padding: 26px 34px; border: 3px solid var(--vurgu); box-shadow: 0 0 30px var(--vurgu), inset 0 0 24px rgba(0,0,0,.6); }
    .uy.modern { position: relative; display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 26px; min-width: 560px; max-width: 1100px; padding: 22px 38px 26px 22px; border-radius: 28px; overflow: hidden;
      background: linear-gradient(135deg, rgba(26,28,38,.94), rgba(11,12,17,.94)); border: 1px solid rgba(255,255,255,.09);
      box-shadow: 0 30px 80px rgba(0,0,0,.55), 0 0 0 1px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.06); }
    .uy.modern::before { content: ''; position: absolute; inset: -40% auto -40% -10%; width: 340px; background: radial-gradient(closest-side, var(--vurgu), transparent); opacity: .22; filter: blur(10px); pointer-events: none; }
    .uy.modern::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,.13) 50%, transparent 65%); transform: translateX(-110%); animation: uyParla 1.6s .5s ease-out forwards; pointer-events: none; }
    .uy.modern .uy-g { position: relative; z-index: 1; }
    .uy.modern .uy-ik, .uy.modern .uy-g > img, .uy.modern .uy-g > video { width: 118px; height: 118px; border-radius: 26px; object-fit: cover; animation: none; }
    .uy.modern .uy-ik { background: linear-gradient(145deg, var(--vurgu), color-mix(in srgb, var(--vurgu) 45%, #000)) !important; color: #fff !important; box-shadow: 0 12px 34px color-mix(in srgb, var(--vurgu) 45%, transparent), inset 0 1px 0 rgba(255,255,255,.35); }
    .uy.modern .uy-ik svg { width: 64px; height: 64px; filter: drop-shadow(0 2px 6px rgba(0,0,0,.35)); }
    .uy.modern .uy-g::after { content: ''; position: absolute; inset: 0; border-radius: 26px; border: 3px solid var(--vurgu); animation: uyHalka 1.8s ease-out .3s infinite; pointer-events: none; }
    .uy.modern .uy-m { text-align: left; position: relative; z-index: 1; }
    .uy-etiket { display: flex; align-items: center; gap: .5em; margin-bottom: .28em; font-family: Inter, sans-serif; font-size: max(15px, .42em); font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: var(--vurgu); }
    .uy-etiket::before { content: ''; width: .55em; height: .55em; border-radius: 50%; background: var(--vurgu); box-shadow: 0 0 12px var(--vurgu); }
    .uy.modern .uy-k { display: block; margin-top: .55em; padding: .45em .75em; max-width: 760px; border-radius: 12px; background: rgba(255,255,255,.07); border-left: 3px solid var(--vurgu); color: #e8eaf0 !important; font-size: .55em; font-weight: 600; text-shadow: none; }
    .uy-sure { position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: rgba(255,255,255,.06); }
    .uy-sure > i { display: block; height: 100%; background: linear-gradient(90deg, color-mix(in srgb, var(--vurgu) 60%, #fff), var(--vurgu)); box-shadow: 0 0 12px var(--vurgu); transform-origin: left; }
    .uy-parca { position: absolute; width: 9px; height: 9px; border-radius: 3px; background: var(--vurgu); left: 80px; top: 50%; pointer-events: none; z-index: 2; }
    @keyframes uyParla { to { transform: translateX(110%); } }
    @keyframes uyHalka { 0% { opacity: .85; transform: scale(1); } 100% { opacity: 0; transform: scale(1.35); } }
    .uy-g { display: flex; align-items: center; justify-content: center; }
    .uy-emoji { font-size: 96px; line-height: 1; font-family: "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif; filter: drop-shadow(0 4px 12px rgba(0,0,0,.35)); }
    .uy.modern .uy-emoji { font-size: 66px; }
    .uy-ses-sahne { padding: 40px; }
    .uy-ses-kap { display: inline-block; }
    .uy-g img, .uy-g video { max-width: 520px; max-height: 360px; display: block; }
    .uy.yan .uy-g img, .uy.yan .uy-g video { max-height: 260px; max-width: 360px; }
    .uy-ik { width: 170px; height: 170px; border-radius: 40px; display: flex; align-items: center; justify-content: center; animation: uyIk 1.6s ease-in-out infinite; }
    .uy-ik svg { width: 110px; height: 110px; filter: drop-shadow(0 0 18px currentColor); }
    .uy-m { text-align: center; line-height: 1.15; font-weight: 800; transition: opacity .3s; position: relative; }
    .uy.arka .uy-m { align-self: center; justify-self: center; }
    .uy-v { display: inline-block; }
    .uy-v > span { display: inline-block; white-space: pre; }
    .uy-k { display: block; margin-top: .35em; font-size: .62em; font-weight: 600; }
    @keyframes uyIk { 50% { transform: translateY(-10px) scale(1.04); } }
    @keyframes uy-shine { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.9) drop-shadow(0 0 8px currentColor); } }
    @keyframes uy-elastic { 0%, 100% { transform: scale(1); } 30% { transform: scale(1.25, .75); } 40% { transform: scale(.75, 1.25); } 50% { transform: scale(1.15, .85); } 65% { transform: scale(.95, 1.05); } 75% { transform: scale(1.05, .95); } }
    @keyframes uy-wiggle { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-12deg); } 75% { transform: rotate(12deg); } }
    @keyframes uy-skew { 0%, 100% { transform: skewX(0); } 25% { transform: skewX(-18deg); } 75% { transform: skewX(18deg); } }
    @keyframes uy-wave { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-.3em); } }
    @keyframes uy-bounce { 0%, 100% { transform: translateY(0); } 30% { transform: translateY(-.45em); } 50% { transform: translateY(0); } 65% { transform: translateY(-.15em); } }
    @keyframes uy-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.22); } }
    @keyframes uy-tada { 0%, 100% { transform: none; } 10%, 20% { transform: scale(.9) rotate(-3deg); } 30%, 50%, 70%, 90% { transform: scale(1.1) rotate(3deg); } 40%, 60%, 80% { transform: scale(1.1) rotate(-3deg); } }
    @keyframes uy-jello { 0%, 100% { transform: none; } 22% { transform: skewX(-12deg) skewY(-12deg); } 33% { transform: skewX(6deg) skewY(6deg); } 44% { transform: skewX(-3deg) skewY(-3deg); } }
    @keyframes uy-swing { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(15deg); } 40% { transform: rotate(-10deg); } 60% { transform: rotate(5deg); } 80% { transform: rotate(-5deg); } }


    /* ---------- Ses alımı stilleri ---------- */
    .uy.ses-stil { display: flex; align-items: center; gap: 18px; font-family: Inter, system-ui, sans-serif; }
    .uy.ses-stil .uy-m { opacity: 1 !important; }
    .uy.ses-stil .uy-g .uy-ik, .uy.ses-stil .uy-g img, .uy.ses-stil .uy-g video { width: 100%; height: 100%; }
    .ses-sg { position: relative; flex-shrink: 0; width: 120px; height: 120px; }
    .ses-sg .uy-g { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; border-radius: 22px; overflow: hidden; }
    .ses-sg .uy-ik { border-radius: 22px; } .ses-sg .uy-emoji { font-size: 64px; }
    .ses-yazi { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    /* Ekolayzır */
    .uy.s-ses-esitleyici { padding: 18px 26px 18px 18px; border-radius: 26px; background: rgba(10,12,20,.88); box-shadow: 0 18px 50px rgba(0,0,0,.45), inset 0 0 0 2px color-mix(in srgb, var(--vurgu) 45%, transparent); }
    .ses-esit { display: flex; align-items: flex-end; gap: 5px; height: 46px; }
    .ses-esit i { width: 8px; border-radius: 4px; background: linear-gradient(var(--vurgu), color-mix(in srgb, var(--vurgu) 50%, #fff)); animation: sesEsit .9s ease-in-out infinite alternate; box-shadow: 0 0 10px color-mix(in srgb, var(--vurgu) 60%, transparent); }
    @keyframes sesEsit { from { height: 14%; } to { height: 100%; } }
    /* Dönen plak */
    .uy.s-ses-plak { padding: 16px 30px 16px 16px; border-radius: 999px 40px 40px 999px; background: rgba(10,12,20,.88); box-shadow: 0 18px 50px rgba(0,0,0,.45); }
    .ses-plak { position: relative; width: 150px; height: 150px; flex-shrink: 0; border-radius: 50%; background: repeating-radial-gradient(circle, #141418 0 2px, #26262d 2px 4px); box-shadow: 0 8px 22px rgba(0,0,0,.6), 0 0 0 4px color-mix(in srgb, var(--vurgu) 70%, transparent); animation: sesDon 2.4s linear infinite; }
    .ses-plak::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from 30deg, transparent 0 40deg, rgba(255,255,255,.14) 55deg, transparent 70deg 210deg, rgba(255,255,255,.1) 225deg, transparent 240deg); }
    .ses-plak .uy-g { position: absolute; inset: 30%; border-radius: 50%; overflow: hidden; display: flex; align-items: center; justify-content: center; background: var(--vurgu); }
    .ses-plak .uy-g .uy-ik { border-radius: 50%; background: var(--vurgu) !important; color: #0b0d14 !important; } .ses-plak .uy-emoji { font-size: 30px; }
    @keyframes sesDon { to { transform: rotate(360deg); } }
    /* Titreyen hoparlör */
    .uy.s-ses-hoparlor { padding: 18px 28px; border-radius: 28px; background: rgba(10,12,20,.86); box-shadow: 0 18px 50px rgba(0,0,0,.45); }
    .ses-hop { position: relative; width: 140px; height: 120px; flex-shrink: 0; }
    .ses-hop .kutu { position: absolute; left: 0; top: 10px; width: 78px; height: 100px; border-radius: 16px; background: linear-gradient(#2c3040, #171a24); box-shadow: inset 0 2px 0 rgba(255,255,255,.08); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; animation: sesTitre .18s linear infinite; }
    .ses-hop .kutu b { width: 26px; height: 26px; border-radius: 50%; background: radial-gradient(circle, #555 0 25%, #111 30%); box-shadow: 0 0 0 4px #0d0f16; }
    .ses-hop .kutu b:last-child { width: 46px; height: 46px; animation: sesZar .25s ease-in-out infinite alternate; }
    @keyframes sesZar { to { transform: scale(1.1); } }
    @keyframes sesTitre { 25% { transform: translate(-1px, 1px); } 75% { transform: translate(1px, -1px); } }
    .ses-hop .dalga { position: absolute; left: 66px; top: 50%; width: 30px; height: 30px; margin-top: -15px; border: 5px solid var(--vurgu); border-left-color: transparent; border-top-color: transparent; border-bottom-color: transparent; border-radius: 50%; opacity: 0; animation: sesDalgaH 1.2s ease-out infinite; }
    .ses-hop .dalga:nth-of-type(2) { animation-delay: .4s; } .ses-hop .dalga:nth-of-type(3) { animation-delay: .8s; }
    @keyframes sesDalgaH { 0% { transform: scale(.5); opacity: 0; } 30% { opacity: 1; } 100% { transform: scale(2.4); opacity: 0; } }
    .ses-hop .uy-g { position: absolute; right: -6px; bottom: -6px; width: 54px; height: 54px; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,.4); }
    .ses-hop .uy-emoji { font-size: 28px; }
    /* Konuşma balonu */
    .uy.s-ses-balon { align-items: flex-end; gap: 12px; }
    .ses-bln-g { width: 92px; height: 92px; flex-shrink: 0; border-radius: 50%; overflow: hidden; box-shadow: 0 8px 20px rgba(0,0,0,.4), 0 0 0 4px #fff; }
    .ses-bln-g .uy-g { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; } .ses-bln-g .uy-ik { border-radius: 50%; } .ses-bln-g .uy-emoji { font-size: 46px; }
    .ses-balon { position: relative; margin-bottom: 40px; padding: 18px 26px; border-radius: 28px 28px 28px 6px; background: #fff; box-shadow: 0 14px 36px rgba(0,0,0,.35); animation: sesSalla 1.6s ease-in-out infinite; }
    .ses-balon .uy-m, .ses-balon .uy-k { color: #1b1530 !important; text-shadow: none !important; }
    .ses-balon .uy-v { color: color-mix(in srgb, var(--vurgu) 75%, #000) !important; }
    .ses-balon .notlar { position: absolute; right: -10px; top: -26px; color: var(--vurgu); font-size: 28px; font-weight: 900; text-shadow: 0 2px 6px rgba(0,0,0,.3); animation: sesNota 1.4s ease-in-out infinite; }
    @keyframes sesSalla { 50% { transform: rotate(-1.5deg) translateY(-3px); } }
    @keyframes sesNota { 50% { transform: translateY(-8px) rotate(12deg); } }
    /* Ses dalgası şeridi */
    .uy.s-ses-dalga { position: relative; flex-direction: column; align-items: stretch; gap: 10px; padding: 16px 22px; min-width: 520px; border-radius: 22px; background: linear-gradient(135deg, color-mix(in srgb, var(--vurgu) 35%, #0b0d14), #0b0d14 70%); box-shadow: 0 18px 50px rgba(0,0,0,.45); overflow: hidden; }
    .ses-serit-ust { display: flex; align-items: center; gap: 14px; }
    .ses-serit-ust .uy-g { width: 56px; height: 56px; flex-shrink: 0; border-radius: 14px; overflow: hidden; display: flex; align-items: center; justify-content: center; } .ses-serit-ust .uy-emoji { font-size: 30px; }
    .ses-dalga-svg { width: 100%; height: 56px; display: block; }
    .ses-dalga-svg path { animation: sesKay 1.6s linear infinite; }
    .ses-dalga-svg path + path { animation-duration: 2.4s; opacity: .5; }
    @keyframes sesKay { to { transform: translateX(-100px); } }
    /* Eski radyo */
    .uy.s-ses-radyo { padding: 0; gap: 0; border-radius: 26px; background: linear-gradient(180deg, #c58b5a, #8a5530); box-shadow: 0 18px 50px rgba(0,0,0,.45), inset 0 3px 0 rgba(255,255,255,.25); }
    .ses-radyo { display: flex; align-items: center; gap: 18px; padding: 18px 22px; }
    .ses-izgara { width: 110px; height: 110px; flex-shrink: 0; border-radius: 18px; background: radial-gradient(circle, rgba(0,0,0,.45) 0 2px, transparent 3px) 0 0 / 10px 10px, linear-gradient(#5a3a24, #3d2616); box-shadow: inset 0 3px 8px rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; animation: sesZar .3s ease-in-out infinite alternate; }
    .ses-izgara .uy-g { width: 54px; height: 54px; border-radius: 50%; overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 4px #f3d9a8; } .ses-izgara .uy-emoji { font-size: 28px; } .ses-izgara .uy-ik { border-radius: 50%; }
    .ses-ekran { display: flex; flex-direction: column; gap: 8px; padding: 14px 18px; border-radius: 14px; background: linear-gradient(#fff3c8, #f1d98e); box-shadow: inset 0 2px 6px rgba(0,0,0,.25); min-width: 260px; }
    .ses-ekran .uy-m, .ses-ekran .uy-k { color: #3a2410 !important; text-shadow: none !important; }
    .ses-ekran .uy-v { color: #8a2c10 !important; }
    .ses-kadran { position: relative; height: 12px; border-radius: 6px; background: repeating-linear-gradient(90deg, #3a2410 0 2px, transparent 2px 14px); opacity: .7; }
    .ses-kadran::after { content: ""; position: absolute; top: -4px; width: 4px; height: 20px; border-radius: 2px; background: #d22; animation: sesKadran 2.2s ease-in-out infinite alternate; }
    @keyframes sesKadran { from { left: 10%; } to { left: 85%; } }
    /* ---------- Animasyonlu sahneler: zarf, hazine sandığı, slot makinesi, balonlar ---------- */
    .uy.sahneli { display: flex; flex-direction: column; align-items: center; gap: 18px; }
    .uy.sahneli .uy-m { animation: uyYaziGel .6s cubic-bezier(.3,1.5,.5,1) both; animation-delay: var(--yazi-gecik, 1.2s); }
    @keyframes uyYaziGel { from { opacity: 0; transform: translateY(18px) scale(.9); } to { opacity: 1; transform: none; } }
    /* Zarf */
    .uy-zarf { position: relative; width: 420px; height: 270px; margin-top: 150px; perspective: 900px; }
    .uy-zarf .govde { position: absolute; inset: 0; border-radius: 14px; background: linear-gradient(160deg, color-mix(in srgb, var(--vurgu) 30%, #fff3e6), color-mix(in srgb, var(--vurgu) 45%, #f2d9c4)); box-shadow: 0 24px 50px rgba(0,0,0,.45); }
    .uy-zarf .on { position: absolute; inset: 0; z-index: 3; border-radius: 14px; background: linear-gradient(160deg, color-mix(in srgb, var(--vurgu) 22%, #fff7ef), color-mix(in srgb, var(--vurgu) 38%, #f5e0cc)); clip-path: polygon(0 0, 50% 52%, 100% 0, 100% 100%, 0 100%); }
    .uy-zarf .kapak { position: absolute; left: 0; right: 0; top: 0; height: 58%; z-index: 4; transform-origin: top; background: linear-gradient(180deg, color-mix(in srgb, var(--vurgu) 50%, #f3d6bf), color-mix(in srgb, var(--vurgu) 35%, #fbe6d4)); clip-path: polygon(0 0, 100% 0, 50% 100%); animation: uyKapak .7s .45s ease-in-out forwards; }
    @keyframes uyKapak { to { transform: rotateX(180deg); z-index: 1; filter: brightness(.85); } }
    .uy-zarf .muhur { position: absolute; left: 50%; top: 46%; z-index: 5; width: 62px; height: 62px; margin: -31px 0 0 -31px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--vurgu) 60%, #fff), var(--vurgu) 55%, color-mix(in srgb, var(--vurgu) 60%, #000)); box-shadow: 0 4px 10px rgba(0,0,0,.35); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 30px; animation: uyMuhur .4s .3s ease-in forwards; }
    @keyframes uyMuhur { to { transform: scale(0) rotate(90deg); opacity: 0; } }
    .uy-zarf .mektup { position: absolute; left: 6%; right: 6%; bottom: 10%; height: 86%; z-index: 2; border-radius: 10px; background: #fffdf8; box-shadow: 0 6px 20px rgba(0,0,0,.25); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 18px; box-sizing: border-box; animation: uyMektup .9s 1s cubic-bezier(.3,1.3,.5,1) forwards; background-image: repeating-linear-gradient(transparent 0 30px, rgba(120,90,60,.12) 30px 31px); }
    @keyframes uyMektup { to { transform: translateY(-62%); z-index: 6; } }
    .uy-zarf .mektup .uy-m { color: #2b2230 !important; text-shadow: none !important; font-size: min(var(--boy), 40px) !important; --yazi-gecik: 1.5s; }
    .uy-zarf .mektup .uy-k { color: #5a4a40 !important; }
    /* açık renkli kağıt/balon zeminlerde isim (alt renk) okunur kalsın */
    .uy-zarf .mektup .uy-v, .uy-balonlar .afis .uy-v { color: color-mix(in srgb, var(--vurgu, #8b5cf6) 40%, #1b1530) !important; }
    /* Hazine sandığı */
    .uy-sandik { position: relative; width: 340px; height: 260px; margin-top: 40px; }
    .uy-sandik .isik { position: absolute; left: 50%; top: 40%; width: 640px; height: 640px; margin: -320px 0 0 -320px; border-radius: 50%; background: repeating-conic-gradient(from 0deg, color-mix(in srgb, var(--vurgu) 55%, #fff6c8) 0 8deg, transparent 8deg 22deg); -webkit-mask: radial-gradient(closest-side, #000 20%, transparent); mask: radial-gradient(closest-side, #000 20%, transparent); opacity: 0; animation: uyIsikAc .5s 1s ease-out forwards, uyDon 9s linear infinite; }
    @keyframes uyIsikAc { to { opacity: .85; } }
    @keyframes uyDon { to { transform: rotate(360deg); } }
    .uy-sandik .alt { position: absolute; left: 0; right: 0; bottom: 0; height: 58%; border-radius: 10px 10px 18px 18px; background: linear-gradient(180deg, #a0602e, #6e3b17); box-shadow: inset 0 -8px 0 rgba(0,0,0,.25), 0 20px 40px rgba(0,0,0,.45); }
    .uy-sandik .alt::before, .uy-sandik .kapak::before { content: ""; position: absolute; top: 0; bottom: 0; left: 14%; width: 9%; background: linear-gradient(90deg, #f5c74a, #c58f1c); box-shadow: 170px 0 0 #e0aa30; }
    .uy-sandik .kilit { position: absolute; left: 50%; bottom: 40%; z-index: 3; width: 46px; height: 54px; margin-left: -23px; border-radius: 8px; background: linear-gradient(#ffd86a, #c58f1c); box-shadow: 0 3px 6px rgba(0,0,0,.35); animation: uyKilit .5s .2s ease-in-out 2 alternate; }
    @keyframes uyKilit { 50% { transform: rotate(-12deg); } 100% { transform: rotate(10deg); } }
    .uy-sandik .kapak { position: absolute; left: -2%; right: -2%; top: 8%; height: 40%; z-index: 2; border-radius: 120px 120px 8px 8px / 70px 70px 8px 8px; background: linear-gradient(180deg, #b8723a, #7e451c); transform-origin: 50% 100%; box-shadow: inset 0 6px 0 rgba(255,255,255,.12); animation: uySandikAc .6s .9s cubic-bezier(.3,1.5,.5,1) forwards; }
    @keyframes uySandikAc { to { transform: translateY(-40%) rotateX(70deg) rotate(-8deg); } }
    .uy-sandik .ic { position: absolute; left: 6%; right: 6%; top: 40%; height: 16%; z-index: 1; border-radius: 6px; background: radial-gradient(ellipse at 50% 100%, #fff6c8, #ffc83d 60%, #c58f1c); box-shadow: 0 0 40px #ffd86a; opacity: 0; animation: uyIsikAc .3s 1s forwards; }
    /* Slot makinesi */
    .uy-slot { position: relative; width: 470px; padding: 26px 26px 30px; border-radius: 30px; background: linear-gradient(180deg, color-mix(in srgb, var(--vurgu) 70%, #fff), var(--vurgu) 40%, color-mix(in srgb, var(--vurgu) 55%, #000)); box-shadow: 0 24px 60px rgba(0,0,0,.5), inset 0 3px 0 rgba(255,255,255,.4); }
    .uy-slot .tepe { margin: -8px auto 16px; width: 70%; padding: 6px 0; border-radius: 12px; background: #1a0f24; color: #ffe066; font: 900 26px Inter, sans-serif; letter-spacing: .2em; text-align: center; text-shadow: 0 0 10px #ffb300; box-shadow: inset 0 2px 6px rgba(0,0,0,.6); }
    .uy-slot .tepe span { animation: uyYanip .35s steps(2) 1.8s 8; }
    @keyframes uyYanip { 50% { opacity: .2; } }
    .uy-slot .makaralar { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; padding: 12px; border-radius: 18px; background: #1a0f24; box-shadow: inset 0 4px 12px rgba(0,0,0,.7); }
    .uy-slot .makara { height: 120px; border-radius: 12px; overflow: hidden; background: linear-gradient(#fff, #f1f1f6 50%, #d9d9e3); box-shadow: inset 0 10px 14px -8px rgba(0,0,0,.45), inset 0 -10px 14px -8px rgba(0,0,0,.45); }
    .uy-slot .serit { display: flex; flex-direction: column; align-items: center; font-size: 70px; line-height: 120px; animation: uyMakara var(--sure) cubic-bezier(.15,.6,.3,1.08) forwards; }
    @keyframes uyMakara { from { transform: translateY(0); } to { transform: translateY(calc(-120px * 11)); } }
    .uy-slot .isiklar { position: absolute; inset: 8px; border-radius: 24px; pointer-events: none; background: radial-gradient(circle, #fff6a0 0 3px, transparent 4px) 0 0 / 24px 24px; -webkit-mask: linear-gradient(#000, #000) content-box exclude, linear-gradient(#000, #000); mask: linear-gradient(#000, #000) content-box exclude, linear-gradient(#000, #000); padding: 6px; opacity: .9; animation: uyYanip .5s steps(2) infinite; }
    /* Balonlar */
    .uy-balonlar { position: relative; width: 560px; height: 300px; animation: uyYuksel 1.4s cubic-bezier(.2,.8,.3,1) both; }
    @keyframes uyYuksel { from { transform: translateY(700px); } }
    .uy-balon { position: absolute; width: 92px; height: 112px; border-radius: 50% 50% 48% 48% / 55% 55% 45% 45%; background: radial-gradient(circle at 32% 28%, rgba(255,255,255,.75) 0 8%, transparent 18%), radial-gradient(circle at 40% 35%, var(--r) 30%, color-mix(in srgb, var(--r) 60%, #000)); box-shadow: inset -8px -10px 18px rgba(0,0,0,.18); animation: uySallan 2.6s ease-in-out infinite; transform-origin: 50% 180%; }
    .uy-balon::after { content: ""; position: absolute; left: 50%; bottom: -9px; margin-left: -7px; border: 7px solid transparent; border-bottom-color: color-mix(in srgb, var(--r) 70%, #000); border-top: 0; }
    @keyframes uySallan { 50% { transform: rotate(6deg) translateY(-6px); } }
    .uy-ipler { position: absolute; left: 0; top: 0; width: 560px; height: 300px; overflow: visible; }
    .uy-balonlar .afis { position: absolute; left: 50%; top: 268px; transform: translateX(-50%); padding: 14px 30px; border-radius: 16px; background: #fffdf8; box-shadow: 0 16px 40px rgba(0,0,0,.4); white-space: nowrap; animation: uySallan 3.2s ease-in-out infinite; transform-origin: 50% -200%; }
    .uy-balonlar .afis .uy-m { color: #2b2230 !important; text-shadow: none !important; --yazi-gecik: .9s; }
    .uy-balonlar .afis .uy-k { color: #5a4a40 !important; }
  `);
  const sahne = document.createElement('div'); sahne.className = 'uy-sahne'; api.kok.appendChild(sahne);
  C.konum(sahne, {}, null);   // Overlay düzeninde taşınmadıysa ekranın ortasında

  // yazı tipleri: Google Fonts'tan (OBS ve panel internete çıkabiliyor); yüklenemezse Inter'e düşer
  const yuklenenFont = new Set(['Inter', 'Pixelify Sans']);
  function font(ad) {
    if (!ad || yuklenenFont.has(ad)) return; yuklenenFont.add(ad);
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(ad).replace(/%20/g, '+') + ':wght@400;600;700;800;900&display=swap';
    document.head.appendChild(l);
  }

  // varyant: miktar en az N ise o varyantın dolu alanları geçerli olur (en yüksek N kazanır)
  function ayar(u) {
    // önizlemede panelden gelen kaydedilmemiş ayar (taslak) kayıtlı ayarın önüne geçer
    const T = Object.assign({}, u.ayar || {}, ((S.tipler || {})[u.tur]) || {}, u.taslak || {});
    const m = Number(u.miktar) || 0;
    const v = (T.varyantlar || []).filter(x => x && Number(x.min) <= m && Number(x.min) > 0).sort((a, b) => Number(b.min) - Number(a.min))[0];
    if (v) for (const [k, d] of Object.entries(v)) if (k !== 'min' && d !== '' && d != null) T[k] = d;
    return T;
  }
  const degisken = (t, u) => ({ isim: u.isim, name: u.isim, miktar: u.miktar, amount: u.miktar, ay: u.ay, months: u.ay, mesaj: u.mesaj, message: u.mesaj, para: u.para, currency: u.para, ses: u.ses, sound: u.ses })[t];
  function metinHtml(T, u) {
    const anim = T.metinAnim && T.metinAnim !== 'yok' ? T.metinAnim : null;
    const harfler = s => [...String(s)].map((h, i) => `<span style="${anim ? `animation: uy-${anim} 1.2s ease-in-out ${(i * 0.06).toFixed(2)}s infinite` : ''}">${C.esc(h)}</span>`).join('');
    return String(T.metin || '').split(/(\{\w+\})/).map(p => {
      const m = p.match(/^\{(\w+)\}$/); const d = m && degisken(m[1], u);
      return m && d != null ? `<span class="uy-v" style="color:${T.altRenk}" data-cevirme>${harfler(d)}</span>` : C.esc(p);
    }).join('');
  }
  function gorselHtml(T, u) {
    const g = String((u.tur === 'ses' && T.sesGorsel !== false && u.gorselSes) || T.gorsel || '');
    if (!g && u.tur === 'ses') { const r = vurguRenk(T, u); return `<div class="uy-ik" style="color:${r};background:${r}22"><span class="uy-emoji">${C.esc(u.ikon || '🔊')}</span></div>`; }
    if (!g) { const [renk, yol] = IKON[u.tur] || IKON.abone; return `<div class="uy-ik" style="color:${renk};background:${renk}22"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${yol}</svg></div>`; }
    return /\.(webm|mp4)(\?|$)/i.test(g) ? `<video src="${C.esc(g)}" autoplay muted loop playsinline></video>` : `<img src="${C.esc(g)}" alt="">`;
  }



  // ses alımı stilleri: görsel/simge + yazı, stiline göre sahne
  const SES_STILLER = ['ses-esitleyici', 'ses-plak', 'ses-hoparlor', 'ses-balon', 'ses-dalga', 'ses-radyo'];
  function sesStilHtml(stil, g, yazi) {
    if (stil === 'ses-esitleyici') return `<div class="ses-sg">${g}</div><div class="ses-yazi">${yazi}<div class="ses-esit">${Array.from({ length: 14 }, (_, i) => `<i style="animation-delay:${(-(i * 0.37) % 0.9).toFixed(2)}s;animation-duration:${(0.55 + (i * 7 % 5) * 0.12).toFixed(2)}s"></i>`).join('')}</div></div>`;
    if (stil === 'ses-plak') return `<div class="ses-plak">${g}</div><div class="ses-yazi">${yazi}</div>`;
    if (stil === 'ses-hoparlor') return `<div class="ses-hop"><span class="kutu"><b></b><b></b></span><span class="dalga"></span><span class="dalga"></span><span class="dalga"></span>${g}</div><div class="ses-yazi">${yazi}</div>`;
    if (stil === 'ses-balon') return `<div class="ses-bln-g">${g}</div><div class="ses-balon"><span class="notlar">♪</span>${yazi}</div>`;
    if (stil === 'ses-dalga') { const d = 'M0 28 Q12.5 6 25 28 T50 28 T75 28 T100 28 T125 28 T150 28 T175 28 T200 28 T225 28 T250 28 T275 28 T300 28 T325 28 T350 28 T375 28 T400 28 T425 28 T450 28 T475 28 T500 28 T525 28 T550 28 T575 28 T600 28 T625 28 T650 28 T675 28 T700 28'; return `<div class="ses-serit-ust">${g}<div class="ses-yazi">${yazi}</div></div><svg class="ses-dalga-svg" viewBox="0 0 600 56" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="var(--vurgu)" stroke-width="4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2" transform="translate(0 4)"/></svg>`; }
    return `<div class="ses-radyo"><div class="ses-izgara">${g}</div><div class="ses-ekran">${yazi}<div class="ses-kadran"></div></div></div>`;
  }

  // animasyonlu sahneler: metin sahnenin içinde, açılış animasyonundan sonra belirir
  const SAHNELI = ['zarf', 'sandik', 'slot', 'balon'];
  const SLOT_SIMGE = { abone: '⭐', hediye: '🎁', takip: '💖', raid: '🚀', bagis: '💰', kicks: '💎', ses: '🔊' };
  function sahneHtml(stil, T, u, yazi) {
    if (stil === 'zarf') return `<div class="uy-zarf"><div class="govde"></div><div class="mektup">${yazi}</div><div class="on"></div><div class="kapak"></div><div class="muhur">♥</div></div>`;
    if (stil === 'sandik') return `<div class="uy-sandik"><div class="isik"></div><div class="ic"></div><div class="alt"></div><div class="kapak"></div><div class="kilit"></div></div>${yazi}`;
    if (stil === 'slot') {
      const hedef = SLOT_SIMGE[u.tur] || '⭐', karisik = ['🍒', '🔔', '7️⃣', '🍋', '💎', '⭐', '🍀', '🎁', '💖', '🍇'];
      const serit = i => `<div class="serit" style="--sure:${1.1 + i * 0.45}s">${Array.from({ length: 11 }, (_, k) => `<span>${karisik[(k * 3 + i * 4) % karisik.length]}</span>`).join('')}<span>${hedef}</span></div>`;
      return `<div class="uy-slot"><div class="tepe"><span>JACKPOT</span></div><div class="makaralar">${[0, 1, 2].map(i => `<div class="makara">${serit(i)}</div>`).join('')}</div><div class="isiklar"></div></div>${yazi}`;
    }
    const renkler = [T.altRenk || '#ff4f8b', '#ffd23f', '#4cc2ff', '#ff6fa5', '#53fc18', '#b36bff', '#ff8a3d'];
    const yer = [[40, 40], [130, 0], [225, 30], [320, -6], [410, 34], [90, 90], [370, 92]];
    const ipler = yer.map(([x, y]) => `<path d="M${x + 46} ${y + 118} Q${(x + 46 + 280) / 2 + (x < 280 ? -20 : 20)} ${(y + 118 + 268) / 2} 280 268" stroke="rgba(255,255,255,.75)" stroke-width="2" fill="none"/>`).join('');
    return `<div class="uy-balonlar"><svg class="uy-ipler" viewBox="0 0 560 300" aria-hidden="true">${ipler}</svg>${yer.map(([x, y], i) => `<span class="uy-balon" style="left:${x}px;top:${y}px;--r:${renkler[i % renkler.length]};animation-delay:${(-i * 0.37).toFixed(2)}s"></span>`).join('')}<div class="afis">${yazi}</div></div>`;
  }

  // sahnelere parçacık: sandıktan altın, slotta jeton, balonda konfeti
  function parcaFirlat(el, isaretler, n, gecik, kaynak) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span'); p.textContent = isaretler[i % isaretler.length];
      p.style.cssText = `position:absolute;left:50%;top:${kaynak};font-size:${22 + Math.random() * 18}px;pointer-events:none;z-index:9`;
      el.style.position = 'relative'; el.appendChild(p);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 180 + Math.random() * 260;
      p.animate([{ transform: 'translate(-50%,0) scale(.3)', opacity: 0 }, { transform: `translate(calc(-50% + ${Math.cos(a) * v * 0.6}px), ${Math.sin(a) * v * 0.6}px) scale(1)`, opacity: 1, offset: 0.35 }, { transform: `translate(calc(-50% + ${Math.cos(a) * v}px), ${Math.sin(a) * v + 220}px) rotate(${(Math.random() - 0.5) * 540}deg) scale(.8)`, opacity: 0 }], { duration: 1700 + Math.random() * 700, delay: gecik + i * 25, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' });
    }
  }
  const parcaSahne = {
    sandik: el => parcaFirlat(el, ['🪙', '✨', '💎', '🪙'], 26, 1000, '120px'),
    slot: el => parcaFirlat(el, ['🪙', '🪙', '✨'], 30, 2000, '150px'),
    balon: el => parcaFirlat(el, ['🎉', '✨', '🎊'], 14, 1100, '200px'),
    zarf: el => parcaFirlat(el, ['💌', '✨', '💖'], 12, 1200, '160px')
  };

  // modern stil: süre çubuğu ve girişte vurgu renginde parçacıklar
  function modernSus(el, sure) {
    const bar = document.createElement('div'); bar.className = 'uy-sure'; bar.innerHTML = '<i></i>'; el.appendChild(bar);
    bar.firstChild.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: sure, delay: 300, easing: 'linear', fill: 'both' });
    for (let i = 0; i < 16; i++) {
      const p = document.createElement('i'); p.className = 'uy-parca'; el.appendChild(p);
      const aci = Math.random() * Math.PI * 2, uz = 90 + Math.random() * 170;
      p.animate([{ transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(aci) * uz}px), calc(-50% + ${Math.sin(aci) * uz}px)) scale(.3) rotate(${Math.random() * 360}deg)`, opacity: 0 }],
        { duration: 900 + Math.random() * 600, delay: 250, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'both' });
    }
  }

  const vurguRenk = (T, u) => (u.tur === 'ses' && T.sesRenk !== false && u.renk) ? u.renk : (T.altRenk || '#53fc18');
  function sesCal(url, seviye, k = aktif) {
    return new Promise(res => {
      if (window.CHATPARK_SESSIZ && !(k && k.u && k.u.sesli)) return res();
      const a = new Audio(url); a.volume = Math.max(0, Math.min(1, seviye));
      const bitti = () => res(); a.onended = bitti; a.onerror = bitti;
      a.play().catch(bitti); k && (k.sesler = (k.sesler || []).concat(a));
    });
  }

  // Özel HTML (başkasından içe aktarılan uyarı da olabilir): yalnızca görünüm kalır, çalışan kod (script, on… olayları, javascript: adresleri) atılır.
  // Bu sayfa Chatpark'ın kendi adresinde çalıştığı için içine kod sızarsa panele erişebilirdi.
  function guvenliHtml(h) {
    const t = document.createElement('template'); t.innerHTML = String(h || '');
    t.content.querySelectorAll('script,iframe,frame,object,embed,link,meta,base,form,input,textarea,button,select,frameset,applet,portal').forEach(e => e.remove());
    for (const e of t.content.querySelectorAll('*')) for (const a of [...e.attributes]) {
      const ad = a.name.toLowerCase(), v = String(a.value || '').replace(/[\u0000-\u0020]/g, '').toLowerCase();
      if (ad.startsWith('on') || ad === 'srcdoc' || ad === 'formaction' || (/^(href|src|xlink:href|action|data|poster|background)$/.test(ad) && /^(javascript|vbscript|data:text\/html)/.test(v))) e.removeAttribute(a.name);
    }
    const d = document.createElement('div'); d.appendChild(t.content); return d.innerHTML;
  }
  function goster(u, k = aktif, hedef = sahne) {
    const T = ayar(u), genel = Number(S.genelSes) || 1;
    font(T.font);
    const golge = Math.max(0, Math.min(100, Number(T.golge) || 0)) / 100;
    const el = document.createElement('div');
    el.className = `uy ${T.yerlesim || 'ust'} ${T.stil || 'kompakt'}`;
    el.style.setProperty('--vurgu', vurguRenk(T, u));
    const mesaj = u.mesaj && !T.mesajGizle ? `<span class="uy-k" style="color:${vurguRenk(T, u)}" data-cevirme>${C.esc(u.mesaj)}</span>` : '';
    const icerik = T.ozelKod && T.html
      ? `<style>${String(T.css || '').replace(/<\/style/gi, '')}</style>` + guvenliHtml(String(T.html).replace(/\{(\w+)\}/g, (_, k) => C.esc(degisken(k, u) ?? '')))
      : `<div class="uy-g">${gorselHtml(T, u)}</div><div class="uy-m" style="color:${T.ustRenk};font-size:${Number(T.boy) || 36}px;font-family:'${C.esc(T.font || 'Inter')}',Inter,sans-serif;text-shadow:0 3px 8px rgba(0,0,0,${golge}),0 0 2px rgba(0,0,0,${golge});transform:translate(${Number(T.yatay) || 0}px,${Number(T.dikey) || 0}px);opacity:0">${T.stil === 'modern' ? `<div class="uy-etiket">${C.esc(ETIKET[u.tur] || '')}</div>` : ''}${metinHtml(T, u)}${mesaj}</div>`;
    const sahneli = !T.ozelKod && SAHNELI.includes(T.stil) && u.tur !== 'ses';
    const sesStil = !T.ozelKod && u.tur === 'ses' && SES_STILLER.includes(T.stil);
    if (sesStil) {
      el.className = `uy ses-stil s-${T.stil}`;
      const yazi = `<div class="uy-m" style="color:${T.ustRenk};font-size:${Number(T.boy) || 36}px;font-family:'${C.esc(T.font || 'Inter')}',Inter,sans-serif;text-shadow:0 3px 8px rgba(0,0,0,${golge})">${metinHtml(T, u)}${mesaj}</div>`;
      el.innerHTML = sesStilHtml(T.stil, `<div class="uy-g">${gorselHtml(T, u)}</div>`, yazi);
    } else if (sahneli) {
      el.className = `uy sahneli s-${T.stil}`;
      const yazi = `<div class="uy-m" style="--boy:${Number(T.boy) || 36}px;color:${T.ustRenk};font-size:${Number(T.boy) || 36}px;font-family:'${C.esc(T.font || 'Inter')}',Inter,sans-serif;text-shadow:0 3px 8px rgba(0,0,0,${golge});${T.stil === 'slot' ? '--yazi-gecik:2.1s;' : ''}">${metinHtml(T, u)}${mesaj}</div>`;
      el.innerHTML = sahneHtml(T.stil, T, u, yazi);
    } else
    el.innerHTML = (T.ozelKod && !T.html && T.css ? `<style>${String(T.css).replace(/<\/style/gi, '')}</style>` : '') + icerik;
    let kap = el;
    if (u.tur === 'ses') {   // kendi köşesinde, ölçekli
      const kk = T.konum || 'sag-alt';
      hedef.style.justifyContent = kk.includes('sol') ? 'flex-start' : kk.includes('sag') ? 'flex-end' : 'center';
      hedef.style.alignItems = kk.includes('ust') ? 'flex-start' : kk.includes('alt') ? 'flex-end' : 'center';
      kap = document.createElement('div'); kap.className = 'uy-ses-kap';
      kap.style.transform = `scale(${Math.max(.3, Math.min(2, (Number(T.olcek) || 70) / 100))})`;
      kap.style.transformOrigin = `${kk.includes('sol') ? 'left' : kk.includes('sag') ? 'right' : 'center'} ${kk.includes('ust') ? 'top' : kk.includes('alt') ? 'bottom' : 'center'}`;
      kap.appendChild(el);
    }
    hedef.innerHTML = ''; hedef.appendChild(kap);
    const sure = Math.max(1, Number(T.sure) || 6) * 1000;
    if (T.stil === 'modern' && !T.ozelKod) modernSus(el, sure);
    const kf = sahneli ? ANIM.zoomIn : ANIM[T.animasyon] || ANIM.zoomIn;
    if (sahneli && parcaSahne[T.stil]) parcaSahne[T.stil](el);
    el.animate(kf, { duration: 900, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
    // metin: ayarlanan aralıkta görünür
    const m = el.querySelector('.uy-m');
    if (m) {
      const bas = Math.max(0, Number(T.gorunumBas) || 0), son = Math.max(bas + 300, Number(T.gorunumSon) || sure);
      k.zaman.push(setTimeout(() => { m.style.opacity = 1; }, bas));
      if (u.tur !== 'ses') k.zaman.push(setTimeout(() => { m.style.opacity = 0; }, Math.min(son, sure)));
    }
    // ses alımı: uyarının sesi izleyicinin aldığı ses; ekranda en az "süre", ses uzunsa bitene kadar (üst sınır: sesin en uzun süresi)
    if (u.tur === 'ses') {
      const tavan = Math.max(1, Number(u.enUzun) || 10) * 1000;
      const sesBitti = u.sesUrl ? Promise.race([sesCal(u.sesUrl, (Number(u.sesSeviye) || .8) * genel, k), new Promise(r => k.zaman.push(setTimeout(r, tavan)))]) : new Promise(r => k.zaman.push(setTimeout(r, window.CHATPARK_SESSIZ ? 2500 : 0)));
      return Promise.all([new Promise(r => k.zaman.push(setTimeout(r, sure))), sesBitti]).then(() => new Promise(r => {
        (k.sesler || []).forEach(a => { try { a.pause(); } catch (e) {} });
        const a = el.animate(kf, { duration: 600, direction: 'reverse', easing: 'ease-in', fill: 'both' }); a.onfinish = r; k.zaman.push(setTimeout(r, 700));
      }));
    }
    // ses, ardından sesli okuma; uyarı en az "uyarı süresi" kadar, okuma uzunsa onun bitişine kadar kalır
    const sv = Number.isFinite(Number(T.sesSeviye)) ? Number(T.sesSeviye) : .3;
    const sesBitti = T.ses ? sesCal(T.ses, sv * genel, k) : (window.CHATPARK_SESSIZ ? Promise.resolve() : (sentez(VARS_SES[u.tur] || 'nadir'), new Promise(r => setTimeout(r, 900))));
    const okuma = sesBitti.then(() => u.ttsUrl ? sesCal(u.ttsUrl, genel, k) : null);
    return Promise.all([new Promise(r => k.zaman.push(setTimeout(r, sure))), okuma]).then(() => new Promise(r => {
      const a = el.animate(kf, { duration: 600, direction: 'reverse', easing: 'ease-in', fill: 'both' }); a.onfinish = r; k.zaman.push(setTimeout(r, 700));
    }));
  }

  async function sira() {
    if (aktif || !kuyruk.length) return;
    const u = kuyruk.shift();
    aktif = { u, zaman: [], sesler: [] };
    try { await Promise.race([goster(u), new Promise(r => { aktif.atla = r; })]); } catch (e) { /* bir uyarı bozuksa sıradakine geç */ }
    temizle();
    bekle = setTimeout(() => { bekle = null; sira(); }, Math.max(0, Number(S.aralik) || 0) * 1000);
  }
  // ses alımı: sıraya girmez, kendi şeridinde hemen çıkar (diğer uyarıyla üst üste binmez: kendi köşesinde)
  const sesSahne = document.createElement('div'); sesSahne.className = 'uy-sahne uy-ses-sahne'; api.kok.appendChild(sesSahne);
  let sesK = null;
  function sesTemizle() { if (sesK) { sesK.zaman.forEach(clearTimeout); (sesK.sesler || []).forEach(a => { try { a.pause(); } catch (e) {} }); if (sesK.atla) sesK.atla(); } sesK = null; sesSahne.innerHTML = ''; }
  async function sesUyari(u) {
    sesTemizle();
    const k = sesK = { u, zaman: [], sesler: [] };
    try {
      if (u.gizli) {   // ekranda gösterme kapalı: sadece ses
        if (u.sesUrl) await Promise.race([sesCal(u.sesUrl, (Number(u.sesSeviye) || .8) * (Number(S.genelSes) || 1), k), new Promise(r => k.zaman.push(setTimeout(r, Math.max(1, Number(u.enUzun) || 10) * 1000)))]);
      } else await Promise.race([goster(u, k, sesSahne), new Promise(r => { k.atla = r; })]);
    } catch (e) { /* bozuk ses uyarısı diğerlerini etkilemesin */ }
    if (sesK === k) sesTemizle();
  }
  function temizle() {
    if (aktif) { aktif.zaman.forEach(clearTimeout); (aktif.sesler || []).forEach(a => { try { a.pause(); } catch (e) {} }); }
    aktif = null; sahne.innerHTML = '';
  }

  // panelin "Önizle" düğmesi: yalnızca önizleme çerçevesinde, sıraya girmeden hemen oynar
  if (window.CHATPARK_SESSIZ) addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data || e.data.chatpark !== 'uyariOnizle' || !e.data.u) return;
    const u = Object.assign({}, e.data.u, { taslak: e.data.taslak || null, sesli: !!e.data.sesli });
    if (u.tur === 'ses') { u.ayar = Object.assign({}, u.ayar || {}, u.taslak || {}); sesUyari(u); return; }
    kuyruk = []; if (aktif && aktif.atla) aktif.atla(); clearTimeout(bekle); bekle = null;
    setTimeout(() => { kuyruk.unshift(u); sira(); }, 60);
  });

  return {
    onGame(pub) { S = pub.settings || {}; },
    onEvent(type, data) {
      if (type === 'uyari') { if (kuyruk.length >= (Number(S.kuyrukSinir) || 30)) kuyruk.shift(); kuyruk.push(data); if (!bekle) sira(); }
      if (type === 'sesUyari') sesUyari(data);
      if (type === 'sesDur') sesTemizle();
      if (type === 'atla' && aktif && aktif.atla) aktif.atla();
      if (type === 'temizle') { kuyruk = []; if (aktif && aktif.atla) aktif.atla(); sesTemizle(); }
    }
  };
});
