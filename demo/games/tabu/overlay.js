// Tabu (overlay tarafı): süre, doğru/pas/tabu sayıları, harf sayısı, bilenler ve tur sonu sıralaması.
// Kelimenin kendisi buraya hiç gelmez; sadece bilindikten / geçildikten sonra olay akışında görünür.
Chatpark.register('tabu', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx;
let S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'tabu');
const muzik = O.muzikMotoru(() => S, 'tabu');

const TEMALAR = {
  gece:   { panel: 'rgba(14,16,26,.94)', cerceve: 'rgba(255,255,255,.08)', yazi: '#ffffff', soluk: '#9aa3b8', kutu: '#1f2538', marka: '#ff4f8b', markaYazi: '#fff', dogru: '#2ecc71', pas: '#9aa3b8', tabu: '#ff4d5e', vurgu: '#ffcc3d' },
  renkli: { panel: 'rgba(76,29,149,.95)', cerceve: '#ff7ad9', yazi: '#ffffff', soluk: '#e3d4ff', kutu: 'rgba(255,255,255,.14)', marka: '#ffe14d', markaYazi: '#3b0d6b', dogru: '#4dffb0', pas: '#d8c8ff', tabu: '#ff6b8b', vurgu: '#ffe14d' },
  acik:   { panel: 'rgba(255,255,255,.97)', cerceve: 'rgba(0,0,0,.06)', yazi: '#151822', soluk: '#5d6475', kutu: '#eef1f7', marka: '#e11d74', markaYazi: '#fff', dogru: '#16a34a', pas: '#6b7280', tabu: '#dc2626', vurgu: '#5b5bf0' }
};
const tema = () => TEMALAR[S.tema] || TEMALAR.gece;

let d = null, gecis = 0, sonAsama = '', sonOlay = 0, sonTik = -1;

function durumAl(yeni) {
  if (yeni) yeni.bitisZaman = performance.now() + (yeni.kalan || 0);
  const eski = d; d = yeni;
  const asama = yeni ? yeni.asama : '';
  if (asama !== sonAsama) {
    gecis = 0; sonAsama = asama;
    if (asama === 'oyun') ses('basla');
    if (asama === 'sonuc' && yeni.siralama && yeni.siralama.length) { ses('kazanan'); parca.konfeti(W / 2, H / 2, 70, 1.1); }
  }
  // yeni olay (bildi / pas / tabu)
  const ilk = yeni && yeni.olaylar && yeni.olaylar[0];
  if (ilk && ilk.t !== sonOlay) {
    if (sonOlay) {
      if (ilk.tip === 'dogru') { ses('dogru'); const k = konum(150); parca.konfeti(W / 2, k.y, 36); }
      else if (ilk.tip === 'tabu') ses('yanlis');
      else ses('harf');
    }
    sonOlay = ilk.t;
  }
  if (!yeni) sonOlay = 0;
}

function konum(h) {
  const b = Number(S.boyut) || 1;
  const y = S.konum === 'ust' ? 30 : H - 30 - h * b;
  return { b, y };
}

function oyunCiz(T) {
  const w = 1000, h = 150;
  const { b, y } = konum(h);
  const g = Math.min(1, gecis * 4), ease = 1 - Math.pow(1 - g, 3);
  ctx.save();
  ctx.translate((W - w * b) / 2, y + (1 - ease) * 30); ctx.scale(b, b); ctx.globalAlpha = ease;
  O.kutu(ctx, 0, 0, w, h, 24, T.panel, T.cerceve, 1.5);

  // marka
  O.kutu(ctx, 26, 24, 118, 46, 14, T.marka);
  O.yazi(ctx, 'TABU', 85, 48, { boy: 27, kalin: 900, kontur: false, renk: T.markaYazi });
  // sayaçlar
  const sayac = [['DOĞRU', d.dogru, T.dogru], ['PAS', `${d.pas}`, T.pas], ['TABU', d.tabu, T.tabu]];
  sayac.forEach(([ad, v, renk], i) => {
    const x = 170 + i * 150;
    O.kutu(ctx, x, 24, 134, 46, 14, T.kutu);
    O.yazi(ctx, String(v), x + 34, 48, { boy: 26, kalin: 900, kontur: false, renk });
    O.yazi(ctx, ad, x + 62, 48, { boy: 15, kalin: 800, hiza: 'left', kontur: false, renk: T.soluk });
  });
  O.yazi(ctx, `${d.pasKalan} pas hakkı`, 170 + 3 * 150 + 4, 48, { boy: 16, kalin: 700, hiza: 'left', kontur: false, renk: T.soluk });

  // süre
  const kalan = Math.max(0, d.bitisZaman - performance.now()), oran = d.sure ? kalan / (d.sure * 1000) : 0;
  const cx = w - 66, cy = 47, r = 30;
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(128,128,128,.25)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = oran < .2 ? T.tabu : T.vurgu; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * oran); ctx.stroke(); ctx.lineCap = 'butt';
  O.yazi(ctx, String(Math.ceil(kalan / 1000)), cx, cy + 1, { boy: 22, kalin: 900, kontur: false, renk: T.yazi });

  // alt satır: harf sayısı ya da açıklama
  if (d.harf) {
    const n = d.harf.length, kw = Math.min(30, (w - 340) / n - 6);
    let x = 26;
    for (let i = 0; i < n; i++) {
      if (d.harf[i] !== ' ') O.kutu(ctx, x, 94, kw, 34, 7, T.kutu);
      x += kw + 6;
    }
    O.yazi(ctx, `${d.harf.replace(/ /g, '').length} harf  ·  Anlatılan kelimeyi chat'e yaz`, x + 10, 111, { boy: 18, kalin: 700, hiza: 'left', kontur: false, renk: T.soluk });
  } else {
    O.yazi(ctx, 'Anlatılan kelimeyi chat\'e yaz, ilk bilen puanı kapar', 26, 111, { boy: 19, kalin: 700, hiza: 'left', kontur: false, renk: T.soluk });
  }
  ctx.restore();

  // olay akışı (panelin üstünde)
  const simdi = Date.now();
  const olaylar = (d.olaylar || []).filter(o => simdi - o.t < 7000).slice(0, 3);
  olaylar.forEach((o, i) => {
    const yas = (simdi - o.t) / 1000, alfa = Math.min(1, yas * 5) * Math.min(1, (7 - yas) * 1.5);
    const yy = S.konum === 'ust' ? y + (h + 16) * b + i * 52 * b : y - (58 + i * 52) * b;
    ctx.save(); ctx.globalAlpha = alfa;
    ctx.translate(W / 2, yy); ctx.scale(b, b);
    const renk = o.tip === 'dogru' ? T.dogru : o.tip === 'tabu' ? T.tabu : T.pas;
    const metin = o.tip === 'dogru' ? (o.ad ? `${o.ad} bildi: ${o.kelime}  +${o.puan}` : `Bilindi: ${o.kelime}`) : o.tip === 'tabu' ? `TABU! ${o.kelime}` : `Pas: ${o.kelime}`;
    ctx.font = `800 24px ${O.YAZI}`;
    const tw = ctx.measureText(metin).width + 48;
    O.kutu(ctx, -tw / 2, 0, tw, 44, 22, T.panel, renk, 2.5);
    O.yazi(ctx, metin, 0, 23, { boy: 24, kalin: 800, kontur: false, renk: o.tip === 'dogru' ? renk : T.yazi });
    ctx.restore();
  });
}

