// Piyango (overlay): köşede pot kartı, ortada çekiliş çarkı (dönen isimler) ve kazı kazan kartı.
Chatpark.register('piyango', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx, S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'piyango');
let durum = null, cek = null, kazi = null, zaman = 0, potParla = 0, sonBilet = null;
const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

const fmt = n => Math.round(n).toLocaleString(window.CHATPARK_DIL === 'en' ? 'en-US' : 'tr-TR');
function kartYeri(w, h) {
  const b = Number(S.boyut) || 1, k = S.konum || 'sol-alt';
  return { b, x: k.includes('sag') ? W - 30 - w * b : 30, y: k.includes('ust') ? 30 : H - 30 - h * b };
}

function potKarti() {
  if (S.kartGoster === false || !durum) return;
  const w = 380, h = 132, p = kartYeri(w, h);
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.b, p.b);
  const parla = potParla > 0 ? potParla : 0;
  ctx.shadowColor = '#ffcc3d'; ctx.shadowBlur = 12 + parla * 30;
  O.kutu(ctx, 0, 0, w, h, 20, 'rgba(12,14,22,.9)', 'rgba(255,204,61,.7)', 2); ctx.shadowBlur = 0;
  ctx.font = `30px ${EMOJI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🎟️', 38, 40);
  O.yazi(ctx, 'PİYANGO', 70, 30, { boy: 15, kalin: 900, hiza: 'left', kontur: false, renk: '#ffcc3d' });
  O.yazi(ctx, `${fmt(durum.pot)} puan`, 70, 56, { boy: 28 + parla * 4, kalin: 900, hiza: 'left', kontur: false, renk: '#fff' });
  const kalan = durum.sonraki ? Math.max(0, Math.ceil((durum.bitisZaman - performance.now()) / 1000)) : 0;
  O.yazi(ctx, `${durum.bilet} bilet  ·  ${durum.kisi} kişi${durum.sonraki ? `  ·  ${Math.floor(kalan / 60)}:${String(kalan % 60).padStart(2, '0')}` : ''}`, 22, 94, { boy: 17, kalin: 700, hiza: 'left', kontur: false, renk: '#c5cbd8' });
  O.yazi(ctx, `Katılmak için ${S.biletKomut || '!bilet'} (${fmt(durum.fiyat)} puan)`, 22, 118, { boy: 15, kalin: 700, hiza: 'left', kontur: false, renk: '#8790a6' });
  if (sonBilet && zaman - sonBilet.t < 2.5) {
    const a = Math.min(1, (2.5 - (zaman - sonBilet.t)) * 2);
    ctx.globalAlpha = a; ctx.font = `800 16px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, `+${sonBilet.adet} ${sonBilet.ad}`, 170), w - 16, 30 - (zaman - sonBilet.t) * 8, { boy: 16, kalin: 800, hiza: 'right', kontur: false, renk: '#7dffa8' });
  }
  ctx.restore();
}

