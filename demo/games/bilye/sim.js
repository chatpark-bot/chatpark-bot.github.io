// Bilye yarışı motoru — uygulamada sonucu hesaplar, OBS'te aynı yarışı oynatır.
// Arena'daki gibi sadece + - * / ve karekök kullanılır, rastgelelik tohumludur, adım süresi sabittir.
(function (kok) {
  const ADIM = 1 / 60;
  const SOL = 430, SAG = 1490, BITIS = 1035, R = 13;

  function rng(tohum) {
    let a = tohum >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Parkur: tohumdan üretilir (uygulama da OBS de aynı parkuru üretir)
  function parkurUret(tohum) {
    const r = rng(tohum ^ 0x9E3779B9);
    const cizgiler = [], civiler = [], tamponlar = [], kayanlar = [];
    // yan duvarlar
    cizgiler.push([SOL, 0, SOL, 1080], [SAG, 0, SAG, 1080]);
    // zikzak rampalar (önce hepsi, sonra aralarına engeller)
    const kat = 5, ust = 215, alt = 860, ara = (alt - ust) / (kat - 1);
    const rampalar = [];
    for (let i = 0; i < kat; i++) {
      const y = ust + i * ara, egim = 62 + Math.floor(r() * 26), bosluk = 96 + Math.floor(r() * 40);
      const c = i % 2 === 0 ? [SOL, y - egim, SAG - bosluk, y + egim * 0.25] : [SAG, y - egim, SOL + bosluk, y + egim * 0.25];
      rampalar.push(c); cizgiler.push(c);
    }
    // bir rampanın x noktasındaki yüksekliği (rampanın dışında kalan yerde duvarın ucu)
    const rampaY = (c, x) => { const x1 = Math.min(c[0], c[2]), x2 = Math.max(c[0], c[2]); const xx = x < x1 ? x1 : x > x2 ? x2 : x; return c[1] + (c[3] - c[1]) * (xx - c[0]) / (c[2] - c[0]); };
    // engeli üstteki ve alttaki rampaya en az bir bilye geçecek kadar uzak tut
    const yerlestir = (x, y, yc, ust_, alt_) => {
      const enAz = yc + 2 * R + 10, yUst = rampaY(ust_, x) + enAz, yAlt = rampaY(alt_, x) - enAz;
      if (yUst > yAlt) return null;
      return y < yUst ? yUst : y > yAlt ? yAlt : y;
    };
    for (let i = 0; i < kat - 1; i++) {
      const y = ust + i * ara, ortaY = y + ara * 0.5 - 10, U = rampalar[i], A = rampalar[i + 1];
      // bir sonraki rampanın yüksek ucunun olduğu tarafı boş bırak (bilyeler orada sıkışmasın)
      const sx = i % 2 === 0 ? SOL + 60 : SOL + 230, ex = i % 2 === 0 ? SAG - 230 : SAG - 60;
      const tur = r();
      if (tur < 0.45) {
        const n = 5 + Math.floor(r() * 4);
        for (let k = 0; k < n; k++) { const x = sx + (ex - sx) * (k + 0.5) / n + (r() - 0.5) * 30, yy = yerlestir(x, ortaY + (r() - 0.5) * 16, 9, U, A); if (yy !== null) civiler.push([x, yy, 9]); }
      } else if (tur < 0.75) {
        for (const yc of [28 + Math.floor(r() * 8), 22]) { const x = sx + 80 + r() * (ex - sx - 160), yy = yerlestir(x, ortaY + (r() - 0.5) * 14, yc, U, A); if (yy !== null) tamponlar.push([x, yy, yc]); }
      } else {
        // yatayda gidip gelen çubuk: rampalar arasında, iki taraftan da en az bir bilye boşluk
        const ky = Math.max(rampaY(U, SOL), rampaY(U, SAG)) + 2 * R + 14, ay = Math.min(rampaY(A, SOL), rampaY(A, SAG)) - 2 * R - 14;
        if (ky < ay) kayanlar.push({ y: (ky + ay) / 2, uzunluk: 170 + Math.floor(r() * 90), hiz: 0.18 + r() * 0.2, faz: r() });
      }
    }
    // bitiş hunisi
    cizgiler.push([SOL, 940, 860, 1010], [SAG, 940, 1060, 1010]);
    return { cizgiler, civiler, tamponlar, kayanlar, SOL, SAG, BITIS, R };
  }

  // üçgen dalga 0..1..0 (sin yerine)
  const ucgen = t => { const f = t - Math.floor(t); return f < 0.5 ? f * 2 : 2 - f * 2; };

  function BilyeSim(secenek) {
    const r = rng(secenek.tohum);
    const P = parkurUret(secenek.tohum);
    const n = secenek.n;
    const bilyeler = [];
    for (let i = 0; i < n; i++) {
      const sira = Math.floor(i / 22), k = i % 22;
      bilyeler.push({ i, x: SOL + 40 + k * ((SAG - SOL - 80) / 21) + (r() - 0.5) * 6, y: 40 + sira * 30, vx: (r() - 0.5) * 60, vy: 0, bitti: false, sure: 0, durgun: 0 });
    }
    const sim = { P, bilyeler, adim: 0, t: 0, bitti: false, siralama: [], olaylar: [] };

    function cizgiCarp(b, x1, y1, x2, y2, sekme) {
      const dx = x2 - x1, dy = y2 - y1, uz2 = dx * dx + dy * dy;
      let t = ((b.x - x1) * dx + (b.y - y1) * dy) / uz2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = x1 + dx * t, py = y1 + dy * t, ex = b.x - px, ey = b.y - py, d2 = ex * ex + ey * ey;
      if (d2 >= R * R) return false;
      const d = Math.sqrt(d2) || 0.001, nx = ex / d, ny = ey / d;
      b.x = px + nx * R; b.y = py + ny * R;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) { b.vx -= (1 + sekme) * vn * nx; b.vy -= (1 + sekme) * vn * ny; b.vx *= 0.996; b.vy *= 0.996; }
      return true;
    }
    function daireCarp(b, cx, cy, cr, sekme, ek) {
      const ex = b.x - cx, ey = b.y - cy, d2 = ex * ex + ey * ey, en = cr + R;
      if (d2 >= en * en) return false;
      const d = Math.sqrt(d2) || 0.001, nx = ex / d, ny = ey / d;
      b.x = cx + nx * en; b.y = cy + ny * en;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) { b.vx -= (1 + sekme) * vn * nx; b.vy -= (1 + sekme) * vn * ny; }
      if (ek) { b.vx += nx * ek; b.vy += ny * ek; }
      b.vx += (r() - 0.5) * 30;   // küçük şans payı
      return true;
    }

    sim.adimAt = function () {
      if (sim.bitti) return;
      sim.adim++; sim.t = sim.adim * ADIM;
      const dt = ADIM;
      // kayan çubukların konumu
      const kayan = P.kayanlar.map(k => { const orta = SOL + k.uzunluk / 2 + (SAG - SOL - k.uzunluk) * ucgen(sim.t * k.hiz + k.faz); return [orta - k.uzunluk / 2, k.y, orta + k.uzunluk / 2, k.y]; });
      sim.kayanKonum = kayan;
      const kalan = bilyeler.filter(b => !b.bitti);
      for (const b of kalan) {
        b.vy += 900 * dt;
        const hiz = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (hiz > 700) { b.vx = b.vx / hiz * 700; b.vy = b.vy / hiz * 700; }   // adım başına bilye yarıçapından az yol: çizgilerin içinden geçemez
        b.x += b.vx * dt; b.y += b.vy * dt;
        for (const c of P.cizgiler) cizgiCarp(b, c[0], c[1], c[2], c[3], 0.25);
        for (const c of kayan) cizgiCarp(b, c[0], c[1], c[2], c[3], 0.5);
        for (const c of P.civiler) if (daireCarp(b, c[0], c[1], c[2], 0.55, 0)) sim.olaylar.push({ tip: 'civi', x: c[0], y: c[1] });
        for (const c of P.tamponlar) if (daireCarp(b, c[0], c[1], c[2], 0.9, 260)) sim.olaylar.push({ tip: 'tampon', x: c[0], y: c[1], r: c[2] });
        // takılırsa dürt: 2 saniyede 10 pikselden az ilerlediyse
        b.durgun += dt;
        if (b.durgun > 2) { const dx = b.x - (b.izX ?? b.x - 99), dy = b.y - (b.izY ?? b.y - 99); if (dx * dx + dy * dy < 100) { b.vx += (b.x > (SOL + SAG) / 2 ? -1 : 1) * (200 + r() * 200); b.vy -= 250; } b.izX = b.x; b.izY = b.y; b.durgun = 0; }
        if (b.y > P.BITIS && !b.bitti) { b.bitti = true; b.sure = sim.t; sim.siralama.push(b.i); sim.olaylar.push({ tip: 'bitis', o: b.i, sira: sim.siralama.length }); }
      }
      // bilyeler birbirine çarpar
      for (let a = 0; a < kalan.length; a++) {
        const A = kalan[a]; if (A.bitti) continue;
        for (let c = a + 1; c < kalan.length; c++) {
          const B = kalan[c]; if (B.bitti) continue;
          const dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy;
          if (d2 >= 4 * R * R) continue;
          const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, ust = (2 * R - d) / 2;
          A.x -= nx * ust; A.y -= ny * ust; B.x += nx * ust; B.y += ny * ust;
          const g = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny;
          if (g > 0) { const it = g * 0.9; A.vx -= it * nx; A.vy -= it * ny; B.vx += it * nx; B.vy += it * ny; }
        }
      }
      const bitmeyen = bilyeler.filter(b => !b.bitti);
      if (!bitmeyen.length || sim.t > 120) {
        // süre dolarsa kalanlar aşağıdakilerden başlayarak sıralanır
        bitmeyen.sort((p, q) => q.y - p.y || p.i - q.i).forEach(b => { b.bitti = true; b.sure = sim.t; sim.siralama.push(b.i); });
        sim.bitti = true; sim.olaylar.push({ tip: 'son' });
      }
    };
    sim.olaylariAl = function () { const l = sim.olaylar; sim.olaylar = []; return l; };
    // kazanan belli olunca (ilk bilye bitişte) ve herkes bitince
    sim.sonucuBul = function () {
      let kazananSure = null;
      while (!sim.bitti) { sim.adimAt(); if (kazananSure === null && sim.siralama.length) kazananSure = sim.t; sim.olaylar.length = 0; }
      return { siralama: sim.siralama.slice(), sure: sim.t, kazananSure, sureler: bilyeler.map(b => b.sure) };
    };
    return sim;
  }

  const disa = { BilyeSim, parkurUret, ADIM, R, SOL, SAG, BITIS };
  if (typeof module !== 'undefined' && module.exports) module.exports = disa; else kok.BilyeMotor = disa;
})(typeof window !== 'undefined' ? window : globalThis);
