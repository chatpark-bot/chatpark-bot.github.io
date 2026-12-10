// Kelime tahmini (overlay tarafı): ipucu, harf kutuları, açılan harfler, bilen kişi ve sonuç tablosu.
Chatpark.register('kelime', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx;
let S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'kelime');
const muzik = O.muzikMotoru(() => S, 'kelime');

const TEMALAR = {
  gece:  { panel: 'rgba(14,16,26,.94)', cerceve: 'rgba(255,255,255,.08)', yazi: '#ffffff', soluk: '#9aa3b8', kutu: '#1f2538', kutuCizgi: '#343c56', harf: '#ffffff', vurgu: '#ffcc3d', dogru: '#2ecc71', yanlis: '#ff4d5e' },
  tahta: { panel: 'rgba(74,47,26,.96)', cerceve: '#a5784a', yazi: '#fff4df', soluk: '#e2c9a3', kutu: '#f3e3c3', kutuCizgi: '#c9a774', harf: '#3b2412', vurgu: '#ffcf6b', dogru: '#58b85c', yanlis: '#d9534f', tas: true },
  neon:  { panel: 'rgba(12,6,30,.94)', cerceve: '#00e5ff', yazi: '#ffffff', soluk: '#b9a6e8', kutu: '#160b33', kutuCizgi: '#00e5ff', harf: '#ffffff', vurgu: '#ff2fd6', dogru: '#39ff9f', yanlis: '#ff2f7a', parla: true },
  acik:  { panel: 'rgba(255,255,255,.97)', cerceve: 'rgba(0,0,0,.06)', yazi: '#151822', soluk: '#5d6475', kutu: '#eef1f7', kutuCizgi: '#d8dde8', harf: '#151822', vurgu: '#5b5bf0', dogru: '#1fb866', yanlis: '#e5484d' }
};
const tema = () => TEMALAR[S.tema] || TEMALAR.gece;
const PUAN = { A: 1, E: 1, İ: 1, I: 2, K: 1, L: 1, R: 1, N: 1, T: 1, M: 2, U: 2, Y: 3, S: 2, D: 3, O: 2, B: 3, Ü: 3, Ş: 4, Z: 4, G: 5, Ç: 4, H: 5, P: 5, C: 4, V: 7, Ö: 7, Ğ: 8, F: 7, J: 10 };

let d = null, gecis = 0, anahtarSon = '';
const acilma = {};      // harf index -> açılma zamanı (animasyon)

function durumAl(yeni) {
  const anahtar = yeni ? yeni.asama + ':' + yeni.no : '';
  if (yeni && yeni.kalan !== undefined) yeni.bitisZaman = performance.now() + yeni.kalan;
  if (d && yeni && d.no === yeni.no && d.asama === yeni.asama && d.bitisZaman) yeni.bitisZaman = d.bitisZaman;
  d = yeni;
  if (anahtar !== anahtarSon) {
    gecis = 0; anahtarSon = anahtar;
    for (const k in acilma) delete acilma[k];
    if (!yeni) return;
    if (yeni.asama === 'kelime') ses('katil');
    if (yeni.asama === 'bildi') { ses('dogru'); const k = konum(330); parca.konfeti(W / 2, k.y + 150, 50); }
    if (yeni.asama === 'bilinemedi') ses('yanlis');
    if (yeni.asama === 'sonuc' && yeni.siralama && yeni.siralama.length) { ses('kazanan'); parca.konfeti(W / 2, H / 2, 70, 1.1); }
  }
}

function konum(h) {
  const b = Number(S.boyut) || 1, k = S.konum || 'alt';
  const y = k === 'ust' ? 40 : k === 'orta' ? (H - h * b) / 2 : H - 40 - h * b;
  return { b, y };
}

