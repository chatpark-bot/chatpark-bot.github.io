// Bomba (overlay): oyuncular çember üzerinde, bomba elden ele uçar, fitil hızlanır, patlayan elenir.
Chatpark.register('bomba', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx, S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'bomba');
const muzik = O.muzikMotoru(() => S, 'bomba');
const RENKLER = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff8fab', '#4ee6c1', '#ff9f1c', '#b5e48c', '#90dbf4', '#f15bb5', '#fee440'];

let durum = null, zaman = 0, sarsinti = 0, flas = 0, iptalYazi = 0;
let ucus = null;           // { kimden, kime, t }
let sonTik = 0, kalkanParla = 0;
const dogus = new Map();   // ad → katılım animasyonu
const patlayan = new Map(); // indeks → patlama zamanı

const CX = W / 2, CY = H / 2 + 70, BY = 128;
function konum(i, n) {
  const rx = Math.min(740, 280 + n * 40), ry = Math.min(310, 160 + n * 16);
  const a = -Math.PI / 2 + (i / Math.max(1, n)) * Math.PI * 2;
  return { x: CX + Math.cos(a) * rx, y: CY + Math.sin(a) * ry };
}
const fitilGecen = () => durum && durum.fitilBasla ? (Date.now() - durum.fitilBasla) / 1000 : 0;

function durumAl(d) {
  const eski = durum; durum = d;
  if (!d) { ucus = null; return; }
  if (d.asama === 'toplama') { d.bitisZaman = performance.now() + d.kalan; if (!eski || eski.asama !== 'toplama') { dogus.clear(); patlayan.clear(); ses('katil'); } }
  if (d.asama === 'oyun' && eski && eski.asama === 'toplama') ses('basla');
  if (d.asama === 'sonuc' && (!eski || eski.asama !== 'sonuc')) { ses('kazanan'); parca.konfeti(W / 2, H * .35, 90, 1.2); }
}

