// Balık tutma (overlay tarafı): su, olta, şamandıra, yakalanan balığın zıplayıp gösterilmesi, son avlar.
Chatpark.register('balik', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx;
let S = {};
let BALIK = {}, NADIR = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'balik');

// ---------- Su temaları ----------
const TEMALAR = {
  deniz: { su: ['rgba(64,164,230,.92)', 'rgba(10,52,110,.96)'], yuzey: '#9be3ff', kopuk: 'rgba(255,255,255,.75)', damla: '#bfe9ff' },
  gol:   { su: ['rgba(70,160,140,.92)', 'rgba(16,64,58,.96)'], yuzey: '#a7ead8', kopuk: 'rgba(230,255,245,.6)', damla: '#c9f2e6', nilufer: true },
  gece:  { su: ['rgba(40,62,130,.92)', 'rgba(6,10,30,.97)'], yuzey: '#8fa6ff', kopuk: 'rgba(200,210,255,.45)', damla: '#a9b8ff', ay: true },
  buz:   { su: ['rgba(150,215,240,.94)', 'rgba(40,110,160,.96)'], yuzey: '#e8fbff', kopuk: 'rgba(255,255,255,.95)', damla: '#e8fbff', buz: true },
  lav:   { su: ['rgba(255,140,40,.95)', 'rgba(120,20,0,.97)'], yuzey: '#ffd36b', kopuk: 'rgba(255,230,150,.8)', damla: '#ffb347', lav: true }
};
const tema = () => TEMALAR[S.tema] || TEMALAR.deniz;

