// Ses Dalgası (overlay): OBS'ten gelen ses seviyesiyle kendi tuvalinde çizilen çubuklar / dalga / halka / nabız
Chatpark.register('ses-dalgasi', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, hedef = 0, seviye = 0, sonVeri = 0, zaman = 0, son = performance.now();
  const kutu = document.createElement('div'); kutu.style.cssText = 'position:absolute;transition:opacity .4s';
  const cv = document.createElement('canvas'); kutu.appendChild(cv); api.kok.appendChild(kutu);
  const ctx = cv.getContext('2d');
  const fazlar = Array.from({ length: 96 }, (_, i) => [0.6 + ((i * 37) % 23) / 10, (i * 1.7) % 6.28]);
  const renk = (x, y) => (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) ? x : y);
  function boyutla() {
    const s = S.dalgaStil === 'halka' || S.dalgaStil === 'nabiz';
    const w = s ? Math.max(60, Number(S.yukseklik) || 90) * 2.4 : Math.max(120, Number(S.genislik) || 420), h = s ? w : Math.max(30, Number(S.yukseklik) || 90);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  }
  function ciz() {
    const W = cv.width, H = cv.height, r1 = renk(S.renk, '#53fc18'), r2 = renk(S.renk2, '#0e9b6b'), stil = S.dalgaStil || 'cubuk';
    ctx.clearRect(0, 0, W, H);
    const parla = S.parlama !== false; ctx.shadowColor = r1; ctx.shadowBlur = parla ? 10 + seviye * 16 : 0;
    const g = ctx.createLinearGradient(0, 0, stil === 'cubuk' || stil === 'dalga' ? 0 : W, H); g.addColorStop(0, r1); g.addColorStop(1, r2);
    const n = Math.max(8, Math.min(96, Number(S.cubukSayi) || 32));
    const yuk = i => { const [h, f] = fazlar[i % 96]; const yer = S.ayna !== false ? 1 - Math.abs(i / (n - 1) - 0.5) * 1.1 : 0.75 + 0.25 * Math.sin(i * 0.7); return Math.max(0.04, seviye * (0.35 + 0.65 * Math.abs(Math.sin(zaman * h * 3 + f))) * yer); };
    if (stil === 'cubuk') {
      const bosluk = W / n, en = Math.max(2, bosluk * 0.6);
      ctx.fillStyle = g;
      for (let i = 0; i < n; i++) { const h = Math.max(en, yuk(i) * H); ctx.beginPath(); ctx.roundRect(i * bosluk + (bosluk - en) / 2, (H - h) / 2, en, h, en / 2); ctx.fill(); }
    } else if (stil === 'dalga') {
      for (let k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.lineWidth = k ? 2 : 4; ctx.strokeStyle = k ? r2 : g; ctx.globalAlpha = k ? 0.55 - k * 0.12 : 1;
        for (let x = 0; x <= W; x += 4) { const u = x / W, zarf = S.ayna !== false ? Math.sin(u * Math.PI) : 1; const y = H / 2 + Math.sin(u * (8 + k * 3) * Math.PI + zaman * (5 + k * 2)) * (H / 2 - 6) * Math.max(0.04, seviye) * zarf * (k ? 0.7 : 1); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (stil === 'halka') {
      const cx = W / 2, cy = H / 2, ic = W * 0.24;
      ctx.lineCap = 'round'; ctx.strokeStyle = g; ctx.lineWidth = Math.max(3, (2 * Math.PI * ic) / n * 0.55);
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * Math.PI * 2, l = 6 + yuk(i) * W * 0.22; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * ic, cy + Math.sin(a) * ic); ctx.lineTo(cx + Math.cos(a) * (ic + l), cy + Math.sin(a) * (ic + l)); ctx.stroke(); }
      ctx.shadowBlur = 0; ctx.lineWidth = 3; ctx.strokeStyle = r1; ctx.beginPath(); ctx.arc(cx, cy, ic - 6, 0, 6.29); ctx.stroke();
    } else {
      const cx = W / 2, cy = H / 2, R = W * 0.16;
      for (let k = 3; k >= 1; k--) { ctx.globalAlpha = 0.18 * k * (0.3 + seviye); ctx.fillStyle = k % 2 ? r1 : r2; ctx.beginPath(); ctx.arc(cx, cy, Math.min(W * 0.47, R * (1 + k * 0.32 * (0.3 + seviye * 1.3))), 0, 6.29); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * (0.9 + seviye * 0.35), 0, 6.29); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  function dongu(t) {
    const dt = Math.min(0.1, (t - son) / 1000); son = t; zaman += dt;
    // önizlemede ya da OBS'ten ses gelmiyorsa panelde örnek hareket
    let h = hedef;
    if (window.CHATPARK_SESSIZ && Date.now() - sonVeri > 1500) h = 0.35 + 0.3 * Math.abs(Math.sin(zaman * 1.3)) * Math.abs(Math.sin(zaman * 3.1));
    const duy = Number(S.duyarlilik) || 1.4; h = Math.min(1, Math.pow(h, 0.6) * duy);
    seviye += (h - seviye) * Math.min(1, dt * (h > seviye ? 18 : 6));
    kutu.style.opacity = S.sessizGizle && seviye < 0.03 && !window.CHATPARK_SESSIZ ? 0 : 1;
    ciz(); requestAnimationFrame(dongu);
  }
  requestAnimationFrame(dongu);
  return {
    onGame(pub) { S = pub.settings || {}; boyutla(); C.konum(kutu, S, 'alt'); },
    onEvent(type, d) { if (type === 'seviye' && d) { hedef = Math.max(0, Math.min(1, Number(d.s) || 0)); sonVeri = Date.now(); } }
  };
});
