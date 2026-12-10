// Düello (overlay): meydan okuma bildirimi ve iki karakterin kısa dövüşü.
Chatpark.register('duello', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx, S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'duello');
let d = null, t = 0, davet = null, sonVurus = -1;

function konum(w, h) {
  const b = Number(S.boyut) || 1, k = S.konum || 'sag-ust', m = 30;
  const x = k.includes('sol') ? m : k === 'orta' ? (W - w * b) / 2 : W - m - w * b;
  const y = k.includes('ust') ? m : k === 'orta' ? (H - h * b) / 2 : H - m - h * b;
  return { x, y, b };
}

function ciz() {
  // davet bildirimi
  if (davet && !d) {
    davet.t += 1 / 60;
    if (davet.t > 6) davet = null;
    else {
      const w = 460, h = 70, { x, y, b } = konum(w, h), a = Math.min(1, davet.t * 4) * Math.min(1, (6 - davet.t) * 2);
      ctx.save(); ctx.translate(x, y); ctx.scale(b, b); ctx.globalAlpha = a;
      O.kutu(ctx, 0, 0, w, h, 16, 'rgba(12,14,22,.9)', 'rgba(255,92,108,.6)', 2);
      ctx.font = `800 20px ${O.YAZI}`;
      O.yazi(ctx, O.kisalt(ctx, `${davet.a} ⚔ ${davet.b}`, w - 30), w / 2, 26, { boy: 20, kalin: 800, kontur: false, renk: '#fff' });
      O.yazi(ctx, `${davet.bahis} puanına düello teklifi`, w / 2, 51, { boy: 15, kalin: 650, kontur: false, renk: '#ff8a96' });
      ctx.restore();
    }
  }
  if (!d) { parca.ciz(ctx); return; }
  const w = 560, h = 270, { x, y, b } = konum(w, h);
  const giris = Math.min(1, t * 3), cikis = t > 7 ? Math.max(0, 1 - (t - 7) * 2) : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(b, b); ctx.globalAlpha = giris * cikis;
  O.kutu(ctx, 0, 0, w, h, 22, 'rgba(12,14,22,.92)', 'rgba(255,204,61,.45)', 2);
  O.yazi(ctx, 'DÜELLO', w / 2, 30, { boy: 20, kalin: 900, kontur: false, renk: '#ffcc3d' });
  O.yazi(ctx, `Pot: ${d.pot} puan`, w / 2, 54, { boy: 15, kalin: 700, kontur: false, renk: '#c3c9d8' });
  // vuruşlar 1.2 sn'den sonra 0.7 sn arayla
  const i = Math.min(d.vuruslar.length - 1, Math.floor((t - 1.2) / 0.7));
  const v = i >= 0 ? d.vuruslar[i] : { canA: 100, canB: 100, vuran: -1 };
  if (i >= 0 && i !== sonVurus) { sonVurus = i; ses('vurus'); parca.kivilcim(x + (v.vuran === 0 ? 380 : 180) * b, y + 150 * b, '#ffd166', 14, 360); }
  const faz = i >= 0 ? Math.max(0, 1 - ((t - 1.2) - i * 0.7) / 0.25) : 0;
  [[d.a, 120, v.canA, 1, 0], [d.b, w - 120, v.canB, -1, 1]].forEach(([o, cx, can, yon, k]) => {
    const vurdu = v.vuran === k ? faz * 60 * yon : 0, yedi = v.vuran === 1 - k ? faz * -14 * yon : 0;
    const bitti = t > 1.2 + d.vuruslar.length * 0.7, kaybetti = bitti && k !== d.kazanan;
    ctx.save(); ctx.translate(cx + vurdu + yedi, 160); if (yon < 0) ctx.scale(-1, 1);
    if (kaybetti) { ctx.rotate(-yon * 0.9 * Math.min(1, (t - 1.2 - d.vuruslar.length * 0.7) * 3)); ctx.globalAlpha *= .6; }
    ctx.imageSmoothingEnabled = false; ctx.drawImage(O.avatarGorsel(o.avatar, o.ad), -36, -48, 72, 96);
    ctx.restore();
    const bw = 170, bx = cx - bw / 2;
    ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(bx, 222, bw, 10);
    ctx.fillStyle = can > 50 ? '#3ddc84' : can > 20 ? '#ffc93d' : '#ff4d5e'; ctx.fillRect(bx, 222, bw * can / 100, 10);
    ctx.font = `800 18px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, o.ad, 200), cx, 250, { boy: 18, kalin: 800, kontur: false, renk: o.renk || '#fff' });
  });
  O.yazi(ctx, 'VS', w / 2, 150, { boy: 34, kalin: 900, kontur: false, renk: 'rgba(255,255,255,.25)' });
  const bitis = 1.2 + d.vuruslar.length * 0.7;
  if (t > bitis + 0.2) {
    const k = d.kazanan === 0 ? d.a : d.b, g = Math.min(1, (t - bitis - 0.2) * 4);
    ctx.globalAlpha *= g;
    O.kutu(ctx, w / 2 - 170, 96, 340, 56, 14, 'rgba(255,204,61,.95)');
    ctx.font = `900 22px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, `${k.ad} kazandı!`, 320), w / 2, 124, { boy: 22, kalin: 900, kontur: false, renk: '#17130a' });
  }
  ctx.restore();
  parca.ciz(ctx);
}

return {
  onGame(pub) { S = pub.settings || {}; if (pub.veri && pub.veri.avatarlar) O.avatarlariYukle(pub.veri.avatarlar); if (pub.enabled === false && !window.CHATPARK_SESSIZ) d = null; },
  onEvent(type, data) {
    if (type === 'duello') { d = data; t = 0; sonVurus = -1; davet = null; ses('katil'); }
    if (type === 'davet') davet = { ...data, t: 0 };
  },
  update: dt => {
    parca.guncelle(dt);
    if (!d) return;
    const once = t; t += dt;
    const bitis = 1.2 + d.vuruslar.length * 0.7;
    if (once <= bitis + 0.2 && t > bitis + 0.2) { ses('kazanan'); const { x, y, b } = konum(560, 270); parca.konfeti(x + 280 * b, y + 120 * b, 40); }
    if (t > 7.6) d = null;
  },
  draw: c => { ctx = c; ciz(); }
};
});
