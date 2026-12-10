// Chatpark overlay çalışma ortamı: oyunları yükler, ortak tuvali ve döngüyü yönetir,
// uygulamayla bağlantıyı açık tutar.
(function () {
  const W = 1920, H = 1080;
  const cv = document.getElementById('sahne');
  const ctx = cv.getContext('2d');
  const durumEl = document.getElementById('durum');
  let olcek = 1, ox = 0, oy = 0, dpr = 1;

  function boyutla() {
    dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(innerWidth * dpr);
    cv.height = Math.round(innerHeight * dpr);
    olcek = Math.min(innerWidth / W, innerHeight / H);
    ox = (innerWidth - W * olcek) / 2;
    oy = (innerHeight - H * olcek) / 2;
    const k = document.getElementById('katman');
    if (k) k.style.transform = `translate(${ox}px, ${oy}px) scale(${olcek})`;
  }
  addEventListener('resize', boyutla);
  boyutla();

  // /overlay → bütün oyunlar, /overlay/atla → sadece o oyun
  const parca = location.pathname.split('/').filter(Boolean);
  const sadeceOyun = parca[2] || 'all';
  // panel içindeki canlı önizleme sessiz çalışır
  if (new URLSearchParams(location.search).has('onizleme')) window.CHATPARK_SESSIZ = true;
  // ?duzen=1 → Overlay düzeni editöründeki önizleme: sessiz, yalnız açık widget'lar, oyun tuvali gizli, gizlenenler soluk
  const DUZEN = new URLSearchParams(location.search).has('duzen');
  if (DUZEN) { window.CHATPARK_SESSIZ = true; window.CHATPARK_DUZEN = true; cv.style.display = 'none'; }
  // Overlay düzeni (sürükle-bırak yerleşim) yalnız ana overlay'de geçerli; tek widget adresleri eskisi gibi çalışır
  const ANA = sadeceOyun === 'all';
  // ?goster=a,b → panel önizlemesi yalnız bu widget'ları gösterir (Temalar sayfası)
  const GOSTER = (() => { const g = new URLSearchParams(location.search).get('goster'); return g ? new Set(g.split(',')) : null; })();
  const gorunur = pub => GOSTER ? GOSTER.has(pub.id) : (pub.enabled || (window.CHATPARK_SESSIZ && !DUZEN));
  if (ANA) window.CHATPARK_YERLESIM = {};
  const stilY = document.createElement('style');
  stilY.textContent = '#katman > [data-widget].cp-gizli { display: none !important; } #katman > [data-widget].cp-soluk { opacity: .28; }';
  document.head.appendChild(stilY);
  function yerlesimKok(k) {
    if (!ANA || !k) return;
    const y = (window.CHATPARK_YERLESIM || {})[k.dataset.widget] || {};
    k.style.zIndex = Number.isFinite(Number(y.zIndex)) ? String(Math.round(Number(y.zIndex))) : '';
    k.classList.toggle(DUZEN ? 'cp-soluk' : 'cp-gizli', y.visible === false);
  }
  function yerlesimAl(y) {
    if (!ANA) return;
    window.CHATPARK_YERLESIM = y && typeof y === 'object' ? y : {};
    document.querySelectorAll('#katman > [data-widget]').forEach(yerlesimKok);
    if (window.ChatparkWidget && window.ChatparkWidget.yerlesimUygula) window.ChatparkWidget.yerlesimUygula();
  }

  const fabrikalar = {};   // id -> factory (oyunun overlay.js'i kaydeder)
  const oyunlar = {};      // id -> { pub, inst }
  const yukleniyor = {};

  window.Chatpark = {
    W, H,
    register(id, factory) { fabrikalar[id] = factory; if (yukleniyor[id]) yukleniyor[id](); }
  };

  function scriptYukle(id) {
    if (fabrikalar[id]) return Promise.resolve();
    return new Promise(res => {
      yukleniyor[id] = res;
      const s = document.createElement('script');
      s.src = '/demo/games/' + id + '/overlay.js?v=' + Date.now();
      s.onerror = () => res();
      document.head.appendChild(s);
    });
  }

  async function oyunGuncelle(pub) {
    (window.CHATPARK_OZEL_SES = window.CHATPARK_OZEL_SES || {})[pub.id] = pub.ozelSesler || {};
    await scriptYukle(pub.id);
    let o = oyunlar[pub.id];
    if (!o && fabrikalar[pub.id]) {
      let kok = null;
      const api = {
        W, H, ctx,
        // widget'ların HTML kutusu (görünürlüğü çalışma ortamı yönetir)
        get kok() { if (!kok) { kok = document.createElement('div'); kok.dataset.widget = pub.id; document.getElementById('katman').appendChild(kok); yerlesimKok(kok); } return kok; },
        send: (type, data) => gonder({ t: 'ev', game: pub.id, type, data }),
        asset: p => '/demo/games/' + pub.id + '/assets/' + p
      };
      o = oyunlar[pub.id] = { pub, inst: fabrikalar[pub.id](api) };
    }
    if (!o) return;
    o.pub = pub;
    const k = document.querySelector(`#katman > [data-widget="${pub.id}"]`);
    if (k) k.style.display = gorunur(pub) ? '' : 'none';
    o.inst.onGame && o.inst.onGame(pub);
  }

  // ---------- Bağlantı ----------
  let ws = null, kopukSaat = 0, surum = null;
  const hataGonder = (mesaj, yigin) => { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'istemciHata', mesaj: String(mesaj).slice(0, 500), yigin: String(yigin || '').slice(0, 3000) })); } catch (e) {} };
  window.addEventListener('error', e => hataGonder(e.message, e.error && e.error.stack));
  window.addEventListener('unhandledrejection', e => hataGonder(e.reason && e.reason.message || e.reason, e.reason && e.reason.stack));
  function gonder(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
  function baglan() {
    ws = new WebSocket('ws://' + location.host + '/ws?role=overlay&game=' + encodeURIComponent(sadeceOyun) + (window.CHATPARK_SESSIZ ? '&onizleme=1' : ''));
    ws.onopen = () => { kopukSaat = 0; durumEl.style.display = 'none'; };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      if (m.t === 'hello') {
        // Chatpark güncellendiyse OBS'teki sayfa eski kodla kalmasın: kendini yenilesin
        if (m.version && surum && m.version !== surum) { location.reload(); return; }
        surum = m.version || surum;
        yerlesimAl(m.yerlesim);
        m.games.forEach(oyunGuncelle);
      }
      else if (m.t === 'game') oyunGuncelle(m.game);
      else if (m.t === 'yerlesim') yerlesimAl(m.yerlesim);
      else if (m.t === 'dilDegisti') location.reload();
      else if (m.t === 'odulSes') odulSesBasla(m);
      else if (m.t === 'odulSesDur') { if (odulSes && odulSes.audio) try { odulSes.audio.pause(); } catch (e) { /* */ } odulSes = null; }
      else if (m.t === 'kutlama') { kutlamalar.push({ ...m, t: 0 }); if (kutlamalar.length > 6) kutlamalar.shift(); }
      else if (m.t === 'ev') {
        const o = oyunlar[m.game];
        if (o && gorunur(o.pub) && o.inst.onEvent) o.inst.onEvent(m.type, m.data);
      }
    };
    ws.onclose = () => { if (!kopukSaat) kopukSaat = performance.now(); setTimeout(baglan, 2000); };
  }
  baglan();

  // ---------- Kick olayı kutlaması (abone, hediye, takip, raid): hangi oyun açıksa açık olsun üstte görünür ----------
  const kutlamalar = [];
  const KUTLAMA = {
    abone: { renk: '#b36bff', baslik: 'YENİ ABONE', metin: k => `${k.ad} abone oldu!` },
    hediye: { renk: '#ffcc3d', baslik: 'HEDİYE ABONELİK', metin: k => `${k.ad} ${k.adet} abonelik hediye etti!` },
    takip: { renk: '#3ddc84', baslik: 'YENİ TAKİPÇİ', metin: k => `${k.ad} takip etti` },
    raid: { renk: '#ff8a3d', baslik: 'RAID', metin: k => `${k.ad}${k.izleyici ? ' ' + k.izleyici + ' kişiyle' : ''} geldi!` }
  };
  let kutlamaParca = null, kutlamaSes = null;
  function kutlamaCiz(dt) {
    const k = kutlamalar[0]; if (!k) return;
    const O = window.ChatparkOrtak; if (!O) return;
    if (!kutlamaParca) { kutlamaParca = O.parcaciklar(); kutlamaSes = O.sesMotoru(() => ({ ses: true, sesSeviyesi: .45 })); }
    if (k.t === 0) { kutlamaSes(k.tip === 'takip' ? 'dogru' : 'nadir'); if (k.tip !== 'takip') kutlamaParca.konfeti(W / 2, 110, k.tip === 'hediye' || k.tip === 'raid' ? 80 : 50, 1.1); }
    k.t += dt;
    const sure = k.tip === 'takip' ? 3.2 : 5;
    if (k.t > sure) { kutlamalar.shift(); return; }
    const T = KUTLAMA[k.tip] || KUTLAMA.abone;
    const g = Math.min(1, k.t * 4) * Math.min(1, (sure - k.t) * 3);
    const w = k.tip === 'takip' ? 560 : 760, h = k.tip === 'takip' ? 84 : 112, x = W / 2 - w / 2, y = 30 + (1 - Math.min(1, k.t * 4)) * -40;
    ctx.save(); ctx.globalAlpha = g;
    ctx.shadowColor = T.renk; ctx.shadowBlur = 30;
    O.kutu(ctx, x, y, w, h, 22, 'rgba(10,12,20,.92)', T.renk, 3); ctx.shadowBlur = 0;
    O.yazi(ctx, T.baslik, W / 2, y + (k.tip === 'takip' ? 28 : 36), { boy: k.tip === 'takip' ? 18 : 22, kalin: 900, kontur: false, renk: T.renk });
    ctx.font = `800 ${k.tip === 'takip' ? 26 : 32}px ${O.YAZI}`;
    O.yazi(ctx, O.kisalt(ctx, T.metin(k), w - 60), W / 2, y + (k.tip === 'takip' ? 58 : 76), { boy: k.tip === 'takip' ? 26 : 32, kalin: 800, kontur: false, renk: '#fff' });
    ctx.restore();
    kutlamaParca.guncelle(dt); kutlamaParca.ciz(ctx);
  }

  // ---------- Ses panosu: izleyicinin kanal puanı / puanla aldığı ses ----------
  // Ekrandaki bildirim yayıncının ayarına göre çizilir (Ses panosu › Ekran bildirimi): konum, stil, renk, yazı, animasyon.
  const SES_EKRAN = { goster: true, konum: 'ust', stil: 'kart', olcek: 100, renkKaynak: 'ses', renk: '#53fc18', zemin: '#0a0c14', zeminOpak: 92, yaziRenk: '#ffffff', font: '', baslik: '{ses}', altYazi: '{isim} çaldı', animasyon: 'kay', gorsel: true, ikon: true, cubuk: true, ilerleme: true, ekSure: 0 };
  let odulSes = null;
  function odulSesBasla(m) {
    if (odulSes && odulSes.audio) try { odulSes.audio.pause(); } catch (e) { /* */ }
    const E = { ...SES_EKRAN, ...(m.ekran || {}) };
    let audio = null;
    if (m.url && !window.CHATPARK_SESSIZ) {   // önizlemede ses çalmaz, sadece görüntü
      audio = new Audio(m.url);
      audio.volume = Math.max(0, Math.min(1, Number(m.ses) || 0.8));
    }
    const o = { ...m, E, t: 0, audio, sure: Math.max(2, Number(m.enUzun) || 10), cubuk: Array.from({ length: 14 }, () => Math.random()) };
    if (!audio && m.onizSure) o.sure = m.onizSure;
    if (E.font && window.ChatparkWidget && window.ChatparkWidget.fontYukle) window.ChatparkWidget.fontYukle(E.font);
    if (m.gorsel && E.gorsel !== false) { const g = new Image(); g.onload = () => { o.resim = g; }; g.src = m.gorsel; }   // GIF de olur: tuvale her karede o anki kare çizilir
    if (audio) {
      audio.addEventListener('loadedmetadata', () => { if (isFinite(audio.duration) && audio.duration > 0) o.sure = Math.min(o.sure, audio.duration); });
      audio.play().catch(() => { /* OBS'te ses izni yoksa sadece görüntü */ });
    }
    odulSes = o;
  }
  // izinli kaynaktan (aynı adres) önizleme: panel ayar değişince örnek bildirim gönderir
  if (window.CHATPARK_SESSIZ) addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.chatpark === 'odulSesOnizle') odulSesBasla(e.data.m); });
  const sesRgba = (hex, a) => { const h = String(hex || '#000').replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  function odulSesCiz(dt) {
    const o = odulSes; if (!o) return;
    const O = window.ChatparkOrtak; if (!O) return;
    o.t += dt;
    if (o.t >= o.sure && o.audio) { try { o.audio.pause(); } catch (e) { /* */ } }
    const E = o.E, bitis = o.sure + Math.max(0, Number(E.ekSure) || 0) + 0.6;
    if (o.t > bitis) { odulSes = null; return; }
    if (E.goster === false) return;   // ekranda gösterme kapalı: sadece ses çalar
    const FONT = E.font ? `"${E.font}", ${O.YAZI}` : O.YAZI;
    const giris = Math.min(1, o.t * 4.5), cikis = Math.min(1, (bitis - o.t) * 3), g = giris * cikis;
    const vurgu = E.renkKaynak === 'ozel' ? E.renk : (o.renk || E.renk), yr = E.yaziRenk || '#fff';
    const zemin = sesRgba(E.zemin, Math.max(0, Math.min(100, Number(E.zeminOpak ?? 92))) / 100);
    const yaziDoldur = t => String(t || '').replace(/\{isim\}/g, o.kim || '').replace(/\{ses\}/g, o.ad || '');
    const ust = yaziDoldur(E.baslik || '{ses}'), alt = yaziDoldur(E.altYazi ?? '{isim} çaldı');
    const stil = E.stil || 'kart', buyuk = stil === 'buyuk', hap = stil === 'hap';
    // ölçüler (1920×1080 üzerinde, ölçek öncesi)
    const w = buyuk ? 720 : hap ? 540 : 620, h = buyuk ? 250 : hap ? 76 : 104;
    let rw = 0, rh = 0;
    if (o.resim) { const en = Math.min(1, (buyuk ? 520 : 460) / o.resim.width, (buyuk ? 320 : 300) / o.resim.height); rw = o.resim.width * en; rh = o.resim.height * en; }
    const topH = h + (rh ? rh + 14 : 0), topW = Math.max(w, rw);
    const olc = Math.max(.4, Math.min(2.5, (Number(E.olcek) || 100) / 100)), m = 40;
    const k = E.konum || 'ust';
    let ax = k.includes('sol') ? m : k.includes('sag') ? W - m - topW * olc : (W - topW * olc) / 2;
    let ay = k.startsWith('alt') ? H - m - topH * olc : k === 'orta' ? (H - topH * olc) / 2 : m + (kutlamalar.length && !k.startsWith('alt') ? 130 : 0);
    // animasyon
    const an = E.animasyon || 'kay', p = 1 - Math.pow(1 - giris, 3);
    let dx = 0, dy = 0, sc = 1;
    if (an === 'kay') dy = (1 - p) * (k.startsWith('alt') ? 60 : -60);
    else if (an === 'yan') dx = (1 - p) * (k.includes('sag') ? 160 : k.includes('sol') ? -160 : 0) + (k.includes('sol') || k.includes('sag') ? 0 : (1 - p) * -160);
    else if (an === 'buyu') sc = .6 + .4 * p + Math.sin(Math.min(1, o.t * 4.5) * Math.PI) * .06;
    ctx.save(); ctx.globalAlpha = g;
    ctx.translate(ax + dx + topW * olc / 2, ay + dy + topH * olc / 2); ctx.scale(olc * sc, olc * sc); ctx.translate(-topW / 2, -topH / 2);
    let y = 0;
    if (o.resim) {
      const r = o.resim, buyu = .9 + .1 * Math.min(1, o.t * 6);
      ctx.save(); ctx.translate(topW / 2, rh / 2); ctx.scale(buyu, buyu);
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.roundRect(-rw / 2, -rh / 2, rw, rh, 18); ctx.fillStyle = '#000'; ctx.fill(); ctx.shadowBlur = 0; ctx.clip();
      ctx.drawImage(r, -rw / 2, -rh / 2, rw, rh);
      ctx.restore();
      y += rh + 14;
    }
    const x = (topW - w) / 2, cy = y + h / 2, R = hap ? h / 2 : buyuk ? 28 : 24;
    // kutu
    if (stil === 'neon') {
      ctx.shadowColor = vurgu; ctx.shadowBlur = 34; O.kutu(ctx, x, y, w, h, R, zemin, vurgu, 4); ctx.shadowBlur = 14; O.kutu(ctx, x, y, w, h, R, null, vurgu, 2); ctx.shadowBlur = 0;
    } else if (stil === 'cam') {
      O.kutu(ctx, x, y, w, h, R, sesRgba(E.zemin, Math.min(.6, (Number(E.zeminOpak ?? 92)) / 160)), 'rgba(255,255,255,.28)', 1.5);
      const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      O.kutu(ctx, x, y, w, h, R, gr);
      O.kutu(ctx, x + 18, y + h - 3, w - 36, 3, 1.5, vurgu);
    } else {
      ctx.shadowColor = vurgu; ctx.shadowBlur = stil === 'kart' || buyuk ? 26 : 12;
      O.kutu(ctx, x, y, w, h, R, zemin, vurgu, buyuk ? 4 : 3); ctx.shadowBlur = 0;
    }
    const calan = o.t < o.sure;
    const ikonCiz = (cx, cyy, r) => {
      if (E.ikon === false) return;
      const nabiz = 1 + Math.sin(o.t * 9) * 0.04;
      ctx.beginPath(); ctx.arc(cx, cyy, r * nabiz, 0, Math.PI * 2); ctx.fillStyle = vurgu; ctx.globalAlpha = g * 0.22; ctx.fill(); ctx.globalAlpha = g;
      ctx.font = `${Math.round(r * 1.22)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.ikon || '🔊', cx, cyy + 2);
    };
    const cubukCiz = (bx, by, boy) => {
      if (E.cubuk === false) return;
      for (let i = 0; i < o.cubuk.length; i++) {
        const yuk = calan ? boy * .2 + Math.abs(Math.sin(o.t * (6 + o.cubuk[i] * 7) + i)) * boy * .8 : 6;
        ctx.globalAlpha = g * (0.55 + o.cubuk[i] * 0.45);
        O.kutu(ctx, bx + i * 8, by - yuk / 2, 5, yuk, 2.5, vurgu);
      }
      ctx.globalAlpha = g;
    };
    const ilerleme = (px, py, pw) => {
      if (E.ilerleme === false) return;
      const oran = Math.min(1, o.t / o.sure);
      O.kutu(ctx, px, py, pw, 4, 2, 'rgba(255,255,255,.12)');
      O.kutu(ctx, px, py, pw * oran, 4, 2, vurgu);
    };
    if (buyuk) {
      ikonCiz(topW / 2, y + 66, 44);
      const ty = E.ikon === false ? y + 80 : y + 140;
      ctx.font = `900 44px ${FONT}`;
      O.yazi(ctx, O.kisalt(ctx, ust, w - 60), topW / 2, ty, { boy: 44, kalin: 900, kontur: false, renk: yr, font: FONT });
      if (alt) { ctx.font = `700 24px ${FONT}`; O.yazi(ctx, O.kisalt(ctx, alt, w - 60), topW / 2, ty + 44, { boy: 24, kalin: 700, kontur: false, renk: vurgu, font: FONT }); }
      ilerleme(x + 40, y + h - 18, w - 80);
    } else if (hap) {
      ikonCiz(x + 38, cy, 26);
      const tx = x + (E.ikon === false ? 30 : 76), tw = w - (tx - x) - (E.cubuk === false ? 30 : 140);
      ctx.font = `900 24px ${FONT}`;
      const a1 = O.kisalt(ctx, ust, tw);
      O.yazi(ctx, a1, tx, cy - (alt ? 12 : 0), { boy: 24, kalin: 900, hiza: 'left', kontur: false, renk: yr, font: FONT });
      if (alt) { ctx.font = `700 16px ${FONT}`; O.yazi(ctx, O.kisalt(ctx, alt, tw), tx, cy + 15, { boy: 16, kalin: 700, hiza: 'left', kontur: false, renk: vurgu, font: FONT }); }
      cubukCiz(x + w - 128, cy, 34);
    } else {
      ikonCiz(x + 56, cy, 36);
      const tx = x + (E.ikon === false ? 30 : 112), tw = w - (tx - x) - (E.cubuk === false ? 30 : 140);
      if (stil === 'neon') { ctx.shadowColor = vurgu; ctx.shadowBlur = 12; }
      ctx.font = `900 30px ${FONT}`;
      O.yazi(ctx, O.kisalt(ctx, ust, tw), tx, y + (alt ? 40 : h / 2), { boy: 30, kalin: 900, hiza: 'left', kontur: false, renk: yr, font: FONT });
      ctx.shadowBlur = 0;
      if (alt) { ctx.font = `700 19px ${FONT}`; O.yazi(ctx, O.kisalt(ctx, alt, tw), tx, y + 74, { boy: 19, kalin: 700, hiza: 'left', kontur: false, renk: vurgu, font: FONT }); }
      cubukCiz(x + w - 128, cy, 50);
      ilerleme(x + 24, y + h - 10, w - 48);
    }
    ctx.restore();
  }


  // ---------- Döngü ----------
  let onceki = performance.now();
  const hataBildirilen = new Set();
  function dongu(t) {
    const dt = Math.min(0.033, (t - onceki) / 1000);
    onceki = t;
    if (kopukSaat && t - kopukSaat > 6000) durumEl.style.display = 'block';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr * olcek, 0, 0, dpr * olcek, dpr * ox, dpr * oy);
    // katman: arka plan oyunları (su, havuz) önce, kartlar en üstte çizilir
    for (const id of Object.keys(oyunlar).sort((x, y) => (oyunlar[x].pub.katman || 2) - (oyunlar[y].pub.katman || 2))) {
      const o = oyunlar[id];
      // panel önizlemesi kapalı oyunu da gösterir (yayına çıkmadan denemek için); OBS sadece açık oyunları
      if (!o.pub.enabled && !window.CHATPARK_SESSIZ) continue;
      if (GOSTER && !GOSTER.has(id)) continue;
      try {
        o.inst.update && o.inst.update(dt);
        ctx.save(); o.inst.draw && o.inst.draw(ctx); ctx.restore();
      } catch (e) { console.error(id, String(e && e.stack || e)); if (!hataBildirilen.has(id)) { hataBildirilen.add(id); hataGonder(`${id} çizim hatası: ${e && e.message}`, e && e.stack); } }
    }
    try { ctx.save(); kutlamaCiz(dt); ctx.restore(); } catch (e) { /* */ }
    try { ctx.save(); odulSesCiz(dt); ctx.restore(); } catch (e) { ctx.restore(); console.error("odulSes", e && e.message); }
    requestAnimationFrame(dongu);
  }
  requestAnimationFrame(dongu);
})();
