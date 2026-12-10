// Bilgi yarışması (overlay tarafı): soru kartı, şıklar, süre, doğru cevap ve sonuç tablosu.
Chatpark.register('bilgi', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx;
let S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'bilgi');
const muzik = O.muzikMotoru(() => S, 'bilgi');

const TEMALAR = {
  gece:    { panel: 'rgba(14,16,26,.94)', cerceve: 'rgba(255,255,255,.08)', yazi: '#ffffff', soluk: '#9aa3b8', kutu: '#1c2133', kutuCizgi: '#2b3248', vurgu: '#ffcc3d', dogru: '#2ecc71', harf: ['#ff5c6c', '#4c9dff', '#ffc93d', '#3ddc84'], harfYazi: '#0b0d14' },
  acik:    { panel: 'rgba(255,255,255,.97)', cerceve: 'rgba(0,0,0,.06)', yazi: '#151822', soluk: '#5d6475', kutu: '#f1f3f8', kutuCizgi: '#dfe3ec', vurgu: '#5b5bf0', dogru: '#1fb866', harf: ['#ff5c6c', '#3f8cff', '#f5b400', '#22c55e'], harfYazi: '#ffffff' },
  neon:    { panel: 'rgba(12,6,30,.94)', cerceve: '#ff2fd6', yazi: '#ffffff', soluk: '#b9a6e8', kutu: '#1b0f3d', kutuCizgi: '#3d2a7a', vurgu: '#00e5ff', dogru: '#39ff9f', harf: ['#ff2fd6', '#00e5ff', '#ffe600', '#39ff9f'], harfYazi: '#0c061e', parla: true },
  yarisma: { panel: 'rgba(6,16,58,.96)', cerceve: '#c9a227', yazi: '#ffffff', soluk: '#aab6e8', kutu: '#0f1f6e', kutuCizgi: '#c9a227', vurgu: '#ffd34d', dogru: '#28c76f', harf: ['#ffd34d', '#ffd34d', '#ffd34d', '#ffd34d'], harfYazi: '#06103a' }
};
const tema = () => TEMALAR[S.tema] || TEMALAR.gece;
const HARF = ['A', 'B', 'C', 'D'];

let d = null;           // uygulamadan gelen durum
let gecis = 0;          // yeni soru/aşama animasyonu (sn)
let sonTik = -1;
let anahtarSon = '';

function durumAl(yeni) {
  const eski = d;
  const anahtar = yeni ? yeni.asama + ':' + yeni.no : '';
  if (yeni && (yeni.asama === 'soru' || yeni.asama === 'cevap')) yeni.bitisZaman = performance.now() + (yeni.kalan || 0);
  d = yeni;
  if (anahtar !== anahtarSon) {
    gecis = 0; anahtarSon = anahtar;
    if (yeni && yeni.asama === 'soru') { ses('katil'); sonTik = -1; }
    if (yeni && yeni.asama === 'cevap') ses('dogru');
    if (yeni && yeni.asama === 'sonuc' && yeni.siralama && yeni.siralama.length) { ses('kazanan'); const k = kutuKonum(560); parca.konfeti(W / 2, k.y + 40, 70, 1.1); }
  }
  if (eski && yeni && eski.asama === yeni.asama && eski.no === yeni.no && yeni.asama === 'soru' && eski.bitisZaman) yeni.bitisZaman = eski.bitisZaman;
}

function kutuKonum(h) {
  const b = Number(S.boyut) || 1, w = 1240;
  const k = S.konum || 'alt';
  const y = k === 'ust' ? 40 : k === 'orta' ? (H - h * b) / 2 : H - 40 - h * b;
  return { b, w, x: (W - w * b) / 2, y };
}

function guncelle(dt) {
  muzik.guncelle(!!d && d.asama !== 'sonuc');
  gecis += dt; parca.guncelle(dt);
  if (d && d.asama === 'soru') {
    const kalan = Math.ceil(Math.max(0, d.bitisZaman - performance.now()) / 1000);
    if (kalan <= 5 && kalan > 0 && kalan !== sonTik) { sonTik = kalan; ses('tik'); }
  }
}