function kelimeCiz(T) {
  const w = 1240, h = 330;
  const { b, y } = konum(h);
  const g = Math.min(1, gecis * 4), ease = 1 - Math.pow(1 - g, 3);
  ctx.save();
  ctx.translate((W - w * b) / 2, y + (1 - ease) * 40); ctx.scale(b, b); ctx.globalAlpha = ease;
  if (T.parla) { ctx.shadowColor = T.cerceve; ctx.shadowBlur = 26; }
  O.kutu(ctx, 0, 0, w, h, 26, T.panel, T.cerceve, T.parla ? 2 : 1.5); ctx.shadowBlur = 0;

  // üst satır
  ctx.font = `800 17px ${O.YAZI}`;
  const kat = O.buyuk(d.kategori), kw = ctx.measureText(kat).width + 30;
  O.kutu(ctx, 32, 26, kw, 34, 17, T.vurgu);
  O.yazi(ctx, kat, 32 + kw / 2, 44, { boy: 17, kalin: 800, kontur: false, renk: T === TEMALAR.acik || T === TEMALAR.neon ? '#fff' : '#2a1a08' });
  O.yazi(ctx, `Kelime ${d.no} / ${d.toplam}  ·  ${d.harfler.length} harf`, 32 + kw + 18, 44, { boy: 19, kalin: 700, hiza: 'left', kontur: false, renk: T.soluk });
  // süre çubuğu
  const kalan = d.asama === 'kelime' ? Math.max(0, d.bitisZaman - performance.now()) : 0;
  const oran = d.sure ? kalan / (d.sure * 1000) : 0;
  const bw = 260, bx = w - 32 - bw;
  O.kutu(ctx, bx, 38, bw, 12, 6, 'rgba(128,128,128,.22)');
  if (oran > 0) O.kutu(ctx, bx, 38, bw * oran, 12, 6, oran < .2 ? T.yanlis : T.vurgu);
  O.yazi(ctx, d.asama === 'kelime' ? `${Math.ceil(kalan / 1000)} sn` : '', bx - 12, 44, { boy: 19, kalin: 800, hiza: 'right', kontur: false, renk: T.yazi });

  // ipucu
  ctx.font = `800 34px ${O.YAZI}`;
  O.yazi(ctx, O.kisalt(ctx, d.ipucu || '', w - 100), w / 2, 108, { boy: 34, kalin: 800, kontur: false, renk: T.yazi });

  // harf kutuları
  const n = d.harfler.length, bosluk = 10;
  const tw = Math.min(86, (w - 80 - (n - 1) * bosluk) / n), th = tw * 1.12;
  const toplamW = n * tw + (n - 1) * bosluk, x0 = (w - toplamW) / 2, ty = 150;
  const simdi = performance.now();
  d.harfler.forEach((harf, i) => {
    const x = x0 + i * (tw + bosluk);
    const bitti = d.asama === 'bildi' || d.asama === 'bilinemedi';
    let olcekY = 1, sicra = 0;
    if (acilma[i]) { const t = (simdi - acilma[i]) / 1000; if (t < .35) olcekY = Math.abs(Math.cos(t / .35 * Math.PI)); }
    if (bitti) { const t = gecis - i * .06; if (t > 0 && t < .4) sicra = Math.sin(t / .4 * Math.PI) * 16; }
    ctx.save();
    ctx.translate(x + tw / 2, ty + th / 2 - sicra); ctx.scale(1, Math.max(.05, olcekY)); ctx.translate(-tw / 2, -th / 2);
    let dolgu = T.kutu, cizgi = T.kutuCizgi, harfRenk = T.harf;
    if (d.asama === 'bildi' && gecis > i * .06) { dolgu = T.dogru; cizgi = T.dogru; harfRenk = '#fff'; }
    if (d.asama === 'bilinemedi') { cizgi = T.yanlis; }
    if (T.parla && harf) { ctx.shadowColor = T.kutuCizgi; ctx.shadowBlur = 14; }
    O.kutu(ctx, 0, 0, tw, th, 12, dolgu, cizgi, T.parla ? 2.5 : 2);
    ctx.shadowBlur = 0;
    if (harf) {
      O.yazi(ctx, harf, tw / 2, th / 2 + 3, { boy: Math.round(tw * .58), kalin: 900, kontur: false, renk: harfRenk });
      if (T.tas && PUAN[harf]) O.yazi(ctx, String(PUAN[harf]), tw - 10, th - 12, { boy: Math.round(tw * .18), kalin: 800, kontur: false, renk: harfRenk, hiza: 'right' });
    } else {
      O.kutu(ctx, tw * .25, th * .72, tw * .5, 4, 2, T.soluk);
    }
    ctx.restore();
  });

  // alt satır
  const ay = h - 34;
  if (d.asama === 'kelime') {
    O.yazi(ctx, 'Bildiğin anda kelimeyi chat\'e yaz', w / 2, ay, { boy: 21, kalin: 700, kontur: false, renk: T.soluk });
  } else if (d.asama === 'bildi' && d.kazanan) {
    ctx.font = `900 26px ${O.YAZI}`;
    const ad = d.kazanan.ad, ek = `  bildi!  +${d.kazanan.puan}`;
    const tw2 = ctx.measureText(ad).width; ctx.font = `800 24px ${O.YAZI}`; const ew = ctx.measureText(ek).width;
    const sx = w / 2 - (tw2 + ew) / 2;
    O.yazi(ctx, ad, sx, ay, { boy: 26, kalin: 900, hiza: 'left', kontur: false, renk: T === TEMALAR.acik ? T.yazi : (d.kazanan.renk || T.yazi) });
    O.yazi(ctx, ek, sx + tw2, ay, { boy: 24, kalin: 800, hiza: 'left', kontur: false, renk: T.dogru });
  } else if (d.asama === 'bilinemedi') {
    O.yazi(ctx, 'Süre doldu, kimse bilemedi', w / 2, ay, { boy: 22, kalin: 800, kontur: false, renk: T.yanlis });
  }
  ctx.restore();
}