// ---------- Piksel balık çizici ----------
const onbellek = new Map();
function sprite(b) {
  if (onbellek.has(b.id)) return onbellek.get(b.id);
  const c = document.createElement('canvas'); c.width = 34; c.height = 22;
  const g = c.getContext('2d');
  const p = (x, y, r) => { if (r && x >= 0 && y >= 0 && x < 34 && y < 22) { g.fillStyle = r; g.fillRect(x, y, 1, 1); } };
  const elips = (cx, cy, rx, ry, r, alt) => { for (let y = 0; y < 22; y++) for (let x = 0; x < 34; x++) { const v = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (v <= 1) p(x, y, alt && y > cy ? alt : r); } };
  const kutu = (x1, y1, x2, y2, r) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) p(x, y, r); };
  const [r1, r2] = b.renk;
  const govde = (cx, cy, rx, ry) => {
    // kuyruk
    for (let i = 0; i < 6; i++) for (let y = -i; y <= i; y++) p(cx - rx - 5 + i, cy + y, r1);
    elips(cx, cy, rx, ry, r1, r2);
    // sırt yüzgeci
    for (let i = 0; i < 4; i++) kutu(cx - 2 + i, cy - ry - (3 - i) + 1, cx - 2 + i, cy - ry, r1);
    if (b.serit) for (let x = cx - rx + 2; x < cx + rx - 2; x++) p(x, cy - 1, b.serit);
    if (b.benek) [[-5, -2], [-1, -3], [3, -1], [-3, 1], [1, 2], [5, -2]].forEach(([dx, dy]) => { if (((dx / rx) ** 2 + (dy / ry) ** 2) < .8) p(cx + dx, cy + dy, b.benek); });
    // göz
    p(cx + rx - 3, cy - 2, '#ffffff'); p(cx + rx - 3, cy - 1, '#111');
    // ağız
    p(cx + rx, cy + 1, '#2b2b2b');
  };
  switch (b.sekil) {
    case 'balik': govde(17, 11, 10, 5); break;
    case 'yassi': govde(17, 11, 8, 7); break;
    case 'uzun': govde(18, 11, 12, 3.4); break;
    case 'kilic': govde(15, 11, 10, 4.5); kutu(25, 11, 33, 11, '#c9d3dd'); break;
    case 'kopek':
      for (let i = 0; i < 6; i++) { p(4 + i, 11 - i, r1); p(4 + i, 11 + i, r1); kutu(4 + i, 11 - i, 4 + i, 11 + i, r1); }
      elips(19, 12, 12, 5.5, r1, r2);
      for (let i = 0; i < 6; i++) kutu(15 + i, 6 - (5 - i) + 1, 15 + i, 7, r1);
      p(27, 10, '#111'); for (let x = 24; x < 30; x += 2) p(x, 14, '#fff');
      break;
    case 'yengec':
      elips(17, 13, 8, 5, r1, r2);
      [[8, 15], [9, 17], [25, 15], [24, 17]].forEach(([x, y]) => kutu(x, y, x + 1, y, r1));
      kutu(6, 7, 9, 9, r1); kutu(25, 7, 28, 9, r1); p(9, 10, r1); p(25, 10, r1); p(10, 11, r1); p(24, 11, r1);
      p(14, 7, '#111'); p(20, 7, '#111'); p(14, 8, r1); p(20, 8, r1);
      break;
    case 'ahtapot':
      elips(17, 8, 8, 7, r1);
      for (let k = 0; k < 6; k++) { const x0 = 10 + k * 2.8; for (let y = 13; y < 21; y++) p(Math.round(x0 + Math.sin(y * .9 + k) * 1.2), y, k % 2 ? r1 : r2); }
      kutu(13, 7, 14, 8, '#fff'); kutu(20, 7, 21, 8, '#fff'); p(14, 8, '#111'); p(21, 8, '#111');
      break;
    case 'istakoz':
      for (let i = 0; i < 5; i++) elips(10 + i * 3.2, 12, 2.2, 3.2 - i * .1, i % 2 ? r1 : r2);
      kutu(26, 8, 31, 10, r1); kutu(26, 13, 31, 15, r1); p(31, 9, r2); p(31, 14, r2); p(25, 11, '#111');
      for (let i = 0; i < 4; i++) p(3 + i, 12 + (i % 2), r1);
      break;
    case 'denizanasi':
      elips(17, 8, 9, 6, r1); for (let x = 9; x <= 25; x++) p(x, 8 + (x % 2), r2);
      for (let k = 0; k < 5; k++) for (let y = 13; y < 21; y++) if ((y + k) % 3) p(11 + k * 3 + (y % 2), y, r2);
      break;
    case 'bot':
      kutu(10, 4, 18, 15, r1); kutu(10, 13, 27, 17, r1); kutu(10, 18, 28, 18, r2); kutu(19, 13, 27, 13, r2); for (let y = 5; y < 13; y += 2) p(17, y, '#c8b08a');
      break;
    case 'kutu': kutu(11, 4, 22, 18, r1); kutu(11, 8, 22, 13, r2); kutu(11, 4, 22, 4, '#7f8c8d'); kutu(11, 18, 22, 18, '#7f8c8d'); break;
    case 'sise': kutu(14, 3, 18, 6, r2); kutu(12, 7, 20, 19, r1); kutu(13, 10, 19, 14, '#ffffff'); break;
    case 'yosun': for (let k = 0; k < 9; k++) for (let y = 4; y < 19; y++) p(Math.round(9 + k * 2 + Math.sin(y * .6 + k) * 1.5), y, k % 2 ? r1 : r2); break;
    case 'ejder':
      for (let x = 2; x < 28; x++) { const y = Math.round(12 + Math.sin(x * .45) * 4); kutu(x, y - 2, x, y + 2, x % 3 ? r1 : r2); if (x % 4 === 0) p(x, y - 3, r2); }
      elips(29, 9, 4, 3.5, r1); p(30, 8, '#ffde59'); p(31, 6, r2); p(32, 5, r2); p(27, 5, r2);
      break;
  }
  onbellek.set(b.id, c);
  return c;
}

// ---------- Durum ----------
let oltalar = [];        // { id, ad, renk, x, t, bekle, sonuc, asama }
let son = [];
let ilan = null;
let suAlfa = 0, sonAktivite = -Infinity, zaman = 0;

function suY() { return H - (Number(S.suYukseklik) || 170); }
function suGorunmeli() {
  if ((S.suGorunum || 'atinca') === 'hep') return true;
  if (oltalar.length) return true;
  return performance.now() - sonAktivite < (Number(S.suSure) || 60) * 1000;
}
function yerBul() {
  const kenar = 160, sol = S.sonAvlar === false ? kenar : 470;
  for (let k = 0; k < 20; k++) {
    const x = sol + Math.random() * (W - kenar - sol);
    if (oltalar.every(o => Math.abs(o.x - x) > 170)) return x;
  }
  return sol + Math.random() * (W - kenar - sol);
}