function soruCiz(T) {
  const h = 430;
  const { b, w, x, y } = kutuKonum(h);
  const g = Math.min(1, gecis * 4), ease = 1 - Math.pow(1 - g, 3);
  ctx.save();
  ctx.translate(x, y + (1 - ease) * 40); ctx.scale(b, b); ctx.globalAlpha = ease;
  if (T.parla) { ctx.shadowColor = T.cerceve; ctx.shadowBlur = 28; }
  O.kutu(ctx, 0, 0, w, h, 26, T.panel, T.cerceve, T.parla ? 2 : 1.5);
  ctx.shadowBlur = 0;

  // üst satır: kategori, soru no, süre
  ctx.font = `800 17px ${O.YAZI}`;
  const kat = O.buyuk(d.kategori);
  const kw = ctx.measureText(kat).width + 30;
  O.kutu(ctx, 32, 26, kw, 34, 17, T.vurgu);
  O.yazi(ctx, kat, 32 + kw / 2, 44, { boy: 17, kalin: 800, kontur: false, renk: T.harfYazi === '#ffffff' ? '#fff' : '#0b0d14' });
  O.yazi(ctx, `Soru ${d.no} / ${d.toplam}`, 32 + kw + 18, 44, { boy: 19, kalin: 700, hiza: 'left', kontur: false, renk: T.soluk });

  // süre halkası
  const kalanMs = d.asama === 'soru' ? Math.max(0, d.bitisZaman - performance.now()) : 0;
  const oran = d.sure ? kalanMs / (d.sure * 1000) : 0;
  const cx = w - 62, cy = 50, r = 30;
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(128,128,128,.25)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = oran < .25 ? '#ff4d5e' : T.vurgu; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * oran); ctx.stroke(); ctx.lineCap = 'butt';
  O.yazi(ctx, d.asama === 'soru' ? String(Math.ceil(kalanMs / 1000)) : '✓', cx, cy + 1, { boy: 24, kalin: 900, kontur: false, renk: T.yazi });

  // soru metni
  ctx.font = `800 36px ${O.YAZI}`;
  const satir = O.satirla(ctx, d.metin, w - 220).slice(0, 3);
  const sy = satir.length === 1 ? 118 : satir.length === 2 ? 100 : 86;
  satir.forEach((s, i) => O.yazi(ctx, s, w / 2, sy + i * 42, { boy: 36, kalin: 800, kontur: false, renk: T.yazi }));

  // şıklar
  const tw = (w - 32 * 2 - 20) / 2, th = 80, ty0 = 186;
  const toplamCevap = d.dagilim ? d.dagilim.reduce((a, b) => a + b, 0) : 0;
  d.siklar.forEach((sik, i) => {
    const sx = 32 + (i % 2) * (tw + 20), syy = ty0 + Math.floor(i / 2) * (th + 16);
    const gi = Math.min(1, Math.max(0, (gecis - .12 - i * .06) * 5));
    const cevap = d.asama === 'cevap', dogru = cevap && i === d.dogru;
    ctx.save();
    ctx.globalAlpha *= gi * (cevap && !dogru ? .45 : 1);
    ctx.translate(sx + tw / 2, syy + th / 2); ctx.scale(.94 + .06 * gi, .94 + .06 * gi); ctx.translate(-tw / 2, -th / 2);
    O.kutu(ctx, 0, 0, tw, th, 16, dogru ? T.dogru : T.kutu, dogru ? T.dogru : T.kutuCizgi, 2);
    // dağılım çubuğu
    if (cevap && toplamCevap) {
      const p = d.dagilim[i] / toplamCevap;
      ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, tw, th, 16); ctx.clip();
      ctx.fillStyle = dogru ? 'rgba(255,255,255,.18)' : 'rgba(128,128,128,.18)';
      ctx.fillRect(0, 0, tw * p * Math.min(1, gecis * 2), th); ctx.restore();
      O.yazi(ctx, O.yuzde(p), tw - 22, th / 2 + 1, { boy: 22, kalin: 800, hiza: 'right', kontur: false, renk: dogru ? '#fff' : T.soluk });
    }
    // harf
    ctx.beginPath(); ctx.arc(46, th / 2, 24, 0, Math.PI * 2); ctx.fillStyle = dogru ? '#ffffff' : T.harf[i]; ctx.fill();
    O.yazi(ctx, HARF[i], 46, th / 2 + 1, { boy: 26, kalin: 900, kontur: false, renk: dogru ? T.dogru : T.harfYazi });
    ctx.font = `750 27px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, sik, tw - 170), 88, th / 2 + 1, { boy: 27, kalin: 750, hiza: 'left', kontur: false, renk: dogru ? '#fff' : T.yazi });
    ctx.restore();
  });

  // alt satır
  const ay = h - 34;
  if (d.asama === 'soru') {
    O.yazi(ctx, 'Cevap için chat\'e A, B, C ya da D yaz', 32, ay, { boy: 20, kalin: 650, hiza: 'left', kontur: false, renk: T.soluk });
    if (S.cevapSayisiGoster !== false) O.yazi(ctx, `${d.cevapSayisi || 0} cevap`, w - 32, ay, { boy: 20, kalin: 800, hiza: 'right', kontur: false, renk: T.yazi });
  } else {
    const h3 = d.hizlilar || [];
    const metin = h3.length ? `En hızlılar: ` : (toplamCevap ? 'Kimse bilemedi' : 'Kimse cevap vermedi');
    O.yazi(ctx, metin, 32, ay, { boy: 20, kalin: 700, hiza: 'left', kontur: false, renk: T.soluk });
    ctx.font = `800 20px ${O.YAZI}`;
    let xx = 32 + ctx.measureText(metin).width + 4;
    h3.forEach(o => {
      const t = `${o.ad} +${o.puan}`;
      O.yazi(ctx, t, xx, ay, { boy: 20, kalin: 800, hiza: 'left', kontur: false, renk: T.yazi });
      xx += ctx.measureText(t).width + 26;
    });
    if (toplamCevap) O.yazi(ctx, `${d.bilen || 0} / ${toplamCevap} kişi bildi`, w - 32, ay, { boy: 20, kalin: 800, hiza: 'right', kontur: false, renk: T.dogru });
  }
  ctx.restore();
}

function sonucCiz(T) {
  const l = d.siralama || [];
  const h = 124 + Math.max(1, l.length) * 62;
  const { b, x, y } = kutuKonum(h);
  const w = 760;
  const g = Math.min(1, gecis * 3), ease = 1 - Math.pow(1 - g, 3);
  ctx.save();
  ctx.translate((W - w * b) / 2, y + (1 - ease) * 40); ctx.scale(b, b); ctx.globalAlpha = ease;
  if (T.parla) { ctx.shadowColor = T.cerceve; ctx.shadowBlur = 28; }
  O.kutu(ctx, 0, 0, w, h, 26, T.panel, T.cerceve, 1.5); ctx.shadowBlur = 0;
  O.yazi(ctx, 'YARIŞMA SONUCU', w / 2, 52, { boy: 30, kalin: 900, kontur: false, renk: T.vurgu });
  if (!l.length) O.yazi(ctx, 'Bu sefer kimse doğru cevap veremedi', w / 2, 120, { boy: 24, kalin: 700, kontur: false, renk: T.yazi });
  const madalya = ['#ffd34d', '#cfd6e4', '#e0a46a'];
  l.forEach((o, i) => {
    const yy = 100 + i * 62, gi = Math.min(1, Math.max(0, (gecis - .2 - i * .12) * 4));
    ctx.save(); ctx.globalAlpha *= gi; ctx.translate((1 - gi) * -30, 0);
    O.kutu(ctx, 28, yy, w - 56, 52, 14, i === 0 ? 'rgba(255,211,77,.14)' : T.kutu);
    ctx.beginPath(); ctx.arc(60, yy + 26, 16, 0, Math.PI * 2); ctx.fillStyle = madalya[i] || T.kutuCizgi; ctx.fill();
    O.yazi(ctx, String(i + 1), 60, yy + 27, { boy: 18, kalin: 900, kontur: false, renk: '#0b0d14' });
    ctx.font = `800 25px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, o.ad, 400), 92, yy + 27, { boy: 25, kalin: 800, hiza: 'left', kontur: false, renk: T === TEMALAR.acik ? T.yazi : (o.renk || T.yazi) });
    O.yazi(ctx, `${o.dogru} doğru`, w - 190, yy + 27, { boy: 19, kalin: 650, hiza: 'right', kontur: false, renk: T.soluk });
    O.yazi(ctx, `${o.puan}`, w - 52, yy + 27, { boy: 26, kalin: 900, hiza: 'right', kontur: false, renk: T.yazi });
    ctx.restore();
  });
  ctx.restore();
}

