// Sohbet Akvaryumu (overlay): her sohbet eden bir balık; tuvale çizilir
Chatpark.register('akvaryum', function (api) {
  const W = 1920, H = 1080;
  let S = {}, baliklar = new Map(), kabarciklar = [], zaman = 0, ornekKuruldu = false;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const RENKLER = ['#ff8a3d', '#53fc18', '#4cc2ff', '#ff6fa5', '#ffd23f', '#b36bff', '#3ddc84', '#ff5c5c', '#7ad3ff', '#ffb347'];
  const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const ust = () => H - Math.max(160, Math.min(1080, Number(S.yukseklik) || 320));
  const renkGecerli = r => (/^#[0-9a-f]{6}$/i.test(r || '') ? r : null);
  function koyu(hex, k) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); }
  function balikEkle(d) {
    const k = String(d.ad || '').toLowerCase(); if (!k) return;
    let b = baliklar.get(k);
    if (!b) {
      const enCok = Math.max(5, Math.min(80, Number(S.enCok) || 40));
      if (baliklar.size >= enCok) { let eski = null; for (const x of baliklar.values()) if (!x.gidiyor && (!eski || x.son < eski.son)) eski = x; if (eski) eski.gidiyor = true; }
      const h = hash(k), sol = Math.random() < 0.5, u = ust();
      b = { ad: d.ad, renk: renkGecerli(d.renk) || RENKLER[h % RENKLER.length], tur: h % 3, x: sol ? -80 : W + 80, y: rnd(u + 60, H - 70), vx: (sol ? 1 : -1) * rnd(60, 110), vy: 0, hedefY: rnd(u + 60, H - 70), boy: 1, faz: rnd(0, 6), mesajlar: 0, son: Date.now(), mesaj: '', mesajZaman: 0, gidiyor: false };
      baliklar.set(k, b);
    }
    Object.assign(b, { abone: !!d.abone, mod: !!d.mod, yayinci: !!d.yayinci, son: Date.now(), gidiyor: false });
    b.mesajlar++; b.boy = Math.min(1.6, 1 + b.mesajlar * 0.04);
    if (d.mesaj) { b.mesaj = d.mesaj.length > 34 ? d.mesaj.slice(0, 33) + '…' : d.mesaj; b.mesajZaman = zaman; }
    for (let i = 0; i < 4; i++) kabarciklar.push({ x: b.x + Math.sign(b.vx) * 26 * b.boy, y: b.y - 4, r: rnd(2.5, 6), vy: rnd(-70, -40), t: -i * 0.15, faz: rnd(0, 6) });
  }
  function ornekler() {
    if (ornekKuruldu || !window.CHATPARK_SESSIZ) return; ornekKuruldu = true;
    ['deniz', 'elif', 'kaan', 'zeynep', 'burak', 'efe'].forEach((ad, i) => balikEkle({ ad, abone: i % 3 === 0, mod: i === 2, mesaj: i === 1 ? 'selam herkese!' : '' }));
    for (const b of baliklar.values()) b.x = rnd(200, W - 200);
  }
  function guncelle(dt) {
    const hiz = Number(S.hiz) || 1, u = ust(), sinir = (Number(S.ayrilDk) || 10) * 60000, simdi = Date.now();
    for (const [k, b] of baliklar) {
      if (!window.CHATPARK_SESSIZ && simdi - b.son > sinir) b.gidiyor = true;
      b.faz += dt * (3 + Math.abs(b.vx) / 40);
      if (b.gidiyor) { b.vx = Math.sign(b.vx || 1) * 180; if (b.x < -160 || b.x > W + 160) { baliklar.delete(k); continue; } }
      else {
        if (b.x < 80 && b.vx < 0 || b.x > W - 80 && b.vx > 0) b.vx = -b.vx;
        if (Math.random() < dt * 0.15) b.vx = Math.sign(b.vx) * rnd(50, 120) * (Math.random() < 0.15 ? -1 : 1);
        if (Math.random() < dt * 0.3) b.hedefY = rnd(u + 60, H - 70);
      }
      b.hedefY = Math.max(u + 50, Math.min(H - 60, b.hedefY));
      b.vy += (b.hedefY - b.y) * dt * 0.8; b.vy *= 1 - dt * 1.5;
      b.x += b.vx * dt * hiz; b.y += b.vy * dt * hiz;
      if (Math.random() < dt * 0.25) kabarciklar.push({ x: b.x + Math.sign(b.vx) * 24 * b.boy, y: b.y - 3, r: rnd(2, 4), vy: rnd(-60, -35), t: 0, faz: rnd(0, 6) });
    }
    for (let i = kabarciklar.length - 1; i >= 0; i--) { const k = kabarciklar[i]; k.t += dt; if (k.t < 0) continue; k.y += k.vy * dt; k.x += Math.sin(k.t * 4 + k.faz) * 0.5; if (k.y < u - 10 || k.t > 5) kabarciklar.splice(i, 1); }
    if (kabarciklar.length > 300) kabarciklar.splice(0, kabarciklar.length - 300);
  }
  function zeminCiz(ctx) {
    if (S.zemin === false) return;
    const u = ust(), op = Math.max(0, Math.min(1, (Number.isFinite(Number(S.zeminOpak)) && S.zeminOpak !== "" && S.zeminOpak != null ? Number(S.zeminOpak) : 55) / 100));
    ctx.save(); ctx.globalAlpha = op;
    const g = ctx.createLinearGradient(0, u, 0, H); g.addColorStop(0, 'rgba(40,120,190,.55)'); g.addColorStop(1, 'rgba(8,40,80,.9)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, u + 10);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, u + 10 + Math.sin(x / 90 + zaman * 1.2) * 6);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = op * 0.5; ctx.strokeStyle = 'rgba(200,235,255,.8)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= W; x += 20) ctx[x ? 'lineTo' : 'moveTo'](x, u + 10 + Math.sin(x / 90 + zaman * 1.2) * 6); ctx.stroke();
    // ışık hüzmeleri
    ctx.globalAlpha = op * 0.08; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) { const x = (i * 360 + zaman * 12) % (W + 300) - 150; ctx.beginPath(); ctx.moveTo(x, u); ctx.lineTo(x + 70, u); ctx.lineTo(x + 180, H); ctx.lineTo(x + 60, H); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = Math.min(1, op + 0.3);
    // kum
    const k = ctx.createLinearGradient(0, H - 46, 0, H); k.addColorStop(0, '#d9bf86'); k.addColorStop(1, '#a8884f');
    ctx.fillStyle = k; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 34 - Math.sin(x / 160) * 8 - Math.sin(x / 47) * 3); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    // yosunlar
    for (let i = 0; i < 14; i++) {
      const x = 60 + i * 140 + (i % 3) * 23, h = 60 + (i * 37) % 90; ctx.strokeStyle = i % 2 ? '#2fa86a' : '#23875a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, H - 30);
      for (let s = 1; s <= 6; s++) ctx.lineTo(x + Math.sin(zaman * 1.4 + s * 0.8 + i) * s * 2.2, H - 30 - h * s / 6); ctx.stroke();
    }
    ctx.restore();
  }
  function balikCiz(ctx, b) {
    const s = 32 * b.boy * (Number(S.buyukluk) || 1) * (b.yayinci ? 1.25 : 1), yon = b.vx >= 0 ? 1 : -1, kuyruk = Math.sin(b.faz) * 0.35;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(yon, 1);
    if (b.abone || b.yayinci) { ctx.shadowColor = b.yayinci ? '#ffd23f' : b.renk; ctx.shadowBlur = 22; }
    // kuyruk
    ctx.save(); ctx.translate(-s * 0.85, 0); ctx.rotate(kuyruk); ctx.fillStyle = koyu(b.renk, 0.8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * 0.75, -s * 0.55); ctx.quadraticCurveTo(-s * 0.5, 0, -s * 0.75, s * 0.55); ctx.closePath(); ctx.fill(); ctx.restore();
    // gövde (3 tür: yuvarlak, uzun, balon)
    const g = ctx.createLinearGradient(0, -s * 0.6, 0, s * 0.6); g.addColorStop(0, b.renk); g.addColorStop(1, koyu(b.renk, 0.62));
    ctx.fillStyle = g; ctx.beginPath();
    if (b.tur === 1) ctx.ellipse(0, 0, s * 1.15, s * 0.48, 0, 0, 6.29);
    else if (b.tur === 2) ctx.ellipse(0, 0, s * 0.85, s * 0.72, 0, 0, 6.29);
    else ctx.ellipse(0, 0, s, s * 0.62, 0, 0, 6.29);
    ctx.fill(); ctx.shadowBlur = 0;
    // yüzgeç, göbek, göz
    ctx.fillStyle = koyu(b.renk, 0.75); ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.5); ctx.quadraticCurveTo(s * 0.1, -s * (0.95 + Math.sin(b.faz) * 0.06), s * 0.35, -s * 0.45); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(s * 0.05, s * 0.22, s * 0.55, s * 0.2, 0, 0, 6.29); ctx.fill();
    if (b.tur === 2) { ctx.strokeStyle = koyu(b.renk, 0.55); ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * s * 0.25, 0, s * 0.68, -0.4, 0.4); ctx.stroke(); } }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.55, -s * 0.12, s * 0.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.6, -s * 0.12, s * 0.11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.63, -s * 0.16, s * 0.04, 0, 6.29); ctx.fill();
    // taç (moderatör) / yıldız (yayıncı)
    if (b.mod || b.yayinci) {
      ctx.fillStyle = b.yayinci ? '#ff5c8a' : '#ffd23f'; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5;
      const tx = s * 0.05, ty = -s * (b.tur === 2 ? 0.75 : b.tur === 1 ? 0.52 : 0.64), w = s * 0.55;
      ctx.beginPath(); ctx.moveTo(tx - w / 2, ty); ctx.lineTo(tx - w / 2, ty - w * 0.5); ctx.lineTo(tx - w / 4, ty - w * 0.22); ctx.lineTo(tx, ty - w * 0.62); ctx.lineTo(tx + w / 4, ty - w * 0.22); ctx.lineTo(tx + w / 2, ty - w * 0.5); ctx.lineTo(tx + w / 2, ty); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    // abone parıltısı
    if (b.abone && Math.sin(zaman * 3 + b.faz) > 0.6) { ctx.fillStyle = '#fff'; const px = b.x + Math.cos(zaman * 2 + b.faz) * s, py = b.y - s * 0.5, r = 4; ctx.beginPath(); ctx.moveTo(px, py - r * 2); ctx.quadraticCurveTo(px, py, px + r * 2, py); ctx.quadraticCurveTo(px, py, px, py + r * 2); ctx.quadraticCurveTo(px, py, px - r * 2, py); ctx.quadraticCurveTo(px, py, px, py - r * 2); ctx.fill(); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (S.isimGoster !== false) { ctx.font = '700 17px Inter, system-ui, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(b.ad, b.x, b.y + s * 0.85 + 14); ctx.fillStyle = '#fff'; ctx.fillText(b.ad, b.x, b.y + s * 0.85 + 14); }
    const yas = zaman - b.mesajZaman;
    if (S.mesajGoster !== false && b.mesaj && yas < 5) {
      const a = Math.min(1, yas * 4, (5 - yas) * 2); ctx.save(); ctx.globalAlpha = a; ctx.font = '700 18px Inter, system-ui, sans-serif';
      const w = ctx.measureText(b.mesaj).width + 24, x = b.x, y = b.y - s - 30;
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 18, w, 36, 18); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 8, y + 17); ctx.lineTo(x, y + 27); ctx.lineTo(x + 8, y + 17); ctx.fill();
      ctx.fillStyle = '#16202c'; ctx.fillText(b.mesaj, x, y + 1); ctx.restore();
    }
  }
  function kabarcikCiz(ctx) {
    for (const k of kabarciklar) { if (k.t < 0) continue; ctx.globalAlpha = Math.max(0, 0.8 - k.t * 0.15); ctx.strokeStyle = 'rgba(210,240,255,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(k.x, k.y, k.r, 0, 6.29); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(k.x - k.r * 0.35, k.y - k.r * 0.35, k.r * 0.25, 0, 6.29); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  return {
    onGame(pub) { S = pub.settings || {}; ornekler(); },
    onEvent(type, data) { if (type === 'balik') balikEkle(data || {}); if (type === 'temizle') for (const b of baliklar.values()) b.gidiyor = true; },
    update(dt) { dt = Math.min(dt, 0.1); zaman += dt; guncelle(dt); },
    draw(ctx) { zeminCiz(ctx); const l = [...baliklar.values()].sort((a, b) => a.y - b.y); for (const b of l) balikCiz(ctx, b); kabarcikCiz(ctx); }
  };
});