function guncelle(dt) {
  zaman += dt; parca.guncelle(dt);
  const hedef = suGorunmeli() ? 1 : 0;
  suAlfa += (hedef - suAlfa) * Math.min(1, dt * (hedef ? 5 : 2));
  if (suAlfa < .01 && !hedef) suAlfa = 0;
  const y0 = suY();
  for (const o of oltalar) {
    o.t += dt;
    if (o.asama === 'iniyor' && o.t > .45) { o.asama = 'bekliyor'; parca.damla(o.x, y0, tema().damla, 10); ses('su'); }
    if (o.asama === 'bekliyor' && o.t > o.bekle / 1000) {
      o.asama = 'cikti'; o.tc = 0;
      parca.damla(o.x, y0, tema().damla, 26);
      const n = o.sonuc.nadirlik, sira = Object.keys(NADIR).indexOf(n);
      ses(n === 'cop' ? 'yanlis' : sira >= 3 ? 'nadir' : 'dogru');
      if (sira >= 3) parca.kivilcim(o.x, y0 - 200, (NADIR[n] || {}).renk || '#fff', 30, 520);
      if (sira >= 4) { ilan = { ...o.sonuc, kim: o.ad, renk: o.renk, t: 0 }; parca.konfeti(W / 2, 200, 60, 1.1); }
    }
    if (o.asama === 'cikti') o.tc += dt;
  }
  oltalar = oltalar.filter(o => !(o.asama === 'cikti' && o.tc > 5));
  if (ilan && (ilan.t += dt) > 6) ilan = null;
}

