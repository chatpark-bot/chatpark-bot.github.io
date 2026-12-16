// Chatpark overlay ortak kütüphanesi: bütün oyunların kullandığı avatarlar, ses, yazı ve parçacıklar.
// runtime.js'ten önce yüklenir; oyunlar Chatpark.ortak üzerinden kullanır.
(function () {
// eski tarayıcı motorları için (OBS'in eski sürümleri)
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, w / 2, h / 2);
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); return this;
  };
}
const SPRITE = [
  '....2222....',
  '...222222...',
  '..22222222..',
  '..21111112..',
  '..11611611..',
  '..11111111..',
  '...117711...',
  '....1111....',
  '..33333333..',
  '.1333333331.',
  '.1333333331.',
  '.1.333333.1.',
  '...444444...',
  '...44..44...',
  '...44..44...',
  '..555..555..'
];
const TEN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
const SAC = ['#2b1b0e', '#5a3214', '#a0522d', '#e6c35c', '#111111', '#c0392b', '#7f8c8d'];
const GOMLEK = ['#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#f39c12', '#1abc9c', '#ecf0f1', '#34495e', '#e84393'];
const PANTOLON = ['#2c3e50', '#34495e', '#5d4037', '#1e3a8a', '#4a4a4a'];
function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const spriteOnbellek = new Map();
function karakterYap(ad) {
  if (spriteOnbellek.has(ad)) return spriteOnbellek.get(ad);
  const h = hash(ad.toLowerCase());
  const renk = { 1: TEN[h % TEN.length], 2: SAC[(h >>> 3) % SAC.length], 3: GOMLEK[(h >>> 6) % GOMLEK.length],
    4: PANTOLON[(h >>> 10) % PANTOLON.length], 5: '#222222', 6: '#1a1a1a', 7: '#b5523b' };
  const c = document.createElement('canvas'); c.width = 12; c.height = 16;
  const g = c.getContext('2d');
  SPRITE.forEach((satir, y) => [...satir].forEach((k, x) => { if (renk[k]) { g.fillStyle = renk[k]; g.fillRect(x, y, 1, 1); } }));
  spriteOnbellek.set(ad, c);
  return c;
}

