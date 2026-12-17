// Chatpark Deck arayüzü: telefondaki kumandada ve bilgisayardaki panelde aynı kod.
// Telefon: tuşlar ekrana sığar, sayfalar kaydırılarak değişir, basılı tutunca düzenlenir, odak modunda tam ekran.
// Bilgisayar: solda tuşlar, sağda seçili tuşun ayarları ya da sürüklenip bırakılabilen eylem kütüphanesi.
(function () {
  const SIMGELER = ['clapperboard', 'monitor-play', 'tv', 'camera', 'video', 'mic', 'mic-off', 'mic-vocal', 'volume-2', 'volume-x', 'headphones', 'music', 'music-2', 'audio-lines', 'radio', 'circle-dot', 'history', 'map-pin', 'flag', 'coffee', 'message-square', 'message-square-text', 'send', 'megaphone', 'bell', 'shield-check', 'shield', 'ban', 'gavel', 'gamepad-2', 'swords', 'trophy', 'crown', 'target', 'crosshair', 'gift', 'coins', 'gem', 'heart', 'star', 'zap', 'flame', 'sparkles', 'party-popper', 'rocket', 'ghost', 'eye', 'eye-off', 'layers', 'image', 'frame', 'monitor', 'app-window', 'globe', 'link', 'timer', 'clock', 'hourglass', 'users', 'user-plus', 'smile', 'hand', 'wind', 'moon', 'sun', 'power', 'play', 'pause', 'skip-forward', 'refresh-cw', 'lock', 'lock-open', 'wifi', 'cpu', 'activity', 'car', 'fish', 'leaf', 'flower-2'];
  const RENKLER = ['#53fc18', '#2dd4bf', '#3ea6ff', '#6d7cff', '#a78bfa', '#ff5ca8', '#ff4d5e', '#ff9f43', '#ffd23f', '#e8ecf4', '#8b93a7'];
  const GOSTERGE = { izleyici: ['İzleyici', 'users'], sure: ['Yayın süresi', 'timer'], takipci: ['Takipçi', 'heart'], sohbet: ['Mesaj / dk', 'message-square'], saat: ['Saat', 'clock'] };
  const EKRAN = { basliyor: ['Başlıyor', 'play'], ara: ['Kısa bir ara', 'coffee'], bitti: ['Yayın bitti', 'flag'], sohbet: ['Sadece sohbet', 'message-square-text'], teknik: ['Teknik sorun', 'wrench'], kapat: ['Yayına dön', 'radio'] };
  const MOD = { degistir: 'Aç/kapat', ac: 'Aç', kapat: 'Kapat' };
  // eylem türleri: ad, simge, kategori, varsayılan renk
  const TUR = {
    sahne: ['Sahneye geç', 'clapperboard', 'OBS', '#3ea6ff'], kaynak: ['Kaynağı göster/gizle', 'eye', 'OBS', '#2dd4bf'], sustur: ['Sesi aç/kapat', 'mic', 'OBS', '#53fc18'],
    kayit: ['Kayıt', 'circle-dot', 'OBS', '#ff4d5e'], replay: ['Klibi kaydet', 'history', 'OBS', '#a78bfa'],
    ekran: ['Yayın ekranı', 'monitor-play', 'Yayın', '#ff9f43'], an: ['Anı işaretle', 'map-pin', 'Yayın', '#ffd23f'], baskin: ['Baskın koruması', 'shield-check', 'Yayın', '#ff9f43'],
    yaz: ['Sohbete yaz', 'send', 'Sohbet', '#3ea6ff'],
    ses: ['Ses efekti çal', 'volume-2', 'Ses ve oyunlar', '#a78bfa'], oyun: ['Oyun/widget aç/kapat', 'gamepad-2', 'Ses ve oyunlar', '#ff9f43'], aksiyon: ['Oyun düğmesi', 'zap', 'Ses ve oyunlar', '#ff5ca8'],
    uygulama: ['Uygulama aç', 'app-window', 'Bilgisayar', '#3ea6ff'],
    sayfa: ['Sayfaya git', 'layers', 'Akış', '#8b93a7'], bekle: ['Bekle', 'hourglass', 'Akış', '#8b93a7']
  };
  const KATLAR = [['OBS', 'clapperboard'], ['Yayın', 'radio'], ['Sohbet', 'message-square'], ['Ses ve oyunlar', 'gamepad-2'], ['Bilgisayar', 'monitor'], ['Gösterge', 'gauge'], ['Akış', 'layers']];
  const KAPALI_SIMGE = { mic: 'mic-off', 'mic-vocal': 'mic-off', 'volume-2': 'volume-x', 'volume-1': 'volume-x', headphones: 'volume-x', eye: 'eye-off' };
  const MODLU = ['kaynak', 'sustur', 'oyun', 'baskin', 'kayit'];

  window.DeckUI = function (o) {
    const MASA = o.mod === 'masaustu', kok = o.kok, yan = o.yan || null;
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const ik = (a, b) => (typeof ikon === 'function' ? ikon(a, b || 18) : '');
    const D = () => o.durum() || {};
    const K = () => D().deck;
    const gonder = m => o.gonder(m);
    const titre = n => { if (!MASA && navigator.vibrate) navigator.vibrate(n); };
    let sayfaId = null, duzen = false, secili = null, taslak = null, kopya = null, imza = '', kaynakOn = {}, uygListe = null, uygHedef = null, kayitZaman = null;
    kok.classList.add('dkx'); if (MASA) kok.classList.add('masaustu');

    // ---------- yardımcılar ----------
    const sayfaAl = () => { const k = K(); if (!k || !k.sayfalar.length) return null; return k.sayfalar.find(p => p.id === sayfaId) || k.sayfalar[0]; };
    const tusBul = id => { for (const p of K().sayfalar) for (const t of p.tuslar) if (t && t.id === id) return t; return null; };
    const uyg = id => (D().uygulamalar || []).find(u => u.id === id);
    const uygIkon = t => { const e = (t.eylemler || []).find(x => x.tur === 'uygulama'); const u = e && uyg(e.id); return u && u.ikon || null; };
    function tost(m, ops = {}) {
      document.querySelectorAll('.dkx-tost').forEach(x => x.remove());
      const t = document.createElement('div'); t.className = 'dkx-tost' + (ops.hata ? ' hata' : ''); t.setAttribute('role', 'status');
      t.innerHTML = `<span>${esc(m)}</span>${ops.geriAl ? '<button type="button">Geri al</button>' : ''}`;
      if (ops.geriAl) t.querySelector('button').onclick = () => { gonder({ t: 'deckKaydet', islem: 'geriAl' }); t.remove(); };
      document.body.appendChild(t); setTimeout(() => t.remove(), ops.geriAl ? 6000 : 2600);
    }
    function kaydet(m, ops) { gonder({ t: 'deckKaydet', ...m }); if (ops && ops.geri) tost(ops.geri, { geriAl: true }); }
    function eylemOzet(e) {
      const O = D().obs || {};
      switch (e.tur) {
        case 'sahne': return e.sahne || 'Sahne seçilmedi';
        case 'kaynak': return e.kaynak ? `${e.kaynak} · ${e.sahne}` : 'Kaynak seçilmedi';
        case 'sustur': return e.ad || 'Ses kaynağı seçilmedi';
        case 'ses': { const x = (D().sesler || []).find(z => z.id === e.id); return x ? x.ad : 'Ses seçilmedi'; }
        case 'oyun': { const x = (D().oyunlar || []).find(z => z.id === e.oyun); return x ? x.ad : 'Oyun seçilmedi'; }
        case 'aksiyon': { const x = (D().oyunlar || []).find(z => z.id === e.oyun), a = x && x.aksiyonlar.find(z => z.id === e.aksiyon); return x ? `${x.ad} › ${a ? a.ad : '?'}` : 'Oyun seçilmedi'; }
        case 'ekran': return (EKRAN[e.id] || ['?'])[0];
        case 'yaz': return e.metin || 'Mesaj yazılmadı';
        case 'uygulama': { const u = uyg(e.id); return u ? u.ad : 'Uygulama seçilmedi'; }
        case 'sayfa': { const p = (K().sayfalar || []).find(x => x.id === e.id); return p ? p.ad : 'Sayfa seçilmedi'; }
        case 'bekle': return `${e.sn || 1} sn`;
      }
      return O && '';
    }

    // ---------- tuş ----------
    function tusSinif(t, st) {
      st = st || {};
      return 'dkk' + (t.gosterge ? ' gosterge' : '') + (t.stil === 'dolu' ? ' dolu' : '') + (t.resim && t.tamResim ? ' tam' : '') + (st.k ? ' kirmizi' : st.a ? ' aktif' : '');
    }
    function tusIc(t, st) {
      st = st || {};
      const ad = t.etiket !== false && t.ad ? `<span class="ad" data-cevirme>${esc(t.ad)}</span>` : '';
      if (t.gosterge) return `<span class="deger">${esc(st.d ?? '—')}</span><span class="cizgi"></span>${t.etiket !== false ? `<span class="ad" data-cevirme>${esc(t.ad || GOSTERGE[t.gosterge][0])}</span>` : ''}`;
      let s;
      const ui = t.ikon === 'uygulama' && !t.emoji && !t.resim ? uygIkon(t) : null;
      if (t.resim && t.tamResim) s = `<img class="tam-resim" src="${esc(t.resim)}" alt="">`;
      else if (t.resim) s = `<span class="s"><img src="${esc(t.resim)}" alt=""></span>`;
      else if (t.emoji) s = `<span class="em">${esc(t.emoji)}</span>`;
      else if (ui) s = `<span class="s"><img src="${esc(ui)}" alt=""></span>`;
      else s = `<span class="s">${ik(t.ikon === 'uygulama' ? 'app-window' : (st.k && KAPALI_SIMGE[t.ikon]) || t.ikon || 'zap', 40)}</span>`;
      const nokta = st.a && !st.k && !t.gosterge ? '<span class="nokta"></span>' : '';
      return nokta + s + ad + (st.y ? `<span class="y">${esc(st.y)}</span>` : '');
    }
    const tusHtml = (t, st, yer) => t
      ? `<button type="button" class="${tusSinif(t, st)}${secili === yer && MASA ? ' secili' : ''}" data-yer="${yer}" data-tus="${esc(t.id)}" style="--r:${esc(t.renk || '#53fc18')}" aria-label="${esc(t.ad || '')}">${tusIc(t, st)}</button>`
      : `<button type="button" class="dkk bos${secili === yer && MASA ? ' secili' : ''}" data-yer="${yer}" aria-label="Boş yer: tuş ekle"><span class="s">${ik('plus', 26)}</span></button>`;

    // ---------- çizim ----------
    function ciz() {
      const k = K();
      if (!k) { kok.innerHTML = '<div class="dkx-ipucu">Deck yükleniyor…</div>'; return; }
      const P = sayfaAl(); sayfaId = P.id;
      const n = k.sutun * k.satir, st = k.durum || {};
      kok.classList.toggle('duzen', duzen);
      const yapi = JSON.stringify([P.id, duzen, k.sutun, k.satir, k.sayfalar.map(p => [p.id, p.ad]), k.surum, secili, MASA]);
      if (yapi === imza && kok.querySelector('.dkx-izgara')) {
        // sadece durumlar değişti: tuşları yerinde güncelle (basma/sürükleme bozulmasın)
        const iz = kok.querySelector('.dkx-izgara');
        P.tuslar.forEach((t, i) => {
          const x = iz.children[i]; if (!x || !t) return;
          const s = tusSinif(t, st[t.id]) + (secili === i && MASA ? ' secili' : ''), ek = ['bas', 'ok', 'hata', 'birak', 'suruklenen'].filter(c => x.classList.contains(c));
          if (x.className.replace(/ (bas|ok|hata|birak|suruklenen)/g, '') !== s) { x.className = s; ek.forEach(c => x.classList.add(c)); }
          const ic = tusIc(t, st[t.id]); if (x.dataset.ic !== ic) { x.innerHTML = ic; x.dataset.ic = ic; }
        });
        return;
      }
      imza = yapi;
      const ust = `<div class="dkx-ust">
        <div class="dkx-sayfalar" role="tablist">${k.sayfalar.map(p => `<button type="button" role="tab" class="dkx-sayfa${p.id === P.id ? ' secili' : ''}" data-sayfa="${esc(p.id)}" aria-selected="${p.id === P.id}"><span data-cevirme>${esc(p.ad)}</span></button>`).join('')}${duzen || MASA ? `<button type="button" class="dkx-sayfa ekle" data-dx="sayfaEkle" aria-label="Sayfa ekle">${ik('plus', 16)}</button>` : ''}</div>
        ${MASA ? `<button type="button" class="dkx-arac" data-dx="geriAl" title="Geri al (Ctrl+Z)" aria-label="Geri al">${ik('undo-2', 18)}</button><button type="button" class="dkx-arac" data-dx="menu" title="Deck ayarları" aria-label="Deck ayarları">${ik('sliders-horizontal', 18)}</button>`
          : `${duzen ? `<button type="button" class="dkx-arac" data-dx="menu" aria-label="Deck ayarları">${ik('sliders-horizontal', 18)}</button>` : `<button type="button" class="dkx-arac" data-dx="odak" aria-label="Tam ekran">${ik(document.body.classList.contains('dkx-odak') ? 'minimize' : 'maximize', 18)}</button>`}<button type="button" class="dkx-arac${duzen ? ' acik' : ''}" data-dx="duzen" aria-label="${duzen ? 'Düzenlemeyi bitir' : 'Düzenle'}">${ik(duzen ? 'check' : 'pencil', 18)}</button>`}
      </div>`;
      const tuslar = []; for (let i = 0; i < n; i++) tuslar.push(tusHtml(P.tuslar[i], st[(P.tuslar[i] || {}).id], i));
      const noktalar = !MASA && k.sayfalar.length > 1 ? `<div class="dkx-noktalar" aria-hidden="true">${k.sayfalar.map(p => `<i class="${p.id === P.id ? 'secili' : ''}"></i>`).join('')}</div>` : '';
      const ipucu = MASA ? '<div class="dkx-ipucu">Tuşa tıklayıp ayarla, sürükleyerek yerini değiştir, sağdaki listeden eylem sürükle. Çift tıklayınca tuş çalışır.</div>'
        : duzen ? '<div class="dkx-ipucu">Sürükleyerek taşı, sayfa adına bırakırsan o sayfaya geçer. Dokununca düzenlenir.</div>' : '';
      const eskiIz = kok.querySelector('.dkx-izgara'), kay = eskiIz && eskiIz.dataset.sayfa !== P.id ? (k.sayfalar.findIndex(p => p.id === P.id) > k.sayfalar.findIndex(p => p.id === eskiIz.dataset.sayfa) ? ' kay-sol' : ' kay-sag') : '';
      kok.innerHTML = ust + `<div class="dkx-sahne"><div class="dkx-izgara${kay}" data-sayfa="${esc(P.id)}" style="--sutun:${k.sutun}">${tuslar.join('')}</div></div>` + noktalar + ipucu;
      boyutla();
      if (MASA) yanCiz();
    }
    function boyutla() {
      const k = K(), sahne = kok.querySelector('.dkx-sahne'); if (!k || !sahne) return;
      // telefon yan çevrilince üst başlık gizlenir, tuşlar sığsın
      if (!MASA) document.body.classList.toggle('dkx-yatay', kok.offsetParent !== null && innerWidth > innerHeight && innerHeight < 560);
      const w = sahne.clientWidth - (MASA ? 46 : 0), ust = sahne.getBoundingClientRect().top + (MASA ? 22 + 46 : 0);
      const nav = document.querySelector('body > nav'), navH = nav && getComputedStyle(nav).display !== 'none' ? nav.offsetHeight : 0;
      const altBos = MASA ? 56 : navH + (k.sayfalar.length > 1 ? 30 : 12) + 8;
      const h = Math.max(160, window.innerHeight - ust - altBos);
      const oran = MASA ? 0.14 : 0.11;
      let kk = Math.min((w) / (k.sutun + (k.sutun - 1) * oran), (h) / (k.satir + (k.satir - 1) * oran), MASA ? 118 : 150);
      kk = Math.max(MASA ? 64 : 34, Math.floor(kk));
      sahne.style.setProperty('--k', kk + 'px'); sahne.style.setProperty('--ara', Math.round(kk * oran) + 'px');
    }
    window.addEventListener('resize', () => { boyutla(); });

    // ---------- tuşa basma ----------
    async function bas(t, yer) {
      if (!t || t.gosterge) return;
      if (t.onay && !await o.onay(`"${t.ad || 'Bu tuş'}" çalıştırılsın mı?`)) return;
      titre(16);
      const git = t.eylemler.find(e => e.tur === 'sayfa' && e.id);
      if (t.eylemler.some(e => e.tur !== 'sayfa')) gonder({ t: 'deck', id: t.id });
      if (git && K().sayfalar.some(p => p.id === git.id)) { setTimeout(() => { sayfaId = git.id; secili = null; ciz(); }, git === t.eylemler[t.eylemler.length - 1] ? 0 : 400); }
      if (yer != null) { const b = kok.querySelector(`.dkk[data-yer="${yer}"]`); if (b && !t.eylemler.some(e => e.tur !== 'sayfa')) flas(b, 'ok'); }
    }
    function flas(b, tur) { b.classList.remove('ok', 'hata'); void b.offsetWidth; b.classList.add(tur); setTimeout(() => b.classList.remove(tur), 650); }
    function flasId(id, tur) { const b = kok.querySelector(`.dkk[data-tus="${CSS.escape(String(id))}"]`); if (b) flas(b, tur); if (tur === 'hata') titre([30, 50, 30]); }

    // ---------- işaretçi: bas, basılı tut, kaydır, sürükle ----------
    let p0 = null, sk = null, bastutZaman = null, yut = 0;
    kok.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      const b = e.target.closest('.dkk[data-yer]'), ch = e.target.closest('.dkx-sayfa[data-sayfa]');
      p0 = { x: e.clientX, y: e.clientY, b, ch, id: e.pointerId, uzun: false, kaydir: false, t: Date.now() };
      if (b && !b.classList.contains('bos') && !duzen && !MASA) {
        b.classList.add('bas');
        clearTimeout(bastutZaman);
        bastutZaman = setTimeout(() => { if (!p0 || p0.kaydir) return; p0.uzun = true; b.classList.remove('bas'); titre(30); duzenle(Number(b.dataset.yer)); }, 520);
      }
      if ((duzen || MASA) && (b && !b.classList.contains('bos') || (ch && (duzen || MASA)))) sk = { tur: b ? 'tus' : 'sayfa', el: b || ch, x: e.clientX, y: e.clientY, id: e.pointerId, basladi: false };
    });
    document.addEventListener('pointermove', e => {
      if (sk && e.pointerId === sk.id) return surukle(e);
      if (!p0 || e.pointerId !== p0.id || duzen || MASA) return;
      const dx = e.clientX - p0.x, dy = e.clientY - p0.y;
      if (!p0.kaydir && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.4) { p0.kaydir = true; clearTimeout(bastutZaman); kok.querySelectorAll('.dkk.bas').forEach(x => x.classList.remove('bas')); }
      if (Math.hypot(dx, dy) > 12) { clearTimeout(bastutZaman); if (p0.b) p0.b.classList.remove('bas'); }
    }, { passive: false });
    function birak(e) {
      clearTimeout(bastutZaman); kok.querySelectorAll('.dkk.bas').forEach(x => x.classList.remove('bas'));
      if (sk && (!e || e.pointerId === sk.id)) { suruklemeBitir(e); }
      if (!p0 || (e && e.pointerId !== p0.id)) return;
      const s = p0; p0 = null;
      if (s.uzun) { yut = Date.now(); return; }
      if (s.kaydir && e && e.type === 'pointerup') {
        yut = Date.now();
        const l = K().sayfalar, i = l.findIndex(p => p.id === sayfaId), j = i + (e.clientX < s.x ? 1 : -1);
        if (j >= 0 && j < l.length) { sayfaId = l[j].id; titre(10); ciz(); }
      }
    }
    document.addEventListener('pointerup', birak); document.addEventListener('pointercancel', birak);
    kok.addEventListener('contextmenu', e => { const b = e.target.closest('.dkk[data-yer]'), ch = e.target.closest('.dkx-sayfa[data-sayfa]'); if (b || ch) e.preventDefault(); if (MASA && b) { secili = Number(b.dataset.yer); ciz(); tusMenu(e.clientX, e.clientY); } if (MASA && ch) sayfaMenu(ch.dataset.sayfa, e.clientX, e.clientY); });
    document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.dkx, .dkx-katman, .dkm-sag')) e.preventDefault(); });

    // sürükle-bırak (tuş, sayfa, eylem satırı, kütüphane öğesi)
    function surukleBaslat(e, s) {
      s.basladi = true; clearTimeout(bastutZaman);
      const r = s.el.getBoundingClientRect(), h = s.el.cloneNode(true);
      h.classList.add('dkx-hayalet'); h.classList.remove('secili', 'bas'); ['data-yer', 'data-tus', 'data-sayfa', 'data-oge'].forEach(a => h.removeAttribute(a));
      Object.assign(h.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0 });
      if (s.tur === 'tus') h.style.setProperty('--k', r.width + 'px');
      document.body.appendChild(h); s.h = h; s.dx = s.x - r.left; s.dy = s.y - r.top;
      if (s.tur !== 'oge') s.el.classList.add('suruklenen');
      document.body.classList.add('dkx-surukleniyor'); titre(12);
    }
    function surukle(e) {
      const s = sk;
      if (!s.basladi) { if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < 6) return; surukleBaslat(e, s); }
      e.preventDefault();
      s.h.style.left = (e.clientX - s.dx) + 'px'; s.h.style.top = (s.tur === 'sayfa' ? s.el.getBoundingClientRect().top : e.clientY - s.dy) + 'px';
      const el = document.elementFromPoint(e.clientX, e.clientY);
      let hd = null;
      if (el) {
        if (s.tur === 'tus') hd = el.closest('.dkx .dkk[data-yer]') || el.closest('.dkx-sayfa[data-sayfa]');
        else if (s.tur === 'oge') hd = el.closest('.dkx .dkk[data-yer]');
        else if (s.tur === 'sayfa') hd = el.closest('.dkx-sayfa[data-sayfa]');
        else if (s.tur === 'eylem') hd = el.closest('.dkx-eylem');
      }
      if (hd === s.el) hd = null;
      if (s.hd !== hd) { if (s.hd) s.hd.classList.remove('birak'); s.hd = hd; if (hd) hd.classList.add('birak'); }
    }
    function suruklemeBitir(e) {
      const s = sk; sk = null; if (!s.basladi) return;
      yut = Date.now();
      s.h.remove(); s.el.classList.remove('suruklenen'); document.body.classList.remove('dkx-surukleniyor');
      if (s.hd) s.hd.classList.remove('birak');
      const hd = e && e.type === 'pointerup' ? s.hd : null; if (!hd) return;
      const P = sayfaAl();
      if (s.tur === 'tus') {
        const yer = Number(s.el.dataset.yer);
        if (hd.dataset.sayfa) { if (hd.dataset.sayfa !== P.id) kaydet({ islem: 'sayfayaTasi', sayfa: P.id, yer, hedefSayfa: hd.dataset.sayfa }, { geri: 'Tuş diğer sayfaya taşındı' }); }
        else { kaydet({ islem: 'tasi', sayfa: P.id, yer, hedef: Number(hd.dataset.yer) }); if (MASA && secili === yer) secili = Number(hd.dataset.yer); }
      } else if (s.tur === 'sayfa') {
        const l = [...kok.querySelectorAll('.dkx-sayfa[data-sayfa]')]; kaydet({ islem: 'sayfaTasi', sayfa: s.el.dataset.sayfa, hedef: l.indexOf(hd) });
      } else if (s.tur === 'eylem' && taslak) {
        const l = [...document.querySelectorAll('.dkx-duz .dkx-eylem')], i = l.indexOf(s.el), j = l.indexOf(hd), E = taslak.tus.eylemler;
        if (i >= 0 && j >= 0 && i !== j) { const [x] = E.splice(i, 1); E.splice(j, 0, x); duzCiz(); degisti(); }
      } else if (s.tur === 'oge') {
        const yer = Number(hd.dataset.yer), var_ = P.tuslar[yer];
        const t = ogeTus(s.el.dataset.oge); if (!t) return;
        if (var_ && !var_.gosterge && !t.gosterge) { var_.eylemler.push(...t.eylemler); kaydet({ islem: 'tus', sayfa: P.id, yer, tus: var_ }); tost('Eylem tuşa eklendi'); }
        else kaydet({ islem: 'tus', sayfa: P.id, yer, tus: t }, var_ ? { geri: 'Tuş değiştirildi' } : null);
        secili = yer; setTimeout(ciz, 300);
      }
      titre(14);
    }
    // eylem satırı ve kütüphane öğesi sürüklemesi (düzenleyici/yan panelde)
    document.addEventListener('pointerdown', e => {
      if (e.button > 0 || sk) return;
      const tut = e.target.closest('.dkx-tut');
      if (tut) { sk = { tur: 'eylem', el: tut.closest('.dkx-eylem'), x: e.clientX, y: e.clientY, id: e.pointerId, basladi: false }; e.preventDefault(); return; }
      const og = MASA && e.target.closest('.dkm-sag .dkx-oge[data-oge]');
      if (og) sk = { tur: 'oge', el: og, x: e.clientX, y: e.clientY, id: e.pointerId, basladi: false };
    });
    document.addEventListener('click', e => { if (Date.now() - yut < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

    // ---------- tıklamalar ----------
    kok.addEventListener('click', async e => {
      const dx = e.target.closest('[data-dx]');
      if (dx) return arac(dx.dataset.dx, dx);
      const ch = e.target.closest('.dkx-sayfa[data-sayfa]');
      if (ch) { if (ch.dataset.sayfa === sayfaId && duzen && !MASA) return sayfaMenu(ch.dataset.sayfa); sayfaId = ch.dataset.sayfa; secili = null; ciz(); return; }
      const b = e.target.closest('.dkk[data-yer]'); if (!b) return;
      const yer = Number(b.dataset.yer), P = sayfaAl(), t = P.tuslar[yer];
      if (MASA) { secili = yer; taslak = null; ciz(); return; }
      if (duzen) return t ? duzenle(yer) : secici({ amac: 'tus', yer });
      if (t) bas(t, yer);
    });
    kok.addEventListener('dblclick', e => { if (!MASA) return; const b = e.target.closest('.dkk[data-tus]'); if (b) bas(tusBul(b.dataset.tus), Number(b.dataset.yer)); });

    async function arac(a, el) {
      const P = sayfaAl();
      if (a === 'duzen') { duzen = !duzen; ciz(); return; }
      if (a === 'odak') return odak();
      if (a === 'geriAl') return kaydet({ islem: 'geriAl' });
      if (a === 'sayfaEkle') { const ad = await metinSor('Yeni sayfanın adı', ''); if (ad == null) return; kaydet({ islem: 'sayfaEkle', ad }); setTimeout(() => { const k = K(); if (k) { sayfaId = k.sayfalar[k.sayfalar.length - 1].id; ciz(); } }, 450); return; }
      if (a === 'menu') { const r = el.getBoundingClientRect(); return deckMenu(r.right, r.bottom + 6); }
    }

    // ---------- menüler ----------
    function menu(x, y, ogeler) {
      menuKapat();
      const m = document.createElement('div'); m.className = 'dkx-menu'; m.setAttribute('role', 'menu');
      m.innerHTML = ogeler.map(g => g === '-' ? '<hr>' : `<button type="button" role="menuitem" class="${g.tehlike ? 'tehlike' : ''}" ${g.kapali ? 'disabled style="opacity:.4"' : ''}>${ik(g.ikon || 'circle', 16)}<span>${esc(g.ad)}</span>${g.kbd ? `<kbd>${esc(g.kbd)}</kbd>` : ''}</button>`).join('');
      document.body.appendChild(m);
      const r = m.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(x - (x > innerWidth / 2 ? r.width : 0), innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
      const btn = [...m.querySelectorAll('button')]; ogeler.filter(g => g !== '-').forEach((g, i) => { btn[i].onclick = () => { menuKapat(); g.f(); }; });
      setTimeout(() => document.addEventListener('pointerdown', menuDis, true), 0);
    }
    function menuDis(e) { if (!e.target.closest('.dkx-menu')) menuKapat(); }
    function menuKapat() { document.querySelectorAll('.dkx-menu').forEach(x => x.remove()); document.removeEventListener('pointerdown', menuDis, true); }
    function deckMenu(x, y) {
      const k = K();
      const boyutlar = [[3, 3], [3, 4], [3, 5], [4, 4], [4, 5], [4, 6], [5, 3], [5, 4], [5, 5], [5, 6], [6, 4], [6, 5], [8, 4]];
      menu(x, y, [
        ...boyutlar.filter(([a, b]) => MASA || a <= 5).map(([a, b]) => ({ ad: `Izgara ${a} × ${b}`, ikon: k.sutun === a && k.satir === b ? 'check' : 'grid-3x3', f: () => kaydet({ islem: 'duzen', sutun: a, satir: b }) })),
        '-', { ad: 'Hazır düzene dön', ikon: 'rotate-ccw', tehlike: true, f: async () => { if (await o.onay('Deck hazır düzene dönsün mü? Kendi tuşların silinir (hemen ardından geri alabilirsin).')) kaydet({ islem: 'sifirla' }, { geri: 'Hazır düzene dönüldü' }); } }
      ]);
    }
    function sayfaMenu(id, x, y) {
      const k = K(), p = k.sayfalar.find(s => s.id === id); if (!p) return;
      const i = k.sayfalar.indexOf(p);
      const l = [
        { ad: 'Adını değiştir', ikon: 'pencil-line', f: async () => { const ad = await metinSor('Sayfanın adı', p.ad); if (ad) kaydet({ islem: 'sayfaAd', sayfa: id, ad }); } },
        { ad: 'Sola al', ikon: 'arrow-left', kapali: i === 0, f: () => kaydet({ islem: 'sayfaSira', sayfa: id, yon: -1 }) },
        { ad: 'Sağa al', ikon: 'arrow-right', kapali: i === k.sayfalar.length - 1, f: () => kaydet({ islem: 'sayfaSira', sayfa: id, yon: 1 }) },
        '-', { ad: 'Sayfayı sil', ikon: 'trash-2', tehlike: true, kapali: k.sayfalar.length < 2, f: () => { kaydet({ islem: 'sayfaSil', sayfa: id }, { geri: `"${p.ad}" sayfası silindi` }); sayfaId = null; } }
      ];
      if (x == null) { const ch = kok.querySelector(`.dkx-sayfa[data-sayfa="${CSS.escape(id)}"]`), r = ch.getBoundingClientRect(); x = r.left; y = r.bottom + 6; }
      menu(x, y, l);
    }
    function tusMenu(x, y) {
      const P = sayfaAl(), t = P.tuslar[secili];
      const l = t ? [
        { ad: 'Çalıştır', ikon: 'play', kbd: 'Enter', f: () => bas(t, secili) },
        { ad: 'Çoğalt', ikon: 'copy', kbd: 'Ctrl+D', f: () => kaydet({ islem: 'cogalt', sayfa: P.id, yer: secili }) },
        { ad: 'Kopyala', ikon: 'copy', kbd: 'Ctrl+C', f: () => { kopya = JSON.parse(JSON.stringify(t)); tost('Tuş kopyalandı'); } },
        { ad: 'Yapıştır', ikon: 'clipboard', kbd: 'Ctrl+V', kapali: !kopya, f: yapistir },
        '-', { ad: 'Sil', ikon: 'trash-2', kbd: 'Del', tehlike: true, f: () => tusSil(secili) }
      ] : [{ ad: 'Yapıştır', ikon: 'clipboard', kbd: 'Ctrl+V', kapali: !kopya, f: yapistir }];
      menu(x, y, l);
    }
    function yapistir() { if (!kopya || secili == null) return; const P = sayfaAl(); const t = { ...JSON.parse(JSON.stringify(kopya)), id: undefined }; kaydet({ islem: 'tus', sayfa: P.id, yer: secili, tus: t }, P.tuslar[secili] ? { geri: 'Tuşun üstüne yapıştırıldı' } : null); }
    function tusSil(yer) { const P = sayfaAl(), t = P.tuslar[yer]; if (!t) return; kaydet({ islem: 'tus', sayfa: P.id, yer, tus: null }, { geri: `"${t.ad || 'Tuş'}" silindi` }); if (taslak && taslak.yer === yer) { taslak = null; katmanKapat(); } }

    // klavye (bilgisayar)
    if (MASA) document.addEventListener('keydown', e => {
      if (e.target.closest('input, textarea, select, [contenteditable]') || document.querySelector('.dkx-katman')) return;
      const P = sayfaAl(); if (!P) return;
      const c = e.ctrlKey || e.metaKey, k = K();
      if (c && e.key.toLowerCase() === 'z') { e.preventDefault(); kaydet({ islem: 'geriAl' }); return; }
      if (secili == null) return;
      const t = P.tuslar[secili];
      if ((e.key === 'Delete' || e.key === 'Backspace') && t) { e.preventDefault(); tusSil(secili); }
      else if (c && e.key.toLowerCase() === 'd' && t) { e.preventDefault(); kaydet({ islem: 'cogalt', sayfa: P.id, yer: secili }); }
      else if (c && e.key.toLowerCase() === 'c' && t) { kopya = JSON.parse(JSON.stringify(t)); tost('Tuş kopyalandı'); }
      else if (c && e.key.toLowerCase() === 'v') { e.preventDefault(); yapistir(); }
      else if (e.key === 'Enter' && t) bas(t, secili);
      else if (e.key === 'Escape') { secili = null; ciz(); }
      else if (/^Arrow/.test(e.key)) { e.preventDefault(); const n = k.sutun * k.satir, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -k.sutun, ArrowDown: k.sutun }[e.key]; secili = Math.max(0, Math.min(n - 1, secili + d)); ciz(); }
    });

    // ---------- odak modu (telefon): tam ekran, ekran kapanmasın ----------
    let uyanik = null, kilit = null;
    async function odak() {
      const ac = !document.body.classList.contains('dkx-odak');
      document.body.classList.toggle('dkx-odak', ac);
      if (ac) {
        try { if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { /* desteklenmiyor */ }
        try { if (navigator.wakeLock) kilit = await navigator.wakeLock.request('screen'); } catch (e) { kilit = null; }
        if (!kilit) { // güvenli bağlantı olmayan yerel ağda Wake Lock yok: sessiz küçük bir video ekranı açık tutar
          if (!uyanik) { uyanik = document.createElement('video'); uyanik.src = 'uyanik.mp4'; uyanik.muted = true; uyanik.loop = true; uyanik.playsInline = true; uyanik.setAttribute('playsinline', ''); uyanik.setAttribute('aria-hidden', 'true'); Object.assign(uyanik.style, { position: 'fixed', width: '1px', height: '1px', opacity: '0.01', pointerEvents: 'none', bottom: '0', left: '0' }); document.body.appendChild(uyanik); }
          uyanik.play().catch(() => {});
        }
        tost('Tam ekran: ekran kapanmaz. Çıkmak için sağ üstteki düğmeye bas.');
      } else {
        try { if (document.fullscreenElement) await document.exitFullscreen(); } catch (e) { /* */ }
        try { if (kilit) await kilit.release(); } catch (e) { /* */ } kilit = null;
        if (uyanik) uyanik.pause();
      }
      imza = ''; ciz();
    }
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('dkx-odak')) odak(); });
    document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && document.body.classList.contains('dkx-odak')) { try { if (navigator.wakeLock) kilit = await navigator.wakeLock.request('screen'); } catch (e) { /* */ } if (uyanik) uyanik.play().catch(() => {}); } });

    // ---------- katman (telefonda alttan açılan sayfa, bilgisayarda ortada) ----------
    function katman(baslik, ic, ops = {}) {
      katmanKapat();
      const k = document.createElement('div'); k.className = 'dkx-katman'; k.id = 'dkxKatman';
      k.innerHTML = `<div class="dkx-yaprak" role="dialog" aria-modal="true" aria-label="${esc(baslik)}"${MASA ? ' style="border-radius:18px;border-bottom:1px solid #262c39;max-width:640px;margin:auto"' : ''}>
        <div class="dkx-yaprak-bas"><button type="button" data-kat="kapat">${ops.kaydet ? 'Vazgeç' : 'Kapat'}</button><h3>${esc(baslik)}</h3>${ops.kaydet ? `<button type="button" class="kaydet" data-kat="kaydet">${esc(ops.kaydet)}</button>` : '<span></span>'}</div>
        <div class="dkx-yaprak-ic">${ic}</div></div>`;
      if (MASA) k.style.alignItems = 'center';
      k.addEventListener('click', e => { if (e.target === k || e.target.closest('[data-kat="kapat"]')) { katmanKapat(); if (ops.kapat) ops.kapat(); } else if (e.target.closest('[data-kat="kaydet"]') && ops.onKaydet) ops.onKaydet(); });
      document.body.appendChild(k); return k;
    }
    function katmanKapat() { const k = document.getElementById('dkxKatman'); if (k) k.remove(); }
    function metinSor(baslik, deger) {
      return new Promise(coz => {
        const k = katman(baslik, `<form class="dkx-duz" id="dkxMetin"><input maxlength="20" value="${esc(deger || '')}" placeholder="Ad"><button class="dkx-dugme ana tam">Tamam</button></form>`, { kapat: () => coz(null) });
        const g = k.querySelector('input'); setTimeout(() => { g.focus(); g.select(); }, 50);
        k.querySelector('form').onsubmit = ev => { ev.preventDefault(); const v = g.value.trim(); katmanKapat(); coz(v || null); };
      });
    }

    // ---------- eylem kütüphanesi / seçici ----------
    function ogeler(amac) {
      const d = D(), O = d.obs || {}, l = [];
      const ekle = (kat, kod, ad, alt, ikon, renk, resim) => l.push({ kat, kod, ad, alt, ikon, renk, resim });
      for (const s of O.sahneler || []) ekle('OBS', 'sahne|' + s, s, 'Sahneye geç', 'clapperboard', '#3ea6ff');
      for (const x of (O.ses || [])) ekle('OBS', 'sustur|' + x.ad, x.ad, 'Sesi aç/kapat', /mic|mik|aux/i.test(x.ad) ? 'mic' : 'volume-2', '#53fc18');
      ekle('OBS', 'kaynak', 'Kaynağı göster/gizle', 'Sahnedeki bir kaynak', 'eye', '#2dd4bf');
      ekle('OBS', 'kayit', 'Kayıt', 'Başlat/durdur', 'circle-dot', '#ff4d5e');
      ekle('OBS', 'replay', 'Klibi kaydet', 'Son anları kaydet', 'history', '#a78bfa');
      for (const [id, [ad, ikon]] of Object.entries(EKRAN)) ekle('Yayın', 'ekran|' + id, ad, 'Yayın ekranı', ikon, id === 'kapat' ? '#53fc18' : '#ff9f43');
      ekle('Yayın', 'an', 'Anı işaretle', 'Yayın özetine', 'map-pin', '#ffd23f');
      ekle('Yayın', 'baskin', 'Baskın koruması', 'Aç/kapat', 'shield-check', '#ff9f43');
      ekle('Sohbet', 'yaz', 'Sohbete yaz', 'Bot hesabıyla mesaj ya da /komut', 'send', '#3ea6ff');
      for (const s of (d.sesler || [])) ekle('Ses ve oyunlar', 'ses|' + s.id, s.ad, 'Ses efekti', null, '#a78bfa', s.ikon);
      for (const g of (d.oyunlar || []).filter(x => !x.widget)) ekle('Ses ve oyunlar', 'oyun|' + g.id, g.ad, 'Oyunu aç/kapat', 'gamepad-2', '#ff9f43');
      ekle('Ses ve oyunlar', 'oyun', 'Widget aç/kapat', 'Bir widget seç', 'layout-grid', '#ff9f43');
      ekle('Ses ve oyunlar', 'aksiyon', 'Oyun düğmesi', 'Çark çevir, oylama aç…', 'zap', '#ff5ca8');
      for (const u of (d.uygulamalar || [])) ekle('Bilgisayar', 'uygulama|' + u.id, u.ad, u.var ? 'Uygulamayı aç' : 'Bu bilgisayarda yok', 'app-window', '#3ea6ff', u.ikon);
      if (amac !== 'eylem') for (const [g, [ad, ikon]] of Object.entries(GOSTERGE)) ekle('Gösterge', 'g|' + g, ad, 'Canlı bilgi', ikon, '#53fc18');
      for (const p of (K().sayfalar || [])) ekle('Akış', 'sayfa|' + p.id, p.ad, 'Sayfaya git', 'layers', '#8b93a7');
      ekle('Akış', 'bekle', 'Bekle', 'Sonraki eylemden önce', 'hourglass', '#8b93a7');
      return l;
    }
    // öğeden eylem / tuş
    function ogeEylem(kod) {
      const [tur, deger] = [kod.split('|')[0], kod.split('|').slice(1).join('|')];
      switch (tur) {
        case 'sahne': return { tur, sahne: deger };
        case 'sustur': return { tur, ad: deger, mod: 'degistir' };
        case 'kaynak': return { tur, sahne: '', kaynak: '', mod: 'degistir' };
        case 'kayit': case 'baskin': return { tur, mod: 'degistir' };
        case 'ekran': return { tur, id: deger || 'ara' };
        case 'ses': case 'uygulama': case 'sayfa': return { tur, id: deger || '' };
        case 'oyun': return { tur, oyun: deger || '', mod: 'degistir' };
        case 'aksiyon': return { tur, oyun: '', aksiyon: '' };
        case 'yaz': return { tur, metin: '' };
        case 'bekle': return { tur, sn: 1 };
        default: return { tur };
      }
    }
    function ogeTus(kod) {
      const oge = ogeler('tus').find(x => x.kod === kod) || {}, tur = kod.split('|')[0];
      if (tur === 'g') { const g = kod.split('|')[1]; return { ad: GOSTERGE[g][0], gosterge: g, renk: '#53fc18', eylemler: [], etiket: true, stil: 'sade' }; }
      const e = ogeEylem(kod), bos = !kod.includes('|') && ['kaynak', 'oyun', 'aksiyon', 'yaz', 'bekle'].includes(tur);
      return { ad: bos ? '' : String(oge.ad || '').slice(0, 24), ikon: tur === 'uygulama' ? 'uygulama' : oge.ikon || TUR[tur][1], emoji: oge.resim && !/^data:/.test(oge.resim) ? oge.resim : '', renk: oge.renk || TUR[tur][3], eylemler: [e], etiket: true, stil: 'sade' };
    }
    function oyeHtml(x) { const oi = x.resim ? (/^data:/.test(x.resim) ? `<img src="${esc(x.resim)}" alt="">` : esc(x.resim)) : ik(x.ikon || 'zap', 17); return `<button type="button" class="dkx-oge" data-oge="${esc(x.kod)}" style="--r:${esc(x.renk || '#53fc18')}"><span class="oi">${oi}</span><span><span data-cevirme>${esc(x.ad)}</span><small>${esc(x.alt || '')}</small></span></button>`; }
    function kutuphaneHtml(amac, ara) {
      const q = String(ara || '').toLocaleLowerCase('tr'), l = ogeler(amac).filter(x => !q || (x.ad + ' ' + x.alt).toLocaleLowerCase('tr').includes(q));
      const gruplar = KATLAR.map(([kat, ikon]) => { const g = l.filter(x => x.kat === kat); const ekUyg = kat === 'Bilgisayar' && MASA; if (!g.length && !ekUyg) return ''; return `<div class="dkx-kat"><h4>${ik(ikon, 14)}<span>${esc(kat)}</span></h4><div class="dkx-kat-l">${g.map(oyeHtml).join('')}${ekUyg ? `<button type="button" class="dkx-oge" data-uyg-ekle style="--r:#8b93a7"><span class="oi">${ik('plus', 17)}</span><span>Uygulama ekle<small>Valorant, Discord…</small></span></button>` : ''}</div></div>`; }).join('');
      return gruplar || '<div class="dkx-ipucu">Sonuç yok.</div>';
    }
    // telefonda: yeni tuş ya da tuşa eylem eklemek için seçici
    function secici(ops) {
      const ic = `<div class="dkx-secici"><label class="ara">${ik('search', 16)}<input id="dkxAra" placeholder="Ara: sahne, mikrofon, Valorant…" autocomplete="off"></label><div id="dkxKut">${kutuphaneHtml(ops.amac, '')}</div></div>`;
      const k = katman(ops.amac === 'eylem' ? 'Eylem ekle' : 'Bu tuş ne yapsın?', ic, { kapat: ops.kapat });
      k.querySelector('#dkxAra').oninput = e => { k.querySelector('#dkxKut').innerHTML = kutuphaneHtml(ops.amac, e.target.value); };
      k.addEventListener('click', e => {
        const og = e.target.closest('[data-oge]'); if (og) {
          if (ops.amac === 'eylem') { katmanKapat(); taslak.tus.eylemler.push(ogeEylem(og.dataset.oge)); otoAd(); acikDuzenleyici(); degisti(); return; }
          const t = ogeTus(og.dataset.oge), P = sayfaAl();
          // ayar gerektirmeyenler hemen kaydedilir; seçim isteyenler düzenleyicide açılır
          if (!eksikVar(t)) { kaydet({ islem: 'tus', sayfa: P.id, yer: ops.yer, tus: t }); katmanKapat(); tost('Tuş eklendi'); titre(15); return; }
          taslak = { sayfa: P.id, yer: ops.yer, yeni: true, tus: t, otoAd: !t.ad }; katmanKapat(); acikDuzenleyici();
          return;
        }
        if (e.target.closest('[data-uyg-ekle]')) uygAc(ops.amac === 'eylem' ? 'eylem' : 'yuva', ops.yer);
      });
    }

    // ---------- tuş düzenleyici ----------
    function duzenle(yer) {
      const P = sayfaAl(), t = P.tuslar[yer];
      if (!t) return secici({ amac: 'tus', yer });
      taslak = { sayfa: P.id, yer, yeni: false, tus: JSON.parse(JSON.stringify(t)), otoAd: false };
      acikDuzenleyici();
    }
    function acikDuzenleyici() {
      if (MASA) { secili = taslak.yer; ciz(); return; }
      katman(taslak.yeni ? 'Yeni tuş' : 'Tuşu düzenle', `<div class="dkx-duz" id="dkxDuz"></div>`, { kaydet: 'Kaydet', onKaydet: taslakKaydet, kapat: () => { taslak = null; } });
      duzCiz();
    }
    function eksikVar(t) {
      return t.eylemler.find(x => (x.tur === 'sahne' && !x.sahne) || (x.tur === 'kaynak' && (!x.sahne || !x.kaynak)) || (x.tur === 'sustur' && !x.ad) || (['ses', 'uygulama', 'sayfa'].includes(x.tur) && !x.id) || (x.tur === 'oyun' && !x.oyun) || (x.tur === 'aksiyon' && (!x.oyun || !x.aksiyon)) || (x.tur === 'yaz' && !String(x.metin || '').trim()));
    }
    function taslakKaydet() {
      const t = taslak.tus;
      if (!t.gosterge && !t.eylemler.length) return tost('En az bir eylem ekle', { hata: true });
      kaydet({ islem: 'tus', sayfa: taslak.sayfa, yer: taslak.yer, tus: t });
      taslak = null; katmanKapat(); titre(15);
    }
    // bilgisayarda değişiklik anında kaydedilir
    let kayitBekle = null;
    function degisti() { onizle(); if (!MASA || !taslak) return; clearTimeout(kayitBekle); const T = taslak; kayitBekle = setTimeout(() => { if (!T.tus.gosterge && !T.tus.eylemler.length) return; kaydet({ islem: 'tus', sayfa: T.sayfa, yer: T.yer, tus: T.tus }); }, 350); }
    function otoAd() {
      const t = taslak.tus; if (!taslak.otoAd || t.gosterge) return;
      const e = t.eylemler[0]; if (!e) return;
      const ad = e.tur === 'sahne' ? e.sahne : e.tur === 'sustur' ? e.ad : e.tur === 'kaynak' ? e.kaynak : e.tur === 'ses' ? ((D().sesler || []).find(x => x.id === e.id) || {}).ad
        : e.tur === 'uygulama' ? (uyg(e.id) || {}).ad : e.tur === 'oyun' ? ((D().oyunlar || []).find(x => x.id === e.oyun) || {}).ad : e.tur === 'ekran' ? (EKRAN[e.id] || [])[0]
        : e.tur === 'aksiyon' ? ((((D().oyunlar || []).find(x => x.id === e.oyun) || {}).aksiyonlar || []).find(a => a.id === e.aksiyon) || {}).ad : e.tur === 'sayfa' ? ((K().sayfalar || []).find(p => p.id === e.id) || {}).ad : TUR[e.tur][0];
      if (ad) { t.ad = String(ad).slice(0, 24); const g = document.querySelector('.dkx-duz [data-t="ad"]'); if (g) g.value = t.ad; }
      if (e.tur === 'uygulama' && !t.emoji && !t.resim) t.ikon = 'uygulama';
      if (e.tur === 'ses' && !t.emoji && !t.resim) { const s = (D().sesler || []).find(x => x.id === e.id); if (s && s.ikon) t.emoji = s.ikon; }
    }
    function onizle() {
      const T = taslak; if (!T) return;
      const o2 = document.querySelector('.dkx-duz .dkx-onizle .dkk'); if (o2) { o2.className = tusSinif(T.tus, T.tus.gosterge ? {} : {}); o2.style.setProperty('--r', T.tus.renk || '#53fc18'); o2.innerHTML = tusIc(T.tus, T.tus.gosterge ? { d: '128' } : {}); }
    }
    const sec = (veri, ad, liste, secilen, bos) => `<select data-e="${veri}" aria-label="${esc(ad)}">${bos ? `<option value="">${esc(bos)}</option>` : ''}${liste.map(([v, a]) => `<option value="${esc(v)}" ${String(v) === String(secilen ?? '') ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>`;
    function eylemForm(e, i) {
      const d = D(), O = d.obs || {}, sahneler = (O.sahneler || []).map(a => [a, a]);
      const m = MODLU.includes(e.tur) ? sec(`mod:${i}`, 'Ne yapsın', Object.entries(MOD), e.mod || 'degistir') : '';
      const obsYok = '<div class="uyari">OBS bağlı değil. Bağlanınca seçebilirsin.</div>';
      switch (e.tur) {
        case 'sahne': return O.bagli ? sec(`sahne:${i}`, 'Sahne', sahneler, e.sahne, 'Sahne seç') : obsYok;
        case 'kaynak': {
          if (!O.bagli) return obsYok;
          if (e.sahne && !kaynakOn[e.sahne]) gonder({ t: 'deckKaynaklar', sahne: e.sahne });
          const kl = (kaynakOn[e.sahne] || []).map(a => [a, a]); if (e.kaynak && !kl.some(x => x[0] === e.kaynak)) kl.push([e.kaynak, e.kaynak]);
          return `<div class="iki">${sec(`sahne:${i}`, 'Sahne', sahneler, e.sahne, 'Sahne seç')}${sec(`kaynak:${i}`, 'Kaynak', kl, e.kaynak, e.sahne ? 'Kaynak seç' : 'Önce sahne')}</div>${m}`;
        }
        case 'sustur': { const l = (O.ses || []).map(x => [x.ad, x.ad]); if (e.ad && !l.some(x => x[0] === e.ad)) l.push([e.ad, e.ad]); return O.bagli ? sec(`ad:${i}`, 'Ses kaynağı', l, e.ad, 'Ses kaynağı seç') + m : obsYok; }
        case 'ses': return (d.sesler || []).length ? sec(`id:${i}`, 'Ses', d.sesler.map(x => [x.id, `${x.ikon || ''} ${x.ad}`.trim()]), e.id, 'Ses seç') : '<div class="uyari">Ses panosunda ses yok.</div>';
        case 'oyun': return sec(`oyun:${i}`, 'Oyun', (d.oyunlar || []).map(x => [x.id, x.ad]), e.oyun, 'Oyun ya da widget seç') + m;
        case 'aksiyon': { const oy = (d.oyunlar || []).filter(x => x.aksiyonlar.length), x = oy.find(z => z.id === e.oyun); return `<div class="iki">${sec(`oyun:${i}`, 'Oyun', oy.map(z => [z.id, z.ad]), e.oyun, 'Oyun seç')}${sec(`aksiyon:${i}`, 'Düğme', x ? x.aksiyonlar.map(a => [a.id, a.ad]) : [], e.aksiyon, x ? 'Düğme seç' : 'Önce oyun')}</div>`; }
        case 'ekran': return sec(`id:${i}`, 'Ekran', Object.entries(EKRAN).map(([k2, v]) => [k2, v[0]]), e.id || 'ara');
        case 'yaz': return `<input data-e="metin:${i}" maxlength="500" placeholder="Mesaj ya da /komut" value="${esc(e.metin || '')}" autocomplete="off">`;
        case 'bekle': return `<input data-e="sn:${i}" type="number" min="0.1" max="30" step="0.1" inputmode="decimal" value="${esc(e.sn || 1)}" aria-label="Saniye">`;
        case 'uygulama': { const l = (d.uygulamalar || []).map(u => [u.id, u.var ? u.ad : `${u.ad} (bu bilgisayarda yok)`]); return (l.length ? sec(`id:${i}`, 'Uygulama', l, e.id, 'Uygulama seç') : '') + (MASA ? `<button type="button" class="dkx-dugme" data-uyg-ekle="${i}">${ik('plus', 15)}Uygulama ekle</button>` : l.length ? '' : '<div class="uyari">Uygulamaları bilgisayardaki Chatpark\'ta Deck sayfasından ekle.</div>'); }
        case 'sayfa': return sec(`id:${i}`, 'Sayfa', (K().sayfalar || []).map(p => [p.id, p.ad]), e.id, 'Sayfa seç');
        case 'baskin': case 'kayit': return m;
      }
      return '';
    }
    let gorTab = 'simge';
    function duzHtml() {
      const T = taslak, t = T.tus;
      if (!gorTab || (gorTab === 'uygulama' && !t.eylemler.some(x => x.tur === 'uygulama'))) gorTab = 'simge';
      if (t.resim) gorTab = gorTab === 'simge' && !t.emoji ? 'gorsel' : gorTab;
      const onIzleme = `<div class="${tusSinif(t, {})}" style="--r:${esc(t.renk || '#53fc18')};--k:84px">${tusIc(t, t.gosterge ? { d: '128' } : {})}</div>`;
      const eylemler = t.gosterge
        ? `<div class="dkx-bolum"><h4>Ne göstersin</h4>${sec('gosterge', 'Gösterge', Object.entries(GOSTERGE).map(([k2, v]) => [k2, v[0]]), t.gosterge)}<div class="dkx-ipucu" style="text-align:left;padding:0">Canlı bilgiyi gösterir, basınca bir şey yapmaz.</div></div>`
        : `<div class="dkx-bolum"><h4>Basınca sırayla</h4>${t.eylemler.map((e, i) => `<div class="dkx-eylem" data-i="${i}"><div class="dkx-eylem-bas">${t.eylemler.length > 1 ? `<button type="button" class="dkx-tut" aria-label="Sürükleyerek sırala">${ik('grip-vertical', 16)}</button>` : ''}<span class="ei">${ik(TUR[e.tur][1], 15)}</span><span>${esc(TUR[e.tur][0])}</span><button type="button" data-ey-sil="${i}" aria-label="Kaldır">${ik('x', 16)}</button></div>${eylemForm(e, i)}</div>`).join('')}
           ${t.eylemler.length < 12 ? `<button type="button" class="dkx-eylem-ekle" data-dz="eylemEkle">${ik('plus', 16)}Eylem ekle</button>` : ''}</div>`;
      const uygVar = t.eylemler.some(x => x.tur === 'uygulama'), ui = uygIkon(t);
      const sekme = [['simge', 'Simge', 'shapes'], ...(uygVar ? [['uygulama', 'Uygulama', 'app-window']] : []), ['emoji', 'Emoji', 'smile'], ['gorsel', 'Görsel', 'image']];
      let gorIc = '';
      if (gorTab === 'simge') gorIc = `<div class="dkx-simgeler">${SIMGELER.map(a => `<button type="button" data-simge="${a}" class="${!t.emoji && !t.resim && t.ikon === a ? 'secili' : ''}" aria-label="${a}">${ik(a, 20)}</button>`).join('')}</div>`;
      if (gorTab === 'uygulama') gorIc = `<div class="dkx-resim">${ui ? `<img src="${esc(ui)}" alt="">` : ik('app-window', 28)}<button type="button" class="dkx-dugme${t.ikon === 'uygulama' && !t.emoji && !t.resim ? ' ana' : ''}" data-simge="uygulama">Uygulamanın simgesini kullan</button></div>`;
      if (gorTab === 'emoji') gorIc = `<input data-t="emoji" maxlength="8" placeholder="Bir emoji yaz ya da yapıştır" value="${esc(t.emoji)}"><div class="dkx-simgeler">${['🎮', '🎤', '🔇', '🎵', '🔊', '📢', '💬', '⭐', '🔥', '💎', '🎁', '🏆', '⚔️', '🎯', '☕', '🍕', '😂', '😎', '👋', '❤️', '✅', '⛔', '⏸️', '▶️', '📸', '🎬', '🌙', '⚡'].map(x => `<button type="button" data-emoji="${x}" class="${t.emoji === x ? 'secili' : ''}" style="font-size:20px">${x}</button>`).join('')}</div>`;
      if (gorTab === 'gorsel') gorIc = `<div class="dkx-resim">${t.resim ? `<img src="${esc(t.resim)}" alt="">` : ''}<button type="button" class="dkx-dugme" data-resim="yukle">${ik('upload', 16)}${t.resim ? 'Görseli değiştir' : 'Görsel yükle'}</button>${t.resim ? `<button type="button" class="dkx-dugme" data-resim="kaldir">${ik('x', 15)}Kaldır</button>` : ''}</div>${t.resim ? `<label class="dkx-satir"><span>Görsel tüm tuşu kaplasın</span><span class="dkx-anahtar"><input type="checkbox" data-t="tamResim" ${t.tamResim ? 'checked' : ''}><span></span></span></label>` : ''}`;
      const renkVar = RENKLER.includes(t.renk);
      return `<div class="dkx-onizle">${onIzleme}<label>Tuşun adı<input data-t="ad" maxlength="24" value="${esc(t.ad)}" placeholder="Ad yaz ya da boş bırak"></label></div>
        ${eylemler}
        <div class="dkx-bolum"><h4>Görünüm</h4>
          ${t.gosterge ? '' : `<div class="dkx-sekmeler" role="tablist">${sekme.map(([k2, a, i2]) => `<button type="button" data-gor="${k2}" class="${gorTab === k2 ? 'secili' : ''}">${ik(i2, 14)}${a}</button>`).join('')}</div>${gorIc}`}
          <div class="dkx-renkler">${RENKLER.map(r => `<button type="button" data-renk="${r}" class="${t.renk === r ? 'secili' : ''}" style="background:${r}" aria-label="${r}"></button>`).join('')}<label class="ozel${!renkVar ? ' secili' : ''}" title="Özel renk" style="${!renkVar ? 'box-shadow:0 0 0 2px #12151c,0 0 0 4px #eef1f7' : ''}"><input type="color" data-t="renk" value="${esc(t.renk || '#53fc18')}" aria-label="Özel renk"></label></div>
          <div class="dkx-sekmeler"><button type="button" data-stil="sade" class="${t.stil !== 'dolu' ? 'secili' : ''}">Sade</button><button type="button" data-stil="dolu" class="${t.stil === 'dolu' ? 'secili' : ''}">Renkli</button></div>
          <label class="dkx-satir"><span>Adı tuşta göster</span><span class="dkx-anahtar"><input type="checkbox" data-t="etiket" ${t.etiket !== false ? 'checked' : ''}><span></span></span></label>
        </div>
        ${t.gosterge ? '' : `<div class="dkx-bolum"><h4>Güvenlik</h4><label class="dkx-satir"><span>Basınca önce sor<small>Yanlışlıkla basılmasın (ör. kayıt, baskın koruması)</small></span><span class="dkx-anahtar"><input type="checkbox" data-t="onay" ${t.onay ? 'checked' : ''}><span></span></span></label></div>`}
        ${T.yeni && !MASA ? '' : `<div class="dkx-alt-dugmeler">${MASA ? `<button type="button" class="dkx-dugme" data-dz="calistir">${ik('play', 15)}Çalıştır</button>` : ''}<button type="button" class="dkx-dugme" data-dz="cogalt">${ik('copy', 15)}Çoğalt</button><button type="button" class="dkx-dugme tehlike" data-dz="sil">${ik('trash-2', 15)}Sil</button></div>`}`;
    }
    function duzCiz() {
      const el = MASA ? yan.querySelector('.dkx-duz') : document.getElementById('dkxDuz'); if (!el || !taslak) return;
      const kap = MASA ? yan : el.closest('.dkx-yaprak-ic'), y = kap ? kap.scrollTop : 0;
      el.innerHTML = duzHtml(); if (kap) kap.scrollTop = y;
    }
    // düzenleyici olayları (telefonda katmanda, bilgisayarda yan panelde)
    const duzKok = () => MASA ? yan : document;
    document.addEventListener('input', e => {
      if (!taslak || !e.target.closest('.dkx-duz')) return;
      const g = e.target, t = taslak.tus;
      if (g.dataset.t === 'ad') { t.ad = g.value; taslak.otoAd = !g.value.trim(); degisti(); }
      if (g.dataset.t === 'emoji') { t.emoji = g.value.trim(); if (t.emoji) t.resim = ''; degisti(); }
      if (g.dataset.t === 'renk') { t.renk = g.value; degisti(); }
      if (g.dataset.e && /^(metin|sn):/.test(g.dataset.e)) { const [a, i] = g.dataset.e.split(':'); t.eylemler[i][a] = a === 'sn' ? Number(g.value) || 1 : g.value; degisti(); }
    });
    document.addEventListener('change', e => {
      if (!taslak || !e.target.closest('.dkx-duz')) return;
      const g = e.target, t = taslak.tus;
      if (g.dataset.t === 'renk') { t.renk = g.value; duzCiz(); degisti(); return; }
      if (['onay', 'etiket', 'tamResim'].includes(g.dataset.t)) { t[g.dataset.t] = g.checked; degisti(); return; }
      if (g.dataset.e === 'gosterge') { const eski = GOSTERGE[t.gosterge][0]; t.gosterge = g.value; if (!t.ad || t.ad === eski) t.ad = GOSTERGE[g.value][0]; duzCiz(); degisti(); return; }
      if (g.dataset.e && /^\w+:\d+$/.test(g.dataset.e) && !/^(metin|sn):/.test(g.dataset.e)) {
        const [a, i] = g.dataset.e.split(':'), ey = t.eylemler[i]; ey[a] = g.value;
        if (a === 'sahne' && ey.tur === 'kaynak') { ey.kaynak = ''; if (!kaynakOn[g.value]) gonder({ t: 'deckKaynaklar', sahne: g.value }); }
        if (a === 'oyun' && ey.tur === 'aksiyon') ey.aksiyon = '';
        if (Number(i) === 0 && a !== 'mod') otoAd();
        duzCiz(); degisti();
      }
    });
    document.addEventListener('click', async e => {
      if (!taslak || !e.target.closest('.dkx-duz')) return;
      const t = taslak.tus;
      const gt = e.target.closest('[data-gor]'); if (gt) { gorTab = gt.dataset.gor; duzCiz(); return; }
      const sm = e.target.closest('[data-simge]'); if (sm) { t.ikon = sm.dataset.simge; t.emoji = ''; t.resim = ''; duzCiz(); degisti(); return; }
      const em = e.target.closest('[data-emoji]'); if (em) { t.emoji = em.dataset.emoji; t.resim = ''; duzCiz(); degisti(); return; }
      const rn = e.target.closest('[data-renk]'); if (rn) { t.renk = rn.dataset.renk; duzCiz(); degisti(); return; }
      const st = e.target.closest('[data-stil]'); if (st) { t.stil = st.dataset.stil; duzCiz(); degisti(); return; }
      const rs = e.target.closest('[data-resim]'); if (rs) { if (rs.dataset.resim === 'kaldir') { t.resim = ''; t.tamResim = false; } else { const d = await resimSec(); if (!d || !taslak) return; taslak.tus.resim = d; taslak.tus.emoji = ''; } duzCiz(); degisti(); return; }
      const es = e.target.closest('[data-ey-sil]'); if (es) { t.eylemler.splice(Number(es.dataset.eySil), 1); duzCiz(); degisti(); return; }
      const ue = e.target.closest('[data-uyg-ekle]'); if (ue) { uygAc('eylem', Number(ue.dataset.uygEkle)); return; }
      const dz = e.target.closest('[data-dz]'); if (!dz) return;
      const k2 = dz.dataset.dz;
      if (k2 === 'eylemEkle') { if (MASA) { yanKutuphane = 'eylem'; yanCiz(); } else secici({ amac: 'eylem', kapat: () => acikDuzenleyici() }); return; }
      if (k2 === 'calistir') { const g = tusBul(t.id); if (g) bas(g, taslak.yer); return; }
      if (k2 === 'cogalt') { kaydet({ islem: 'cogalt', sayfa: taslak.sayfa, yer: taslak.yer }); tost('Tuş çoğaltıldı'); if (!MASA) { taslak = null; katmanKapat(); } return; }
      if (k2 === 'sil') { tusSil(taslak.yer); taslak = null; katmanKapat(); if (MASA) { secili = null; ciz(); } return; }
    });

    // ---------- bilgisayar: sağ panel ----------
    let yanKutuphane = null, yanAra = '';
    function yanCiz() {
      if (!MASA || !yan) return;
      const P = sayfaAl(), t = secili != null ? P.tuslar[secili] : null;
      if (t && yanKutuphane !== 'eylem') {
        if (!taslak || taslak.yer !== secili || taslak.sayfa !== P.id || taslak.tus.id !== t.id) taslak = { sayfa: P.id, yer: secili, yeni: false, tus: JSON.parse(JSON.stringify(t)), otoAd: false };
        if (!yan.querySelector('.dkx-duz') || yan.dataset.tus !== t.id) { yan.dataset.tus = t.id; yan.innerHTML = `<div class="dkm-bas"><h2>Tuş</h2><button type="button" class="dkx-arac" data-yan="kapat" aria-label="Kapat">${ik('x', 17)}</button></div><div class="dkx-duz"></div>`; duzCiz(); }
        return;
      }
      if (yanKutuphane === 'eylem' && !taslak) yanKutuphane = null;
      yan.dataset.tus = '';
      const baslik = yanKutuphane === 'eylem' ? 'Eylem ekle' : secili != null ? 'Bu yere ne gelsin?' : 'Eylemler';
      const alt = yanKutuphane === 'eylem' ? 'Seçtiğin eylem tuşun sonuna eklenir.' : secili != null ? 'Tıkla ya da tuş yerine sürükle.' : 'Bir öğeyi tuş yerine sürükle ya da boş bir yere tıklayıp seç.';
      if (!yan.querySelector('#dkxYanKut') || yan.dataset.mod !== String(yanKutuphane) + secili) {
        yan.dataset.mod = String(yanKutuphane) + secili;
        yan.innerHTML = `<div class="dkm-bas"><div><h2>${esc(baslik)}</h2><p>${esc(alt)}</p></div>${yanKutuphane === 'eylem' ? `<button type="button" class="dkx-arac" data-yan="geri" aria-label="Geri">${ik('arrow-left', 17)}</button>` : ''}</div>
          <div class="dkx-secici"><label class="ara">${ik('search', 16)}<input id="dkxYanAra" placeholder="Ara: sahne, mikrofon, Valorant…" autocomplete="off" value="${esc(yanAra)}"></label><div id="dkxYanKut">${kutuphaneHtml(yanKutuphane === 'eylem' ? 'eylem' : 'tus', yanAra)}</div></div>`;
      } else yan.querySelector('#dkxYanKut').innerHTML = kutuphaneHtml(yanKutuphane === 'eylem' ? 'eylem' : 'tus', yanAra);
    }
    if (MASA) {
      yan.addEventListener('input', e => { if (e.target.id === 'dkxYanAra') { yanAra = e.target.value; yan.querySelector('#dkxYanKut').innerHTML = kutuphaneHtml(yanKutuphane === 'eylem' ? 'eylem' : 'tus', yanAra); } });
      yan.addEventListener('click', e => {
        const y = e.target.closest('[data-yan]'); if (y) { if (y.dataset.yan === 'kapat') { secili = null; taslak = null; ciz(); } else { yanKutuphane = null; yan.dataset.tus = ''; yanCiz(); } return; }
        if (e.target.closest('.dkx-duz')) return;
        const og = e.target.closest('[data-oge]');
        if (og) {
          if (yanKutuphane === 'eylem' && taslak) { taslak.tus.eylemler.push(ogeEylem(og.dataset.oge)); otoAd(); yanKutuphane = null; yan.dataset.tus = ''; yanCiz(); degisti(); return; }
          const P = sayfaAl(); let yer = secili != null && !P.tuslar[secili] ? secili : null;
          if (yer == null) { const n = K().sutun * K().satir; for (let i = 0; i < n; i++) if (!P.tuslar[i]) { yer = i; break; } }
          if (yer == null) return tost('Bu sayfada boş yer yok', { hata: true });
          const t = ogeTus(og.dataset.oge); kaydet({ islem: 'tus', sayfa: P.id, yer, tus: t }); secili = yer; taslak = null; setTimeout(ciz, 300); return;
        }
        if (e.target.closest('[data-uyg-ekle]')) uygAc('yuva', secili);
      });
    }

    // ---------- kendi görseli ----------
    function resimSec() {
      return new Promise(coz => {
        const g = document.createElement('input'); g.type = 'file'; g.accept = 'image/*';
        g.onchange = () => { const f = g.files[0]; if (!f) return coz(null); const im = new Image(), u = URL.createObjectURL(f);
          im.onload = () => { const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), k = Math.max(n / im.width, n / im.height), w = im.width * k, h = im.height * k;
            x.imageSmoothingQuality = 'high'; x.drawImage(im, (n - w) / 2, (n - h) / 2, w, h); URL.revokeObjectURL(u);
            let d = c.toDataURL('image/webp', 0.86); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/png');
            if (d.length > 60000) d = c.toDataURL('image/jpeg', 0.8);
            coz(d); };
          im.onerror = () => { URL.revokeObjectURL(u); tost('Bu görsel açılamadı', { hata: true }); coz(null); }; im.src = u; };
        g.click();
      });
    }

    // ---------- uygulama ekleme (yalnız bilgisayarda) ----------
    let uygAra = '';
    function uygAc(amac, i) {
      if (!MASA) return tost('Uygulamaları bilgisayardaki Chatpark\'ta Deck sayfasından ekle', { hata: true });
      uygHedef = { amac, i }; uygListe = null; uygAra = ''; uygCiz(); gonder({ t: 'uygulamaTara' });
    }
    function uygListeHtml() {
      const q = uygAra.toLocaleLowerCase('tr'), l = (uygListe || []).filter(u => !q || u.ad.toLocaleLowerCase('tr').includes(q)).slice(0, 150);
      return uygListe == null ? '<div class="dkx-ipucu">Bilgisayardaki uygulamalar aranıyor…</div>' : l.length ? `<div class="dkx-kat-l">${l.map(u => `<button type="button" class="dkx-oge" data-uyg-yol="${esc(u.yol)}" data-uyg-ad="${esc(u.ad)}" style="--r:#3ea6ff"><span class="oi">${ik('app-window', 17)}</span><span data-cevirme>${esc(u.ad)}</span></button>`).join('')}</div>` : '<div class="dkx-ipucu">Uygulama bulunamadı. Aşağıdan dosyasını seçebilirsin.</div>';
    }
    function ekliHtml() {
      const l = D().uygulamalar || []; if (!l.length) return '';
      return `<div class="dkx-bolum"><h4>Ekli uygulamalar</h4>${l.map(u => `<div class="dkx-satir"><span style="display:flex;align-items:center;gap:10px;min-width:0">${u.ikon ? `<img src="${esc(u.ikon)}" alt="" style="width:26px;height:26px;border-radius:6px;object-fit:contain">` : ik('app-window', 22)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" data-cevirme>${esc(u.ad)}</span>${u.var ? '' : '<small style="color:#ff9aa5">bu bilgisayarda yok</small>'}</span><span style="display:flex;gap:4px;flex-shrink:0"><button type="button" class="dkx-dugme" data-uyg-ikon="${esc(u.id)}" title="Simgeyi değiştir">${ik('image', 14)}Simge</button>${u.ozel ? `<button type="button" class="dkx-dugme" data-uyg-ikon-sifirla="${esc(u.id)}" title="Uygulamanın kendi simgesine dön" aria-label="Uygulamanın kendi simgesine dön">${ik('rotate-ccw', 14)}</button>` : ''}<button type="button" class="dkx-dugme" data-uyg-ad="${esc(u.id)}" aria-label="Adını değiştir">${ik('pencil-line', 14)}</button><button type="button" class="dkx-dugme tehlike" data-uyg-sil="${esc(u.id)}" aria-label="Kaldır">${ik('x', 14)}</button></span></div>`).join('')}</div>`;
    }
    function uygCiz() {
      if (!uygHedef) return;
      let k = document.getElementById('dkxKatman');
      if (!k || !k.querySelector('#dkxUygAra')) {
        k = katman('Uygulama ekle', `<div class="dkx-secici"><label class="ara">${ik('search', 16)}<input id="dkxUygAra" placeholder="Ara: Valorant, Discord, Spotify…" autocomplete="off"></label><div id="dkxUygL"></div><button type="button" class="dkx-dugme tam" data-uyg-dosya>${ik('folder', 16)}Listede yok mu? Dosyasını seç…</button><div id="dkxUygEkli"></div></div>`, { kapat: () => { uygHedef = null; } });
        k.querySelector('#dkxUygAra').oninput = e => { uygAra = e.target.value; k.querySelector('#dkxUygL').innerHTML = uygListeHtml(); };
        k.addEventListener('click', async e => {
          const y = e.target.closest('[data-uyg-yol]'); if (y) return gonder({ t: 'uygulamaEkle', yol: y.dataset.uygYol, ad: y.dataset.uygAd });
          if (e.target.closest('[data-uyg-dosya]')) return gonder({ t: 'uygulamaSec' });
          const ui2 = e.target.closest('[data-uyg-ikon]'); if (ui2) { const d = await resimSec(); if (d) gonder({ t: 'uygulamaIkon', id: ui2.dataset.uygIkon, resim: d }); return; }
          const us = e.target.closest('[data-uyg-ikon-sifirla]'); if (us) return gonder({ t: 'uygulamaIkon', id: us.dataset.uygIkonSifirla, resim: null });
          const ua = e.target.closest('[data-uyg-ad]'); if (ua) { const u = uyg(ua.dataset.uygAd), h = uygHedef; const ad = await metinSor('Uygulamanın adı', u ? u.ad : ''); uygHedef = h; if (ad) gonder({ t: 'uygulamaAd', id: ua.dataset.uygAd, ad }); uygCiz(); return; }
          const sl = e.target.closest('[data-uyg-sil]'); if (sl) { const h = uygHedef; if (await o.onay('Bu uygulama listeden kaldırılsın mı? Onu açan tuşlar çalışmaz.')) gonder({ t: 'uygulamaSil', id: sl.dataset.uygSil }); uygHedef = h; }
        });
        setTimeout(() => { const g = document.getElementById('dkxUygAra'); if (g) g.focus(); }, 40);
      }
      k.querySelector('#dkxUygL').innerHTML = uygListeHtml();
      k.querySelector('#dkxUygEkli').innerHTML = ekliHtml();
    }
    function uygEklendi(id) {
      const h = uygHedef; uygHedef = null; katmanKapat();
      if (h && h.amac === 'eylem' && taslak) {
        const ey = taslak.tus.eylemler[h.i];
        if (ey && ey.tur === 'uygulama') ey.id = id; else taslak.tus.eylemler.push({ tur: 'uygulama', id });
        setTimeout(() => { otoAd(); if (MASA) { yanKutuphane = null; yan.dataset.tus = ''; yanCiz(); duzCiz(); degisti(); } else acikDuzenleyici(); }, 400);
        return;
      }
      tost('Uygulama kısayolları sayfasına eklendi');
      setTimeout(() => { const p = (K().sayfalar || []).find(x => x.tur === 'uygulama'); if (p) { sayfaId = p.id; secili = null; ciz(); } }, 450);
    }

    // ---------- sunucudan gelen ----------
    function mesaj(m) {
      if (m.t === 'deckTamam') flasId(m.id, 'ok');
      if (m.t === 'hata' && m.id) flasId(m.id, 'hata');
      if (m.t === 'deckKaynaklar') { kaynakOn[m.sahne] = m.l; if (taslak) duzCiz(); }
      if (m.t === 'uygulamaListe') { uygListe = m.l; uygCiz(); }
      if (m.t === 'uygulamaEklendi') uygEklendi(m.id);
      if (m.t === 'durum') { if (uygHedef) uygCiz(); if (taslak && !MASA && document.getElementById('dkxDuz') && !document.activeElement.closest('.dkx-duz')) onizle(); }
    }
    return { ciz, mesaj, boyutla, tost, duzenMi: () => duzen };
  };
})();