function sonucCiz(T) {
  const l = d.siralama || [];
  const w = 760, h = 160 + Math.max(1, l.length) * 62;
  const b = Number(S.boyut) || 1, y = (H - h * b) / 2;
  const g = Math.min(1, gecis * 3), ease = 1 - Math.pow(1 - g, 3);
  ctx.save();
  ctx.translate((W - w * b) / 2, y + (1 - ease) * 40); ctx.scale(b, b); ctx.globalAlpha = ease;
  O.kutu(ctx, 0, 0, w, h, 26, T.panel, T.cerceve, 1.5);
  O.yazi(ctx, 'TABU TURU BİTTİ', w / 2, 50, { boy: 30, kalin: 900, kontur: false, renk: T.marka });
  O.yazi(ctx, `${d.dogru} doğru  ·  ${d.pas} pas  ·  ${d.tabu} tabu`, w / 2, 90, { boy: 21, kalin: 700, kontur: false, renk: T.soluk });
  if (!l.length) O.yazi(ctx, 'Bu turda chat\'ten kimse bilemedi', w / 2, 150, { boy: 22, kalin: 700, kontur: false, renk: T.yazi });
  const madalya = ['#ffd34d', '#cfd6e4', '#e0a46a'];
  l.forEach((o, i) => {
    const yy = 128 + i * 62, gi = Math.min(1, Math.max(0, (gecis - .2 - i * .12) * 4));
    ctx.save(); ctx.globalAlpha *= gi; ctx.translate((1 - gi) * -30, 0);
    O.kutu(ctx, 28, yy, w - 56, 52, 14, T.kutu);
    ctx.beginPath(); ctx.arc(60, yy + 26, 16, 0, Math.PI * 2); ctx.fillStyle = madalya[i] || 'rgba(128,128,128,.4)'; ctx.fill();
    O.yazi(ctx, String(i + 1), 60, yy + 27, { boy: 18, kalin: 900, kontur: false, renk: '#0b0d14' });
    ctx.font = `800 25px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, o.ad, 400), 92, yy + 27, { boy: 25, kalin: 800, hiza: 'left', kontur: false, renk: T === TEMALAR.acik ? T.yazi : (o.renk || T.yazi) });
    O.yazi(ctx, `${o.bilen} kelime`, w - 190, yy + 27, { boy: 19, kalin: 650, hiza: 'right', kontur: false, renk: T.soluk });
    O.yazi(ctx, `${o.puan}`, w - 52, yy + 27, { boy: 26, kalin: 900, hiza: 'right', kontur: false, renk: T.yazi });
    ctx.restore();
  });
  ctx.restore();
}

return {
  onGame(pub) {
    S = pub.settings || {};
    if (pub.enabled === false && !window.CHATPARK_SESSIZ) { durumAl(null); return; }
    durumAl(pub.overlay || null);
  },
  onEvent(type, data) { if (type === 'durum') durumAl(data); },
  update: dt => {
    muzik.guncelle(!!d && d.asama === 'oyun');
    gecis += dt; parca.guncelle(dt);
    if (d && d.asama === 'oyun') { const k = Math.ceil(Math.max(0, d.bitisZaman - performance.now()) / 1000); if (k <= 5 && k > 0 && k !== sonTik) { sonTik = k; ses('tik'); } }
  },
  draw: c => {
    ctx = c;
    if (d) { const T = tema(); if (d.asama === 'oyun') oyunCiz(T); else if (d.asama === 'sonuc') sonucCiz(T); }
    else if (window.CHATPARK_SESSIZ) {
      O.yazi(ctx, 'Tabu turu başlayınca burada görünecek', W / 2, H / 2, { boy: 72, kalin: 800, renk: 'rgba(255,255,255,.9)' });
      O.yazi(ctx, 'Kelimeyi sadece anlatıcı ekranında sen görürsün', W / 2, H / 2 + 90, { boy: 46, kalin: 650, renk: 'rgba(255,255,255,.7)' });
    }
    parca.ciz(ctx);
  }
};
});
