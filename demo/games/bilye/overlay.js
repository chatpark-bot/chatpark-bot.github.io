// Bilye yarışı (overlay tarafı): parkur, katılım, geri sayım, yarışın oynatılması, canlı sıralama ve podyum.
Chatpark.register('bilye', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx;
let S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'bilye');
const muzik = O.muzikMotoru(() => S, 'bilye');
let motorHazir = !!window.BilyeMotor;
if (!motorHazir) { const sc = document.createElement('script'); sc.src = '/demo/games/bilye/sim.js'; sc.onload = () => { motorHazir = true; }; document.head.appendChild(sc); }

const TEMALAR = {
  neon:  { zemin: 'rgba(10,8,28,.88)', cizgi: '#00e5ff', cizgi2: '#ff2fd6', civi: '#ffe14d', tampon: '#ff2fd6', kayan: '#39ff9f', bitis: '#ffffff', parla: true },
  tahta: { zemin: 'rgba(78,52,30,.9)', cizgi: '#e2b77a', cizgi2: '#a87444', civi: '#f3e3c3', tampon: '#d9534f', kayan: '#ffcf6b', bitis: '#ffffff' },
  buz:   { zemin: 'rgba(200,230,250,.88)', cizgi: '#5e9fd0', cizgi2: '#3b78a8', civi: '#ffffff', tampon: '#4c9dff', kayan: '#2e86ab', bitis: '#1e3a5c' },
  uzay:  { zemin: 'rgba(6,8,20,.9)', cizgi: '#b8c4ff', cizgi2: '#7a6cff', civi: '#ffd166', tampon: '#ff8a3d', kayan: '#9ef0ff', bitis: '#ffffff', yildiz: true, parla: true }
};
const tema = () => TEMALAR[S.tema] || TEMALAR.neon;
const RENKLER = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff8fab', '#4ee6c1', '#ff9f1c', '#b5e48c', '#90dbf4', '#f15bb5', '#fee440'];

let durum = null, bekleyen = [], sim = null, simAnahtar = '', P = null, PAnahtar = '';
let ilan = null, ilanBasla = 0, iptalYazi = 0, zaman = 0, sonTik = -1, sesSon = 0;
const parlama = new Map(), bitisSirasi = new Map();

const anahtar = d => d ? [d.asama, d.oyuncular.length, d.yaris ? d.yaris.tohum : '', d.sonuc ? d.sonuc.ilk[0].ad : ''].join('|') : 'yok';
function durumAl(d) {
  const eski = durum; durum = d;
  if (!d) { sim = null; simAnahtar = ''; bekleyen = []; ilan = null; return; }
  if (d.asama === 'toplama' && (!eski || eski.asama !== 'toplama')) { bekleyen = []; ilan = null; sim = null; simAnahtar = ''; bitisSirasi.clear(); ses('katil'); }
  if (d.asama === 'toplama') d.bitisZaman = performance.now() + d.kalan;
  const var_ = new Set(bekleyen.map(b => b.ad));
  d.oyuncular.forEach((o, i) => { if (!var_.has(o.ad)) bekleyen.push({ ...o, dogus: -1 }); });
  if (d.asama !== 'toplama') bekleyen = d.oyuncular.map(o => ({ ...o, dogus: -1 }));
  if (d.asama === 'sonuc' && d.sonuc && (!eski || eski.asama !== 'sonuc')) { ilan = d.sonuc; ilanBasla = performance.now(); ses('kazanan'); parca.konfeti(W / 2, H * .36, 80, 1.2); }
}
function parkur() {
  if (!motorHazir) return null;
  const t = durum ? (durum.yaris ? durum.yaris.tohum : durum.tohum || 1) : 1;
  if (PAnahtar !== String(t)) { P = window.BilyeMotor.parkurUret(t); PAnahtar = String(t); }
  return P;
}
const renk = (o, i) => o.renk || RENKLER[i % RENKLER.length];

