// Çizim tahmini (overlay): kâğıt üzerinde yavaş yavaş beliren çizim ya da yayıncının çizgileri, harf ipuçları, bilen ve sonuç.
Chatpark.register('cizim', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx, S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'cizim');
const muzik = O.muzikMotoru(() => S, 'cizim');

let durum = null, zaman = 0, ilan = null, ilanT = 0, cizgiler = [];
const BW = 1000, BH = 625, BX = W / 2 - BW / 2, BY = H / 2 - BH / 2 + 60;

function durumAl(d) {
  const eski = durum; durum = d;
  if (!d) { cizgiler = []; return; }
  d.bitisZaman = performance.now() + d.kalanMs;
  if (d.cizgiler) cizgiler = d.cizgiler.map(c => ({ ...c, noktalar: [...c.noktalar] }));
  const yeni = !eski || eski.no !== d.no || eski.asama === 'sonuc';
  if (d.asama === 'cizim' && yeni) { ses('basla'); ilan = null; if (!d.cizgiler) cizgiler = []; }
  if (d.asama === 'bildi' && (!eski || eski.asama !== 'bildi')) { ilan = { tip: 'bildi', ...d.kazanan, kelime: d.harfler.join('') }; ilanT = 0; ses('dogru'); parca.konfeti(W / 2, BY, 50, 1); }
  if (d.asama === 'bilinemedi' && (!eski || eski.asama !== 'bilinemedi')) { ilan = { tip: 'yok', kelime: d.harfler.join('') }; ilanT = 0; ses('yanlis'); }
  if (d.asama === 'sonuc' && (!eski || eski.asama !== 'sonuc')) { ses('kazanan'); parca.konfeti(W / 2, H * .3, 80, 1.2); }
}

// ---------- hazır çizimler: kısmi çizim ----------
const P = (x, y) => [BX + BW / 2 - BH * .42 + x / 100 * BH * .84, BY + BH * .08 + y / 100 * BH * .84];
function sekilCiz(s, oran) {
  if (oran <= 0) return;
  const renk = typeof s[s.length - 1] === 'string' ? s[s.length - 1] : '#1f2430';
  const n = s.filter(x => typeof x === 'number');
  ctx.strokeStyle = renk; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  const tip = s[0];
  if (tip === 'l') {
    const pts = []; for (let i = 0; i < n.length; i += 2) pts.push(P(n[i], n[i + 1]));
    let top = 0; const uz = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); uz.push(d); top += d; }
    let kalan = top * oran; ctx.moveTo(...pts[0]);
    for (let i = 1; i < pts.length && kalan > 0; i++) { const k = Math.min(1, kalan / uz[i - 1]); ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k); kalan -= uz[i - 1]; }
  } else if (tip === 'c' || tip === 'e' || tip === 'a') {
    const [x, y] = P(n[0], n[1]), rx = n[2] / 100 * BH * .84, ry = (tip === 'e' ? n[3] : n[2]) / 100 * BH * .84;
    const a0 = tip === 'a' ? n[3] * Math.PI / 180 : -Math.PI / 2, a1 = tip === 'a' ? n[4] * Math.PI / 180 : a0 + Math.PI * 2;
    ctx.ellipse(x, y, rx, ry, 0, a0, a0 + (a1 - a0) * oran);
  } else if (tip === 'q') {
    const p0 = P(n[0], n[1]), k = P(n[2], n[3]), p1 = P(n[4], n[5]);
    ctx.moveTo(...p0);
    const adim = 24, son = Math.max(1, Math.round(adim * oran));
    for (let i = 1; i <= son; i++) { const t = i / adim * Math.min(1, oran * adim / son); const u = 1 - t; ctx.lineTo(u * u * p0[0] + 2 * u * t * k[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * k[1] + t * t * p1[1]); }
  }
  ctx.stroke();
}
function hazirCiz(sekil, oran) {
  const n = sekil.length, toplam = oran * n;
  for (let i = 0; i < n; i++) sekilCiz(sekil[i], Math.max(0, Math.min(1, toplam - i)));
}
// ---------- yayıncının çizgileri (0..1000 × 0..625) ----------
function cizgilerCiz() {
  const sx = BW / 1000, sy = BH / 625;
  for (const c of cizgiler) {
    const p = c.noktalar; if (p.length < 2) continue;
    ctx.strokeStyle = c.renk; ctx.lineWidth = c.kalin * sx; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(BX + p[0] * sx, BY + p[1] * sy);
    if (p.length === 2) ctx.lineTo(BX + p[0] * sx + .1, BY + p[1] * sy);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(BX + p[i] * sx, BY + p[i + 1] * sy);
    ctx.stroke();
  }
}

function ipucuCiz(harfler, y) {
  const n = harfler.length, kw = Math.min(54, 760 / Math.max(1, n)), top = n * kw;
  let x = W / 2 - top / 2;
  harfler.forEach(h => {
    if (h === ' ') { x += kw; return; }
    O.kutu(ctx, x + 3, y, kw - 6, kw * 1.15, 10, h ? 'rgba(255,204,61,.18)' : 'rgba(255,255,255,.08)', h ? '#ffcc3d' : 'rgba(255,255,255,.25)', 2);
    if (h) O.yazi(ctx, h, x + kw / 2, y + kw * .6, { boy: kw * .55, kalin: 900, kontur: false, renk: '#fff' });
    x += kw;
  });
}

