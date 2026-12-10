// Kupa (overlay): basit top fiziği; toplar kupanın içinde birbirine çarparak yığılır.
Chatpark.register('kupa', function (api) {
  const O = window.ChatparkOrtak;
  const RENK = { takip: '#3ddc84', abone: '#b36bff', hediye: '#ffcc3d', raid: '#ff8a3d', mesaj: '#7ad3ff' };
  const BOY = { takip: 1, abone: 1.35, hediye: 1.15, raid: 1.7, mesaj: 0.7 };
  let S = {}, toplar = [], ilk = true, bosaltma = 0;
  const parca = O.parcaciklar();
  function kupa() {
    const b = Number(S.boyut) || 1, w1 = 380 * b, w2 = 270 * b, h = 400 * b;
    const k = S.konum || 'sag-alt', cx = k === 'sol-alt' ? 70 + w1 / 2 : k === 'alt' ? 960 : 1850 - w1 / 2, alt = 1040;
    const ust = alt - h;
    return { cx, ust, alt, w1, w2, h, duvarlar: [[cx - w1 / 2, ust, cx - w2 / 2, alt], [cx - w2 / 2, alt, cx + w2 / 2, alt], [cx + w2 / 2, alt, cx + w1 / 2, ust]] };
  }
  function ekle(t, x, y) {
    const K = kupa(), r = (Number(S.topBoyu) || 26) * (BOY[t.tip] || 1);
    toplar.push({ x: x ?? K.cx + (Math.random() - .5) * K.w2 * .6, y: y ?? -r - Math.random() * 60, vx: (Math.random() - .5) * 60, vy: 0, r, ad: t.ad, renk: t.renk && /^#[0-9a-f]{6}$/i.test(t.renk) ? t.renk : RENK[t.tip] || '#7ad3ff' });
  }
  function adim(dt) {
    const K = kupa(), g = 1900;
    for (const p of toplar) { p.vy += g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < toplar.length; i++) {
        const a = toplar[i];
        for (let j = i + 1; j < toplar.length; j++) {
          const b = toplar[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, m = a.r + b.r;
          if (d2 >= m * m || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ic = (m - d) / 2;
          a.x -= nx * ic; a.y -= ny * ic; b.x += nx * ic; b.y += ny * ic;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) { const j2 = -rv * .6; a.vx -= nx * j2; a.vy -= ny * j2; b.vx += nx * j2; b.vy += ny * j2; }
        }
        // kupa duvarları (yalnız kupanın üst ağzından aşağıdaysa)
        if (a.y + a.r < K.ust) continue;
        for (const [x1, y1, x2, y2] of K.duvarlar) {
          const ex = x2 - x1, ey = y2 - y1, l2 = ex * ex + ey * ey, t = Math.max(0, Math.min(1, ((a.x - x1) * ex + (a.y - y1) * ey) / l2));
          const px = x1 + ex * t, py = y1 + ey * t, dx = a.x - px, dy = a.y - py, d = Math.hypot(dx, dy);
          if (d >= a.r || d === 0) continue;
          const nx = dx / d, ny = dy / d; a.x = px + nx * a.r; a.y = py + ny * a.r;
          const vn = a.vx * nx + a.vy * ny; if (vn < 0) { a.vx -= 1.3 * vn * nx; a.vy -= 1.3 * vn * ny; a.vx *= .92; }
        }
        // kupanın dışına düşen top (dolup taşma)
        if (a.y - a.r > 1100) a.dusmus = true;
      }
    }
    toplar = toplar.filter(p => !p.dusmus);
  }
  return {
    onGame(pub) {
      S = pub.settings || {};
      if (ilk && pub.overlay && pub.overlay.toplar) { ilk = false; const K = kupa(); pub.overlay.toplar.forEach((t, i) => ekle(t, K.cx + ((i % 7) - 3) * 30, K.alt - 40 - Math.floor(i / 7) * 34)); }
    },
    onEvent(type, data) { if (type === 'top') ekle(data); if (type === 'bosalt') { bosaltma = 1; } },
    update(dt) {
      parca.guncelle(dt);
      if (bosaltma) { bosaltma += dt; for (const p of toplar) p.vy -= 200 * dt; if (bosaltma > 1.2) { const K = kupa(); toplar.forEach((p, i) => i % 4 === 0 && parca.kivilcim(p.x, p.y, p.renk, 3, 260)); toplar = []; bosaltma = 0; api.send('bosaldi', {}); } return; }
      const n = Math.min(4, Math.ceil(dt / 0.006)); for (let i = 0; i < n; i++) adim(dt / n);
      // doluluk: duran toplardan biri kupanın ağzının üstündeyse taşmıştır
      if (S.doluncaBosalt !== false && toplar.length > 10) { const K = kupa(); if (toplar.some(p => p.y < K.ust - p.r && Math.abs(p.vy) < 30 && p.x > K.cx - K.w1 / 2 && p.x < K.cx + K.w1 / 2)) { bosaltma = 0.001; const p = { x: K.cx, y: K.ust }; parca.konfeti(p.x, p.y, 90, 1.2); } }
    },
    draw(ctx) {
      const K = kupa(), renk = S.renk || '#9ad8ff';
      ctx.save();
      // kupanın arka camı
      ctx.beginPath(); ctx.moveTo(K.cx - K.w1 / 2, K.ust); ctx.lineTo(K.cx - K.w2 / 2, K.alt); ctx.lineTo(K.cx + K.w2 / 2, K.alt); ctx.lineTo(K.cx + K.w1 / 2, K.ust); ctx.closePath();
      ctx.fillStyle = renk + '22'; ctx.fill();
      // toplar
      for (const p of toplar) {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fillStyle = p.renk; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke();
        ctx.beginPath(); ctx.arc(p.x - p.r * .35, p.y - p.r * .35, p.r * .28, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
        if (S.adGoster !== false && p.r >= 16) O.yazi(ctx, O.kisalt(ctx, p.ad, p.r * 2.6), p.x, p.y + 1, { boy: Math.max(10, Math.min(16, p.r * .55)), kalin: 800, renk: '#fff', konturKalin: 3, konturRenk: 'rgba(0,0,0,.6)' });
      }
      // ön cam çizgileri
      ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = renk; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(K.cx - K.w1 / 2 - 6, K.ust); ctx.lineTo(K.cx - K.w2 / 2, K.alt); ctx.lineTo(K.cx + K.w2 / 2, K.alt); ctx.lineTo(K.cx + K.w1 / 2 + 6, K.ust); ctx.stroke();
      ctx.shadowBlur = 0; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.moveTo(K.cx - K.w1 / 2 + 22, K.ust + 30); ctx.lineTo(K.cx - K.w2 / 2 + 18, K.alt - 30); ctx.stroke();
      ctx.restore();
      parca.ciz(ctx);
    }
  };
});