function ciz() {
  if (!d) {
  if (window.CHATPARK_SESSIZ) { O.yazi(ctx, 'Yarışma başlayınca soru burada görünecek', W / 2, H / 2, { boy: 72, kalin: 800, renk: 'rgba(255,255,255,.9)' }); O.yazi(ctx, 'Önizlemek için aşağıdaki test butonlarını kullan', W / 2, H / 2 + 90, { boy: 46, kalin: 650, renk: 'rgba(255,255,255,.7)' }); }
  }
  if (d) {
    const T = tema();
    if (d.asama === 'soru' || d.asama === 'cevap') soruCiz(T);
    else if (d.asama === 'sonuc') sonucCiz(T);
  }
  parca.ciz(ctx);
}

return {
  onGame(pub) {
    S = pub.settings || {};
    if (pub.enabled === false && !window.CHATPARK_SESSIZ) { d = null; return; }
    const o = pub.overlay || null;
    const yeniAnahtar = o ? o.asama + ':' + o.no : '';
    if (yeniAnahtar !== anahtarSon || !d) durumAl(o);
  },
  onEvent(type, data) {
    if (type === 'durum') durumAl(data);
    else if (type === 'sayi' && d) d.cevapSayisi = data.cevapSayisi;
  },
  update: guncelle,
  draw: c => { ctx = c; ciz(); }
};
});
