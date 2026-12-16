// Ortam Efektleri (overlay): tuvale çizilen sürekli parçacıklar + olay tepkileri + fırtına
Chatpark.register('ortam', function (api) {
  const C = window.ChatparkWidget;
  const W = 1920, H = 1080;
  let S = {}, ortam = [], tepkiler = [], tepkiUretim = [], firtinaBitis = 0, zaman = 0;
  const O = window.ChatparkOrtak, parca = O && O.parcaciklar();
  const rnd = (a, b) => a + Math.random() * (b - a);
  C.stil('ortam', `
    .or-yazi { position: absolute; left: 50%; top: 40px; transform: translateX(-50%); padding: 12px 22px; border-radius: 14px; background: rgba(12,14,20,.78); color: #fff; font: 800 26px Inter, system-ui, sans-serif; box-shadow: 0 10px 30px rgba(0,0,0,.35); white-space: nowrap; animation: orGel .5s cubic-bezier(.3,1.5,.5,1) both; }
    .or-yazi b { color: #9fe3ff; }
    .or-yazi.git { animation: orGit .5s ease forwards; }
    @keyframes orGel { from { opacity: 0; transform: translate(-50%, -20px) scale(.9); } }
    @keyframes orGit { to { opacity: 0; transform: translate(-50%, -20px); } }
  `);
  // parlayan nokta görselleri bir kez çizilir (her karede gradyan kurmamak için)
  const spritler = new Map();
  function sprit(renk, yumusak = 0.5) {
    const k = renk + yumusak; if (spritler.has(k)) return spritler.get(k);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, renk); g.addColorStop(yumusak, renk); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); spritler.set(k, c); return c;
  }
  const VARS_RENK = { kar: '#ffffff', ates: '#e6ff7a', yildiz: '#ffe9a8', kabarcik: '#a8e8ff', yagmur: '#a9cbff' };
  const renkAl = tur => (S.ozelRenk && /^#[0-9a-f]{6}$/i.test(S.renk || '') ? S.renk : VARS_RENK[tur] || '#ffffff');
  const SAKURA = ['#ffc2d6', '#ffb0c9', '#ffd6e3', '#ff9fbf'], YAPRAK = ['#ff8a3d', '#ffb13d', '#e0532b', '#c9772b', '#f2c14e'];
  const CARPAN = { kar: 2.4, yagmur: 3.2, sakura: 0.9, yaprak: 0.55, ates: 0.55, yildiz: 1.3, kabarcik: 0.45, yok: 0 };

  function yeni(tur, ilk) {
    const z = rnd(0.35, 1), b = (Number(S.buyukluk) || 1);
    const p = { tur, z, x: rnd(-40, W + 40), y: ilk ? rnd(-40, H) : -30, faz: rnd(0, 6.28), t: 0 };
    if (tur === 'kar') Object.assign(p, { r: (1.8 + z * 4.8) * b, vy: 35 + z * 70, vx: rnd(-12, 12) });
    else if (tur === 'yagmur') Object.assign(p, { l: (14 + z * 22) * b, vy: 900 + z * 700, vx: 160, y: ilk ? rnd(-40, H) : rnd(-200, -20) });
    else if (tur === 'sakura' || tur === 'yaprak') Object.assign(p, { r: (8 + z * 10) * b * (tur === 'yaprak' ? 1.3 : 1), vy: 40 + z * 60, vx: rnd(20, 70), don: rnd(0, 6.28), donHiz: rnd(-2, 2), cev: rnd(1.5, 3.5), renk: (tur === 'sakura' ? SAKURA : YAPRAK)[Math.floor(Math.random() * 5) % (tur === 'sakura' ? 4 : 5)], x: ilk ? rnd(-40, W) : rnd(-300, W * 0.8) });
    else if (tur === 'ates') Object.assign(p, { r: (2 + z * 3) * b, y: rnd(H * 0.25, H), x: rnd(0, W), vx: rnd(-20, 20), vy: rnd(-20, 20), yan: rnd(1.5, 4) });
    else if (tur === 'yildiz') Object.assign(p, { r: (1 + z * 2.4) * b, y: ilk ? rnd(0, H) : H + 20, vy: -(8 + z * 22), vx: rnd(-6, 6), parla: Math.random() < 0.18, yan: rnd(1, 3) });
    else if (tur === 'kabarcik') Object.assign(p, { r: (8 + z * 22) * b, y: ilk ? rnd(0, H) : H + 40, vy: -(30 + z * 60), vx: 0 });
    return p;
  }
  function ortamGuncelle(dt) {
    const tur = S.efekt || 'kar', firtina = zaman < firtinaBitis ? 1 : 0;
    const hedef = Math.round((Number(S.yogunluk) || 45) * (CARPAN[tur] || 0) * (firtina ? 3.5 : 1));
    if (ortam.length && ortam[0].tur !== tur) ortam = [];
    // yeni parçacıklar yavaş yavaş eklenir (ilk açılışta ekran zaten dolu)
    if (!ortam.length && hedef) for (let i = 0; i < hedef; i++) ortam.push(yeni(tur, true));
    else for (let i = 0; ortam.length < hedef && i < Math.max(2, hedef / 30); i++) ortam.push(yeni(tur, false));
    const hiz = (Number(S.hiz) || 1) * (firtina ? 2.2 : 1), ruzgar = firtina ? 160 + Math.sin(zaman * 0.8) * 80 : Math.sin(zaman * 0.15) * 20;
    for (let i = ortam.length - 1; i >= 0; i--) {
      const p = ortam[i]; p.t += dt;
      if (p.tur === 'ates') {
        p.vx += rnd(-60, 60) * dt; p.vy += rnd(-60, 60) * dt; p.vx *= 0.98; p.vy *= 0.98;
        p.x += p.vx * dt * hiz; p.y += p.vy * dt * hiz;
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < H * 0.15) p.vy += 30 * dt; if (p.y > H + 10) p.vy -= 30 * dt;
      } else {
        const sal = p.tur === 'kar' ? Math.sin(p.t * 1.2 + p.faz) * 18 * p.z : p.tur === 'sakura' || p.tur === 'yaprak' ? Math.sin(p.t * 1.6 + p.faz) * 40 : p.tur === 'kabarcik' ? Math.sin(p.t * 2 + p.faz) * 14 : 0;
        p.x += (p.vx + sal + ruzgar * p.z) * dt * hiz; p.y += p.vy * dt * hiz;
        if (p.don !== undefined) p.don += p.donHiz * dt * hiz;
      }
      const disari = p.y > H + 60 || p.y < -80 && p.vy < 0 || p.x > W + 300 || p.x < -320;
      if (disari || ortam.length > hedef + 5 && Math.random() < 0.02) ortam.splice(i, 1);
    }
  }
  function yaprakCiz(ctx, p, r, renk) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.don); ctx.scale(Math.cos(p.t * p.cev + p.faz), 1);
    ctx.fillStyle = renk; ctx.beginPath();
    if (p.tur === 'sakura') { ctx.moveTo(0, -r); ctx.bezierCurveTo(r * 0.9, -r * 0.8, r * 0.9, r * 0.6, 0, r); ctx.bezierCurveTo(-r * 0.9, r * 0.6, -r * 0.9, -r * 0.8, -r * 0.18, -r * 0.82); ctx.lineTo(0, -r * 0.55); ctx.closePath(); }
    else { ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.95, -r * 0.2, 0, r); ctx.quadraticCurveTo(-r * 0.95, -r * 0.2, 0, -r); }
    ctx.fill();
    if (p.tur === 'yaprak') { ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -r * 0.9); ctx.lineTo(0, r * 0.9); ctx.stroke(); }
    ctx.restore();
  }
  function ortamCiz(ctx) {
    const op = Math.max(0.1, Math.min(1, (Number(S.opak) || 85) / 100));
    for (const p of ortam) {
      const a = op * (0.45 + p.z * 0.55);
      if (p.tur === 'kar') { ctx.globalAlpha = a; const s = p.r * 3; ctx.drawImage(sprit(renkAl('kar'), 0.35), p.x - s, p.y - s, s * 2, s * 2); }
      else if (p.tur === 'yagmur') { ctx.globalAlpha = a * 0.55; ctx.strokeStyle = renkAl('yagmur'); ctx.lineWidth = 1 + p.z; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.l * 0.17, p.y - p.l); ctx.stroke(); }
      else if (p.tur === 'sakura' || p.tur === 'yaprak') { ctx.globalAlpha = a; yaprakCiz(ctx, p, p.r, S.ozelRenk ? renkAl(p.tur) : p.renk); }
      else if (p.tur === 'ates') { const yan = 0.5 + 0.5 * Math.sin(p.t * p.yan + p.faz); ctx.globalAlpha = op * yan; const s = p.r * 6; ctx.drawImage(sprit(renkAl('ates'), 0.15), p.x - s, p.y - s, s * 2, s * 2); ctx.globalAlpha = op * yan; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.45, 0, 6.29); ctx.fill(); }
      else if (p.tur === 'yildiz') {
        const yan = 0.35 + 0.65 * Math.abs(Math.sin(p.t * p.yan + p.faz)); ctx.globalAlpha = op * yan;
        const s = p.r * 4; ctx.drawImage(sprit(renkAl('yildiz'), 0.2), p.x - s, p.y - s, s * 2, s * 2);
        if (p.parla) { ctx.fillStyle = renkAl('yildiz'); const r = p.r * 4.5 * yan; ctx.beginPath(); ctx.moveTo(p.x, p.y - r); ctx.quadraticCurveTo(p.x, p.y, p.x + r, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + r); ctx.quadraticCurveTo(p.x, p.y, p.x - r, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - r); ctx.fill(); }
      } else if (p.tur === 'kabarcik') {
        ctx.globalAlpha = a * 0.8; ctx.strokeStyle = renkAl('kabarcik'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.stroke();
        ctx.globalAlpha = a * 0.15; ctx.fillStyle = renkAl('kabarcik'); ctx.fill();
        ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(p.x - p.r * 0.4, p.y - p.r * 0.4, p.r * 0.22, p.r * 0.13, -0.7, 0, 6.29); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- olay tepkileri ----------
  const KALP = ['#ff4f8b', '#ff7aa8', '#ff2d6f', '#ffb3cc'], ALTIN = ['#ffd75e', '#ffe9a8', '#ffc22e', '#fff6d6'], YILDIZ = ['#ffe066', '#9fe3ff', '#ffffff', '#ffb3e6'];
  function tepkiBaslat(tur) {
    const sure = Math.max(2, Math.min(20, Number(S.tepkiSure) || 6));
    if (tur === 'konfeti') { if (parca) for (let i = 0; i < Math.ceil(sure / 2); i++) setTimeout(() => { parca.konfeti(rnd(200, W - 200), H + 20, 70, 1.6); }, i * 900); return; }
    tepkiUretim.push({ tur, bitis: zaman + sure, birikim: 0 });
  }
  function tepkiParcacik(tur) {
    const b = Number(S.buyukluk) || 1;
    if (tur === 'kalp') return { tur, x: rnd(0, W), y: -40, vx: rnd(-30, 30), vy: rnd(140, 260), r: rnd(12, 26) * b, renk: KALP[Math.floor(Math.random() * 4)], faz: rnd(0, 6), t: 0, omur: 9 };
    if (tur === 'yildiz') return { tur, x: rnd(0, W), y: -40, vx: rnd(-40, 40), vy: rnd(160, 300), r: rnd(10, 22) * b, renk: YILDIZ[Math.floor(Math.random() * 4)], don: rnd(0, 6), donHiz: rnd(-3, 3), faz: 0, t: 0, omur: 9 };
    return { tur: 'altin', x: rnd(0, W), y: rnd(-40, H * 0.6), vx: rnd(-20, 20), vy: rnd(40, 120), r: rnd(3, 8) * b, renk: ALTIN[Math.floor(Math.random() * 4)], faz: rnd(0, 6), t: 0, omur: rnd(1.6, 3) };
  }
  function tepkiGuncelle(dt) {
    for (let i = tepkiUretim.length - 1; i >= 0; i--) {
      const u = tepkiUretim[i]; if (zaman > u.bitis) { tepkiUretim.splice(i, 1); continue; }
      u.birikim += dt * (u.tur === 'altin' ? 70 : 22);
      while (u.birikim >= 1 && tepkiler.length < 600) { u.birikim--; tepkiler.push(tepkiParcacik(u.tur)); }
    }
    for (let i = tepkiler.length - 1; i >= 0; i--) {
      const p = tepkiler[i]; p.t += dt;
      p.x += (p.vx + Math.sin(p.t * 2 + p.faz) * 40) * dt; p.y += p.vy * dt; if (p.don !== undefined) p.don += p.donHiz * dt;
      if (p.y > H + 60 || p.t > p.omur) tepkiler.splice(i, 1);
    }
  }
  function tepkiCiz(ctx) {
    for (const p of tepkiler) {
      const son = Math.min(1, (p.omur - p.t) / 0.6), r = p.r;
      if (p.tur === 'altin') { const yan = 0.4 + 0.6 * Math.abs(Math.sin(p.t * 6 + p.faz)); ctx.globalAlpha = son * yan; const s = r * 3.5; ctx.drawImage(sprit(p.renk, 0.2), p.x - s, p.y - s, s * 2, s * 2); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(p.x, p.y - r * 2.2 * yan); ctx.quadraticCurveTo(p.x, p.y, p.x + r * 2.2 * yan, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + r * 2.2 * yan); ctx.quadraticCurveTo(p.x, p.y, p.x - r * 2.2 * yan, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - r * 2.2 * yan); ctx.fill(); continue; }
      ctx.globalAlpha = Math.max(0, son) * 0.95; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.tur === 'kalp' ? Math.sin(p.t * 2 + p.faz) * 0.35 : p.don);
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; ctx.fillStyle = p.renk; ctx.beginPath();
      if (p.tur === 'kalp') { ctx.moveTo(0, r * 0.9); ctx.bezierCurveTo(-r * 1.3, 0, -r * 0.9, -r * 1.1, 0, -r * 0.45); ctx.bezierCurveTo(r * 0.9, -r * 1.1, r * 1.3, 0, 0, r * 0.9); }
      else for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.42, r * 0.22, r * 0.12, -0.6, 0, 6.29); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  let yaziEl = null, yaziZaman = null;
  function yaziGoster(ad) {
    if (S.firtinaYazi === false || !ad) return;
    if (yaziEl) yaziEl.remove(); clearTimeout(yaziZaman);
    yaziEl = document.createElement('div'); yaziEl.className = 'or-yazi';
    yaziEl.innerHTML = C.sablon(C.esc(C.cevir('{ad} fırtına başlattı!')), { ad: `<b>${C.esc(ad)}</b>` });
    api.kok.appendChild(yaziEl);
    const el = yaziEl; yaziZaman = setTimeout(() => { el.classList.add('git'); setTimeout(() => el.remove(), 500); }, 4000);
  }
  return {
    onGame(pub) { S = pub.settings || {}; },
    onEvent(type, data) {
      if (type === 'tepki') tepkiBaslat(data && data.tur);
      if (type === 'firtina') { firtinaBitis = zaman + Math.max(5, Math.min(90, Number(S.firtinaSure) || 20)); yaziGoster(data && data.ad); if ((S.efekt || 'kar') === 'yok') tepkiBaslat('yildiz'); }
    },
    update(dt) { dt = Math.min(dt, 0.1); zaman += dt; ortamGuncelle(dt); tepkiGuncelle(dt); if (parca) parca.guncelle(dt); },
    draw(ctx) { ortamCiz(ctx); tepkiCiz(ctx); if (parca) parca.ciz(ctx); }
  };
});