function bombaCiz(x, y, r, kivilcim) {
  ctx.save();
  // gövde
  const g = ctx.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
  g.addColorStop(0, '#5b6378'); g.addColorStop(1, '#14161d');
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#0a0b10'; ctx.stroke();
  // ağız ve fitil
  ctx.fillStyle = '#3a3f4f'; ctx.fillRect(x + r * .35, y - r * 1.05, r * .5, r * .35);
  ctx.beginPath(); ctx.moveTo(x + r * .6, y - r * 1.05);
  ctx.quadraticCurveTo(x + r * 1.1, y - r * 1.7, x + r * 1.45, y - r * 1.35);
  ctx.strokeStyle = '#c9a26b'; ctx.lineWidth = 4; ctx.stroke();
  // kıvılcım
  if (kivilcim > 0) {
    const sx = x + r * 1.45, sy = y - r * 1.35, b = 8 + Math.random() * 6 * kivilcim;
    ctx.globalCompositeOperation = 'lighter';
    const k = ctx.createRadialGradient(sx, sy, 0, sx, sy, b * 2.2);
    k.addColorStop(0, '#fff7c2'); k.addColorStop(.4, '#ffb300'); k.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = k; ctx.beginPath(); ctx.arc(sx, sy, b * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  // parlaklık
  ctx.beginPath(); ctx.arc(x - r * .35, y - r * .38, r * .22, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
  ctx.restore();
}

function oyuncuCiz(o, i, n, tutuyor) {
  const p = konum(i, n);
  const d = dogus.has(o.ad) ? Math.min(1, (zaman - dogus.get(o.ad)) * 4) : 1;
  const pt = patlayan.get(i);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(d * 1.4, d * 1.4);
  if (o.elendi) ctx.globalAlpha = .35;
  if (tutuyor) {
    const nab = 1 + Math.sin(zaman * 10) * .05;
    ctx.beginPath(); ctx.arc(0, -10, 58 * nab, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,90,40,.22)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,120,60,.8)'; ctx.stroke();
  }
  if (o.kalkan && !o.elendi) {
    ctx.beginPath(); ctx.arc(0, -10, 52, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(90,200,255,${.55 + Math.sin(zaman * 4) * .25})`; ctx.lineWidth = 4; ctx.stroke();
  }
  // titreme: bomba elindeyken ve fitil uzadıkça
  const tit = tutuyor ? Math.min(3, fitilGecen() / 8) : 0;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(O.avatarGorsel(o.avatar, o.ad), -30 + (Math.random() - .5) * tit, -58, 60, 80);
  if (o.elendi) {
    ctx.globalAlpha = .9; ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -40); ctx.lineTo(22, 4); ctx.moveTo(22, -40); ctx.lineTo(-22, 4); ctx.stroke();
    ctx.globalAlpha = .35;
  }
  ctx.font = `850 20px ${O.YAZI}`;
  O.yazi(ctx, O.kisalt(ctx, o.ad, 150), 0, 40, { boy: 20, kalin: 850, renk: o.renk || RENKLER[i % RENKLER.length] });
  ctx.restore();
  if (pt !== undefined && zaman - pt < .5) {   // patlama flaşı
    const k = (zaman - pt) / .5;
    ctx.save(); ctx.globalAlpha = 1 - k; ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(p.x, p.y - 20, 0, p.x, p.y - 20, 40 + k * 160);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(.35, '#ff9d2e'); g.addColorStop(1, 'rgba(255,40,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y - 20, 40 + k * 160, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function ust(metin, alt) {
  ctx.font = `900 30px ${O.YAZI}`;
  const w = Math.max(520, Math.min(980, ctx.measureText(metin).width + 140));
  O.kutu(ctx, W / 2 - w / 2, 26, w, alt ? 96 : 70, 20, 'rgba(12,14,22,.9)', 'rgba(255,120,60,.6)', 2);
  O.yazi(ctx, '💣', W / 2 - w / 2 + 44, 61, { boy: 32, kontur: false });
  O.yazi(ctx, O.kisalt(ctx, metin, w - 120), W / 2 + 14, 60, { boy: 30, kalin: 900, kontur: false, renk: '#fff' });
  if (alt) { ctx.font = `700 18px ${O.YAZI}`; O.yazi(ctx, O.kisalt(ctx, alt, w - 60), W / 2, 100, { boy: 18, kalin: 700, kontur: false, renk: '#ffb48a' }); }
}

function guncelle(dt) {
  zaman += dt; parca.guncelle(dt);
  muzik.guncelle(!!durum && durum.asama !== 'sonuc');
  sarsinti = Math.max(0, sarsinti - dt * 2); flas = Math.max(0, flas - dt * 2.5); kalkanParla = Math.max(0, kalkanParla - dt);
  if (iptalYazi > 0) iptalYazi -= dt;
  if (ucus) { ucus.t += dt; if (ucus.t > .45) ucus = null; }
  // fitil tıkırtısı: süre uzadıkça sıklaşır
  if (durum && durum.asama === 'oyun' && durum.tutan >= 0) {
    const aralik = Math.max(.12, .7 - fitilGecen() * .02);
    if (zaman - sonTik > aralik) { sonTik = zaman; ses('tik'); }
  }
}

function ciz() {
  if (window.CHATPARK_SESSIZ && !durum) {
    ust('Bomba turu başlayınca burada görünür');
    const n = 6; for (let i = 0; i < n; i++) oyuncuCiz({ ad: ['zeyno', 'kaan', 'mavi', 'efe', 'ada', 'nehir'][i], avatar: null }, i, n, i === 2);
    const p = konum(2, n); bombaCiz(p.x, p.y - BY, 30, 1);
    parca.ciz(ctx); return;
  }
  if (!durum) { parca.ciz(ctx); if (iptalYazi > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, iptalYazi); ust('Bomba turu iptal: yeterli oyuncu yok'); ctx.restore(); } return; }
  ctx.save();
  if (sarsinti > 0) ctx.translate((Math.random() - .5) * 18 * sarsinti, (Math.random() - .5) * 18 * sarsinti);
  const l = durum.oyuncular, n = l.length;
  if (durum.asama === 'toplama') {
    const kalan = Math.max(0, Math.ceil((durum.bitisZaman - performance.now()) / 1000));
    ust(`Katılmak için chat'e ${S.komut || '!bomba'} yaz`, `${n} kişi  ·  ${kalan} sn`);
  } else if (durum.asama === 'oyun') {
    const t = durum.tutan >= 0 ? l[durum.tutan] : null;
    ust(t ? `Bomba ${t.ad} elinde!` : 'Bomba yeni birine geçiyor…', t ? `Atmak için ${S.atKomutu || '!at'} yaz  ·  ${l.filter(o => !o.elendi).length} kişi kaldı` : '');
  }
  l.forEach((o, i) => oyuncuCiz(o, i, n, durum.asama === 'oyun' && i === durum.tutan));
  // bomba
  if (durum.asama === 'oyun' && durum.tutan >= 0) {
    const kiv = 1 + Math.min(2, fitilGecen() / 10);
    let p = konum(durum.tutan, n), x = p.x, y = p.y - BY;
    if (ucus) {
      const a = konum(ucus.kimden, n), k = Math.min(1, ucus.t / .45), e = k * k * (3 - 2 * k);
      x = a.x + (p.x - a.x) * e; y = (a.y - BY) + (p.y - a.y) * e - Math.sin(k * Math.PI) * 160;
    }
    bombaCiz(x, y, 30, kiv);
    if (Math.random() < .5) parca.kivilcim(x + 44, y - 40, '#ffcf4a', 1, 160);
  }
  ctx.restore();
  // sonuç
  if (durum.asama === 'sonuc' && durum.kazanan) {
    const k = durum.kazanan;
    ctx.save();
    O.kutu(ctx, W / 2 - 330, H / 2 - 190, 660, 330, 28, 'rgba(12,14,22,.94)', '#ffcc3d', 3);
    O.yazi(ctx, 'SON KALAN', W / 2, H / 2 - 145, { boy: 24, kalin: 900, kontur: false, renk: '#ffcc3d' });
    ctx.imageSmoothingEnabled = false; ctx.drawImage(O.avatarGorsel(k.avatar, k.ad), W / 2 - 48, H / 2 - 120, 96, 128);
    ctx.font = `900 40px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, k.ad, 600), W / 2, H / 2 + 52, { boy: 40, kalin: 900, renk: k.renk || '#fff' });
    O.yazi(ctx, `${k.kisi} kişi arasından bombadan kurtuldu`, W / 2, H / 2 + 98, { boy: 19, kalin: 600, kontur: false, renk: '#8790a6' });
    ctx.restore();
  }
  if (flas > 0) { ctx.save(); ctx.globalAlpha = flas * .5; ctx.fillStyle = '#ffd9a0'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  parca.ciz(ctx);
}

return {
  onGame(pub) {
    S = pub.settings || {};
    if (pub.veri && pub.veri.avatarlar) O.avatarlariYukle(pub.veri.avatarlar);
    if (pub.enabled === false && !window.CHATPARK_SESSIZ) { durumAl(null); return; }
    durumAl(pub.overlay || null);
  },
  onEvent(type, data) {
    if (type === 'durum') durumAl(data);
    else if (type === 'katildi') { if (durum && durum.asama === 'toplama' && !durum.oyuncular.some(o => o.ad === data.ad)) { durum.oyuncular.push({ ad: data.ad, renk: data.renk, avatar: data.avatar }); dogus.set(data.ad, zaman); ses('katil'); } }
    else if (type === 'atildi') { if (durum) { ucus = { kimden: data.kimden, kime: data.kime, t: 0 }; durum.tutan = data.kime; ses('vurus'); } }
    else if (type === 'patladi') {
      if (!durum) return;
      const p = konum(data.kim, durum.oyuncular.length);
      patlayan.set(data.kim, zaman); sarsinti = 1; flas = 1; ses('eleme');
      parca.kivilcim(p.x, p.y - 40, '#ffb300', 40, 620); parca.duman(p.x, p.y - 30, '#5a5a5a', 26);
      if (durum.oyuncular[data.kim]) durum.oyuncular[data.kim].elendi = true;
    }
    else if (type === 'kalkan') { if (durum) { const p = konum(data.kim, durum.oyuncular.length); parca.kivilcim(p.x, p.y - 20, '#7fd4ff', 30, 420); ses('dogru'); } }
    else if (type === 'iptal') { iptalYazi = 4; durumAl(null); }
  },
  update: guncelle,
  draw: c => { ctx = c; ciz(); }
};
});
