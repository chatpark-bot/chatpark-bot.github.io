// Boss savaşı (overlay): canavar, can çubuğu, uçuşan hasar sayıları, saldırı dalgası, liderler ve sonuç.
Chatpark.register('boss', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx, S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'boss');
const muzik = O.muzikMotoru(() => S, 'boss');

const TURLER = {
  ejder: { ana: '#d9473f', koyu: '#8e2320', goz: '#ffd34d', vurgu: '#ff9f43' },
  balcik: { ana: '#57d364', koyu: '#24873a', goz: '#ffffff', vurgu: '#b6ff8a' },
  golem: { ana: '#8c939f', koyu: '#4a505c', goz: '#5ef2ff', vurgu: '#5ef2ff' },
  hayalet: { ana: '#9d7bff', koyu: '#5a3fbf', goz: '#ff5dd8', vurgu: '#e2d6ff' }
};
let durum = null, zaman = 0, vurulma = 0, saldiriT = 0, sonucT = 0, sersemler = [], sersemT = 0, canGoster = 1;
const sayilar = [];   // uçuşan hasar sayıları
const BX = W / 2, BY = H / 2 + 70;

function durumAl(d) {
  const eski = durum; durum = d;
  if (!d) return;
  d.bitisZaman = performance.now() + d.kalanMs;
  if (d.asama === 'savas' && (!eski || eski.asama !== 'savas')) { ses('basla'); canGoster = 1; sayilar.length = 0; }
  if (d.asama === 'sonuc' && (!eski || eski.asama !== 'sonuc')) {
    sonucT = 0;
    if (d.sonuc && d.sonuc.yenildi) { ses('kazanan'); parca.konfeti(W / 2, H * .3, 100, 1.3); parca.kivilcim(BX, BY, '#ffd166', 60, 700); }
    else ses('yanlis');
  }
}

