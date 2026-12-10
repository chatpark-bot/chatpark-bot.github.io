// Arena — battle royale (overlay tarafı): katılım ekranı, savaşın oynatılması, efektler ve kazanan ekranı.
Chatpark.register('arena', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx;
let S = {};
const MERKEZ = [960, 560];
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'arena');
const muzik = O.muzikMotoru(() => S, 'arena');
let sesVurusSon = 0;

// motor dosyası (uygulamadakiyle aynı)
let motorHazir = !!window.ArenaMotor;
if (!motorHazir) { const sc = document.createElement('script'); sc.src = '/demo/games/arena/sim.js'; sc.onload = () => { motorHazir = true; }; document.head.appendChild(sc); }

// ---------- Temalar ----------
const TEMALAR = {
  kolezyum: { zemin: ['#e2c08a', '#b98c54'], kenar: '#7a5a37', kenar2: '#a37b4c', cizgi: 'rgba(120,85,45,.25)', bolge: 'rgba(150,20,20,.38)', bolgeCizgi: '#ff5d5d', desen: 'kum' },
  neon:     { zemin: ['#1d1140', '#0b0720'], kenar: '#00e5ff', kenar2: '#ff2fd6', cizgi: 'rgba(255,47,214,.22)', bolge: 'rgba(255,0,90,.28)', bolgeCizgi: '#ff2f7a', desen: 'izgara', parla: true },
  buz:      { zemin: ['#eef9ff', '#a8d4f2'], kenar: '#5e9fd0', kenar2: '#d8f0ff', cizgi: 'rgba(255,255,255,.7)', bolge: 'rgba(30,60,160,.35)', bolgeCizgi: '#5a7dff', desen: 'catlak' },
  cayir:    { zemin: ['#7ccc55', '#4c9733'], kenar: '#3b6e27', kenar2: '#8b6b3e', cizgi: 'rgba(255,255,255,.18)', bolge: 'rgba(120,20,20,.35)', bolgeCizgi: '#ff6b4a', desen: 'cicek' },
  lav:      { zemin: ['#463232', '#1d1212'], kenar: '#ff6a1f', kenar2: '#5a2c1c', cizgi: 'rgba(255,110,30,.5)', bolge: 'rgba(255,80,0,.32)', bolgeCizgi: '#ffb02e', desen: 'lav', parla: true }
};
const tema = () => TEMALAR[S.tema] || TEMALAR.kolezyum;