function ciz() {
  const onizleme = window.CHATPARK_SESSIZ && !durum;
  const d = onizleme ? { asama: 'cizim', no: 2, toplam: 6, mod: 'otomatik', harfler: [null, null, 'L', null, null], sekil: [['e', 45, 50, 28, 16, '#f2994a'], ['l', 72, 50, 90, 36, 90, 64, 72, 50, '#f2994a'], ['c', 30, 46, 3, '#1f2430']], basla: Date.now() - 20000, sure: 60, bitisZaman: performance.now() + 40000, bilenSayi: 0 } : durum;
  if (!d) { parca.ciz(ctx); return; }
  if (d.asama !== 'sonuc') {
    // üst bilgi
    const kalan = Math.max(0, Math.ceil((d.bitisZaman - performance.now()) / 1000));
    O.kutu(ctx, BX, 26, BW, 92, 20, 'rgba(12,14,22,.9)');
    O.yazi(ctx, `Çizim ${d.no} / ${d.toplam}`, BX + 24, 50, { boy: 18, kalin: 800, hiza: 'left', kontur: false, renk: '#8790a6' });
    O.yazi(ctx, `${kalan} sn`, BX + BW - 24, 50, { boy: 22, kalin: 900, hiza: 'right', kontur: false, renk: kalan <= 10 && d.asama === 'cizim' ? '#ff6b6b' : '#ffcc3d' });
    ipucuCiz(d.harfler || [], 52);
    // kâğıt
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 30;
    O.kutu(ctx, BX, BY, BW, BH, 18, '#fbfaf6'); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.roundRect(BX, BY, BW, BH, 18); ctx.clip();
    if (d.mod === 'yayinci') cizgilerCiz();
    else if (d.sekil) {
      const oran = d.asama === 'cizim' ? Math.min(1, (Date.now() - d.basla) / (d.sure * 1000 * .7)) : 1;
      hazirCiz(d.sekil, oran);
    }
    ctx.restore();
    if (d.asama === 'cizim') O.yazi(ctx, 'Ne olduğunu bilince chat\'e yaz', W / 2, BY + BH + 36, { boy: 22, kalin: 850, renk: '#fff' });
  }
  // bildi / süre doldu bandı
  if (ilan && d.asama !== 'sonuc') {
    const g = Math.min(1, ilanT * 5);
    ctx.save(); ctx.globalAlpha = g;
    const bildi = ilan.tip === 'bildi';
    O.kutu(ctx, W / 2 - 360, BY + BH / 2 - 60, 720, 120, 24, 'rgba(12,14,22,.93)', bildi ? '#7dffa8' : '#ff6b6b', 3);
    ctx.font = `900 34px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, bildi ? `${ilan.ad} bildi!  +${ilan.puan}` : 'Süre doldu', 680), W / 2, BY + BH / 2 - 18, { boy: 34, kalin: 900, kontur: false, renk: bildi ? (ilan.renk || '#7dffa8') : '#ff9b9b' });
    O.yazi(ctx, ilan.kelime, W / 2, BY + BH / 2 + 30, { boy: 28, kalin: 900, kontur: false, renk: '#ffcc3d' });
    ctx.restore();
  }
  // sonuç
  if (d.asama === 'sonuc') {
    const l = d.siralama || [];
    const h = 150 + Math.max(1, l.length) * 52;
    O.kutu(ctx, W / 2 - 340, H / 2 - h / 2, 680, h, 26, 'rgba(12,14,22,.94)', '#ffcc3d', 3);
    O.yazi(ctx, 'ÇİZİM TAHMİNİ SONUÇLARI', W / 2, H / 2 - h / 2 + 50, { boy: 26, kalin: 900, kontur: false, renk: '#ffcc3d' });
    if (!l.length) O.yazi(ctx, 'Bu turda kimse bilemedi', W / 2, H / 2 + 30, { boy: 24, kalin: 800, kontur: false, renk: '#c5cbd8' });
    l.forEach((p, i) => {
      const y = H / 2 - h / 2 + 112 + i * 52;
      ctx.font = `850 26px ${O.YAZI}`;
      O.yazi(ctx, `${i + 1}. ${O.kisalt(ctx, p.ad, 380)}`, W / 2 - 290, y, { boy: 26, kalin: 850, hiza: 'left', kontur: false, renk: p.renk || '#fff' });
      O.yazi(ctx, `${p.puan} puan`, W / 2 + 290, y, { boy: 24, kalin: 900, hiza: 'right', kontur: false, renk: '#ffcc3d' });
    });
  }
  parca.ciz(ctx);
}

return {
  onGame(pub) {
    S = pub.settings || {};
    if (pub.enabled === false && !window.CHATPARK_SESSIZ) { durumAl(null); return; }
    durumAl(pub.overlay || null);
  },
  onEvent(type, data) {
    if (type === 'durum') durumAl(data);
    else if (type === 'harf') ses('harf');
    else if (type === 'cizgi') { const c = cizgiler.find(x => x.id === data.id); if (c) c.noktalar.push(...data.noktalar); else cizgiler.push({ ...data, noktalar: [...data.noktalar] }); }
    else if (type === 'cizgiler') cizgiler = data.map(c => ({ ...c, noktalar: [...c.noktalar] }));
  },
  update: dt => { zaman += dt; ilanT += dt; parca.guncelle(dt); muzik.guncelle(!!durum && durum.asama !== 'sonuc'); },
  draw: c => { ctx = c; ciz(); }
};
});