function bossCiz(tur, x, y, r) {
  const T = TURLER[tur] || TURLER.ejder;
  const nefes = Math.sin(zaman * 2.2) * .03, sar = vurulma > 0 ? (Math.random() - .5) * 18 * vurulma : 0;
  const egil = saldiriT > 0 ? Math.sin(Math.min(1, saldiriT) * Math.PI) * .12 : 0;
  ctx.save();
  ctx.translate(x + sar, y);
  ctx.scale(1 + nefes + egil, 1 - nefes + egil);
  // gölge
  ctx.save(); ctx.scale(1, .25); ctx.beginPath(); ctx.arc(0, r * 4.1, r * .9, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.45)';
  if (tur === 'ejder') {
    // kanatlar
    ctx.fillStyle = T.koyu;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * .5, -r * .2); ctx.lineTo(s * r * 1.55, -r * .95 + Math.sin(zaman * 3) * 12); ctx.lineTo(s * r * 1.35, -r * .1); ctx.lineTo(s * r * 1.6, r * .25); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * .92, 0, 0, Math.PI * 2); ctx.fillStyle = T.ana; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, r * .35, r * .6, r * .45, 0, 0, Math.PI * 2); ctx.fillStyle = '#f2b26b'; ctx.fill();
    ctx.fillStyle = '#f6efe1';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * .45, -r * .7); ctx.lineTo(s * r * .78, -r * 1.35); ctx.lineTo(s * r * .72, -r * .6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  } else if (tur === 'balcik') {
    const dal = k => Math.sin(zaman * 4 + k) * r * .05;
    ctx.beginPath(); ctx.moveTo(-r, r * .55);
    ctx.bezierCurveTo(-r * 1.1, -r * .5 + dal(1), -r * .5, -r * 1.05 + dal(2), 0, -r * 1.02);
    ctx.bezierCurveTo(r * .5, -r * 1.05 + dal(3), r * 1.1, -r * .5 + dal(4), r, r * .55);
    ctx.quadraticCurveTo(0, r * .8, -r, r * .55); ctx.closePath();
    const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, T.vurgu); g.addColorStop(1, T.ana);
    ctx.fillStyle = g; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-r * .45, -r * .55, r * .18, r * .1, -.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
    // taç
    ctx.fillStyle = '#ffcc3d'; ctx.beginPath(); ctx.moveTo(-r * .35, -r * .98); ctx.lineTo(-r * .3, -r * 1.3); ctx.lineTo(-r * .12, -r * 1.12); ctx.lineTo(0, -r * 1.36); ctx.lineTo(r * .12, -r * 1.12); ctx.lineTo(r * .3, -r * 1.3); ctx.lineTo(r * .35, -r * .98); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (tur === 'golem') {
    ctx.fillStyle = T.koyu;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(s * r * 1.05 - r * .3, -r * .35 + Math.sin(zaman * 2 + s) * 8, r * .6, r * .95, 18); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.roundRect(-r * .9, -r * .95, r * 1.8, r * 1.75, 30); ctx.fillStyle = T.ana; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = T.vurgu; ctx.lineWidth = 4; ctx.globalAlpha = .6 + Math.sin(zaman * 5) * .3;
    ctx.beginPath(); ctx.moveTo(-r * .6, r * .1); ctx.lineTo(-r * .3, r * .3); ctx.lineTo(-r * .4, r * .6); ctx.moveTo(r * .5, -r * .7); ctx.lineTo(r * .3, -r * .45); ctx.lineTo(r * .45, -r * .2); ctx.stroke();
    ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 6;
  } else {
    ctx.globalAlpha = .9;
    ctx.beginPath(); ctx.moveTo(-r, r * .7);
    ctx.lineTo(-r, -r * .1); ctx.arc(0, -r * .1, r, Math.PI, 0); ctx.lineTo(r, r * .7);
    for (let i = 0; i < 5; i++) { const x1 = r - (i + .5) * r * .4, x2 = r - (i + 1) * r * .4; ctx.quadraticCurveTo(x1, r * (1 + Math.sin(zaman * 5 + i) * .15), x2, r * .7); }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, T.vurgu); g.addColorStop(1, T.ana);
    ctx.fillStyle = g; ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
  }
  // gözler
  const kizgin = saldiriT > 0;
  for (const s of [-1, 1]) {
    const gx = s * r * .34, gy = tur === 'golem' ? -r * .45 : -r * .28;
    ctx.beginPath(); ctx.ellipse(gx, gy, r * .17, r * .2, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(gx + Math.sin(zaman * .7) * r * .04, gy + r * .03, r * .09, 0, Math.PI * 2); ctx.fillStyle = kizgin ? '#ff2a2a' : T.goz === '#ffffff' ? '#1b2a1b' : '#141414'; ctx.fill();
    if (kizgin) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(gx, gy, r * .28, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,40,40,.25)'; ctx.fill(); ctx.restore(); }
    // kaşlar
    ctx.strokeStyle = '#1a1010'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(gx - s * r * .2, gy - r * .3 + (kizgin ? -6 : 0)); ctx.lineTo(gx + s * r * .14, gy - r * .2 + (kizgin ? 8 : 0)); ctx.stroke();
  }
  // ağız
  ctx.beginPath(); const ay = tur === 'golem' ? r * .25 : r * .2, ac = kizgin ? r * .28 : r * .12;
  ctx.ellipse(0, ay, r * .38, ac, 0, 0, Math.PI); ctx.fillStyle = '#2a0c10'; ctx.fill();
  ctx.fillStyle = '#fff'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * r * .14 - r * .05, ay); ctx.lineTo(i * r * .14, ay + r * .1); ctx.lineTo(i * r * .14 + r * .05, ay); ctx.fill(); }
  // vurulma parlaması
  if (vurulma > .5) { ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,255,255,${(vurulma - .5) * .4})`; ctx.fill(); }
  ctx.restore();
}

function guncelle(dt) {
  zaman += dt; parca.guncelle(dt);
  muzik.guncelle(!!durum && durum.asama === 'savas');
  vurulma = Math.max(0, vurulma - dt * 4); saldiriT = Math.max(0, saldiriT - dt * 1.2); sersemT = Math.max(0, sersemT - dt); sonucT += dt;
  if (durum) canGoster += ((durum.can / Math.max(1, durum.maxCan)) - canGoster) * Math.min(1, dt * 6);
  for (let i = sayilar.length - 1; i >= 0; i--) { const s = sayilar[i]; s.t += dt; s.y -= dt * 90; if (s.t > 1.4) sayilar.splice(i, 1); }
}

function ciz() {
  const onizleme = window.CHATPARK_SESSIZ && !durum;
  const d = onizleme ? { asama: 'savas', ad: 'Kara Ejder', tur: S.tur && S.tur !== 'karisik' ? S.tur : 'ejder', can: 1180, maxCan: 2000, liderler: [{ ad: 'zeyno', hasar: 312 }, { ad: 'kaan', hasar: 254 }, { ad: 'mavi', hasar: 188 }], kisi: 14, bitisZaman: performance.now() + 74000 } : durum;
  if (!d) { parca.ciz(ctx); return; }
  const r = 190;
  let gorun = 1, kayY = 0;
  if (d.asama === 'sonuc') { if (d.sonuc && d.sonuc.yenildi) gorun = Math.max(0, 1 - sonucT * 1.2); else { kayY = -sonucT * 500; gorun = Math.max(0, 1 - sonucT); } }
  if (gorun > 0) { ctx.save(); ctx.globalAlpha = gorun; bossCiz(d.tur, BX, BY + kayY, r * (d.asama === 'sonuc' && d.sonuc && d.sonuc.yenildi ? 1 + sonucT * .4 : 1)); ctx.restore(); }
  // saldırı dalgası
  if (saldiriT > 0) { const k = 1 - saldiriT; ctx.save(); ctx.globalAlpha = saldiriT; ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 10 * saldiriT; ctx.beginPath(); ctx.ellipse(BX, BY + r * .9, r * (1 + k * 3), r * .3 * (1 + k * 3), 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  // can çubuğu
  if (d.asama === 'savas' || onizleme) {
    const w = 900, x = W / 2 - w / 2, y = 34;
    O.kutu(ctx, x - 16, y - 14, w + 32, 104, 22, 'rgba(12,14,22,.9)', 'rgba(255,90,90,.55)', 2);
    ctx.font = `900 28px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, d.ad, 520), x, y + 16, { boy: 28, kalin: 900, hiza: 'left', kontur: false, renk: '#fff' });
    const kalan = Math.max(0, Math.ceil((d.bitisZaman - performance.now()) / 1000));
    O.yazi(ctx, `${Math.floor(kalan / 60)}:${String(kalan % 60).padStart(2, '0')}`, x + w, y + 16, { boy: 26, kalin: 900, hiza: 'right', kontur: false, renk: kalan <= 10 ? '#ff6b6b' : '#ffcc3d' });
    O.kutu(ctx, x, y + 40, w, 30, 15, 'rgba(255,255,255,.1)');
    const oran = Math.max(0, Math.min(1, canGoster));
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#ff3b3b'); g.addColorStop(1, '#ff9f43');
    if (oran > 0) O.kutu(ctx, x, y + 40, Math.max(30, w * oran), 30, 15, g);
    O.yazi(ctx, `${Math.max(0, Math.round(d.can)).toLocaleString('tr-TR')} / ${Math.round(d.maxCan).toLocaleString('tr-TR')}`, W / 2, y + 56, { boy: 17, kalin: 800, konturKalin: 4 });
    // talimat
    O.yazi(ctx, `Vurmak için chat'e ${S.komut || '!vur'} yaz  ·  ${d.kisi || 0} kişi savaşıyor`, W / 2, BY + r + 70, { boy: 24, kalin: 850, renk: '#fff' });
    // liderler
    const l = d.liderler || [];
    if (l.length) {
      const lx = W - 330, ly = 170;
      O.kutu(ctx, lx, ly, 300, 54 + l.length * 40, 18, 'rgba(12,14,22,.86)');
      O.yazi(ctx, 'EN ÇOK HASAR', lx + 150, ly + 26, { boy: 16, kalin: 900, kontur: false, renk: '#ff9f43' });
      l.forEach((o, i) => {
        ctx.font = `800 20px ${O.YAZI}`;
        O.yazi(ctx, `${i + 1}. ${O.kisalt(ctx, o.ad, 170)}`, lx + 18, ly + 62 + i * 40, { boy: 20, kalin: 800, hiza: 'left', kontur: false, renk: o.renk || '#fff' });
        O.yazi(ctx, String(o.hasar), lx + 282, ly + 62 + i * 40, { boy: 20, kalin: 900, hiza: 'right', kontur: false, renk: '#ffcc3d' });
      });
    }
  }
  // hasar sayıları
  for (const s of sayilar) {
    const a = Math.min(1, (1.4 - s.t) * 2.5), boy = s.tip === 'super' ? 54 : s.kritik ? 42 : 30;
    ctx.save(); ctx.globalAlpha = a;
    O.yazi(ctx, (s.kritik ? 'KRİTİK! ' : '') + '-' + s.hasar, s.x, s.y, { boy, kalin: 900, renk: s.tip === 'super' ? '#ff5dd8' : s.kritik ? '#ffcc3d' : '#fff', konturKalin: 6 });
    ctx.font = `800 16px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, s.ad, 180), s.x, s.y + boy * .7, { boy: 16, kalin: 800, renk: s.renk || '#d0d6e6', konturKalin: 4 });
    ctx.restore();
  }
  // sersemleyenler
  if (sersemT > 0 && sersemler.length) {
    ctx.save(); ctx.globalAlpha = Math.min(1, sersemT * 2);
    ctx.font = `800 22px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, `💫 ${sersemler.join(', ')} sersemledi!`, 900), W / 2, BY - r - 40, { boy: 22, kalin: 800, renk: '#ffb3b3' });
    ctx.restore();
  }
  // sonuç
  if (d.asama === 'sonuc' && d.sonuc && sonucT > .4) {
    const k = d.sonuc, g = Math.min(1, (sonucT - .4) * 3);
    ctx.save(); ctx.globalAlpha = g;
    O.kutu(ctx, W / 2 - 360, H / 2 - 170, 720, 320, 28, 'rgba(12,14,22,.94)', k.yenildi ? '#ffcc3d' : '#8790a6', 3);
    O.yazi(ctx, k.yenildi ? 'BOSS YENİLDİ!' : 'BOSS KAÇTI', W / 2, H / 2 - 118, { boy: 44, kalin: 900, kontur: false, renk: k.yenildi ? '#ffcc3d' : '#c5cbd8' });
    if (k.yenildi && k.mvp) {
      ctx.imageSmoothingEnabled = false; ctx.drawImage(O.avatarGorsel(k.mvp.avatar, k.mvp.ad), W / 2 - 40, H / 2 - 80, 80, 106);
      ctx.font = `900 32px ${O.YAZI}`;
      O.yazi(ctx, O.kisalt(ctx, `MVP: ${k.mvp.ad}`, 640), W / 2, H / 2 + 56, { boy: 32, kalin: 900, renk: k.mvp.renk || '#fff' });
      O.yazi(ctx, `${k.mvp.hasar} hasar  ·  ${k.kisi} kişi savaştı`, W / 2, H / 2 + 100, { boy: 20, kalin: 700, kontur: false, renk: '#8790a6' });
    } else {
      O.yazi(ctx, `Canının %${k.kalan} kaldı`, W / 2, H / 2 - 20, { boy: 30, kalin: 800, kontur: false, renk: '#fff' });
      O.yazi(ctx, `${k.kisi} kişi savaştı. Bir dahaki sefere!`, W / 2, H / 2 + 40, { boy: 22, kalin: 700, kontur: false, renk: '#8790a6' });
    }
    ctx.restore();
  }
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
    else if (type === 'vurus') {
      vurulma = data.tip === 'super' ? 1.6 : 1;
      const a = Math.random() * Math.PI * 2, rr = 120 + Math.random() * 90;
      sayilar.push({ ...data, x: BX + Math.cos(a) * rr, y: BY - 40 + Math.sin(a) * rr * .6, t: 0 });
      if (sayilar.length > 30) sayilar.shift();
      ses(data.kritik || data.tip === 'super' ? 'nadir' : 'vurus');
      if (data.tip === 'super') parca.kivilcim(BX, BY, '#ff5dd8', 40, 600);
      else if (data.kritik) parca.kivilcim(BX + (Math.random() - .5) * 200, BY + (Math.random() - .5) * 140, '#ffcc3d', 14, 380);
    }
    else if (type === 'saldiri') { saldiriT = 1; sersemler = data.hedefler || []; sersemT = sersemler.length ? Math.max(2, Math.min(5, data.sure)) : 0; ses('eleme'); parca.duman(BX, BY + 170, '#ffb3b3', 20); }
  },
  update: guncelle,
  draw: c => { ctx = c; ciz(); }
};
});