// ---------- Avatar üretici (avatarlar.js'teki parça tanımlarından 12×16 piksel karakter) ----------
let AVATARLAR = {};            // id -> tanım (uygulamadan gelir)
const avatarOnbellek = new Map();
function avatarUret(a) {
  if (avatarOnbellek.has(a.id)) return avatarOnbellek.get(a.id);
  const c = document.createElement('canvas'); c.width = 12; c.height = 16;
  const g = c.getContext('2d');
  const p = (x, y, renk) => { if (renk && x >= 0 && x < 12 && y >= 0 && y < 16) { g.fillStyle = renk; g.fillRect(x, y, 1, 1); } };
  const kutu = (x1, y1, x2, y2, renk) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) p(x, y, renk); };
  const ten = a.ten || '#f1c27d';

  if (a.hayalet) {               // hayalet: tek parça dalgalı gövde
    kutu(3, 1, 8, 1, ten); kutu(2, 2, 9, 13, ten);
    [2, 4, 6, 8].forEach(x => { p(x, 14, ten); p(x + 1, 14, ten); }); [3, 7].forEach(x => p(x, 15, ten));
    p(4, 5, a.goz); p(7, 5, a.goz); p(4, 6, a.goz); p(7, 6, a.goz);
    kutu(5, 8, 6, 9, a.agiz); p(3, 7, a.yanak); p(8, 7, a.yanak);
    avatarOnbellek.set(a.id, c); return c;
  }

  // pelerin (arkada)
  if (a.pelerin) { kutu(1, 8, 1, 14, a.pelerin); kutu(10, 8, 10, 14, a.pelerin); kutu(0, 12, 0, 14, a.pelerin); kutu(11, 12, 11, 14, a.pelerin); }
  // yele (başın arkasında)
  if (a.yele) { kutu(2, 1, 9, 1, a.yele); kutu(1, 2, 10, 8, a.yele); p(1, 2, null); }

  // gövde
  const govde = a.govde || '#3a86ff';
  kutu(2, 8, 9, 11, govde);
  if (a.seritli) { kutu(2, 9, 9, 9, a.seritli); kutu(2, 11, 9, 11, a.seritli); }
  if (a.govde2) kutu(4, 9, 7, 11, a.govde2);
  if (a.yirtik) { p(3, 11, a.yirtik); p(8, 10, a.yirtik); p(6, 11, a.yirtik); }
  if (a.amblem) { p(5, 9, a.amblem); p(6, 9, a.amblem); }
  if (a.kemer) kutu(2, 11, 9, 11, a.kemer);
  const kol = a.kol || govde;
  kutu(1, 9, 1, 10, kol); kutu(10, 9, 10, 10, kol);
  p(1, 11, a.el || ten); p(10, 11, a.el || ten);
  kutu(3, 12, 4, 14, a.bacak || '#2c3e50'); kutu(7, 12, 8, 14, a.bacak || '#2c3e50');
  kutu(2, 15, 4, 15, a.ayak || '#222'); kutu(7, 15, 9, 15, a.ayak || '#222');

  // kulaklar (başın arkasında / üstünde)
  const kR = a.kulakRenk || ten;
  switch (a.kulak) {
    case 'sivri': p(2, 0, kR); p(2, 1, kR); p(3, 1, a.kulakIc || kR); p(9, 0, kR); p(9, 1, kR); p(8, 1, a.kulakIc || kR); break;
    case 'yuvarlak': kutu(2, 1, 3, 1, kR); kutu(8, 1, 9, 1, kR); p(2, 2, kR); p(9, 2, kR); if (a.kulakIc) { p(3, 1, a.kulakIc); p(8, 1, a.kulakIc); } break;
    case 'buyuk': kutu(0, 1, 2, 3, kR); kutu(9, 1, 11, 3, kR); p(0, 1, null); p(11, 1, null); if (a.kulakIc) { p(1, 2, a.kulakIc); p(10, 2, a.kulakIc); } break;
    case 'uzun': kutu(3, 0, 4, 1, kR); kutu(7, 0, 8, 1, kR); if (a.kulakIc) { p(4, 0, a.kulakIc); p(4, 1, a.kulakIc); p(7, 0, a.kulakIc); p(7, 1, a.kulakIc); } break;
    case 'kurbaga': kutu(2, 1, 4, 2, kR); kutu(7, 1, 9, 2, kR); p(3, 1, '#ffffff'); p(8, 1, '#ffffff'); p(3, 2, a.goz); p(8, 2, a.goz); break;
  }

  // baş
  kutu(2, 2, 9, 7, ten);
  p(2, 2, a.yele || null); p(9, 2, a.yele || null); p(2, 7, a.yele || null); p(9, 7, a.yele || null);
  if (!a.yele) { g.clearRect(2, 2, 1, 1); g.clearRect(9, 2, 1, 1); g.clearRect(2, 7, 1, 1); g.clearRect(9, 7, 1, 1); if (a.kulak === 'yuvarlak' || a.kulak === 'buyuk') { p(2, 2, kR); p(9, 2, kR); } }
  if (a.kulak === 'sarkik') { kutu(1, 2, 1, 5, kR); kutu(10, 2, 10, 5, kR); p(2, 2, kR); p(9, 2, kR); }
  if (a.kulak === 'yan') { kutu(1, 4, 1, 5, kR); kutu(10, 4, 10, 5, kR); }
  if (a.yuz) { kutu(3, 4, 8, 7, a.yuz); p(3, 7, null); p(8, 7, null); g.clearRect(3, 7, 1, 1); g.clearRect(8, 7, 1, 1); p(3, 7, ten); p(8, 7, ten); }
  if (a.ten2) kutu(4, 5, 7, 7, a.ten2);
  if (a.gozBandi) { kutu(3, 4, 4, 5, a.gozBandi); kutu(7, 4, 8, 5, a.gozBandi); }

  // yüz
  if (a.kulak !== 'kurbaga') { p(4, 4, a.goz || '#1d1d1d'); p(7, 4, a.goz || '#1d1d1d'); }
  if (a.burun) { if (a.buyukBurun) kutu(5, 5, 6, 6, a.burun); else { p(5, 5, a.burun); p(6, 5, a.burun); } }
  if (a.agiz) { if (a.izgara) kutu(4, 6, 7, 6, a.agiz); else if (a.kulak === 'kurbaga') kutu(4, 6, 7, 6, a.agiz); else p(5, 6, a.agiz), p(6, 6, a.agiz); }
  if (a.dis) { p(5, 6, '#ffffff'); p(7, 6, '#ffffff'); }
  if (a.yanak) { p(3, 5, a.yanak); p(8, 5, a.yanak); }
  if (a.biyik) { kutu(4, 6, 7, 6, a.biyik); }
  if (a.sakal) { kutu(3, 6, 8, 7, a.sakal); kutu(4, 8, 7, 8, a.sakal); p(5, 9, a.sakal); p(6, 9, a.sakal); }

  // başlıklar
  const u = a.ustRenk, u2 = a.ustRenk2;
  switch (a.ust) {
    case 'kask': kutu(2, 1, 9, 7, u); kutu(1, 2, 10, 6, u); kutu(3, 3, 8, 6, u2); p(3, 3, '#e1f5fe'); p(4, 3, '#e1f5fe'); p(3, 4, '#e1f5fe'); break;
    case 'ninja': kutu(2, 2, 9, 7, u); kutu(3, 4, 8, 4, ten); p(4, 4, a.goz); p(7, 4, a.goz); kutu(2, 3, 9, 3, u2); p(10, 3, u2); p(11, 4, u2); break;
    case 'migfer': kutu(2, 1, 9, 7, u); kutu(3, 4, 8, 4, '#263238'); p(5, 6, '#78909c'); p(6, 6, '#78909c'); p(5, 0, u2); p(6, 0, u2); p(6, 1, u2); break;
    case 'korsan': kutu(2, 2, 9, 3, u); p(4, 2, '#ffffff'); p(7, 3, '#ffffff'); p(10, 3, u); p(10, 4, u); p(11, 5, u); p(7, 4, '#111111'); kutu(6, 3, 8, 3, '#111111'); break;
    case 'buyucu': kutu(5, 0, 6, 0, u); kutu(4, 1, 7, 1, u); kutu(1, 2, 10, 2, u); p(5, 1, u2); break;
    case 'anten': p(5, 0, u); p(6, 0, u); p(5, 1, '#607d8b'); p(6, 1, '#607d8b'); p(4, 4, u); p(7, 4, u); p(3, 4, u); p(8, 4, u); break;
    case 'tac': p(3, 0, u); p(5, 0, u); p(6, 0, u); p(8, 0, u); kutu(3, 1, 8, 2, u); p(5, 1, u2); p(6, 1, u2); break;
    case 'asci': kutu(3, 0, 8, 1, u); p(2, 0, u); p(9, 0, u); kutu(2, 2, 9, 2, '#e0e0e0'); break;
    case 'kep': kutu(2, 2, 9, 2, u); kutu(3, 1, 8, 1, u); kutu(7, 3, 10, 3, u2 || u); break;
    case 'kovboy': kutu(3, 0, 8, 1, u); kutu(0, 2, 11, 2, u); kutu(3, 1, 8, 1, u2); break;
    case 'sac': kutu(2, 2, 9, 2, u); p(2, 3, u); p(9, 3, u); p(4, 1, u); p(7, 1, u); break;
    case 'maske': kutu(2, 3, 9, 4, u); p(4, 4, a.goz); p(7, 4, a.goz); break;
    case 'dikenler': [3, 5, 7].forEach(x => { p(x, 1, u); }); p(6, 1, u); p(10, 9, u); p(10, 10, u); break;
    case 'sap': p(5, 0, u); p(6, 1, u); p(5, 1, '#5d4037'); break;
  }
  avatarOnbellek.set(a.id, c);
  return c;
}