let zeminOnbellek = null, zeminAnahtar = '';
function zeminHazirla(R) {
  const anahtar = (S.tema || 'kolezyum') + R;
  if (zeminAnahtar === anahtar) return zeminOnbellek;
  const T = tema();
  const c = document.createElement('canvas'); c.width = c.height = Math.ceil(R * 2 + 60);
  const g = c.getContext('2d'), m = c.width / 2;
  // dış duvar
  g.beginPath(); g.arc(m, m, R + 22, 0, Math.PI * 2); g.fillStyle = T.kenar; g.fill();
  g.beginPath(); g.arc(m, m, R + 10, 0, Math.PI * 2); g.fillStyle = T.kenar2; g.fill();
  // zemin
  const gr = g.createRadialGradient(m, m - R * .3, R * .1, m, m, R);
  gr.addColorStop(0, T.zemin[0]); gr.addColorStop(1, T.zemin[1]);
  g.beginPath(); g.arc(m, m, R, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
  g.save(); g.beginPath(); g.arc(m, m, R, 0, Math.PI * 2); g.clip();
  const rnd = O.tohumlu(7);
  g.strokeStyle = T.cizgi; g.fillStyle = T.cizgi;
  if (T.desen === 'kum') {
    for (let i = 0; i < 900; i++) { g.globalAlpha = .5; g.fillRect(m + (rnd() - .5) * 2 * R, m + (rnd() - .5) * 2 * R, 2, 2); }
    g.globalAlpha = 1; g.lineWidth = 3; [0.33, 0.66].forEach(k => { g.beginPath(); g.arc(m, m, R * k, 0, Math.PI * 2); g.stroke(); });
  } else if (T.desen === 'izgara') {
    g.lineWidth = 2; for (let x = -R; x <= R; x += 48) { g.beginPath(); g.moveTo(m + x, m - R); g.lineTo(m + x, m + R); g.stroke(); g.beginPath(); g.moveTo(m - R, m + x); g.lineTo(m + R, m + x); g.stroke(); }
  } else if (T.desen === 'catlak') {
    g.lineWidth = 2; for (let i = 0; i < 26; i++) { let x = m + (rnd() - .5) * 2 * R, y = m + (rnd() - .5) * 2 * R; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - .5) * 90; y += (rnd() - .5) * 90; g.lineTo(x, y); } g.stroke(); }
  } else if (T.desen === 'cicek') {
    for (let i = 0; i < 160; i++) { g.fillStyle = ['#ffffff', '#ffe066', '#ff8fab'][i % 3]; g.globalAlpha = .7; g.beginPath(); g.arc(m + (rnd() - .5) * 2 * R, m + (rnd() - .5) * 2 * R, 2.5, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; g.beginPath(); g.arc(m, m, R * .3, 0, Math.PI * 2); g.stroke();
  } else if (T.desen === 'lav') {
    g.lineWidth = 3; g.shadowColor = '#ff6a1f'; g.shadowBlur = 12;
    for (let i = 0; i < 18; i++) { let x = m + (rnd() - .5) * 2 * R, y = m + (rnd() - .5) * 2 * R; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rnd() - .5) * 110; y += (rnd() - .5) * 110; g.lineTo(x, y); } g.stroke(); }
  }
  g.restore();
  // iç gölge
  const ig = g.createRadialGradient(m, m, R * .75, m, m, R);
  ig.addColorStop(0, 'rgba(0,0,0,0)'); ig.addColorStop(1, 'rgba(0,0,0,.28)');
  g.beginPath(); g.arc(m, m, R, 0, Math.PI * 2); g.fillStyle = ig; g.fill();
  zeminOnbellek = c; zeminAnahtar = anahtar;
  return c;
}

// ---------- Durum ----------
let durum = null;        // uygulamadan gelen özet
let bekleyen = [];       // katılım ekranında görünen oyuncular
let sim = null, simAnahtar = null;
let akis = [];           // eleme akışı
let yazilar = [];        // uçan yazılar (KRİTİK!)
let mezarlar = [];
let ilan = null, ilanBasla = 0;
let iptalYazi = 0;
let zaman = 0;

function durumAl(d) {
  const eski = durum;
  durum = d;
  if (!d) { sim = null; simAnahtar = null; bekleyen = []; ilan = null; return; }
  if (d.asama === 'toplama') {
    if (!eski || eski.asama !== 'toplama') { ses('basla'); akis = []; mezarlar = []; ilan = null; bekleyen = []; sim = null; simAnahtar = null; }
    // geç açılan overlay için listeyi eşitle
    const varOlan = new Set(bekleyen.map(b => b.ad));
    d.oyuncular.forEach(o => { if (!varOlan.has(o.ad)) bekleyen.push({ ...o, dogus: -1 }); });
    if (d.oyuncular.length < bekleyen.length) bekleyen = bekleyen.filter(b => d.oyuncular.some(o => o.ad === b.ad));
  }
  if (d.asama === 'savas' || d.asama === 'sonuc') {
    if (d.oyuncular) bekleyen = d.oyuncular.map(o => ({ ...o, dogus: -1 }));
  }
  if (d.asama === 'sonuc' && d.sonuc && (!ilan || ilan !== d.sonuc)) {
    if (!eski || eski.asama !== 'sonuc') { ilanBasla = performance.now(); ses('kazanan'); parca.konfeti(W / 2, H * .38, 70, 1.2); parca.konfeti(W / 2 - 320, H * .45, 40); parca.konfeti(W / 2 + 320, H * .45, 40); }
    ilan = d.sonuc;
  }
}

