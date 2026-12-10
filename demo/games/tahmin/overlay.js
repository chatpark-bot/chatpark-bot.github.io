// Tahmin (overlay): soru, seçeneklere konan puan oranları, süre ve sonuç.
Chatpark.register('tahmin', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx, S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'tahmin');
const RENK = ['#4c9dff', '#ff5c8a', '#3ddc84', '#ffb547'];
let d = null, g = 0, sonAsama = '', sonTik = -1, gosterilen = [0, 0, 0, 0];

function durumAl(y) {
  if (y && y.asama === 'acik') y.bitisZaman = performance.now() + y.kalan;
  if (y && d && d.asama === 'acik' && y.asama === 'acik' && d.bitisZaman) y.bitisZaman = d.bitisZaman;
  const a = y ? y.asama : '';
  if (a !== sonAsama) { g = 0; sonAsama = a; if (a === 'acik') ses('basla'); if (a === 'sonuc' && y.sonuc && !y.sonuc.iade) { ses('kazanan'); parca.konfeti(W - 300, 160, 50); } }
  d = y;
}

function ciz() {
  if (!d) { if (window.CHATPARK_SESSIZ) O.yazi(ctx, 'Tahmin açılınca burada görünür', W / 2, H / 2, { boy: 60, kalin: 800 }); parca.ciz(ctx); return; }
  const n = d.secenekler.length, w = 520, h = 112 + n * 62;
  const b = Number(S.boyut) || 1, k = S.konum || 'sag-ust', m = 30;
  const x = k.includes('sol') ? m : W - m - w * b, y = k.includes('ust') ? m : H - m - h * b;
  const e = 1 - Math.pow(1 - Math.min(1, g * 4), 3);
  ctx.save(); ctx.translate(x, y + (1 - e) * -20); ctx.scale(b, b); ctx.globalAlpha = e;
  O.kutu(ctx, 0, 0, w, h, 20, 'rgba(12,14,22,.92)', 'rgba(255,255,255,.1)', 1.5);
  const etiket = d.asama === 'acik' ? 'TAHMİN' : d.asama === 'kapali' ? 'TAHMİNLER KAPANDI' : 'SONUÇ';
  O.yazi(ctx, etiket, 22, 28, { boy: 15, kalin: 900, hiza: 'left', kontur: false, renk: d.asama === 'kapali' ? '#ff8a96' : '#ffcc3d' });
  const pot = d.toplam.reduce((a, t) => a + t.coin, 0);
  O.yazi(ctx, `Pot: ${pot.toLocaleString('tr-TR')} puan`, w - 22, 28, { boy: 15, kalin: 750, hiza: 'right', kontur: false, renk: '#c3c9d8' });
  ctx.font = `850 22px ${O.YAZI}`;
  O.yazi(ctx, O.kisalt(ctx, d.soru, w - 44), 22, 62, { boy: 22, kalin: 850, hiza: 'left', kontur: false, renk: '#fff' });
  d.secenekler.forEach((s, i) => {
    const yy = 88 + i * 62, t = d.toplam[i], oran = pot ? t.coin / pot : 0;
    gosterilen[i] += (oran - gosterilen[i]) * .12;
    const kazandi = d.asama === 'sonuc' && d.sonuc && d.sonuc.secim === i, soluk = d.asama === 'sonuc' && !kazandi;
    ctx.save(); if (soluk) ctx.globalAlpha *= .45;
    O.kutu(ctx, 18, yy, w - 36, 52, 12, 'rgba(255,255,255,.06)', kazandi ? '#3ddc84' : null, 2);
    ctx.save(); ctx.beginPath(); ctx.roundRect(18, yy, w - 36, 52, 12); ctx.clip();
    ctx.fillStyle = RENK[i] + '55'; ctx.fillRect(18, yy, (w - 36) * gosterilen[i], 52); ctx.restore();
    O.yazi(ctx, String(i + 1), 42, yy + 27, { boy: 20, kalin: 900, kontur: false, renk: RENK[i] });
    ctx.font = `800 19px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, s, w - 260), 64, yy + 27, { boy: 19, kalin: 800, hiza: 'left', kontur: false, renk: '#fff' });
    O.yazi(ctx, O.yuzde(oran), w - 36, yy + 19, { boy: 18, kalin: 900, hiza: 'right', kontur: false, renk: '#fff' });
    O.yazi(ctx, `${t.kisi} kişi · ${t.coin.toLocaleString('tr-TR')}`, w - 36, yy + 39, { boy: 12.5, kalin: 650, hiza: 'right', kontur: false, renk: '#aab2c4' });
    ctx.restore();
  });
  const ay = h - 20;
  if (d.asama === 'acik') {
    const kalan = Math.max(0, d.bitisZaman - performance.now());
    O.yazi(ctx, `"${S.komut || '!tahmin'} numara miktar" yaz`, 22, ay, { boy: 14, kalin: 650, hiza: 'left', kontur: false, renk: '#8790a6' });
    O.yazi(ctx, `${Math.ceil(kalan / 1000)} sn`, w - 22, ay, { boy: 15, kalin: 850, hiza: 'right', kontur: false, renk: kalan < 10000 ? '#ff8a96' : '#fff' });
  } else if (d.asama === 'sonuc' && d.sonuc) {
    const m = d.sonuc.iade ? 'Kimse bilemedi, puanlar iade edildi' : `${d.sonuc.kazanan} kişi kazandı · en çok ${d.sonuc.en} +${d.sonuc.enCoin}`;
    ctx.font = `750 14px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, m, w - 44), 22, ay, { boy: 14, kalin: 750, hiza: 'left', kontur: false, renk: '#3ddc84' });
  } else O.yazi(ctx, 'Sonuç bekleniyor…', 22, ay, { boy: 14, kalin: 650, hiza: 'left', kontur: false, renk: '#8790a6' });
  ctx.restore();
  parca.ciz(ctx);
}

return {
  onGame(pub) { S = pub.settings || {}; if (pub.enabled === false && !window.CHATPARK_SESSIZ) { d = null; return; } durumAl(pub.overlay || null); },
  onEvent(type, data) { if (type === 'durum') durumAl(data); },
  update: dt => {
    g += dt; parca.guncelle(dt);
    if (d && d.asama === 'acik') { const k = Math.ceil(Math.max(0, d.bitisZaman - performance.now()) / 1000); if (k <= 5 && k > 0 && k !== sonTik) { sonTik = k; ses('tik'); } }
  },
  draw: c => { ctx = c; ciz(); }
};
});