function avatarlariYukle(liste) { if (liste && !Object.keys(AVATARLAR).length) liste.forEach(a => AVATARLAR[a.id] = a); }
// izleyicinin avatar görseli (12×16 piksel tuval)
function avatarGorsel(id, ad) {
  const a = id && AVATARLAR[id];
  return a && id !== 'insan' ? avatarUret(a) : karakterYap(ad || 'x');
}

// ---------- Yazı ----------
const YAZI = '"Inter", system-ui, "Segoe UI", sans-serif';
function yazi(ctx, metin, x, y, o = {}) {
  ctx.save();
  ctx.font = `${o.kalin || 800} ${o.boy || 28}px ${o.font || YAZI}`;
  ctx.textAlign = o.hiza || 'center'; ctx.textBaseline = o.taban || 'middle';
  if (o.alfa !== undefined) ctx.globalAlpha *= o.alfa;
  if (o.kontur !== false) { ctx.lineJoin = 'round'; ctx.lineWidth = o.konturKalin || Math.max(3, (o.boy || 28) / 5); ctx.strokeStyle = o.konturRenk || 'rgba(0,0,0,.85)'; ctx.strokeText(metin, x, y); }
  ctx.fillStyle = o.renk || '#fff'; ctx.fillText(metin, x, y);
  ctx.restore();
}
function kutu(ctx, x, y, w, h, r, dolgu, cizgi, cizgiKalin = 2) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (dolgu) { ctx.fillStyle = dolgu; ctx.fill(); }
  if (cizgi) { ctx.strokeStyle = cizgi; ctx.lineWidth = cizgiKalin; ctx.stroke(); }
}
// seçili dile önce çevrilir: kısaltma/bölme çevrilmiş metin üzerinde yapılmazsa yarım kalan Türkçe parça çevrilemez
const dileCevir = t => (typeof window !== 'undefined' && typeof window.ChatparkCevir === 'function' ? window.ChatparkCevir(String(t)) : String(t));
function kisalt(ctx, metin, enFazla) {
  metin = dileCevir(metin);
  if (ctx.measureText(metin).width <= enFazla) return metin;
  while (metin.length > 1 && ctx.measureText(metin + '…').width > enFazla) metin = metin.slice(0, -1);
  return metin + '…';
}
// uzun metni satırlara böl
function satirla(ctx, metin, enFazla) {
  const kelimeler = dileCevir(metin).split(/\s+/), satirlar = []; let s = '';
  for (const k of kelimeler) { const d = s ? s + ' ' + k : k; if (ctx.measureText(d).width > enFazla && s) { satirlar.push(s); s = k; } else s = d; }
  if (s) satirlar.push(s);
  return satirlar;
}

