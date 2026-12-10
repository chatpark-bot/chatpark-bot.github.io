// Yayın ekranları (overlay): tam ekran Başlıyor / Ara / Bitti / Sohbet / Teknik ekranı.
// /overlay/yayin-ekrani?ekran=basliyor → OBS sahnesindeki kaynak: o ekranı hep gösterir.
// /overlay (ana kaynak) → panelden açılan ekranı oyunların üstünde gösterir (OBS sahneleri kullanılmıyorsa).
// ?onizleme=1 → düzenleme ekranındaki önizleme: boş alanlar örnek verilerle dolar.
Chatpark.register('yayin-ekrani', function (api) {
  const C = window.ChatparkWidget;
  const q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new Map(); } })();
  const sabit = q.get('ekran'), onizleme = !!window.CHATPARK_SESSIZ;
  let S = {}, O = {}, sonCiz = '', sonEkran = null;
  const gecmis = [];   // ekran yeniden çizilince sohbet kaybolmasın
  const ORNEK = { sohbet: [['deniz', 'Selam herkese! 👋'], ['elif', 'Bu akşam ne oynuyoruz?'], ['mert', 'Hype 🔥🔥🔥'], ['zeynep', 'Geldim geldim'], ['kaan', 'GG dünkü yayın efsaneydi']], takip: 'yeni_takipci', abone: 'sadik_izleyici', calan: { ad: 'Şarkı adı', sanatci: 'Sanatçı' }, oturum: { takip: ['ayse', 'burak', 'ceren', 'deniz'], abone: ['elif', 'mert'], hediye: ['comert_izleyici'] } };
  const fontlar = document.createElement('link');
  fontlar.rel = 'stylesheet';
  fontlar.href = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Poppins:wght@500;700;800&family=Space+Grotesk:wght@500;700&family=Montserrat:wght@500;800&family=Oswald:wght@500;700&display=swap';
  document.head.appendChild(fontlar);
  const SOSYAL = {
    kick: ['Kick', '<path d="M4 3h5v5h2V6h2V3h7v6h-2v2h-2v2h2v2h2v6h-7v-3h-2v-2H9v5H4z"/>'],
    discord: ['Discord', '<path d="M19.3 5.3A16.6 16.6 0 0 0 15.2 4l-.5 1a15.4 15.4 0 0 0-5.4 0l-.5-1a16.6 16.6 0 0 0-4.1 1.3C2.1 9.2 1.4 13 1.8 16.7a16.7 16.7 0 0 0 5 2.5l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 10.4 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.6 16.6 0 0 0 5-2.5c.5-4.3-.8-8.1-2.5-11.4zM8.5 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm7 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/>'],
    youtube: ['YouTube', '<path d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12a31 31 0 0 0 .4 3.8 3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .4-3.8 31 31 0 0 0-.4-3.8zM10 15V9l5.2 3z"/>'],
    instagram: ['Instagram', '<path d="M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM12 3.8c2.7 0 3 0 4 .1 2.6.1 3.9 1.4 4 4 .1 1 .1 1.4.1 4.1s0 3-.1 4c-.1 2.6-1.4 3.9-4 4-1 .1-1.3.1-4 .1s-3 0-4-.1c-2.6-.1-3.9-1.4-4-4C3.9 15 3.8 14.7 3.8 12s0-3 .1-4c.1-2.6 1.4-3.9 4-4 1-.2 1.4-.2 4.1-.2z"/>'],
    tiktok: ['TikTok', '<path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z"/>'],
    x: ['X', '<path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.9 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.3 4.7H5.5z"/>']
  };
  C.stil('yayin-ekrani', `
    @font-face { font-family: "Pixelify Sans"; font-weight: 700; src: url(/demo/admin/fonts/pixelify-sans-latin-700-normal.woff2) format("woff2"); }
    @font-face { font-family: "Pixelify Sans"; font-weight: 700; src: url(/demo/admin/fonts/pixelify-sans-latin-ext-700-normal.woff2) format("woff2"); unicode-range: U+0100-024F, U+0131, U+011E-011F, U+015E-015F, U+0130; }
    #katman > [data-widget="uyarilar"] { z-index: 950; }
    .ye { position: absolute; inset: 0; overflow: hidden; color: var(--y); --v: #53fc18; --v2: #ffcc3d; --z: #0b0d14; --y: #f3f5fa; background: var(--z); }
    .ye.gir { animation: yeGir .6s ease both; }
    @keyframes yeGir { from { opacity: 0; } to { opacity: 1; } }
    .ye-zemin { position: absolute; inset: 0; }
    .ye-zemin.izgara { background-image: linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px); background-size: 64px 64px; }
    .ye-zemin.noktalar { background-image: radial-gradient(rgba(255,255,255,.18) 2px, transparent 2.5px); background-size: 40px 40px; }
    .ye.hareket .ye-zemin.izgara, .ye.hareket .ye-zemin.noktalar { animation: yeKay 30s linear infinite; }
    @keyframes yeKay { to { background-position: 64px 64px, 64px 64px; } }
    .ye-zemin.dalga svg { position: absolute; left: -10%; width: 120%; height: 460px; bottom: -40px; }
    .ye-zemin.dalga path { fill: var(--v); }
    .ye-zemin.dalga .d1 { opacity: .3; } .ye-zemin.dalga .d2 { opacity: .18; fill: var(--v2); }
    .ye.hareket .ye-zemin.dalga .d1 { animation: yeDalga 14s ease-in-out infinite alternate; }
    .ye.hareket .ye-zemin.dalga .d2 { animation: yeDalga 18s ease-in-out infinite alternate-reverse; }
    @keyframes yeDalga { to { transform: translateX(-6%); } }
    .ye-zemin.isik i { position: absolute; width: 900px; height: 900px; border-radius: 50%; background: var(--v); filter: blur(160px); opacity: .3; }
    .ye-zemin.isik i:nth-child(2) { right: -300px; bottom: -400px; background: var(--v2); opacity: .2; }
    .ye.hareket .ye-zemin.isik i { animation: yeHare 20s ease-in-out infinite alternate; }
    .ye.hareket .ye-zemin.isik i:nth-child(2) { animation-duration: 26s; }
    @keyframes yeHare { to { transform: translate(260px, 160px) scale(1.15); } }
    /* tema desenleri */
    .ye-zemin.altigen { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='98' viewBox='0 0 56 98'%3E%3Cpath d='M28 66L0 50V16L28 0l28 16v34L28 66zm0 32L0 82V66l28 16 28-16v16L28 98z' fill='none' stroke='%23fff' stroke-opacity='.09' stroke-width='1.5'/%3E%3C/svg%3E"); background-size: 56px 98px; }
    .ye-zemin.altigen::after { content: ''; position: absolute; inset: 0; background: radial-gradient(60% 60% at 80% 20%, color-mix(in srgb, var(--v) 22%, transparent), transparent 70%); }
    .ye.hareket .ye-zemin.altigen { animation: yeKay 40s linear infinite; }
    .ye-zemin.hiz { overflow: hidden; background: linear-gradient(115deg, transparent 0 38%, color-mix(in srgb, var(--v) 14%, transparent) 38% 52%, transparent 52%); }
    .ye-zemin.hiz i { position: absolute; height: 3px; border-radius: 3px; background: linear-gradient(90deg, transparent, var(--v)); opacity: .55; transform: skewX(-30deg); }
    .ye.hareket .ye-zemin.hiz i { animation: yeHiz var(--s, 1.6s) linear infinite; }
    @keyframes yeHiz { from { transform: translateX(-60vw) skewX(-30deg); } to { transform: translateX(130vw) skewX(-30deg); } }
    .ye-zemin.dama { background: conic-gradient(rgba(255,255,255,.05) 25%, transparent 0 50%, rgba(255,255,255,.05) 0 75%, transparent 0) 0 0 / 80px 80px; }
    .ye-zemin.dama::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 36px; background: conic-gradient(#fff 25%, #111 0 50%, #fff 0 75%, #111 0) 0 0 / 36px 36px; opacity: .75; }
    .ye-zemin.saha { background: radial-gradient(circle at 50% 50%, transparent 160px, rgba(255,255,255,.1) 161px 165px, transparent 166px), linear-gradient(90deg, transparent calc(50% - 2px), rgba(255,255,255,.1) 0 calc(50% + 2px), transparent 0), repeating-linear-gradient(90deg, rgba(255,255,255,.025) 0 120px, transparent 120px 240px); }
    .ye-zemin.saha::after { content: ''; position: absolute; inset: 60px; border: 4px solid rgba(255,255,255,.1); }
    .ye-zemin.yildiz { background-image: radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 70% 80%, #fff, transparent), radial-gradient(2px 2px at 40% 70%, #fff, transparent), radial-gradient(1px 1px at 85% 25%, #fff, transparent), radial-gradient(1.5px 1.5px at 55% 15%, #fff, transparent); background-size: 360px 360px; opacity: .8; }
    .ye-zemin.yildiz::after { content: ''; position: absolute; inset: 0; background: radial-gradient(50% 60% at 75% 30%, color-mix(in srgb, var(--v) 28%, transparent), transparent 70%), radial-gradient(40% 50% at 15% 85%, color-mix(in srgb, var(--v2) 22%, transparent), transparent 70%); }
    .ye.hareket .ye-zemin.yildiz { animation: yeYildiz 90s linear infinite; }
    @keyframes yeYildiz { to { background-position: 360px 720px; } }
    .ye-zemin.sakura { overflow: hidden; background: radial-gradient(70% 80% at 85% 10%, color-mix(in srgb, var(--v) 20%, transparent), transparent 70%); }
    .ye-zemin.sakura i { position: absolute; top: -40px; width: 18px; height: 14px; border-radius: 14px 0 14px 0; background: var(--v); opacity: .7; }
    .ye.hareket .ye-zemin.sakura i { animation: yeYaprak var(--s, 12s) linear infinite; }
    @keyframes yeYaprak { to { transform: translate(-260px, 1180px) rotate(540deg); } }
    .ye-zemin.tarama { background: repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 2px, transparent 2px 4px), radial-gradient(80% 90% at 50% 50%, color-mix(in srgb, var(--v) 14%, transparent), rgba(0,0,0,.6)); }
    .ye-zemin.tarama::after { content: ''; position: absolute; left: 0; right: 0; height: 160px; background: linear-gradient(transparent, rgba(255,255,255,.06), transparent); }
    .ye.hareket .ye-zemin.tarama::after { animation: yeTara 6s linear infinite; }
    @keyframes yeTara { from { top: -160px; } to { top: 100%; } }
    .ye-zemin.piksel { background: conic-gradient(color-mix(in srgb, var(--v) 12%, transparent) 25%, transparent 0 50%, color-mix(in srgb, var(--v2) 10%, transparent) 0 75%, transparent 0) 0 0 / 96px 96px; image-rendering: pixelated; }
    .ye.hareket .ye-zemin.piksel { animation: yeKay 40s steps(40) infinite; }
    .ye-zemin.sis { overflow: hidden; background: radial-gradient(120% 70% at 50% 120%, color-mix(in srgb, var(--v) 25%, transparent), transparent 60%); }
    .ye-zemin.sis i { position: absolute; bottom: -120px; width: 1100px; height: 380px; border-radius: 50%; background: rgba(255,255,255,.07); filter: blur(60px); }
    .ye.hareket .ye-zemin.sis i { animation: yeSis var(--s, 30s) ease-in-out infinite alternate; }
    @keyframes yeSis { to { transform: translateX(600px); } }
    .ye-zemin.gorsel img, .ye-zemin.gorsel video { width: 100%; height: 100%; object-fit: cover; }
    .ye-zemin.gorsel b { position: absolute; inset: 0; background: #000; }
    .ye-icerik { position: absolute; inset: 0; display: flex; gap: 56px; padding: 96px 110px 170px; box-sizing: border-box; }
    .ye-icerik.ters { flex-direction: row-reverse; }
    .ye-orta { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 24px; font-family: var(--fg); }
    .ye-orta.ortala { align-items: center; text-align: center; }
    .ye-orta.yazisiz .ye-logo, .ye-orta.yazisiz .ye-ek, .ye-orta.yazisiz .ye-baslik, .ye-orta.yazisiz .ye-alt, .ye-orta.yazisiz .ye-sonraki { display: none; }
    .ye-orta.yazisiz { justify-content: flex-end; }
    .ye-logo { object-fit: contain; max-width: 520px; }
    .ye-ek { align-self: flex-start; font-size: 24px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--z); background: var(--v); padding: 8px 18px; border-radius: 10px; }
    .ye-orta.ortala .ye-ek { align-self: center; }
    .ye-baslik { line-height: .95; font-weight: 800; letter-spacing: -.01em; margin: 0; overflow-wrap: normal; word-break: keep-all; font-family: var(--fb); max-width: 100%; }
    .ye-baslik.ince { font-weight: 400; letter-spacing: .02em; }
    .ye-alt { font-size: 40px; font-weight: 500; opacity: .82; margin: 0; max-width: 1100px; }
    .ye-sayac { display: flex; align-items: center; gap: 22px; margin-top: 14px; }
    .ye-orta.ortala .ye-sayac { flex-direction: column; gap: 14px; }
    .ye-sayac[hidden] { display: none !important; }
    .ye-sayac b { font-size: 120px; font-weight: 800; font-variant-numeric: tabular-nums; color: var(--v); line-height: 1; font-family: var(--fb); }
    .ye-sayac.kompakt b { font-size: 64px; }
    .ye-sayac span { font-size: 26px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; opacity: .7; }
    .ye-cizgi { height: 8px; width: 520px; max-width: 100%; border-radius: 8px; background: rgba(255,255,255,.12); overflow: hidden; margin-top: 10px; }
    .ye-cizgi i { display: block; height: 100%; background: var(--v); border-radius: 8px; transition: width 1s linear; }
    .ye-sonraki { font-size: 30px; font-weight: 700; color: var(--v2); margin: 0; }
    .ye-alt-bar { position: absolute; left: 110px; right: 110px; bottom: 54px; display: flex; gap: 18px; align-items: center; flex-wrap: wrap; }
    .ye-alt-bar .ara { flex: 1; }
    .ye-kart { display: flex; align-items: center; gap: 16px; padding: 16px 22px; border-radius: 18px; background: rgba(255,255,255,.07); font-size: 24px; max-width: 600px; }
    .ye.kenar .ye-kart, .ye.kenar .ye-sohbet { border: 1px solid rgba(255,255,255,.12); }
    .ye-kart small { display: block; font-size: 15px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: var(--v); margin-bottom: 4px; }
    .ye-kart b { font-weight: 700; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ye-kart img { width: 58px; height: 58px; border-radius: 10px; object-fit: cover; }
    .ye-kart .nokta { width: 14px; height: 14px; border-radius: 50%; background: var(--v); flex-shrink: 0; }
    .ye-sosyal { display: flex; gap: 12px; flex-wrap: wrap; }
    .ye-sosyal span { display: flex; align-items: center; gap: 10px; padding: 12px 18px; border-radius: 14px; background: rgba(255,255,255,.07); font-size: 22px; font-weight: 600; }
    .ye.kenar .ye-sosyal span { border: 1px solid rgba(255,255,255,.12); }
    .ye-sosyal svg { width: 26px; height: 26px; fill: var(--v); flex-shrink: 0; }
    .ye-sohbet { width: 560px; flex-shrink: 0; align-self: stretch; display: flex; flex-direction: column; border-radius: 28px; background: rgba(8,10,16,.62); backdrop-filter: blur(12px); overflow: hidden; }
    .ye-sohbet h3 { margin: 0; padding: 24px 28px; font-size: 22px; letter-spacing: .14em; text-transform: uppercase; color: var(--v); border-bottom: 1px solid rgba(255,255,255,.08); }
    .ye-mesajlar { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; gap: 12px; padding: 22px 26px; overflow: hidden; font-size: 27px; line-height: 1.35; }
    .ye-mesajlar div { animation: yeMesaj .35s ease both; word-break: break-word; }
    .ye-mesajlar b { margin-right: 8px; }
    .ye-mesajlar .cw-emote { height: 34px; vertical-align: middle; }
    .ye-mesajlar .bos { opacity: .5; font-size: 22px; }
    @keyframes yeMesaj { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
    .ye-tesekkur { display: flex; gap: 48px; margin-top: 10px; flex-wrap: wrap; }
    .ye-orta.ortala .ye-tesekkur { justify-content: center; }
    .ye-tesekkur div { min-width: 240px; }
    .ye-tesekkur h4 { margin: 0 0 10px; font-size: 20px; letter-spacing: .14em; text-transform: uppercase; color: var(--v); }
    .ye-tesekkur p { margin: 0; font-size: 28px; line-height: 1.45; max-width: 520px; }
    .ye-ucan { position: absolute; bottom: -80px; font-size: 64px; animation: yeUc 6s ease-in forwards; pointer-events: none; z-index: 5; }
    .ye-ucan img { width: 72px; height: 72px; object-fit: contain; }
    @keyframes yeUc { 0% { transform: translateY(0) rotate(0); opacity: 0; } 10% { opacity: 1; } 100% { transform: translateY(-1250px) rotate(25deg); opacity: 0; } }
  `);
  const kok = api.kok; kok.style.zIndex = '900';
  const kutu = document.createElement('div'); kok.appendChild(kutu);

  const hangiEkran = () => sabit || (O.aktif && !O.aktif.obs ? O.aktif.ekran : null);
  const ayar = (e, k) => S[e + k];
  const fontYigin = f => `'${String(f || 'Inter').replace(/'/g, '')}', Inter, sans-serif`;
  function zeminHtml(e) {
    // ekrana özel kendi tasarımın (ör. Canva'da hazırladığın görsel) genel arka planın yerine geçer
    const ozel = e && S[e + 'Gorsel'];
    if (ozel) { const v = /\.(webm|mp4)(\?|$)/i.test(ozel); return `<div class="ye-zemin gorsel">${v ? `<video src="${C.esc(ozel)}" autoplay muted loop playsinline></video>` : `<img src="${C.esc(ozel)}" alt="">`}</div>`; }
    const d = S.desen || 'izgara', guc = Math.max(0, Math.min(100, Number(S.desenGuc ?? 50))) / 50;
    if (d === 'gorsel' && S.arkaGorsel) {
      const v = /\.(webm|mp4)(\?|$)/i.test(S.arkaGorsel), bl = Number(S.bulanik) || 0;
      const st = bl ? ` style="filter:blur(${bl}px);transform:scale(1.06)"` : '';
      return `<div class="ye-zemin gorsel">${v ? `<video src="${C.esc(S.arkaGorsel)}" autoplay muted loop playsinline${st}></video>` : `<img src="${C.esc(S.arkaGorsel)}" alt=""${st}>`}<b style="opacity:${(Number(S.karartma) || 0) / 100}"></b></div>`;
    }
    const op = ` style="opacity:${Math.min(2, guc)}"`;
    if (d === 'dalga') return `<div class="ye-zemin dalga"${op}><svg viewBox="0 0 1200 300" preserveAspectRatio="none"><path class="d1" d="M0 160 C200 100 400 220 600 160 S1000 100 1200 160 V300 H0Z"/><path class="d2" d="M0 200 C250 140 450 260 700 200 S1050 150 1200 210 V300 H0Z"/></svg></div>`;
    if (d === 'isik') return `<div class="ye-zemin isik"${op}><i style="left:-300px;top:-350px"></i><i></i></div>`;
    // tema desenleri (sabit tohumla: her çizimde aynı yer)
    const r = n => ((Math.sin(n * 9301 + 49297) * 233280) % 1 + 1) % 1;
    if (d === 'hiz') return `<div class="ye-zemin hiz"${op}>${Array.from({ length: 22 }, (_, i) => `<i style="top:${Math.round(r(i) * 100)}%;width:${120 + Math.round(r(i + 40) * 380)}px;--s:${(0.9 + r(i + 80) * 1.8).toFixed(2)}s;animation-delay:-${(r(i + 120) * 3).toFixed(2)}s"></i>`).join('')}</div>`;
    if (d === 'sakura') return `<div class="ye-zemin sakura"${op}>${Array.from({ length: 26 }, (_, i) => `<i style="left:${Math.round(r(i) * 115)}%;--s:${(9 + r(i + 30) * 10).toFixed(1)}s;animation-delay:-${(r(i + 60) * 18).toFixed(1)}s;${i % 3 ? '' : 'background:var(--v2);'}transform:scale(${(0.6 + r(i + 90) * 0.8).toFixed(2)})"></i>`).join('')}</div>`;
    if (d === 'sis') return `<div class="ye-zemin sis"${op}>${[0, 1, 2].map(i => `<i style="left:${-500 + i * 600}px;bottom:${-160 + i * 60}px;--s:${24 + i * 9}s"></i>`).join('')}</div>`;
    if (['altigen', 'dama', 'saha', 'yildiz', 'tarama', 'piksel'].includes(d)) return `<div class="ye-zemin ${d}"${op}></div>`;
    if (d === 'duz' || d === 'gorsel') return '';
    return `<div class="ye-zemin ${d === 'noktalar' ? 'noktalar' : 'izgara'}"${op}></div>`;
  }
  const veri = () => ({
    takip: O.sonTakip || (onizleme ? ORNEK.takip : ''), abone: O.sonAbone || (onizleme ? ORNEK.abone : ''),
    calan: O.calan || (onizleme ? ORNEK.calan : null),
    oturum: O.oturum && (O.oturum.takip.length || O.oturum.abone.length || O.oturum.hediye.length) ? O.oturum : (onizleme ? ORNEK.oturum : (O.oturum || { takip: [], abone: [], hediye: [] }))
  });
  function ciz() {
    const e = hangiEkran();
    if (!e) { kutu.innerHTML = ''; sonCiz = ''; sonEkran = null; return; }
    const V = veri();
    // aynı ekran ve ayar: yeniden çizme (sohbet akışı ve geri sayım kendi yerinde güncellenir)
    const imza = JSON.stringify([e, S, V, O.aktif && O.aktif.bitis]);
    if (imza === sonCiz) return; sonCiz = imza;
    const bfont = S.font || 'Space Grotesk', ince = ['Bebas Neue', 'Oswald', 'Teko', 'Rajdhani', 'Kanit'].includes(bfont);
    if (C.fontYukle) { C.fontYukle(bfont); C.fontYukle(S.govdeFont || 'Inter'); }
    const ortala = ayar(e, 'Hiza') === 'orta', sohbet = ayar(e, 'Sohbet');
    const kartlar = [];
    if (ayar(e, 'SonOlay')) {
      if (V.takip) kartlar.push(`<div class="ye-kart"><span class="nokta"></span><div><small>${C.esc(C.cevir('Son takipçi'))}</small><b data-cevirme>${C.esc(V.takip)}</b></div></div>`);
      if (V.abone) kartlar.push(`<div class="ye-kart"><span class="nokta"></span><div><small>${C.esc(C.cevir('Son abone'))}</small><b data-cevirme>${C.esc(V.abone)}</b></div></div>`);
    }
    if (ayar(e, 'Calan') && V.calan) kartlar.push(`<div class="ye-kart">${V.calan.resim ? `<img src="${C.esc(V.calan.resim)}" alt="">` : '<span class="nokta"></span>'}<div><small>${C.esc(C.cevir('Şu an çalan'))}</small><b data-cevirme>${C.esc(V.calan.ad)} · ${C.esc(V.calan.sanatci || '')}</b></div></div>`);
    const sosyal = ayar(e, 'Sosyal') ? Object.keys(SOSYAL).filter(k => S[k]).map(k => `<span><svg viewBox="0 0 24 24" aria-hidden="true">${SOSYAL[k][1]}</svg><b data-cevirme>${C.esc(S[k])}</b></span>`) : [];
    const t = V.oturum;
    const tesekkur = e === 'bitti' && S.bittiTesekkur && (t.takip.length || t.abone.length || t.hediye.length)
      ? `<div class="ye-tesekkur">${[['Yeni takipçiler', t.takip], ['Yeni aboneler', t.abone], ['Hediye edenler', t.hediye]].filter(x => x[1].length).map(([b, l]) => `<div><h4>${C.esc(C.cevir(b))}</h4><p data-cevirme>${C.esc(l.slice(-24).join(' · '))}</p></div>`).join('')}</div>` : '';
    const gir = e !== sonEkran; sonEkran = e;
    const sinif = ['ye', gir ? 'gir' : '', S.desenHareket !== false ? 'hareket' : '', S.kenarlik !== false ? 'kenar' : ''].filter(Boolean).join(' ');
    const stil = `--v:${C.esc(S.renk || '#53fc18')};--v2:${C.esc(S.renk2 || '#ffcc3d')};--z:${C.esc(S.zemin || '#0b0d14')};--y:${C.esc(S.yazi || '#f3f5fa')};--fb:${C.esc(fontYigin(bfont))};--fg:${C.esc(fontYigin(S.govdeFont || 'Inter'))}`;
    kutu.innerHTML = `<div class="${sinif}" style="${stil}">
      ${zeminHtml(e)}
      <div class="ye-icerik${ayar(e, 'SohbetYer') === 'sol' ? ' ters' : ''}">
        <div class="ye-orta${ortala ? ' ortala' : ''}${ayar(e, 'YaziGizle') ? ' yazisiz' : ''}">
          ${S.logo && ayar(e, 'Logo') !== false ? `<img class="ye-logo" src="${C.esc(S.logo)}" alt="" style="height:${Number(S.logoBoyut) || 110}px">` : ''}
          ${ayar(e, 'Ek') ? `<span class="ye-ek" data-cevirme>${C.esc(ayar(e, 'Ek'))}</span>` : ''}
          <h1 class="ye-baslik${ince ? ' ince' : ''}" style="font-size:${Number(ayar(e, 'BaslikBoyut')) || 150}px" data-cevirme>${C.esc(ayar(e, 'Baslik') || '')}</h1>
          ${ayar(e, 'Alt') ? `<p class="ye-alt" data-cevirme>${C.esc(ayar(e, 'Alt'))}</p>` : ''}
          <div class="ye-sayac${ayar(e, 'SayacStil') === 'kompakt' ? ' kompakt' : ''}" hidden><b></b><div><span></span><div class="ye-cizgi"><i></i></div></div></div>
          ${e === 'bitti' && S.sonrakiYayin ? `<p class="ye-sonraki" data-cevirme>${C.esc(S.sonrakiYayin)}</p>` : ''}
          ${tesekkur}
        </div>
        ${sohbet ? `<aside class="ye-sohbet"><h3>${C.esc(C.cevir('Sohbet'))}</h3><div class="ye-mesajlar"><div class="bos">${C.esc(C.cevir('Sohbete yaz, burada görünsün!'))}</div></div></aside>` : ''}
      </div>
      ${kartlar.length || sosyal.length ? `<div class="ye-alt-bar">${kartlar.join('')}${sosyal.length ? `<i class="ara"></i><div class="ye-sosyal">${sosyal.join('')}</div>` : ''}</div>` : ''}
    </div>`;
    // uzun başlık / geniş yazı tipi: kelime bölünmesin, sığana kadar küçülsün
    const bas = kutu.querySelector('.ye-baslik');
    if (bas) {   // en uzun kelime sütuna sığacak kadar küçülür (geniş yazı tiplerinde bile kelime bölünmez)
      const L = Math.max(1, ...String(bas.textContent || '').split(/\s+/).map(w => w.length));
      const kolon = ortala ? (sohbet ? 1150 : 1650) : (sohbet ? 1000 : 1500);
      const cur = parseFloat(getComputedStyle(bas).fontSize) || 150;
      if (cur > kolon / (L * 0.64)) bas.style.fontSize = Math.round(kolon / (L * 0.64)) + 'px';
    }
    const l = gecmis.length ? gecmis : onizleme ? ORNEK.sohbet.map(([ad, metin]) => ({ ad, metin })) : [];
    for (const d of l) mesajEkle(d, true);
    sayacCiz();
  }
  // geri sayım: panelden açılan ekranın bitiş zamanına göre (önizlemede örnek süre)
  function sayacCiz() {
    const el = kutu.querySelector('.ye-sayac'); if (!el) return;
    const a = O.aktif, e = hangiEkran(), toplam = Math.max(0, (Number(S[e + 'Sure']) || 0) * 60);
    let kalan = null;
    if (a && a.bitis && a.ekran === e) kalan = Math.max(0, Math.ceil((a.bitis - Date.now()) / 1000));
    else if (onizleme && toplam) kalan = toplam;
    if (kalan == null || ayar(e, 'SayacStil') === 'gizli') { el.hidden = true; return; }
    el.hidden = false;
    el.querySelector('b').textContent = kalan > 0 ? C.sure(kalan) : '00:00';
    el.querySelector('span').textContent = C.cevir(kalan > 0 ? (e === 'basliyor' ? 'başlamasına' : 'dönmesine') : 'hemen geliyoruz');
    el.querySelector('i').style.width = Math.max(0, Math.min(100, 100 - kalan / Math.max(1, toplam) * 100)) + '%';
  }
  setInterval(sayacCiz, 1000);

  function mesajEkle(d, tekrar) {
    if (!tekrar) { gecmis.push(d); if (gecmis.length > 14) gecmis.shift(); }
    const l = kutu.querySelector('.ye-mesajlar'); if (!l) return;
    const bos = l.querySelector('.bos'); if (bos) bos.remove();
    const m = document.createElement('div');
    m.innerHTML = `<b style="color:${C.esc(C.adRengi ? C.adRengi(d.ad, d.renk) : (d.renk || '#53fc18'))}" data-cevirme>${C.esc(d.ad)}</b><span data-cevirme>${C.mesajHtml(d.metin)}</span>`;
    l.appendChild(m);
    while (l.children.length > 14) l.firstElementChild.remove();
  }
  function emojiUcur(d) {
    const e = hangiEkran(); if (!e || !ayar(e, 'Emoji')) return;
    const yer = kutu.querySelector('.ye'); if (!yer) return;
    C.ifadeler(d.metin).slice(0, 4).forEach((f, i) => {
      const u = document.createElement('div'); u.className = 'ye-ucan';
      u.style.left = (8 + Math.random() * 70) + '%'; u.style.animationDelay = (i * 0.25) + 's';
      u.innerHTML = C.ifadeHtml(f, 72);
      yer.appendChild(u); setTimeout(() => u.remove(), 7000);
    });
  }
  return {
    onGame(pub) {
      S = pub.settings || {}; O = pub.overlay || {};
      kok.style.display = (pub.enabled || sabit || onizleme) ? '' : 'none';
      ciz();
    },
    onEvent(type, d) {
      if (type !== 'mesaj') return;
      mesajEkle(d); if (hangiEkran()) emojiUcur(d);
    }
  };
});
