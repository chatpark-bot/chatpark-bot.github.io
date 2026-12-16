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
    const kf = ANIM[T.animasyon] || ANIM.zoomIn;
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