// ---------- Parçacıklar ----------
function parcaciklar() {
  const liste = [];
  return {
    liste,
    konfeti(x, y, n = 46, guc = 1) {
      const renk = ['#ffd700', '#ff595e', '#8ac926', '#1982c4', '#ff8fab', '#ffffff'];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = (200 + Math.random() * 420) * guc;
        liste.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 250 * guc, t: 0, omur: 2.6, r: 3 + Math.random() * 3, renk: renk[i % renk.length], tip: 'konfeti', don: Math.random() * 6, donHiz: (Math.random() - .5) * 16, yer: 900 });
      }
    },
    kivilcim(x, y, renk = '#ffd166', n = 12, hiz = 380) {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = hiz * (.3 + Math.random() * .7); liste.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, omur: .45 + Math.random() * .3, r: 2 + Math.random() * 2.5, renk, tip: 'kivilcim' }); }
    },
    duman(x, y, renk = '#ffffff', n = 14) {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 120; liste.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, omur: .7 + Math.random() * .4, r: 8 + Math.random() * 12, renk, tip: 'duman' }); }
    },
    damla(x, y, renk = '#9ad8ff', n = 16) {
      for (let i = 0; i < n; i++) { const v = 150 + Math.random() * 300, a = -Math.PI / 2 + (Math.random() - .5) * 1.6; liste.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, omur: 1.2, r: 2 + Math.random() * 3, renk, tip: 'damla', yercek: 900 }); }
    },
    guncelle(dt) {
      for (let i = liste.length - 1; i >= 0; i--) {
        const p = liste[i]; p.t += dt;
        if (p.t > p.omur) { liste.splice(i, 1); continue; }
        if (p.tip === 'konfeti') { p.vy += 600 * dt; p.vx *= 1 - dt * 1.2; p.don += p.donHiz * dt; }
        else if (p.tip === 'duman') { p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; p.r += dt * 20; }
        else if (p.yercek) p.vy += p.yercek * dt;
        else { p.vx *= 1 - dt * 4; p.vy *= 1 - dt * 4; }
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    },
    ciz(ctx) {
      for (const p of liste) {
        const a = Math.max(0, 1 - p.t / p.omur);
        ctx.globalAlpha = p.tip === 'duman' ? a * .5 : a;
        ctx.fillStyle = p.renk;
        if (p.tip === 'konfeti') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.don); ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    }
  };
}

