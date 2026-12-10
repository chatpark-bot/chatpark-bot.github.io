// Arena savaş motoru — hem uygulamada (sonucu önceden bilmek için) hem OBS'te (çizmek için) aynen çalışır.
// Her motorda aynı sonucu vermesi için sadece + - * / ve karekök kullanılır (sin/cos/random yok),
// rastgelelik tohumlu ve tamsayı tabanlıdır, adım süresi sabittir.
(function (kok) {
  const ADIM = 1 / 60;

  function rng(tohum) {
    let a = tohum >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // secenek: { tohum, konumlar: [[x,y]...], merkez: [x,y], yaricap, oyuncuYaricap, tempo }
  function ArenaSim(secenek) {
    const r = rng(secenek.tohum);
    const [mx, my] = secenek.merkez;
    const R0 = secenek.yaricap, rr = secenek.oyuncuYaricap;
    const n = secenek.konumlar.length;
    const tempo = secenek.tempo || 1;
    // bölge: 5 sn sonra daralmaya başlar, kalabalığa göre daha uzun sürer
    const daralmaBasla = 5, daralmaSure = Math.min(70, 22 + n * 0.7) / tempo;
    const enKucuk = rr * 3.2;

    const oyuncular = secenek.konumlar.map(([x, y], i) => ({
      i, x, y, vx: (r() - .5) * 120, vy: (r() - .5) * 120,
      can: 100, zirh: (0.55 + r() * 0.9) * (secenek.altin && secenek.altin[i] ? 0.6 : 1), altin: !!(secenek.altin && secenek.altin[i]), canli: true, eleme: 0, vurusBekleme: 0, atilma: 1 + r() * 3, sonVuran: -1, parlama: 0
    }));
    const sim = { oyuncular, adim: 0, t: 0, bolge: R0, bitti: false, kazanan: -1, siralama: [], olaylar: [] };

    function ele(o, katil) {
      o.canli = false; o.can = 0;
      if (katil >= 0 && oyuncular[katil].canli) oyuncular[katil].eleme++;
      sim.siralama.push(o.i);
      sim.olaylar.push({ tip: 'eleme', o: o.i, katil, x: o.x, y: o.y });
    }

    sim.adimAt = function () {
      if (sim.bitti) return;
      sim.adim++; sim.t = sim.adim * ADIM;
      const dt = ADIM;
      const ilerleme = Math.max(0, Math.min(1, (sim.t - daralmaBasla) / daralmaSure));
      sim.bolge = R0 - (R0 - enKucuk) * ilerleme;
      const canlilar = oyuncular.filter(o => o.canli);

      for (const o of canlilar) {
        // en yakın rakip
        let hedef = null, enYakin = Infinity;
        for (const p of canlilar) { if (p === o) continue; const dx = p.x - o.x, dy = p.y - o.y, d = dx * dx + dy * dy; if (d < enYakin) { enYakin = d; hedef = p; } }
        let ax = (r() - .5) * 700, ay = (r() - .5) * 700;
        if (hedef) {
          const dx = hedef.x - o.x, dy = hedef.y - o.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
          ax += dx / d * 620 * tempo; ay += dy / d * 620 * tempo;
          o.atilma -= dt;
          if (o.atilma <= 0 && d < 420) {   // ani atılma
            const hiz = 640 + r() * 220;
            o.vx = dx / d * hiz; o.vy = dy / d * hiz;
            o.atilma = (1.4 + r() * 2.6) / tempo;
            sim.olaylar.push({ tip: 'atilma', o: o.i });
          }
        }
        // bölge dışındaysa merkeze yönel
        const cx = mx - o.x, cy = my - o.y, cd = Math.sqrt(cx * cx + cy * cy) || 1;
        if (cd > sim.bolge - rr) { ax += cx / cd * 900; ay += cy / cd * 900; }
        o.vx += ax * dt; o.vy += ay * dt;
        const hiz = Math.sqrt(o.vx * o.vx + o.vy * o.vy), enFazla = 760;
        if (hiz > enFazla) { o.vx = o.vx / hiz * enFazla; o.vy = o.vy / hiz * enFazla; }
        o.vx *= 0.986; o.vy *= 0.986;
        o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.vurusBekleme > 0) o.vurusBekleme -= dt;
        if (o.parlama > 0) o.parlama -= dt;
        // arena duvarı
        const wx = o.x - mx, wy = o.y - my, wd = Math.sqrt(wx * wx + wy * wy);
        if (wd > R0 - rr) {
          const nx = wx / wd, ny = wy / wd;
          o.x = mx + nx * (R0 - rr); o.y = my + ny * (R0 - rr);
          const vn = o.vx * nx + o.vy * ny;
          if (vn > 0) { o.vx -= 1.8 * vn * nx; o.vy -= 1.8 * vn * ny; }
        }
        // bölge hasarı
        if (wd > sim.bolge) { o.can -= 14 * dt * tempo; if (o.can <= 0) ele(o, o.sonVuran); }
      }

      // çarpışmalar (kalabalıkta hasar azalır ki savaş hemen bitmesin)
      const kalabalik = Math.sqrt(Math.min(1, 6 / canlilar.length)) * Math.min(2.4, 0.3 + sim.t / 22);
      for (let a = 0; a < canlilar.length; a++) {
        const A = canlilar[a]; if (!A.canli) continue;
        for (let b = a + 1; b < canlilar.length; b++) {
          const B = canlilar[b]; if (!B.canli) continue;
          const dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy, en = rr * 2;
          if (d2 >= en * en) continue;
          const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d;
          const ust = (en - d) / 2;
          A.x -= nx * ust; A.y -= ny * ust; B.x += nx * ust; B.y += ny * ust;
          const va = A.vx * nx + A.vy * ny, vb = B.vx * nx + B.vy * ny;
          const goreli = va - vb;
          if (goreli <= 0) continue;
          // esnek çarpışma + biraz fazladan geri tepme
          const itme = goreli * 1.15;
          A.vx -= itme * nx; A.vy -= itme * ny; B.vx += itme * nx; B.vy += itme * ny;
          if (A.vurusBekleme > 0 && B.vurusBekleme > 0) continue;
          // daha hızlı gelen vurur; hasar çarpma hızına bağlı
          const vuran = va > -vb ? A : B, yiyen = vuran === A ? B : A;
          const kritik = r() < 0.14;
          const hasar = Math.min(40, (2 + goreli * 0.01 + r() * 9) * (kritik ? 2.2 : 1) * kalabalik);
          yiyen.can -= hasar * yiyen.zirh; yiyen.sonVuran = vuran.i; yiyen.parlama = 0.18;
          A.vurusBekleme = B.vurusBekleme = 0.3;
          sim.olaylar.push({ tip: 'vurus', o: yiyen.i, vuran: vuran.i, x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, hasar, kritik });
          if (yiyen.can <= 0) ele(yiyen, vuran.i);
        }
      }

      const kalan = oyuncular.filter(o => o.canli);
      if (kalan.length <= 1 || sim.t > 150) {
        sim.bitti = true;
        if (kalan.length === 1) sim.kazanan = kalan[0].i;
        else if (kalan.length > 1) { const k = kalan.slice().sort((p, q) => q.can - p.can || p.i - q.i)[0]; sim.kazanan = k.i; }
        else sim.kazanan = sim.siralama[sim.siralama.length - 1];
        sim.olaylar.push({ tip: 'bitti', kazanan: sim.kazanan });
      }
    };

    // olayları alıp temizle (çizim tarafı efekt için kullanır)
    sim.olaylariAl = function () { const l = sim.olaylar; sim.olaylar = []; return l; };

    // sonuca kadar hızlıca çalıştır (uygulama tarafı)
    sim.sonucuBul = function () {
      while (!sim.bitti) { sim.adimAt(); sim.olaylar.length = 0; }
      return { kazanan: sim.kazanan, adim: sim.adim, sure: sim.adim * ADIM, siralama: sim.siralama.slice(), elemeler: oyuncular.map(o => o.eleme) };
    };
    return sim;
  }

  // Başlangıç dizilimi: oyuncular çember üzerinde (bunu sadece uygulama hesaplar, sayılar olarak gönderir)
  function dizilim(n, merkez, yaricap) {
    const l = [];
    const halka = n > 24 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const ic = halka === 2 && i % 2 === 1;
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const rr = yaricap * (ic ? 0.45 : 0.78);
      l.push([Math.round((merkez[0] + Math.cos(a) * rr) * 100) / 100, Math.round((merkez[1] + Math.sin(a) * rr * 0.9) * 100) / 100]);
    }
    return l;
  }

  const disa = { ArenaSim, dizilim, ADIM };
  if (typeof module !== 'undefined' && module.exports) module.exports = disa; else kok.ArenaMotor = disa;
})(typeof window !== 'undefined' ? window : globalThis);
