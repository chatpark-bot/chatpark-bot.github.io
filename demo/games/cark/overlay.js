// Çark (overlay): dönen ödül çarkı, ibre, çeviren kişi ve sonuç.
Chatpark.register('cark', function (api) {
const { W, H } = api;
const O = window.ChatparkOrtak;
let ctx = api.ctx, S = {};
const parca = O.parcaciklar();
const ses = O.sesMotoru(() => S, 'cark');
let dilimler = [], c = null, t = 0, sonDilim = -1, gorunur = 0;

const yer = () => { const b = Number(S.boyut) || 1, k = S.konum || 'sag', r = 230 * b; return { b, r, x: k === 'sol' ? 60 + r : k === 'orta' ? W / 2 : W - 60 - r, y: k === 'orta' ? H / 2 + 20 : H - r - 70 }; };

function carkCiz(x, y, r, aci, l) {
  const n = l.length, dil = Math.PI * 2 / n;
  ctx.save(); ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.arc(0, 0, r + 12, 0, Math.PI * 2); ctx.fillStyle = '#1b1f2b'; ctx.fill(); ctx.shadowBlur = 0;
  ctx.rotate(aci);
  l.forEach((d, i) => {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * dil, (i + 1) * dil); ctx.closePath();
    ctx.fillStyle = d.renk; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.rotate(i * dil + dil / 2);
    ctx.font = `850 ${Math.max(12, Math.min(22, r * .09))}px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, d.ad, r * .68), r - 16, 0, { boy: Math.max(12, Math.min(22, r * .09)), kalin: 850, hiza: 'right', renk: '#fff', konturKalin: 4, konturRenk: 'rgba(0,0,0,.55)' });
    ctx.restore();
  });
  ctx.restore();
  // göbek ve ibre
  ctx.beginPath(); ctx.arc(x, y, r * .14, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * .09, 0, Math.PI * 2); ctx.fillStyle = '#ffcc3d'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + r + 4, y); ctx.lineTo(x + r + 40, y - 20); ctx.lineTo(x + r + 40, y + 20); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
}

return {
  onGame(pub) { S = pub.settings || {}; if (pub.overlay && pub.overlay.dilimler) dilimler = pub.overlay.dilimler; },
  onEvent(type, data) {
    if (type !== 'cevir') return;
    const n = data.dilimler.length, dil = Math.PI * 2 / n;
    // ibre sağda (0 rad): seçilen dilimin ortası 0 rad'a gelecek şekilde, birkaç tam tur
    const ic = (Math.random() - .5) * dil * .6;
    c = { ...data, hedef: Math.PI * 2 * (5 + Math.floor(Math.random() * 2)) - (data.sonuc * dil + dil / 2) + ic, sureS: data.sure / 1000 };
    t = 0; sonDilim = -1;
  },
  update: dt => {
    parca.guncelle(dt);
    gorunur += ((c ? 1 : 0) - gorunur) * Math.min(1, dt * 6);
    if (!c) return;
    const once = t; t += dt;
    const n = c.dilimler.length, dil = Math.PI * 2 / n;
    const oran = Math.min(1, t / c.sureS), aci = c.hedef * (1 - Math.pow(1 - oran, 4));
    const dilim = Math.floor(((-aci % (Math.PI * 2)) + Math.PI * 4) % (Math.PI * 2) / dil);
    if (dilim !== sonDilim && oran < 1) { sonDilim = dilim; ses('tik'); }
    if (once < c.sureS && t >= c.sureS) {
      const odul = c.dilimler[c.sonuc].ad;
      if (/^boş/i.test(odul)) ses('yanlis'); else { ses('kazanan'); const p = yer(); parca.konfeti(p.x, p.y - p.r, 60); }
    }
    if (t > c.sureS + 3.5) c = null;
  },
  draw: cx => {
    ctx = cx;
    const l = c ? c.dilimler : dilimler;
    if (window.CHATPARK_SESSIZ && !c) { const p = yer(); if (l.length) carkCiz(p.x, p.y, p.r, 0, l); parca.ciz(ctx); return; }
    if (gorunur < .01 || !l.length) { parca.ciz(ctx); return; }
    const p = yer();
    ctx.save(); ctx.globalAlpha = gorunur;
    ctx.translate(p.x, p.y); ctx.scale(.85 + .15 * gorunur, .85 + .15 * gorunur); ctx.translate(-p.x, -p.y);
    const oran = c ? Math.min(1, t / c.sureS) : 1, aci = c ? c.hedef * (1 - Math.pow(1 - oran, 4)) : 0;
    carkCiz(p.x, p.y, p.r, aci, l);
    if (c) {
      ctx.font = `850 24px ${O.YAZI}`;
      O.kutu(ctx, p.x - 200, p.y - p.r - 86, 400, 56, 16, 'rgba(12,14,22,.9)');
      O.yazi(ctx, O.kisalt(ctx, `${c.kisi} çeviriyor`, 380), p.x, p.y - p.r - 58, { boy: 24, kalin: 850, kontur: false, renk: c.renk || '#fff' });
      if (t >= c.sureS) {
        const g = Math.min(1, (t - c.sureS) * 4), odul = c.dilimler[c.sonuc].ad;
        ctx.globalAlpha *= g;
        ctx.font = `900 30px ${O.YAZI}`;
        const w = Math.min(560, ctx.measureText(odul).width + 60);
        O.kutu(ctx, p.x - w / 2, p.y + p.r + 24, w, 64, 18, c.dilimler[c.sonuc].renk);
        O.yazi(ctx, O.kisalt(ctx, odul, w - 30), p.x, p.y + p.r + 57, { boy: 30, kalin: 900, renk: '#fff', konturKalin: 5, konturRenk: 'rgba(0,0,0,.45)' });
      }
    }
    ctx.restore();
    parca.ciz(ctx);
  }
};
});