function guncelle(dt) {
  zaman += dt; parca.guncelle(dt);
  muzik.guncelle(!!durum && durum.asama !== 'sonuc');
  bekleyen.forEach(b => { if (b.dogus >= 0) b.dogus += dt; });
  for (const [k, v] of parlama) { if (v - dt <= 0) parlama.delete(k); else parlama.set(k, v - dt); }
  if (iptalYazi > 0) iptalYazi -= dt;
  if (!durum || !durum.yaris || !motorHazir) return;
  const anahtar_ = durum.yaris.tohum + ':' + durum.yaris.basla;
  if (simAnahtar !== anahtar_) { sim = window.BilyeMotor.BilyeSim(durum.yaris); simAnahtar = anahtar_; }
  const gecen = (Date.now() - durum.yaris.basla) / 1000;
  if (gecen < 0) { const k = Math.ceil(-gecen); if (k !== sonTik && k <= 3) { sonTik = k; ses('tik'); } return; }
  if (sonTik !== 0) { sonTik = 0; ses('basla'); }
  const hedef = Math.floor(gecen / window.BilyeMotor.ADIM), atla = hedef - sim.adim > 20;
  while (sim.adim < hedef && !sim.bitti) {
    sim.adimAt();
    const ol = sim.olaylariAl();
    if (atla && hedef - sim.adim > 5) { ol.forEach(o => { if (o.tip === 'bitis') bitisSirasi.set(o.o, o.sira); }); continue; }
    for (const o of ol) {
      if (o.tip === 'tampon') { parlama.set(o.x + ':' + o.y, .25); const n = performance.now(); if (n - sesSon > 120) { ses('vurus'); sesSon = n; } }
      if (o.tip === 'civi') parlama.set(o.x + ':' + o.y, .15);
      if (o.tip === 'bitis') { bitisSirasi.set(o.o, o.sira); const b = sim.bilyeler[o.o]; if (o.sira <= 3) { parca.kivilcim(b.x, b.y, ['#ffd34d', '#cfd6e4', '#e0a46a'][o.sira - 1], 24, 420); ses('dogru'); } if (o.sira === 1) parca.konfeti(b.x, b.y - 30, 50); }
    }
  }
}