function suCiz() {
  const T = tema(), y0 = suY();
  ctx.save(); ctx.globalAlpha = suAlfa;
  const g = ctx.createLinearGradient(0, y0, 0, H);
  g.addColorStop(0, T.su[0]); g.addColorStop(1, T.su[1]);
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y0 + Math.sin(x * .012 + zaman * 1.6) * 6 + Math.sin(x * .031 - zaman * 1.1) * 3);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  // yüzey çizgisi
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) { const y = y0 + Math.sin(x * .012 + zaman * 1.6) * 6 + Math.sin(x * .031 - zaman * 1.1) * 3; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.strokeStyle = T.kopuk; ctx.lineWidth = 4; ctx.stroke();
  // ışık yansımaları
  ctx.fillStyle = T.yuzey; ctx.globalAlpha = suAlfa * .35;
  for (let i = 0; i < 26; i++) { const x = (i * 157 + zaman * 22 * (i % 2 ? 1 : -1)) % W, y = y0 + 22 + (i * 37) % (H - y0 - 30); ctx.fillRect((x + W) % W, y, 28 + (i % 3) * 10, 3); }
  ctx.globalAlpha = suAlfa;
  if (T.nilufer) for (const x of [180, 520, 1420, 1760]) { ctx.fillStyle = '#3f8f3a'; ctx.beginPath(); ctx.ellipse(x, y0 + 8, 34, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ff9fc4'; ctx.beginPath(); ctx.arc(x + 8, y0 + 2, 7, 0, Math.PI * 2); ctx.fill(); }
  if (T.buz) for (const [x, w] of [[90, 260], [700, 180], [1300, 220], [1700, 300]]) { ctx.fillStyle = 'rgba(240,252,255,.95)'; ctx.beginPath(); ctx.roundRect(x, y0 - 6, w, 18, 8); ctx.fill(); }
  if (T.lav) for (let i = 0; i < 10; i++) { const x = (i * 211) % W, f = (zaman * .7 + i * .3) % 1; ctx.globalAlpha = suAlfa * (1 - f); ctx.fillStyle = '#ffd36b'; ctx.beginPath(); ctx.arc(x + 40, y0 + 40 - f * 30, 6 + f * 6, 0, Math.PI * 2); ctx.fill(); }
  if (T.ay) { ctx.globalAlpha = suAlfa * .5; ctx.fillStyle = '#e8ecff'; for (let i = 0; i < 6; i++) ctx.fillRect(W * .72 - 40 + Math.sin(zaman * 2 + i) * 10, y0 + 18 + i * 14, 80 - i * 10, 3); }
  ctx.restore();
}

function oltaCiz(o) {
  const y0 = suY(), b = Number(S.boyut) || 1;
  const nb = BALIK[o.sonuc.id] || { id: o.sonuc.id, sekil: 'balik', renk: ['#888', '#ccc'] };
  const n = NADIR[o.sonuc.nadirlik] || { renk: '#fff', ad: '' };
  ctx.save();
  if (o.asama === 'iniyor' || o.asama === 'bekliyor') {
    const ini = Math.min(1, o.t / .45);
    let y = o.asama === 'iniyor' ? (y0 - 260) + 260 * ini * ini : y0 + Math.sin(o.t * 3) * 3;
    const kalan = o.bekle / 1000 - o.t;
    if (o.asama === 'bekliyor' && kalan < .5) y += (.5 - kalan) * 30 + Math.sin(o.t * 40) * 3;   // vuruyor!
    // misina
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(o.x + 40, -10); ctx.quadraticCurveTo(o.x + 30, y - 160, o.x, y - 8); ctx.stroke();
    // şamandıra
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(o.x, y, 9 * b, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(o.x, y, 9 * b, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(o.x - 1, y - 16 * b, 2, 8 * b);
    ctx.font = `800 ${Math.round(18 * b)}px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, o.ad, 220), o.x, y - 34 * b, { boy: Math.round(18 * b), renk: o.renk || '#fff' });
  } else {
    // balık zıplar, havada asılı kalır, sonra suya geri düşer
    const t = o.tc, cik = Math.min(1, t / .55), dus = Math.max(0, (t - 4.3) / .7);
    const tepe = y0 - 210 * b;
    const y = dus > 0 ? tepe + (y0 + 40 - tepe) * dus * dus : y0 - (y0 - tepe) * (1 - Math.pow(1 - cik, 3));
    const a = dus > 0 ? dus * 1.4 : (1 - cik) * -1.2 + Math.sin(t * 6) * .08;
    const alfa = dus > 0 ? 1 - dus : 1;
    ctx.globalAlpha = alfa;
    const sira = Object.keys(NADIR).indexOf(o.sonuc.nadirlik);
    if (sira >= 2) {
      const rg = ctx.createRadialGradient(o.x, y, 10, o.x, y, 110 * b);
      rg.addColorStop(0, n.renk + 'aa'); rg.addColorStop(1, n.renk + '00');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(o.x, y, 110 * b, 0, Math.PI * 2); ctx.fill();
      if (Math.random() < .3) parca.kivilcim(o.x + (Math.random() - .5) * 120 * b, y + (Math.random() - .5) * 60 * b, n.renk, 1, 80);
    }
    const sp = sprite(nb), sw = 34 * 4.2 * b, sh = 22 * 4.2 * b;
    ctx.save(); ctx.translate(o.x, y); ctx.rotate(a); ctx.imageSmoothingEnabled = false; ctx.drawImage(sp, -sw / 2, -sh / 2, sw, sh); ctx.restore();
    if (dus === 0 && t > .3) {
      const ka = Math.min(1, (t - .3) * 4);
      ctx.globalAlpha = alfa * ka;
      O.yazi(ctx, O.kisalt(ctx, o.ad, 260), o.x, y - sh / 2 - 30 * b, { boy: Math.round(20 * b), kalin: 800, renk: o.renk || '#fff' });
      const kg = Number(o.sonuc.kg).toLocaleString(window.CHATPARK_DIL === 'en' ? 'en-US' : 'tr-TR');
      O.yazi(ctx, `${O.cevir(o.sonuc.ad)}  ·  ${kg} kg`, o.x, y + sh / 2 + 22 * b, { boy: Math.round(24 * b), kalin: 900, renk: '#fff' });
      ctx.font = `900 ${Math.round(14 * b)}px ${O.YAZI}`;
      const et = O.buyuk(n.ad) + (o.sonuc.rekor ? '  ·  ' + O.buyuk('DEV') : ''), ew = ctx.measureText(et).width + 22 * b;
      O.kutu(ctx, o.x - ew / 2, y + sh / 2 + 42 * b, ew, 24 * b, 12 * b, n.renk);
      O.yazi(ctx, et, o.x, y + sh / 2 + 54.5 * b, { boy: Math.round(14 * b), kalin: 900, kontur: false, renk: '#0b0d14' });
      if (o.sonuc.coin) O.yazi(ctx, `+${o.sonuc.coin} puan`, o.x, y + sh / 2 + 86 * b, { boy: Math.round(17 * b), kalin: 800, renk: '#ffd34d' });
    }
  }
  ctx.restore();
}

function sonCiz() {
  if (S.sonAvlar === false || !son.length || suAlfa <= 0) return;
  const y0 = suY();
  ctx.save(); ctx.globalAlpha = suAlfa * .95;
  const l = son.slice(0, 5), x = 30, h = 30, ust = y0 - 30 - l.length * h;
  O.yazi(ctx, 'SON AVLAR', x, ust - 18, { boy: 15, kalin: 900, hiza: 'left', renk: '#ffffff' });
  l.forEach((s, i) => {
    const n = NADIR[s.nadirlik] || { renk: '#fff' };
    ctx.font = `750 17px ${O.YAZI}`;
    const metin = `${s.ad}  ·  ${O.cevir(s.balik)} ${Number(s.kg).toLocaleString(window.CHATPARK_DIL === 'en' ? 'en-US' : 'tr-TR')} kg`;
    const w = ctx.measureText(metin).width + 34;
    O.kutu(ctx, x, ust + i * h, w, h - 4, 8, 'rgba(10,14,24,.72)');
    ctx.fillStyle = n.renk; ctx.beginPath(); ctx.arc(x + 13, ust + i * h + 13, 5, 0, Math.PI * 2); ctx.fill();
    O.yazi(ctx, metin, x + 25, ust + i * h + 14, { boy: 17, kalin: 750, hiza: 'left', kontur: false, renk: '#eef1f6' });
  });
  ctx.restore();
}

function ilanCiz() {
  if (!ilan) return;
  const n = NADIR[ilan.nadirlik] || { renk: '#ffb02e', ad: '' };
  const t = ilan.t, g = Math.min(1, t * 4) * Math.min(1, (6 - t) * 2);
  ctx.save(); ctx.globalAlpha = g;
  const w = 760, h = 104, x = W / 2 - w / 2, y = 40 + (1 - Math.min(1, t * 4)) * -30;
  ctx.shadowColor = n.renk; ctx.shadowBlur = 30;
  O.kutu(ctx, x, y, w, h, 20, 'rgba(10,12,20,.9)', n.renk, 3); ctx.shadowBlur = 0;
  O.yazi(ctx, `${O.buyuk(n.ad)} ${O.buyuk('AV!')}`, W / 2, y + 36, { boy: 30, kalin: 900, kontur: false, renk: n.renk });
  ctx.font = `800 24px ${O.YAZI}`;
  O.yazi(ctx, `${ilan.kim}, ${Number(ilan.kg).toLocaleString(window.CHATPARK_DIL === 'en' ? 'en-US' : 'tr-TR')} kg ${O.cevir(ilan.ad)} tuttu!`, W / 2, y + 74, { boy: 24, kalin: 800, kontur: false, renk: '#fff' });
  ctx.restore();
}

return {
  onGame(pub) {
    S = pub.settings || {};
    if (pub.veri) {
      if (pub.veri.avatarlar) O.avatarlariYukle(pub.veri.avatarlar);
      if (pub.veri.baliklar && !Object.keys(BALIK).length) pub.veri.baliklar.forEach(b => BALIK[b.id] = b);
      if (pub.veri.nadirlik) NADIR = pub.veri.nadirlik;
    }
    if (pub.overlay && pub.overlay.son) son = pub.overlay.son;
    if (pub.enabled === false && !window.CHATPARK_SESSIZ) oltalar = [];
  },
  onEvent(type, data) {
    if (type === 'at') {
      sonAktivite = performance.now();
      oltalar.push({ id: data.id, ad: data.ad, renk: data.renk, x: yerBul(), t: 0, bekle: data.bekle, sonuc: data.sonuc, asama: 'iniyor' });
    }
  },
  update: guncelle,
  draw: c => {
    ctx = c;
    if (suAlfa > 0) suCiz();
    else if (window.CHATPARK_SESSIZ && !oltalar.length) { O.yazi(ctx, 'Su, biri olta atınca görünecek', W / 2, H / 2, { boy: 72, kalin: 800, renk: 'rgba(255,255,255,.9)' }); O.yazi(ctx, 'Önizlemek için aşağıdaki test butonlarını kullan', W / 2, H / 2 + 90, { boy: 46, kalin: 650, renk: 'rgba(255,255,255,.7)' }); }
    for (const o of oltalar) oltaCiz(o);
    sonCiz();
    parca.ciz(ctx);
    ilanCiz();
  }
};
});