function simKur() {
  if (!durum || !durum.savas || !motorHazir) return;
  const anahtar = durum.savas.tohum + ':' + durum.savas.basla;
  if (simAnahtar === anahtar) return;
  sim = window.ArenaMotor.ArenaSim(durum.savas);
  simAnahtar = anahtar;
}

const anahtar = d => d ? [d.asama, d.oyuncular.length, d.savas ? d.savas.tohum : '', d.sonuc ? d.sonuc.kazanan.ad : ''].join('|') : 'yok';

// ---------- Çizim yardımcıları ----------
function oyuncuCiz(x, y, o, kb, can, parlama, yon, alfa = 1) {
  const img = O.avatarGorsel(o.avatar, o.ad);
  const w = 48 * kb, h = 64 * kb;
  ctx.save(); ctx.globalAlpha = alfa;
  // gölge
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y + 6 * kb, 22 * kb, 8 * kb, 0, 0, Math.PI * 2); ctx.fill();
  if (o.altin) { ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4 * kb; ctx.shadowColor = '#ffd34d'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.ellipse(x, y + 6 * kb, 28 * kb, 11 * kb, 0, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0; }
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y - h / 2 + 8 * kb);
  if (yon < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  if (parlama > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alfa * Math.min(1, parlama * 6); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.drawImage(img, -w / 2, -h / 2, w, h); }
  ctx.restore();
  const ustY = y - h + 4 * kb;
  if (can !== null && S.canBari !== false) {
    const bw = 46 * kb, bh = 6 * kb, bx = x - bw / 2, by = ustY - 12 * kb;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = can > 60 ? '#3ddc84' : can > 30 ? '#ffc93d' : '#ff4d5e';
    ctx.fillRect(bx, by, bw * Math.max(0, can) / 100, bh);
  }
  ctx.font = `800 ${Math.round(16 * Math.max(.8, kb))}px ${O.YAZI}`;
  if (S.isimGoster !== false) O.yazi(ctx, O.kisalt(ctx, o.ad, 160), x, y + 22 * kb, { boy: Math.round(16 * Math.max(.8, kb)), kalin: 800, renk: o.renk || '#fff', alfa });
}

function bantCiz(baslik, alt, oran) {
  const w = 640, h = 92, x = W / 2 - w / 2, y = 20;
  ctx.save();
  O.kutu(ctx, x, y, w, h, 18, 'rgba(12,14,22,.84)', 'rgba(255,255,255,.08)');
  O.yazi(ctx, baslik, W / 2, y + 32, { boy: 34, kalin: 900, kontur: false, renk: '#ffcc3d' });
  O.yazi(ctx, alt, W / 2, y + 62, { boy: 20, kalin: 650, kontur: false, renk: '#dfe4ee' });
  if (oran !== undefined) { ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x + 24, y + h - 14, w - 48, 5); ctx.fillStyle = '#ffcc3d'; ctx.fillRect(x + 24, y + h - 14, (w - 48) * Math.max(0, Math.min(1, oran)), 5); }
  ctx.restore();
}

// ---------- Güncelle ----------
function guncelle(dt) {
  muzik.guncelle(!!durum && (durum.asama === 'toplama' || durum.asama === 'savas'));
  zaman += dt;
  parca.guncelle(dt);
  yazilar = yazilar.filter(y => (y.t += dt) < 1.1);
  mezarlar = mezarlar.filter(m => (m.t += dt) < 2.2);
  akis = akis.filter(a => (a.t += dt) < 9);
  bekleyen.forEach(b => { if (b.dogus >= 0) b.dogus += dt; });
  if (iptalYazi > 0) iptalYazi -= dt;
  if (!durum || !durum.savas) return;
  simKur();
  if (!sim) return;
  const gecen = (Date.now() - durum.savas.basla) / 1000;
  if (gecen < 0) return;
  const hedefAdim = Math.floor(gecen / window.ArenaMotor.ADIM);
  const atla = hedefAdim - sim.adim > 20;   // geç açıldıysa efektsiz ileri sar
  while (sim.adim < hedefAdim && !sim.bitti) {
    sim.adimAt();
    const olaylar = sim.olaylariAl();
    if (atla && hedefAdim - sim.adim > 5) continue;
    for (const ol of olaylar) olayIsle(ol);
  }
}