function sonucCiz(T) {
  const l = d.siralama || [];
  const w = 760, h = 124 + Math.max(1, l.length) * 62;
  const { b, y } = konum(h);
  const g = Math.min(1, gecis * 3), ease = 1 - Math.pow(1 - g, 3);
  ctx.save();
  ctx.translate((W - w * b) / 2, y + (1 - ease) * 40); ctx.scale(b, b); ctx.globalAlpha = ease;
  O.kutu(ctx, 0, 0, w, h, 26, T.panel, T.cerceve, 1.5);
  O.yazi(ctx, 'TUR SONUCU', w / 2, 52, { boy: 30, kalin: 900, kontur: false, renk: T.vurgu });
  if (!l.length) O.yazi(ctx, 'Bu turda kimse kelime bilemedi', w / 2, 120, { boy: 24, kalin: 700, kontur: false, renk: T.yazi });
  const madalya = ['#ffd34d', '#cfd6e4', '#e0a46a'];
  l.forEach((o, i) => {
    const yy = 100 + i * 62, gi = Math.min(1, Math.max(0, (gecis - .2 - i * .12) * 4));
    ctx.save(); ctx.globalAlpha *= gi; ctx.translate((1 - gi) * -30, 0);
    O.kutu(ctx, 28, yy, w - 56, 52, 14, T.tas ? 'rgba(255,240,210,.12)' : T.kutu);
    ctx.beginPath(); ctx.arc(60, yy + 26, 16, 0, Math.PI * 2); ctx.fillStyle = madalya[i] || T.kutuCizgi; ctx.fill();
    O.yazi(ctx, String(i + 1), 60, yy + 27, { boy: 18, kalin: 900, kontur: false, renk: '#0b0d14' });
    ctx.font = `800 25px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, o.ad, 400), 92, yy + 27, { boy: 25, kalin: 800, hiza: 'left', kontur: false, renk: T === TEMALAR.acik ? T.yazi : (o.renk || T.yazi) });
    O.yazi(ctx, `${o.bilinen} kelime`, w - 190, yy + 27, { boy: 19, kalin: 650, hiza: 'right', kontur: false, renk: T.soluk });
    O.yazi(ctx, `${o.puan}`, w - 52, yy + 27, { boy: 26, kalin: 900, hiza: 'right', kontur: false, renk: T.yazi });
    ctx.restore();
  });
  ctx.restore();
}

return {
  onGame(pub) {
    S = pub.settings || {};
    if (pub.enabled === false && !window.CHATPARK_SESSIZ) { d = null; return; }
    const o = pub.overlay || null;
    if (o && d && o.asama === d.asama && o.no === d.no && o.asama === 'kelime') {
      // açılan harfleri eşitle
      o.harfler.forEach((h, i) => { if (h && !d.harfler[i]) acilma[i] = performance.now(); });
      d.harfler = o.harfler; return;
    }
    durumAl(o);
  },
  onEvent(type, data) {
    if (type === 'durum') durumAl(data);
    else if (type === 'harf' && d && d.harfler) { if (!d.harfler[data.i]) { d.harfler[data.i] = data.harf; acilma[data.i] = performance.now(); ses('harf'); } }
  },
  update: dt => { muzik.guncelle(!!d && d.asama !== 'sonuc'); gecis += dt; parca.guncelle(dt); },
  draw: c => {
    ctx = c;
    if (d) { const T = tema(); if (d.asama === 'sonuc') sonucCiz(T); else kelimeCiz(T); }
    else {
  if (window.CHATPARK_SESSIZ) { O.yazi(ctx, 'Tur başlayınca kelime burada görünecek', W / 2, H / 2, { boy: 72, kalin: 800, renk: 'rgba(255,255,255,.9)' }); O.yazi(ctx, 'Önizlemek için aşağıdaki test butonlarını kullan', W / 2, H / 2 + 90, { boy: 46, kalin: 650, renk: 'rgba(255,255,255,.7)' }); }
    }
    parca.ciz(ctx);
  }
};
});