function parkurCiz(T, P) {
  const { SOL, SAG, BITIS } = P;
  ctx.save();
  // zemin
  O.kutu(ctx, SOL - 30, 0, SAG - SOL + 60, H, 0, T.zemin);
  if (T.yildiz) { ctx.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 70; i++) ctx.fillRect(SOL + (i * 157) % (SAG - SOL), (i * 97) % H, 2, 2); }
  // bitiş çizgisi (dama)
  for (let x = 860; x < 1060; x += 20) for (let k = 0; k < 2; k++) { ctx.fillStyle = (x / 20 + k) % 2 ? T.bitis : 'rgba(0,0,0,.65)'; ctx.fillRect(x, BITIS + k * 10, 20, 10); }
  ctx.lineCap = 'round';
  if (T.parla) { ctx.shadowColor = T.cizgi; ctx.shadowBlur = 16; }
  P.cizgiler.forEach((c, i) => { ctx.strokeStyle = i < 2 ? T.cizgi2 : T.cizgi; ctx.lineWidth = i < 2 ? 8 : 10; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[2], c[3]); ctx.stroke(); });
  ctx.shadowBlur = 0;
  // kayan çubuklar
  const kayan = sim && sim.kayanKonum ? sim.kayanKonum : P.kayanlar.map(k => [SOL + 40, k.y, SOL + 40 + k.uzunluk, k.y]);
  ctx.strokeStyle = T.kayan; ctx.lineWidth = 10; if (T.parla) { ctx.shadowColor = T.kayan; ctx.shadowBlur = 14; }
  kayan.forEach(c => { ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[2], c[3]); ctx.stroke(); });
  ctx.shadowBlur = 0;
  // çiviler ve tamponlar
  P.civiler.forEach(c => { const p = parlama.get(c[0] + ':' + c[1]) || 0; ctx.fillStyle = T.civi; ctx.beginPath(); ctx.arc(c[0], c[1], c[2] + p * 12, 0, Math.PI * 2); ctx.fill(); });
  P.tamponlar.forEach(c => {
    const p = parlama.get(c[0] + ':' + c[1]) || 0;
    ctx.fillStyle = T.tampon; if (T.parla || p) { ctx.shadowColor = T.tampon; ctx.shadowBlur = 20 + p * 60; }
    ctx.beginPath(); ctx.arc(c[0], c[1], c[2] * (1 + p * .5), 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(c[0] - c[2] * .3, c[1] - c[2] * .3, c[2] * .35, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
}

function bilyeCiz(x, y, o, i, R, alfa = 1) {
  ctx.save(); ctx.globalAlpha = alfa;
  const r = renk(o, i);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(x + 2, y + 3, R, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(x - R * .4, y - R * .4, R * .1, x, y, R);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.25, r); g.addColorStop(1, r);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  // avatar yüzü
  const img = O.avatarGorsel(o.avatar, o.ad);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, R - 2, 0, Math.PI * 2); ctx.clip(); ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alfa * .9; ctx.drawImage(img, 0, 0, 12, 9, x - R + 2, y - R + 4, (R - 2) * 2, (R - 2) * 1.5); ctx.restore();
  ctx.restore();
}

function ciz() {
  const T = tema();
  if (!durum && !ilan && iptalYazi <= 0) {
    if (window.CHATPARK_SESSIZ) { const P = parkur(); if (P) parkurCiz(T, P); O.yazi(ctx, 'Yarış başlayınca bilyeler burada', W / 2, H / 2, { boy: 60, kalin: 800 }); }
    parca.ciz(ctx); return;
  }
  const P = parkur(); if (!P) return;
  const R = window.BilyeMotor.R;
  if (durum) {
    parkurCiz(T, P);
    if (durum.asama === 'toplama' || (durum.yaris && !sim)) {
      // başlangıç dizilimi
      bekleyen.forEach((b, i) => {
        const sira = Math.floor(i / 22), k = i % 22, x = P.SOL + 40 + k * ((P.SAG - P.SOL - 80) / 21), y = 40 + sira * 30;
        const z = b.dogus < 0 ? 1 : Math.min(1, b.dogus * 4);
        bilyeCiz(x, y - (1 - z) * 30 + Math.sin(zaman * 3 + i) * 1.5, b, i, R, z);
      });
      if (durum.asama === 'toplama') {
        const kalan = Math.max(0, durum.bitisZaman - performance.now()) / 1000;
        ctx.save(); O.kutu(ctx, W / 2 - 330, 130, 660, 92, 18, 'rgba(12,14,22,.9)', 'rgba(255,255,255,.1)');
        O.yazi(ctx, 'BİLYE YARIŞI', W / 2, 162, { boy: 32, kalin: 900, kontur: false, renk: '#ffcc3d' });
        O.yazi(ctx, `Katılmak için chat'e ${S.komut || '!bilye'} yaz  ·  ${bekleyen.length} kişi  ·  ${Math.ceil(kalan)} sn`, W / 2, 196, { boy: 20, kalin: 650, kontur: false, renk: '#dfe4ee' });
        ctx.restore();
      }
    }
    if (sim) {
      const gecen = (Date.now() - durum.yaris.basla) / 1000;
      // yukarıdan aşağı ilerlemeye göre sıra (bitenler önce)
      const sirali = sim.bilyeler.slice().sort((a, b) => (bitisSirasi.get(a.i) || 999) - (bitisSirasi.get(b.i) || 999) || b.y - a.y);
      const ilk5 = new Set(sirali.slice(0, 5).map(b => b.i));
      for (const b of sim.bilyeler) {
        const bs = bitisSirasi.get(b.i);
        if (bs && b.y > P.BITIS + 40) continue;
        bilyeCiz(b.x, b.y, bekleyen[b.i] || { ad: '?' }, b.i, R);
        const isim = S.isimGoster || 'liderler';
        if (isim === 'hepsi' || (isim === 'liderler' && ilk5.has(b.i))) {
          ctx.font = `800 15px ${O.YAZI}`;
          O.yazi(ctx, O.kisalt(ctx, (bekleyen[b.i] || {}).ad || '', 140), b.x, b.y - R - 12, { boy: 15, kalin: 800, renk: renk(bekleyen[b.i] || {}, b.i) });
        }
      }
      // canlı sıralama
      if (S.siralamaGoster !== false && gecen > 0) {
        ctx.save();
        const x = P.SAG + 50, w = 330;
        O.kutu(ctx, x, 40, w, 52 + Math.min(8, sirali.length) * 40, 16, 'rgba(12,14,22,.86)');
        O.yazi(ctx, 'SIRALAMA', x + 20, 66, { boy: 16, kalin: 900, hiza: 'left', kontur: false, renk: '#ffcc3d' });
        O.yazi(ctx, `${Math.floor(gecen)} sn`, x + w - 20, 66, { boy: 15, kalin: 700, hiza: 'right', kontur: false, renk: '#8790a6' });
        sirali.slice(0, 8).forEach((b, k) => {
          const y = 104 + k * 40, o = bekleyen[b.i] || { ad: '?' };
          bilyeCiz(x + 50, y, o, b.i, 12);
          O.yazi(ctx, String(k + 1), x + 24, y + 1, { boy: 17, kalin: 900, kontur: false, renk: k < 3 ? ['#ffd34d', '#cfd6e4', '#e0a46a'][k] : '#8790a6' });
          ctx.font = `750 18px ${O.YAZI}`;
          O.yazi(ctx, O.kisalt(ctx, o.ad, w - 120), x + 72, y + 1, { boy: 18, kalin: 750, hiza: 'left', kontur: false, renk: '#eef1f6' });
          if (bitisSirasi.get(b.i)) O.yazi(ctx, '✓', x + w - 22, y + 1, { boy: 18, kalin: 900, kontur: false, renk: '#3ddc84' });
        });
        ctx.restore();
      }
      if (gecen < 0) O.yazi(ctx, String(Math.ceil(-gecen)), W / 2, H / 2, { boy: 170, kalin: 900, renk: '#ffcc3d', konturKalin: 14 });
      else if (gecen < .9) O.yazi(ctx, 'BAŞLA!', W / 2, H / 2, { boy: 140, kalin: 900, renk: '#3ddc84', konturKalin: 14, alfa: 1 - gecen / .9 });
    }
  }
  parca.ciz(ctx);
  // podyum
  if (ilan && durum && durum.asama === 'sonuc') {
    const t = (performance.now() - ilanBasla) / 1000, g = Math.min(1, t * 3);
    ctx.save(); ctx.globalAlpha = g;
    const w = 720, h = 420, x = W / 2 - w / 2, y = H / 2 - h / 2;
    O.kutu(ctx, x, y, w, h, 24, 'rgba(12,14,22,.93)', 'rgba(255,204,61,.55)', 3);
    O.yazi(ctx, 'YARIŞ SONUCU', W / 2, y + 46, { boy: 26, kalin: 900, kontur: false, renk: '#ffcc3d' });
    const yer = [[W / 2, 170, '#ffd34d', 1], [W / 2 - 220, 120, '#cfd6e4', 2], [W / 2 + 220, 90, '#e0a46a', 3]];
    ilan.ilk.forEach((o, k) => {
      const [px, ph, rk, no] = yer[k], tabanY = y + h - 40, gi = Math.min(1, Math.max(0, (t - .2 - k * .15) * 4));
      ctx.save(); ctx.globalAlpha *= gi;
      O.kutu(ctx, px - 85, tabanY - ph * gi, 170, ph * gi, 10, rk + '33', rk, 2);
      O.yazi(ctx, String(no), px, tabanY - ph * gi + 30, { boy: 34, kalin: 900, kontur: false, renk: rk });
      bilyeCiz(px, tabanY - ph * gi - 46, o, 0, 34);
      ctx.font = `850 22px ${O.YAZI}`;
      O.yazi(ctx, O.kisalt(ctx, o.ad, 200), px, tabanY - ph * gi - 98, { boy: 22, kalin: 850, renk: o.renk || '#fff' });
      ctx.restore();
    });
    O.yazi(ctx, `${ilan.kisi} kişi yarıştı`, W / 2, y + 80, { boy: 17, kalin: 600, kontur: false, renk: '#8790a6' });
    ctx.restore();
  }
  if (iptalYazi > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, iptalYazi); O.kutu(ctx, W / 2 - 300, 40, 600, 70, 18, 'rgba(12,14,22,.86)'); O.yazi(ctx, 'Bilye yarışı iptal: yeterli oyuncu yok', W / 2, 75, { boy: 24, kalin: 800, kontur: false, renk: '#fff' }); ctx.restore(); }
}

return {
  onGame(pub) {
    S = pub.settings || {};
    if (pub.veri && pub.veri.avatarlar) O.avatarlariYukle(pub.veri.avatarlar);
    if (pub.enabled === false && !window.CHATPARK_SESSIZ) { durumAl(null); return; }
    const o = pub.overlay || null;
    if (anahtar(o) !== anahtar(durum)) durumAl(o);
  },
  onEvent(type, data) {
    if (type === 'durum') { if (anahtar(data) !== anahtar(durum)) durumAl(data); }
    else if (type === 'katildi') { if (durum && durum.asama === 'toplama' && !bekleyen.some(b => b.ad === data.ad)) { bekleyen.push({ ad: data.ad, renk: data.renk, avatar: data.avatar, dogus: 0 }); ses('katil'); } }
    else if (type === 'iptal') { iptalYazi = 4; durumAl(null); }
  },
  update: guncelle,
  draw: c => { ctx = c; ciz(); }
};
});