// ---------- Ses (WebAudio ile üretilir) ----------
let actx = null;
// Yayıncının yüklediği özel ses varsa onu çalar (runtime, oyun bilgisiyle birlikte adresleri bırakır)
const sesOnbellek = {};
function ozelSes(oyunId, tip, seviye) {
  const l = window.CHATPARK_OZEL_SES && window.CHATPARK_OZEL_SES[oyunId];
  const url = l && l[tip]; if (!url) return false;
  if (window.CHATPARK_SESSIZ) return true;
  try {
    const kaynak = sesOnbellek[url] || (sesOnbellek[url] = new Audio(url));
    const a = kaynak.cloneNode(); a.volume = Math.max(0, Math.min(1, seviye)); a.play().catch(() => {});
  } catch (e) { /* */ }
  return true;
}
function sesMotoru(ayar, oyunId) {
  // ayar(): { ses: bool, sesSeviyesi: 0..1 }
  function hazirla() {
    const S = ayar();
    if (S.ses === false || window.CHATPARK_SESSIZ || (window.ChatparkSesIzin && !window.ChatparkSesIzin())) return null;
    const sev = Math.max(0, Math.min(1, Number(S.sesSeviyesi ?? .5))); if (sev <= 0) return null;
    try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { return null; }
    const cikis = actx.createGain(); cikis.gain.value = sev; cikis.connect(actx.destination);
    return { t: actx.currentTime, cikis };
  }
  const yap = {
    ton(h, f, bas, sure, dalga = 'triangle', hacim = .25, f2) {
      const o = actx.createOscillator(), g = actx.createGain(), t = h.t;
      o.type = dalga; o.frequency.setValueAtTime(f, t + bas); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + bas + sure);
      g.gain.setValueAtTime(.0001, t + bas); g.gain.exponentialRampToValueAtTime(hacim, t + bas + .01); g.gain.exponentialRampToValueAtTime(.0001, t + bas + sure);
      o.connect(g); g.connect(h.cikis); o.start(t + bas); o.stop(t + bas + sure + .02);
    },
    gurultu(h, sure, f1, f2, tip, hacim, bas = 0) {
      const n = Math.floor(actx.sampleRate * sure), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0), t = h.t + bas;
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = actx.createBufferSource(); src.buffer = buf;
      const fl = actx.createBiquadFilter(); fl.type = tip; fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(f2, t + sure);
      const g = actx.createGain(); g.gain.setValueAtTime(hacim, t); g.gain.exponentialRampToValueAtTime(.001, t + sure);
      src.connect(fl); fl.connect(g); g.connect(h.cikis); src.start(t);
    }
  };
  const SESLER = {
    tik: h => yap.ton(h, 880, 0, .05, 'square', .08),
    katil: h => { yap.ton(h, 520, 0, .07, 'triangle', .14); yap.ton(h, 780, .06, .09, 'triangle', .14); },
    basla: h => [523, 659, 784, 1047].forEach((f, i) => yap.ton(h, f, i * .09, .16, 'triangle', .2)),
    dogru: h => { yap.ton(h, 660, 0, .1, 'triangle', .2); yap.ton(h, 990, .08, .18, 'triangle', .2); },
    yanlis: h => yap.ton(h, 220, 0, .25, 'sawtooth', .08, 140),
    vurus: h => { yap.gurultu(h, .08, 2200, 500, 'bandpass', .5); yap.ton(h, 160, 0, .08, 'square', .08, 90); },
    eleme: h => { yap.gurultu(h, .35, 1200, 120, 'lowpass', .55); yap.ton(h, 300, 0, .3, 'triangle', .14, 80); },
    kazanan: h => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => yap.ton(h, f, i * .11, .22, 'triangle', .22)); yap.gurultu(h, .6, 6000, 2000, 'highpass', .12, .3); },
    harf: h => yap.ton(h, 1200, 0, .06, 'sine', .12, 900),
    su: h => { yap.gurultu(h, .45, 1800, 300, 'lowpass', .6); yap.ton(h, 420, 0, .18, 'sine', .18, 140); },
    nadir: h => [784, 988, 1175, 1568].forEach((f, i) => yap.ton(h, f, i * .07, .2, 'sine', .18))
  };
  return tip => {
    const S = ayar();
    if (S.ses === false) return;
    if (oyunId && ozelSes(oyunId, tip, Number(S.sesSeviyesi ?? .5))) return;
    const h = hazirla(); if (h && SESLER[tip]) try { SESLER[tip](h); } catch (e) {}
  };
}