function olayIsle(ol) {
  const oy = durum.savas && bekleyen;
  if (ol.tip === 'vurus') {
    parca.kivilcim(ol.x, ol.y - 20, ol.kritik ? '#ff6b3d' : '#ffe08a', ol.kritik ? 22 : 10, ol.kritik ? 520 : 360);
    if (ol.kritik) yazilar.push({ x: ol.x, y: ol.y - 70, metin: 'KRİTİK!', t: 0, renk: '#ff6b3d' });
    const n = performance.now(); if (n - sesVurusSon > 90) { ses('vurus'); sesVurusSon = n; }
  } else if (ol.tip === 'eleme') {
    parca.duman(ol.x, ol.y - 24, '#ffffff', 16); parca.kivilcim(ol.x, ol.y - 24, '#ff4d5e', 18, 460);
    mezarlar.push({ x: ol.x, y: ol.y, t: 0 });
    const kurban = oy[ol.o], katil = ol.katil >= 0 ? oy[ol.katil] : null;
    if (kurban) akis.unshift({ katil: katil ? katil.ad : 'Bölge', katilRenk: katil ? (katil.renk || '#fff') : '#ff8a5c', kurban: kurban.ad, t: 0 });
    if (akis.length > 7) akis.length = 7;
    ses('eleme');
  } else if (ol.tip === 'bitti') {
    const k = sim.oyuncular[ol.kazanan];
    if (k) { parca.kivilcim(k.x, k.y - 30, '#ffd700', 40, 600); }
  }
}