function cekilisCiz() {
  if (!cek) return;
  const t = zaman - cek.t, SURE = 5.6;
  const g = Math.min(1, t * 4) * Math.min(1, (SURE + 3.2 - t) * 2);
  if (g <= 0) { cek = null; return; }
  const w = 640, h = 300, x = W / 2 - w / 2, y = H / 2 - h / 2;
  ctx.save(); ctx.globalAlpha = g;
  ctx.shadowColor = '#ffcc3d'; ctx.shadowBlur = 30;
  O.kutu(ctx, x, y, w, h, 28, 'rgba(12,14,22,.95)', '#ffcc3d', 3); ctx.shadowBlur = 0;
  O.yazi(ctx, 'PİYANGO ÇEKİLİŞİ', W / 2, y + 44, { boy: 22, kalin: 900, kontur: false, renk: '#ffcc3d' });
  O.yazi(ctx, `${fmt(cek.pot)} puan`, W / 2, y + 84, { boy: 34, kalin: 900, kontur: false, renk: '#fff' });
  // dönen isimler: başta hızlı, sonra yavaşlar ve kazananda durur
  const adlar = cek.adlar.length ? cek.adlar : [cek.kazanan];
  const k = Math.min(1, t / SURE), ilerleme = (1 - Math.pow(1 - k, 3)) * (adlar.length * 6 + cek.hedef);
  const sira = Math.floor(ilerleme), kay = ilerleme - sira;
  if (sira !== cek.sonSira && k < 1) { cek.sonSira = sira; ses('tik'); }
  ctx.save(); ctx.beginPath(); ctx.rect(x + 20, y + 112, w - 40, 120); ctx.clip();
  for (let i = -1; i <= 1; i++) {
    const ad = k >= 1 && i === 0 ? cek.kazanan : adlar[((sira + i) % adlar.length + adlar.length) % adlar.length];
    const yy = y + 172 + (i - kay) * 54;
    const merkez = 1 - Math.min(1, Math.abs(i - kay));
    ctx.font = `900 ${28 + merkez * 14}px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, ad, w - 80), W / 2, yy, { boy: 28 + merkez * 14, kalin: 900, kontur: false, renk: k >= 1 && i === 0 ? '#ffcc3d' : `rgba(255,255,255,${.35 + merkez * .65})` });
  }
  ctx.restore();
  O.kutu(ctx, x + 40, y + 150, w - 80, 46, 12, null, 'rgba(255,204,61,.5)', 2);
  O.yazi(ctx, k >= 1 ? 'KAZANDI!' : `${cek.kisi} kişi  ·  ${cek.bilet} bilet`, W / 2, y + 262, { boy: 18, kalin: 800, kontur: false, renk: k >= 1 ? '#7dffa8' : '#8790a6' });
  if (k >= 1 && !cek.bitti) { cek.bitti = true; ses('kazanan'); parca.konfeti(W / 2, y + 40, 90, 1.2); }
  ctx.restore();
}

function kaziCiz() {
  if (!kazi) return;
  const t = zaman - kazi.t, ACIL = [0.9, 1.7, 2.5], SON = 3.4, BITIS = 5.6;
  if (t > BITIS) { kazi = null; return; }
  const w = 420, h = 230, b = Number(S.boyut) || 1, k = S.konum || 'sol-alt';
  const x = k.includes('sag') ? W - 30 - w * b : 30, y = k.includes('ust') ? 30 + 150 * b : H - 30 - (h + 150) * b;
  const g = Math.min(1, t * 5) * Math.min(1, (BITIS - t) * 3);
  ctx.save(); ctx.globalAlpha = g; ctx.translate(x, y); ctx.scale(b, b);
  O.kutu(ctx, 0, 0, w, h, 22, 'rgba(18,14,30,.95)', '#b36bff', 3);
  ctx.font = `900 18px ${O.YAZI}`;
  O.yazi(ctx, O.kisalt(ctx, `${kazi.ad} kazıyor`, w - 40), w / 2, 30, { boy: 18, kalin: 900, kontur: false, renk: '#d9b8ff' });
  for (let i = 0; i < 3; i++) {
    const kx = 30 + i * 125, ky = 54, kw = 110, kh = 110;
    O.kutu(ctx, kx, ky, kw, kh, 16, '#f4f0ff');
    ctx.font = `64px ${EMOJI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
    ctx.fillText(kazi.simgeler[i], kx + kw / 2, ky + kh / 2 + 4);
    const a = t - ACIL[i];
    if (a < 0.45) {   // gümüş kaplama, kazındıkça soldan sağa açılır
      const oran = Math.max(0, Math.min(1, a / 0.45));
      ctx.save(); ctx.beginPath(); ctx.roundRect(kx, ky, kw, kh, 16); ctx.clip();
      const gr = ctx.createLinearGradient(kx, ky, kx + kw, ky + kh); gr.addColorStop(0, '#c9ccd6'); gr.addColorStop(.5, '#eef0f5'); gr.addColorStop(1, '#a9aebb');
      ctx.fillStyle = gr; ctx.fillRect(kx + kw * oran, ky, kw * (1 - oran), kh);
      if (oran === 0) { ctx.font = `900 34px ${O.YAZI}`; ctx.fillStyle = 'rgba(80,84,100,.5)'; ctx.fillText('?', kx + kw / 2, ky + kh / 2); }
      ctx.restore();
      if (oran > 0 && oran < 1 && !kazi['k' + i]) { kazi['k' + i] = true; ses('harf'); parca.kivilcim(x + (kx + kw * oran) * b, y + (ky + kh / 2) * b, '#ffffff', 8, 220); }
    }
  }
  if (t > SON) {
    const kaz = kazi.kazanc > 0;
    if (!kazi.sesli) { kazi.sesli = true; ses(kaz ? 'nadir' : 'yanlis'); if (kaz) parca.konfeti(x + w / 2 * b, y + 60 * b, 50, .9); }
    O.yazi(ctx, kaz ? `+${fmt(kazi.kazanc)} puan!` : 'Bu sefer olmadı', w / 2, 196, { boy: kaz ? 30 : 22, kalin: 900, kontur: false, renk: kaz ? '#7dffa8' : '#8790a6' });
  }
  ctx.restore();
}

return {
  onGame(pub) {
    S = pub.settings || {};
    if (pub.enabled === false && !window.CHATPARK_SESSIZ) { durum = null; return; }
    if (pub.overlay) { durum = pub.overlay; durum.bitisZaman = performance.now() + (durum.kalanMs || 0); }
  },
  onEvent(type, data) {
    if (type === 'durum') { const eski = durum; durum = data; durum.bitisZaman = performance.now() + (data.kalanMs || 0); if (eski && data.pot > eski.pot) potParla = 1; }
    else if (type === 'bilet') { sonBilet = { ...data, t: zaman }; ses('katil'); potParla = 1; }
    else if (type === 'cekilis') { const adlar = data.adlar.filter(a => a !== data.kazanan); adlar.splice(Math.floor(Math.random() * (adlar.length + 1)), 0, data.kazanan); cek = { ...data, adlar, t: zaman, hedef: adlar.indexOf(data.kazanan), sonSira: -1 }; }
    else if (type === 'kazi') kazi = { ...data, t: zaman };
  },
  update: dt => { zaman += dt; parca.guncelle(dt); potParla = Math.max(0, potParla - dt * 1.5); },
  draw: c => {
    ctx = c;
    if (window.CHATPARK_SESSIZ && !durum) durum = { pot: 1250, bilet: 18, kisi: 7, sonraki: 1, bitisZaman: performance.now() + 252000, fiyat: 50 };
    potKarti(); cekilisCiz(); kaziCiz(); parca.ciz(ctx);
  }
};
});