// ---------- Müzik: turlu oyunlarda arka plan müziği (üretilir ya da yayıncının yüklediği dosya) ----------
const NOTA = n => 440 * Math.pow(2, (n - 69) / 12);
const STILLER = {
  enerjik: { bpm: 138, akor: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], bas: 'sekiz', davul: true, arp: 'onalti', dalga: 'square' },
  sakin:   { bpm: 90,  akor: [[48, 52, 55, 59], [45, 48, 52, 55], [53, 57, 60, 64], [55, 59, 62, 65]], bas: 'dort', davul: false, arp: 'sekiz', dalga: 'triangle' },
  gerilim: { bpm: 120, akor: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]], bas: 'onalti', davul: true, arp: 'tik', dalga: 'sawtooth' }
};
function muzikMotoru(ayar, oyunId) {
  let calisiyor = false, ana = null, zamanlayici = null, sonrakiZaman = 0, adim = 0, dosya = null, dosyaUrl = null, hedefSes = 0;
  function ozelUrl() { const l = window.CHATPARK_OZEL_SES && window.CHATPARK_OZEL_SES[oyunId]; return l && l.muzik; }
  function nota(f, t, sure, dalga, hacim) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = dalga; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(hacim, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + sure);
    o.connect(g); g.connect(ana); o.start(t); o.stop(t + sure + .02);
  }
  function davul(t, tip) {
    if (tip === 'kick') { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g); g.connect(ana); o.start(t); o.stop(t + .16); return; }
    const sure = tip === 'snare' ? .12 : .03, n = Math.floor(actx.sampleRate * sure), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = actx.createBufferSource(); src.buffer = buf;
    const f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = tip === 'snare' ? 1200 : 7000;
    const g = actx.createGain(); g.gain.value = tip === 'snare' ? .22 : .07;
    src.connect(f); f.connect(g); g.connect(ana); src.start(t);
  }
  function planla() {
    const st = STILLER[ayar().muzikTuru] || STILLER.enerjik;
    const on6 = 60 / st.bpm / 4;
    while (sonrakiZaman < actx.currentTime + .15) {
      const t = sonrakiZaman, olcu = Math.floor(adim / 16) % st.akor.length, a = st.akor[olcu], k = adim % 16;
      // bas
      if ((st.bas === 'dort' && k % 4 === 0) || (st.bas === 'sekiz' && k % 2 === 0) || st.bas === 'onalti') nota(NOTA(a[0] - 12), t, on6 * (st.bas === 'dort' ? 3.5 : 1.6), 'triangle', .22);
      // arpej / tik
      if (st.arp === 'onalti') nota(NOTA(a[k % a.length] + 12), t, on6 * .9, st.dalga, .045);
      else if (st.arp === 'sekiz' && k % 2 === 0) nota(NOTA(a[(k / 2) % a.length] + 12), t, on6 * 3, st.dalga, .06);
      else if (st.arp === 'tik' && k % 4 === 2) nota(NOTA(a[2] + 24), t, on6, 'sine', .04);
      if (st.arp === 'sekiz' && k === 0) a.forEach(n => nota(NOTA(n), t, on6 * 15, 'sine', .035));   // yumuşak akor
      if (st.davul) { if (k % 8 === 0) davul(t, 'kick'); if (k % 8 === 4) davul(t, 'snare'); if (k % 2 === 0) davul(t, 'hat'); }
      sonrakiZaman += on6; adim++;
    }
  }
  function baslat() {
    calisiyor = true;
    const url = ozelUrl();
    if (url) {
      if (!dosya || dosyaUrl !== url) { if (dosya) dosya.pause(); dosya = new Audio(url); dosya.loop = true; dosyaUrl = url; }
      dosya.volume = 0; dosya.play().catch(() => {});
      return;
    }
    try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { return; }
    ana = actx.createGain(); ana.gain.value = .0001; ana.connect(actx.destination);
    sonrakiZaman = actx.currentTime + .05; adim = 0;
    zamanlayici = setInterval(planla, 25);
  }
  function durdur() {
    calisiyor = false;
    if (dosya) { const d = dosya; let v = d.volume; const z = setInterval(() => { v -= .05; if (v <= 0) { d.pause(); clearInterval(z); } else d.volume = v; }, 50); dosya = null; dosyaUrl = null; }
    if (ana) { const a = ana, z = zamanlayici; a.gain.setTargetAtTime(.0001, actx.currentTime, .4); setTimeout(() => { clearInterval(z); try { a.disconnect(); } catch (e) {} }, 1800); ana = null; zamanlayici = null; }
  }
  return {
    // her karede çağrılır: aktif = oyunda tur sürüyor mu
    guncelle(aktif) {
      const S = ayar();
      const istek = aktif && S.muzik === true && !window.CHATPARK_SESSIZ;
      if (istek && !calisiyor) baslat();
      else if (!istek && calisiyor) durdur();
      if (!calisiyor) return;
      hedefSes = Math.max(0, Math.min(1, Number(S.muzikSeviyesi ?? .4)));
      if (dosya) dosya.volume += (hedefSes - dosya.volume) * .05;
      if (ana) ana.gain.value += (hedefSes * .5 - ana.gain.value) * .05;
      if (dosya && dosyaUrl !== ozelUrl()) { durdur(); }
    }
  };
}

// ---------- Tohumlu rastgele (her overlay'de aynı sonucu üretir) ----------
function tohumlu(tohum) {
  let a = tohum >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// seçili dile çevir; büyük harf yaparken dilin kuralını kullan (İngilizcede i → I)
const cevir = t => (window.ChatparkCevir ? window.ChatparkCevir(t) : t);
const buyuk = t => cevir(t || '').toLocaleUpperCase(window.CHATPARK_DIL === 'en' ? 'en' : 'tr');
const yuzde = o => window.CHATPARK_DIL === 'en' ? Math.round(o * 100) + '%' : '%' + Math.round(o * 100);
window.ChatparkOrtak = { yuzde, cevir, buyuk, hash, karakterYap, avatarUret, avatarlariYukle, avatarGorsel, yazi, kutu, kisalt, satirla, parcaciklar, sesMotoru, muzikMotoru, ozelSes, tohumlu, YAZI };
})();