// ---------- Çiz ----------
function ciz() {
  if (!durum && !ilan && iptalYazi <= 0) {
  if (window.CHATPARK_SESSIZ) { O.yazi(ctx, 'Arena turu başlayınca burada görünecek', W / 2, H / 2, { boy: 72, kalin: 800, renk: 'rgba(255,255,255,.9)' }); O.yazi(ctx, 'Önizlemek için aşağıdaki test butonlarını kullan', W / 2, H / 2 + 90, { boy: 46, kalin: 650, renk: 'rgba(255,255,255,.7)' }); }
    parca.ciz(ctx); return;
  }
  const kb = Number(S.karakterBoyut) || 1;
  const R = Math.round(430 * (Number(S.arenaBoyut) || 1));
  const [mx, my] = MERKEZ;

  if (durum) {
    // arena
    const z = zeminHazirla(R);
    ctx.save();
    if (tema().parla) { ctx.shadowColor = tema().kenar; ctx.shadowBlur = 30; }
    ctx.drawImage(z, mx - z.width / 2, my - z.height / 2);
    ctx.restore();

    if (durum.asama === 'toplama') {
      const n = bekleyen.length;
      bekleyen.forEach((b, i) => {
        const a = (i / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2;
        const ic = n > 24 && i % 2 === 1;
        const x = mx + Math.cos(a) * R * (ic ? .45 : .78), y = my + Math.sin(a) * R * (ic ? .45 : .78) * .9;
        const z0 = b.dogus < 0 ? 1 : Math.min(1, b.dogus * 4);
        const zip = Math.sin(zaman * 3 + i) * 3 * kb;
        oyuncuCiz(x, y - zip - (1 - z0) * 60, b, kb * (0.6 + 0.4 * z0), null, b.dogus >= 0 && b.dogus < .25 ? .2 : 0, Math.cos(a) > 0 ? -1 : 1, z0);
      });
      const kalan = Math.max(0, (durum.bitisZaman || 0) - performance.now()) / 1000;
      bantCiz('ARENA', `Katılmak için chat'e ${S.komut || '!katil'} yaz  ·  ${n} kişi  ·  ${Math.ceil(kalan)} sn`, kalan / (durum.sure || 1));
    }

    if (durum.savas && sim) {
      const T = tema();
      // daralan bölge
      ctx.save();
      ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2); ctx.arc(mx, my, Math.max(0, sim.bolge), 0, Math.PI * 2, true);
      ctx.fillStyle = T.bolge; ctx.fill();
      ctx.beginPath(); ctx.arc(mx, my, Math.max(0, sim.bolge), 0, Math.PI * 2);
      ctx.strokeStyle = T.bolgeCizgi; ctx.lineWidth = 4; ctx.globalAlpha = .6 + Math.sin(zaman * 6) * .3; ctx.setLineDash([16, 12]); ctx.stroke();
      ctx.restore();
      // mezarlar
      for (const m of mezarlar) O.yazi(ctx, '✕', m.x, m.y - 10, { boy: 30 * kb, renk: '#ff4d5e', alfa: Math.max(0, 1 - m.t / 2.2) });
      // oyuncular (yukarıdan aşağı)
      const sirali = sim.oyuncular.filter(o => o.canli).sort((a, b) => a.y - b.y);
      for (const o of sirali) oyuncuCiz(o.x, o.y, bekleyen[o.i] || { ad: '?' }, kb, o.can, o.parlama, o.vx, 1);
      // geri sayım
      const gecen = (Date.now() - durum.savas.basla) / 1000;
      if (gecen < 0) O.yazi(ctx, String(Math.ceil(-gecen)), W / 2, H / 2, { boy: 160, kalin: 900, renk: '#ffcc3d', konturKalin: 14 });
      else if (gecen < .8) O.yazi(ctx, 'SAVAŞ!', W / 2, H / 2, { boy: 140, kalin: 900, renk: '#ff4d5e', konturKalin: 14, alfa: 1 - gecen / .8 });
      // sayaç
      if (S.sayac !== false && !ilan) {
        const kalan = sim.oyuncular.filter(o => o.canli).length;
        ctx.save(); O.kutu(ctx, W / 2 - 150, 26, 300, 58, 29, 'rgba(12,14,22,.84)');
        O.yazi(ctx, `${kalan} / ${sim.oyuncular.length} KALDI`, W / 2, 56, { boy: 26, kalin: 900, kontur: false, renk: '#fff' }); ctx.restore();
      }
    }
  }

  // eleme akışı
  if (S.olumAkisi !== false && akis.length) {
    ctx.save();
    akis.forEach((a, i) => {
      const y = 120 + i * 46, alfa = Math.min(1, (9 - a.t) / 1.2);
      ctx.globalAlpha = alfa;
      ctx.font = `800 19px ${O.YAZI}`;
      const k = O.kisalt(ctx, a.katil, 150), v = O.kisalt(ctx, a.kurban, 150);
      const w = ctx.measureText(k).width + ctx.measureText(v).width + 70, x = W - 40 - w;
      O.kutu(ctx, x, y - 18, w, 38, 10, 'rgba(12,14,22,.8)');
      O.yazi(ctx, k, x + 14, y + 1, { boy: 19, hiza: 'left', kontur: false, renk: a.katilRenk });
      O.yazi(ctx, '⚔', x + 26 + ctx.measureText(k).width, y + 1, { boy: 18, hiza: 'left', kontur: false, renk: '#ff4d5e' });
      O.yazi(ctx, v, x + 56 + ctx.measureText(k).width, y + 1, { boy: 19, hiza: 'left', kontur: false, renk: '#9aa3b5' });
    });
    ctx.restore();
  }

  for (const y of yazilar) O.yazi(ctx, y.metin, y.x, y.y - y.t * 50, { boy: 30, kalin: 900, renk: y.renk, alfa: Math.max(0, 1 - y.t / 1.1) });
  parca.ciz(ctx);

  // kazanan
  if (ilan && durum && durum.asama === 'sonuc') {
    const t = (performance.now() - ilanBasla) / 1000, g = Math.min(1, t * 3);
    const k = ilan.kazanan;
    ctx.save();
    ctx.globalAlpha = g;
    const w = 620, h = 400, x = W / 2 - w / 2, y = H / 2 - h / 2 - 30;
    O.kutu(ctx, x, y, w, h, 24, 'rgba(12,14,22,.9)', 'rgba(255,204,61,.55)', 3);
    O.yazi(ctx, 'ARENANIN GALİBİ', W / 2, y + 48, { boy: 26, kalin: 900, kontur: false, renk: '#ffcc3d' });
    const img = O.avatarGorsel(k.avatar, k.ad);
    ctx.imageSmoothingEnabled = false;
    const sz = 1 + Math.sin(t * 4) * .03;
    ctx.save(); ctx.translate(W / 2, y + 160); ctx.scale(sz, sz); ctx.drawImage(img, -48, -64, 96, 128); ctx.restore();
    O.yazi(ctx, O.kisalt(ctx, k.ad, 520), W / 2, y + 262, { boy: 48, kalin: 900, renk: k.renk || '#fff', konturKalin: 8 });
    O.yazi(ctx, `${k.eleme} eleme  ·  ${ilan.kisi} kişi arasında son kalan`, W / 2, y + 312, { boy: 21, kalin: 650, kontur: false, renk: '#c3c9d8' });
    const digerleri = (ilan.enCok || []).filter(o => o.ad !== k.ad && o.eleme > 0).slice(0, 2);
    if (digerleri.length) O.yazi(ctx, 'En çok eleyen: ' + digerleri.map(o => `${o.ad} (${o.eleme})`).join('   '), W / 2, y + 352, { boy: 18, kalin: 600, kontur: false, renk: '#8790a6' });
    ctx.restore();
  }

  if (iptalYazi > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, iptalYazi);
    O.kutu(ctx, W / 2 - 300, 40, 600, 70, 18, 'rgba(12,14,22,.86)');
    O.yazi(ctx, 'Arena turu iptal: yeterli oyuncu yok', W / 2, 75, { boy: 24, kalin: 800, kontur: false, renk: '#fff' });
    ctx.restore();
  }
}

return {
  onGame(pub) {
    S = pub.settings || {};
    if (pub.veri && pub.veri.avatarlar) O.avatarlariYukle(pub.veri.avatarlar);
    if (pub.enabled === false && !window.CHATPARK_SESSIZ) { durumAl(null); return; }
    const o = pub.overlay || null;
    if (anahtar(o) === anahtar(durum)) return;
    if (o && o.asama === 'toplama') o.bitisZaman = performance.now() + o.kalan;
    durumAl(o);
  },
  onEvent(type, data) {
    if (type === 'durum') { if (anahtar(data) === anahtar(durum)) return; if (data && data.asama === 'toplama') data.bitisZaman = performance.now() + data.kalan; durumAl(data); }
    else if (type === 'katildi') {
      if (!durum || durum.asama !== 'toplama') return;
      if (bekleyen.some(b => b.ad === data.ad)) return;
      bekleyen.push({ ad: data.ad, renk: data.renk, avatar: data.avatar, altin: data.altin, dogus: 0 });
      ses(data.altin ? 'nadir' : 'katil');
    } else if (type === 'iptal') { iptalYazi = 4; durumAl(null); }
    else if (type === 'altin') { const b = bekleyen.find(x => x.ad === data.ad); if (b) { b.altin = true; b.dogus = 0; } ses('nadir'); }
  },
  update: guncelle,
  draw: c => { ctx = c; ciz(); }
};
});
