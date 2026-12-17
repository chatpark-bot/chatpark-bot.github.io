// Chatpark Deck arayüzü: telefondaki kumandada ve bilgisayardaki panelde aynı kod.
// Telefon: tuşlar ekrana sığar, sayfalar kaydırılarak değişir, basılı tutunca düzenlenir, odak modunda tam ekran.
// Bilgisayar: solda tuşlar, sağda seçili tuşun ayarları ya da sürüklenip bırakılabilen eylem kütüphanesi.
(function () {
  const SIMGELER = ['clapperboard', 'monitor-play', 'tv', 'camera', 'video', 'mic', 'mic-off', 'mic-vocal', 'volume-2', 'volume-x', 'headphones', 'music', 'music-2', 'audio-lines', 'radio', 'circle-dot', 'square', 'history', 'map-pin', 'flag', 'coffee', 'message-square', 'message-square-text', 'send', 'megaphone', 'bell', 'shield-check', 'shield', 'ban', 'gavel', 'gamepad-2', 'swords', 'trophy', 'crown', 'target', 'crosshair', 'gift', 'coins', 'gem', 'heart', 'star', 'zap', 'flame', 'sparkles', 'party-popper', 'rocket', 'ghost', 'eye', 'eye-off', 'layers', 'folder', 'image', 'frame', 'monitor', 'app-window', 'globe', 'link', 'keyboard', 'timer', 'clock', 'hourglass', 'users', 'user-plus', 'smile', 'hand', 'wind', 'moon', 'sun', 'power', 'play', 'pause', 'skip-forward', 'refresh-cw', 'lock', 'lock-open', 'wifi', 'cpu', 'activity', 'hash', 'car', 'fish', 'leaf', 'flower-2'];
  const RENKLER = ['#53fc18', '#2dd4bf', '#3ea6ff', '#6d7cff', '#a78bfa', '#ff5ca8', '#ff4d5e', '#ff9f43', '#ffd23f', '#e8ecf4', '#8b93a7'];
  const GOSTERGE = { izleyici: ['İzleyici', 'users'], sure: ['Yayın süresi', 'timer'], takipci: ['Takipçi', 'heart'], sohbet: ['Mesaj / dk', 'message-square'], saat: ['Saat', 'clock'], sonTakip: ['Son takipçi', 'user-plus'], sonAbone: ['Son abone', 'star'], sonKicks: ['Son KICKs', 'gem'], cpu: ['CPU', 'cpu'], fps: ['FPS', 'activity'], kayip: ['Kare kaybı', 'triangle-alert'] };
  const EKRAN = { basliyor: ['Başlıyor', 'play'], ara: ['Kısa bir ara', 'coffee'], bitti: ['Yayın bitti', 'flag'], sohbet: ['Sadece sohbet', 'message-square-text'], teknik: ['Teknik sorun', 'wrench'], kapat: ['Yayına dön', 'radio'] };
  const MOD = { degistir: 'Aç/kapat', ac: 'Aç', kapat: 'Kapat' };
  // eylem türleri: ad, simge, kategori, varsayılan renk
  const TUR = {
    sahne: ['Sahneye geç', 'clapperboard', 'OBS', '#3ea6ff'], kaynak: ['Kaynağı göster/gizle', 'eye', 'OBS', '#2dd4bf'], sustur: ['Sesi aç/kapat', 'mic', 'OBS', '#53fc18'],
    kayit: ['Kayıt', 'circle-dot', 'OBS', '#ff4d5e'], replay: ['Klibi kaydet', 'history', 'OBS', '#a78bfa'],
    ekran: ['Yayın ekranı', 'monitor-play', 'Yayın', '#ff9f43'], an: ['Anı işaretle', 'map-pin', 'Yayın', '#ffd23f'], baskin: ['Baskın koruması', 'shield-check', 'Yayın', '#ff9f43'],
    yaz: ['Sohbete yaz', 'send', 'Sohbet', '#3ea6ff'],
    ses: ['Ses efekti çal', 'volume-2', 'Ses ve oyunlar', '#a78bfa'], oyun: ['Oyun/widget aç/kapat', 'gamepad-2', 'Ses ve oyunlar', '#ff9f43'], aksiyon: ['Oyun düğmesi', 'zap', 'Ses ve oyunlar', '#ff5ca8'],
    uygulama: ['Uygulama aç', 'app-window', 'Bilgisayar', '#3ea6ff'], link: ['Web sitesi aç', 'globe', 'Bilgisayar', '#2dd4bf'], kisayol: ['Kısayol tuşu', 'keyboard', 'Bilgisayar', '#6d7cff'],
    sayfa: ['Sayfaya git', 'layers', 'Akış', '#8b93a7'], bekle: ['Bekle', 'hourglass', 'Akış', '#8b93a7']
  };
  const TIP = { tut: ['Bas-konuş', 'mic-vocal', 'Basılı tuttukça açık, bırakınca kapalı', '#53fc18'], kaydirici: ['Ses kaydırıcısı', 'sliders-horizontal', 'Kaydırarak sesi aç/kıs', '#2dd4bf'], zamanlayici: ['Zamanlayıcı', 'timer', 'Geri sayar, bitince eylem çalışır', '#ff9f43'], sayac: ['Sayaç', 'hash', 'Her basışta bir artar', '#ff5ca8'], klasor: ['Klasör', 'folder', 'İçinde başka tuşlar', '#ffd23f'] };
  const KATLAR = [['Sık', 'star'], ['OBS', 'clapperboard'], ['Yayın', 'radio'], ['Ses', 'volume-2'], ['Bilgisayar', 'monitor'], ['Gösterge', 'gauge'], ['Özel', 'sparkles']];
  const KAPALI_SIMGE = { mic: 'mic-off', 'mic-vocal': 'mic-off', 'volume-2': 'volume-x', 'volume-1': 'volume-x', headphones: 'volume-x', eye: 'eye-off' };
  const MODLU = ['kaynak', 'sustur', 'oyun', 'baskin', 'kayit'];
  const TEMA = { koyu: 'Koyu', cam: 'Cam', neon: 'Neon', mat: 'Mat', minimal: 'Sade', kick: 'Kick' };
  const KOSE = { yuvarlak: 'Yuvarlak', kare: 'Köşeli', daire: 'Daire' };
  const GECIS = { gece: 'linear-gradient(160deg,#0f1530,#090b12 60%)', mor: 'linear-gradient(160deg,#2a1240,#0b0912 65%)', orman: 'linear-gradient(160deg,#0e2a1a,#080d0a 65%)', gunes: 'linear-gradient(160deg,#3a1a10,#0d0908 65%)', okyanus: 'linear-gradient(160deg,#08283a,#070b10 65%)', kick: 'radial-gradient(120% 80% at 50% 0%,#173d0d,#070907 60%)' };
  const PAKET = { oyun: ['Oyun yayını', 'gamepad-2', 'Sahne, bas-konuş, oyun sesi, klip, ölüm sayacı, mola, FPS'], sohbet: ['Sohbet yayını', 'message-square-text', 'Mikrofon, seviye, son takipçi ve abone, sohbet hızı'], ekranlar: ['Yayın ekranları', 'monitor-play', 'Başlıyor, ara, teknik sorun, bitti, yayına dön'], sesler: ['Ses efektleri', 'volume-2', 'Ses panondaki bütün sesler'], oyunlar: ['Oyunlar', 'swords', 'Chatpark oyunlarını aç/kapat'] };

  window.DeckUI = function (o) {
    const MASA = o.mod === 'masaustu', kok = o.kok, yan = o.yan || null;
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const ik = (a, b) => (typeof ikon === 'function' ? ikon(a, b || 18) : '');
    const D = () => o.durum() || {};
    const K = () => D().deck;
    const gonder = m => o.gonder(m);
    // bu cihazın tercihleri (telefon ve bilgisayar ayrı)
    const cihaz = (() => { try { return Object.assign({ titresim: 'hafif', ses: false, profil: null }, JSON.parse(localStorage.getItem('dkxCihaz') || '{}')); } catch (e) { return { titresim: 'hafif', ses: false, profil: null }; } })();
    const cihazKaydet = () => { try { localStorage.setItem('dkxCihaz', JSON.stringify(cihaz)); } catch (e) { /* */ } };
    const titre = n => { if (MASA || cihaz.titresim === 'kapali' || !navigator.vibrate) return; navigator.vibrate(cihaz.titresim === 'guclu' ? (Array.isArray(n) ? n.map(x => x * 2) : n * 2.2) : n); };
    let sesBag = null;
    function tik() { if (!cihaz.ses) return; try { sesBag = sesBag || new (window.AudioContext || window.webkitAudioContext)(); const o2 = sesBag.createOscillator(), g = sesBag.createGain(); o2.type = 'triangle'; o2.frequency.value = 1500; g.gain.setValueAtTime(0.12, sesBag.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, sesBag.currentTime + 0.05); o2.connect(g).connect(sesBag.destination); o2.start(); o2.stop(sesBag.currentTime + 0.06); } catch (e) { /* */ } }
    let sayfaId = null, duzen = false, secili = null, coklu = new Set(), taslak = null, kopya = null, imza = '', kaynakOn = {}, uygListe = null, uygHedef = null;
    let yigin = [], sonObs = undefined, sonCanli = undefined;
    kok.classList.add('dkx'); if (MASA) kok.classList.add('masaustu');

    // ---------- yardımcılar ----------
    const profil = () => { const k = K(); if (!k) return null; const l = k.profiller || [{ id: 'ana' }]; return l.some(p => p.id === cihaz.profil) ? cihaz.profil : l[0].id; };
    const gorunenler = () => (K().sayfalar || []).filter(p => !p.gizli && (p.profil || 'ana') === profil());
    const sayfaAl = () => { const k = K(); if (!k) return null; const g = gorunenler(); return k.sayfalar.find(p => p.id === sayfaId && (p.gizli || g.includes(p))) || g[0] || k.sayfalar[0]; };
    const tusBul = id => { for (const p of K().sayfalar) for (const t of p.tuslar) if (t && t.id === id) return t; return null; };
    const uyg = id => (D().uygulamalar || []).find(u => u.id === id);
    const uygIkon = t => { const e = (t.eylemler || []).find(x => x.tur === 'uygulama'); const u = e && uyg(e.id); return u && u.ikon || null; };
    const bOl = t => ({ g: (t && t.boyut && t.boyut.g) || 1, y: (t && t.boyut && t.boyut.y) || 1 });
    function tost(m, ops = {}) {
      document.querySelectorAll('.dkx-tost').forEach(x => x.remove());
      const t = document.createElement('div'); t.className = 'dkx-tost' + (ops.hata ? ' hata' : ''); t.setAttribute('role', 'status');
      t.innerHTML = `<span>${esc(m)}</span>${ops.geriAl ? '<button type="button">Geri al</button>' : ''}`;
      if (ops.geriAl) t.querySelector('button').onclick = () => { gonder({ t: 'deckKaydet', islem: 'geriAl' }); t.remove(); };
      document.body.appendChild(t); setTimeout(() => t.remove(), ops.geriAl ? 6000 : 2600);
    }
    function kaydet(m, ops) { gonder({ t: 'deckKaydet', ...m }); if (ops && ops.geri) tost(ops.geri, { geriAl: true }); }

    // ---------- tuş ----------
    // çift durumlu tuş: durum değişince (ör. mikrofon kapanınca, kayıt başlayınca) ikinci görünüm
    function gorunum(t, st) {
      st = st || {};
      const ikinci = t.ikinci && (st.sessizlik ? !!st.k : !!st.a);
      if (!ikinci) return t;
      return { ...t, ad: t.ikinci.ad || t.ad, ikon: t.ikinci.ikon || t.ikon, emoji: t.ikinci.emoji || (t.ikinci.ikon ? '' : t.emoji), resim: t.ikinci.ikon || t.ikinci.emoji ? '' : t.resim, renk: t.ikinci.renk || t.renk, _ikinci: true };
    }
    function tusSinif(t, st) {
      st = st || {}; const g = gorunum(t, st);
      return 'dkk' + (t.gosterge ? ' gosterge' : '') + (t.tip && t.tip !== 'normal' ? ' tip-' + t.tip : '') + (t.stil === 'dolu' ? ' dolu' : '') + (g.resim && t.tamResim ? ' tam' : '')
        + (g._ikinci ? ' ikinci' : st.k ? ' kirmizi' : st.a ? ' aktif' : '') + (st.kayit ? ' nabiz' : '') + (t.yazi && t.yazi.konum === 'ust' ? ' yazi-ust' : '') + (t.yazi && t.yazi.boyut && t.yazi.boyut !== 'o' ? ' yazi-' + t.yazi.boyut : '')
        + (bOl(t).g > 1 || bOl(t).y > 1 ? ' buyuk' : '') + (st.uzun ? ' uzun-deger' : '');
    }
    function tusIc(t, st) {
      st = st || {};
      const g = gorunum(t, st);
      const ad = t.etiket !== false && g.ad ? `<span class="ad" data-cevirme>${esc(g.ad)}</span>` : '';
      if (t.gosterge) return `<span class="deger"${st.uzun ? ' data-cevirme' : ''}>${esc(st.d ?? '—')}</span><span class="cizgi"></span>${t.etiket !== false ? `<span class="ad" data-cevirme>${esc(t.ad || GOSTERGE[t.gosterge][0])}</span>` : ''}${st.y ? `<span class="y">${esc(st.y)}</span>` : ''}`;
      let s;
      const ui = g.ikon === 'uygulama' && !g.emoji && !g.resim ? uygIkon(t) : null;
      if (g.resim && t.tamResim) s = `<img class="tam-resim" src="${esc(g.resim)}" alt="">`;
      else if (g.resim) s = `<span class="s"><img src="${esc(g.resim)}" alt=""></span>`;
      else if (g.emoji) s = `<span class="em">${esc(g.emoji)}</span>`;
      else if (ui) s = `<span class="s"><img src="${esc(ui)}" alt=""></span>`;
      else s = `<span class="s">${ik(g.ikon === 'uygulama' ? 'app-window' : (!g._ikinci && st.k && KAPALI_SIMGE[g.ikon]) || g.ikon || (t.tip && TIP[t.tip] ? TIP[t.tip][1] : 'zap'), 40)}</span>`;
      const nokta = st.a && !st.k && !g._ikinci ? '<span class="nokta"></span>' : '';
      let ek = '';
      if (t.tip === 'kaydirici') ek = `<span class="cubuk"><i style="width:${Math.max(0, Math.min(100, st.v || 0))}%"></i></span><span class="y">${esc(st.d || '')}</span>`;
      else if (t.tip === 'zamanlayici') { const kalan = st.bitis ? Math.max(0, (st.bitis - Date.now()) / 1000) : null, yuzde = kalan != null && st.toplam ? kalan / st.toplam * 100 : 100; return `${nokta}${s.replace('class="s"', 'class="s kucuk"')}<span class="deger zaman">${esc(st.d || '')}</span>${ad}<span class="cubuk ince"><i style="width:${yuzde}%"></i></span>`; }
      else if (t.tip === 'sayac') return `${s.replace('class="s"', 'class="s kucuk"')}<span class="deger">${esc(st.d ?? '0')}</span>${ad}`;
      else if (t.tip === 'klasor') ek = '<span class="klasor-isaret"></span>';
      else if (st.adim) ek = `<span class="y">${esc(st.adim)}</span>`;
      else if (st.y && !g._ikinci) ek = `<span class="y">${esc(st.y)}</span>`;
      return nokta + s + ad + ek;
    }
    const yerStil = (i, t, k) => { const b = bOl(t); return `grid-column:${i % k.sutun + 1} / span ${b.g};grid-row:${Math.floor(i / k.sutun) + 1} / span ${b.y};--g:${b.g};--y:${b.y}`; };
    const tusHtml = (t, st, yer, k) => {
      const sec = MASA && (secili === yer || coklu.has(yer)) ? ' secili' : '';
      return t
        ? `<button type="button" class="${tusSinif(t, st)}${sec}" data-yer="${yer}" data-tus="${esc(t.id)}" style="--r:${esc(gorunum(t, st).renk || '#53fc18')};${yerStil(yer, t, k)}" aria-label="${esc(t.ad || '')}">${tusIc(t, st)}</button>`
        : `<button type="button" class="dkk bos${sec}" data-yer="${yer}" style="${yerStil(yer, null, k)}" aria-label="Boş yer: tuş ekle"><span class="s">${ik('plus', 26)}</span></button>`;
    };
    function kaplanan(P, k) {
      const l = new Set();
      P.tuslar.forEach((t, i) => { if (!t) return; const b = bOl(t); if (b.g === 1 && b.y === 1) return; const sa = Math.floor(i / k.sutun), su = i % k.sutun; for (let a = 0; a < b.y; a++) for (let c = 0; c < b.g; c++) if (a || c) l.add((sa + a) * k.sutun + su + c); });
      return l;
    }
    function arkaPlanUygula(k) {
      const a = k.arkaPlan, el = MASA ? kok.querySelector('.dkx-izgara') : kok;
      kok.classList.remove(...[...kok.classList].filter(c => /^(tema|kose)-/.test(c)));
      kok.classList.add('tema-' + (k.tema || 'koyu'), 'kose-' + (k.kose || 'yuvarlak')); kok.classList.toggle('anim-yok', k.animasyon === false);
      if (!el) return;
      el.style.background = !a ? '' : a.tur === 'renk' ? a.deger : a.tur === 'gecis' ? (GECIS[a.deger] || '') : a.tur === 'resim' ? `linear-gradient(rgba(0,0,0,${(a.karart || 40) / 100}),rgba(0,0,0,${(a.karart || 40) / 100})),url("${a.deger}") center/cover` : '';
      el.classList.toggle('arka-planli', !!a);
    }

    // ---------- çizim ----------
    function ciz() {
      const k = K();
      if (!k) { kok.innerHTML = '<div class="dkx-ipucu">Deck yükleniyor…</div>'; return; }
      otomatikSayfa(k);
      const P = sayfaAl(); sayfaId = P.id;
      if (!P.gizli) yigin = [];
      const n = k.sutun * k.satir, st = k.durum || {}, kap = kaplanan(P, k);
      kok.classList.toggle('duzen', duzen);
      const yapi = JSON.stringify([P.id, duzen, k.sutun, k.satir, gorunenler().map(p => [p.id, p.ad]), k.surum, secili, [...coklu], MASA, profil(), yigin.length]);
      if (yapi === imza && kok.querySelector('.dkx-izgara')) {
        // sadece durumlar değişti: tuşları yerinde güncelle (basma/sürükleme bozulmasın)
        const iz = kok.querySelector('.dkx-izgara');
        P.tuslar.forEach((t, i) => {
          const x = iz.querySelector(`.dkk[data-yer="${i}"]`); if (!x || !t) return;
          const s2 = tusSinif(t, st[t.id]) + (MASA && (secili === i || coklu.has(i)) ? ' secili' : ''), ek = ['bas', 'ok', 'hata', 'birak', 'suruklenen', 'tutuluyor', 'kaydiriliyor'].filter(c => x.classList.contains(c));
          if (x.className.replace(/ (bas|ok|hata|birak|suruklenen|tutuluyor|kaydiriliyor)/g, '') !== s2) { x.className = s2; ek.forEach(c => x.classList.add(c)); }
          const r = gorunum(t, st[t.id]).renk || '#53fc18'; if (x.style.getPropertyValue('--r') !== r) x.style.setProperty('--r', r);
          if (x.classList.contains('kaydiriliyor')) return;
          const ic = tusIc(t, st[t.id]); if (x.dataset.ic !== ic) { x.innerHTML = ic; x.dataset.ic = ic; }
        });
        if (MASA) yanCiz();
        return;
      }
      imza = yapi;
      const pr = (k.profiller || []), prAd = (pr.find(p => p.id === profil()) || {}).ad || '';
      const geriCip = P.gizli ? `<button type="button" class="dkx-sayfa geri" data-dx="geri">${ik('arrow-left', 15)}<span data-cevirme>${esc((k.sayfalar.find(p => p.id === yigin[yigin.length - 1]) || {}).ad || 'Geri')}</span></button><span class="dkx-sayfa secili klasor-ad">${ik('folder', 14)}<span data-cevirme>${esc(P.ad)}</span></span>` : '';
      const ust = `<div class="dkx-ust">
        ${pr.length > 1 || MASA ? `<button type="button" class="dkx-arac metinli profil" data-dx="profil" title="Profil">${ik('user-round', 16)}<span data-cevirme>${esc(prAd)}</span>${ik('chevron-down', 14)}</button>` : ''}
        <div class="dkx-sayfalar" role="tablist">${geriCip || gorunenler().map(p => `<button type="button" role="tab" class="dkx-sayfa${p.id === P.id ? ' secili' : ''}" data-sayfa="${esc(p.id)}" aria-selected="${p.id === P.id}"><span data-cevirme>${esc(p.ad)}</span>${p.otomatik ? `<i class="oto" title="Kendiliğinden açılır">${ik('zap', 11)}</i>` : ''}</button>`).join('')}${!P.gizli && (duzen || MASA) ? `<button type="button" class="dkx-sayfa ekle" data-dx="sayfaEkle" aria-label="Sayfa ekle">${ik('plus', 16)}</button>` : ''}</div>
        ${MASA ? `<button type="button" class="dkx-arac" data-dx="geriAl" title="Geri al (Ctrl+Z)" aria-label="Geri al">${ik('undo-2', 18)}</button><button type="button" class="dkx-arac" data-dx="menu" title="Deck ayarları" aria-label="Deck ayarları">${ik('sliders-horizontal', 18)}</button>`
          : `${duzen ? `<button type="button" class="dkx-arac" data-dx="menu" aria-label="Deck ayarları">${ik('sliders-horizontal', 18)}</button>` : `<button type="button" class="dkx-arac" data-dx="odak" aria-label="Tam ekran">${ik(document.body.classList.contains('dkx-odak') ? 'minimize' : 'maximize', 18)}</button>`}<button type="button" class="dkx-arac${duzen ? ' acik' : ''}" data-dx="duzen" aria-label="${duzen ? 'Düzenlemeyi bitir' : 'Düzenle'}">${ik(duzen ? 'check' : 'pencil', 18)}</button>`}
      </div>`;
      const tuslar = []; for (let i = 0; i < n; i++) if (!kap.has(i)) tuslar.push(tusHtml(P.tuslar[i], st[(P.tuslar[i] || {}).id], i, k));
      const g = gorunenler(), noktalar = !MASA && g.length > 1 && !P.gizli ? `<div class="dkx-noktalar" aria-hidden="true">${g.map(p => `<i class="${p.id === P.id ? 'secili' : ''}"></i>`).join('')}</div>` : '';
      const bosKlasor = P.gizli && !P.tuslar.some(Boolean) ? `<div class="dkx-ipucu">Klasör boş. ${MASA ? 'Sağdaki listeden tuş sürükle.' : 'Kalem düğmesine basıp boş yerlere tuş ekle.'}</div>` : '';
      const ipucu = bosKlasor + (MASA ? '<div class="dkx-ipucu">Tuşa tıklayıp ayarla, sürükleyerek yerini değiştir, sağdaki listeden eylem sürükle. Ctrl ile birden çok tuş seç. Çift tıklayınca tuş çalışır.</div>'
        : duzen ? '<div class="dkx-ipucu">Sürükleyerek taşı, sayfa adına bırakırsan o sayfaya geçer. Dokununca düzenlenir.</div>' : '');
      const eskiIz = kok.querySelector('.dkx-izgara'), sira = l => l.findIndex(p => p.id === P.id), kay = eskiIz && eskiIz.dataset.sayfa !== P.id && !P.gizli ? (sira(g) > g.findIndex(p => p.id === eskiIz.dataset.sayfa) ? ' kay-sol' : ' kay-sag') : '';
      kok.innerHTML = ust + `<div class="dkx-sahne"><div class="dkx-izgara${kay}" data-sayfa="${esc(P.id)}" style="--sutun:${k.sutun};--satir:${k.satir}">${tuslar.join('')}</div></div>` + noktalar + ipucu;
      arkaPlanUygula(k);
      boyutla();
      if (MASA) yanCiz();
    }
    function boyutla() {
      const k = K(), sahne = kok.querySelector('.dkx-sahne'); if (!k || !sahne) return;
      // telefon yan çevrilince üst başlık gizlenir, tuşlar sığsın
      if (!MASA) document.body.classList.toggle('dkx-yatay', kok.offsetParent !== null && innerWidth > innerHeight && innerHeight < 560);
      const w = sahne.clientWidth - (MASA ? 46 : 0), ust = sahne.getBoundingClientRect().top + (MASA ? 22 + 46 : 0);
      const nav = document.querySelector('body > nav'), navH = nav && getComputedStyle(nav).display !== 'none' ? nav.offsetHeight : 0;
      const altBos = MASA ? 56 : navH + (gorunenler().length > 1 ? 30 : 12) + 8;
      const h = Math.max(160, window.innerHeight - ust - altBos);
      const oran = MASA ? 0.14 : 0.11;
      let kk = Math.min(w / (k.sutun + (k.sutun - 1) * oran), h / (k.satir + (k.satir - 1) * oran), MASA ? 118 : 150);
      kk = Math.max(MASA ? 56 : 34, Math.floor(kk));
      sahne.style.setProperty('--k', kk + 'px'); sahne.style.setProperty('--ara', Math.round(kk * oran) + 'px');
    }
    window.addEventListener('resize', () => { boyutla(); });
    // sahne değişince ya da yayın açılıp kapanınca ilgili sayfayı kendiliğinden aç
    function otomatikSayfa(k) {
      const ob = k.obsAktif || null, cn = !!((D().kanal || {}).canli);
      const ilk = sonObs === undefined; const obsDeg = ob !== sonObs, cnDeg = cn !== sonCanli; sonObs = ob; sonCanli = cn;
      if (ilk || duzen || taslak || (!obsDeg && !cnDeg)) return;
      const p = gorunenler().find(x => (obsDeg && ob && x.otomatik === 'sahne:' + ob) || (cnDeg && x.otomatik === (cn ? 'canli' : 'kapali')));
      if (p && p.id !== sayfaId) { sayfaId = p.id; yigin = []; }
    }

    // ---------- tuşa basma ----------
    async function bas(t, yer, ops = {}) {
      if (!t || t.gosterge) return;
      if (t.tip === 'klasor') { const e = t.eylemler.find(x => x.tur === 'sayfa'); if (e && K().sayfalar.some(p => p.id === e.id)) { yigin.push(sayfaId); sayfaId = e.id; secili = null; titre(10); tik(); ciz(); } return; }
      if (t.tip === 'tut') return;
      if (t.onay && !ops.uzun && !await o.onay(`"${t.ad || 'Bu tuş'}" çalıştırılsın mı?`)) return;
      titre(16); tik();
      const l = ops.uzun && t.uzun && t.uzun.length ? t.uzun : t.eylemler;
      const git = l.find(e => e.tur === 'sayfa' && e.id);
      const sunucu = ['sayac', 'zamanlayici', 'kaydirici'].includes(t.tip) || l.some(e => e.tur !== 'sayfa');
      if (sunucu) gonder({ t: 'deck', id: t.id, uzun: !!ops.uzun });
      if (git && K().sayfalar.some(p => p.id === git.id)) setTimeout(() => { const hedef = K().sayfalar.find(p => p.id === git.id); if (hedef && hedef.gizli) yigin.push(sayfaId); sayfaId = git.id; secili = null; ciz(); }, git === l[l.length - 1] ? 0 : 400);
      if (yer != null && !sunucu) { const b = kok.querySelector(`.dkk[data-yer="${yer}"]`); if (b) flas(b, 'ok'); }
    }
    function flas(b, tur) { b.classList.remove('ok', 'hata'); void b.offsetWidth; b.classList.add(tur); setTimeout(() => b.classList.remove(tur), 650); }
    function flasId(id, tur) { const b = kok.querySelector(`.dkk[data-tus="${CSS.escape(String(id))}"]`); if (b) flas(b, tur); if (tur === 'hata') titre([30, 50, 30]); }

    // ---------- işaretçi: bas, basılı tut, kaydır, sürükle ----------
    let p0 = null, sk = null, bastutZaman = null, yut = 0, kayGon = 0;
    kok.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      const b = e.target.closest('.dkk[data-yer]'), ch = e.target.closest('.dkx-sayfa[data-sayfa]');
      const t = b && b.dataset.tus ? tusBul(b.dataset.tus) : null;
      p0 = { x: e.clientX, y: e.clientY, b, ch, t, id: e.pointerId, uzun: false, kaydir: false };
      const calisan = !duzen && !MASA;
      if (t && calisan && t.tip === 'tut') { b.classList.add('tutuluyor', 'bas'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ } p0.tut = true; titre(12); tik(); gonder({ t: 'deckTut', id: t.id, basili: true }); return; }
      if (t && calisan && t.tip === 'kaydirici') { try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ } const st = (K().durum || {})[t.id] || {}; p0.kay = { bas: st.v || 0, w: b.getBoundingClientRect().width }; return; }
      if (b && t && calisan) {
        b.classList.add('bas');
        clearTimeout(bastutZaman);
        bastutZaman = setTimeout(() => {
          if (!p0 || p0.kaydir) return; p0.uzun = true; b.classList.remove('bas'); titre(30);
          // basılı tutma: tuşun "basılı tutunca" eylemi varsa onu çalıştır, sayaç bir azalır, zamanlayıcı durur; yoksa düzenleyici açılır
          if ((t.uzun && t.uzun.length) || t.tip === 'sayac' || t.tip === 'zamanlayici') bas(t, Number(b.dataset.yer), { uzun: true });
          else duzenle(Number(b.dataset.yer));
        }, 520);
      }
      if ((duzen || MASA) && ((b && t) || ch)) sk = { tur: b ? 'tus' : 'sayfa', el: b || ch, x: e.clientX, y: e.clientY, id: e.pointerId, basladi: false };
    });
    document.addEventListener('pointermove', e => {
      if (sk && e.pointerId === sk.id) return surukle(e);
      if (!p0 || e.pointerId !== p0.id) return;
      const dx = e.clientX - p0.x, dy = e.clientY - p0.y;
      if (p0.kay) {   // ses kaydırıcısı: sağa-sola kaydırınca seviye
        if (!p0.kayBasladi && Math.abs(dx) < 5) return;
        p0.kayBasladi = true; e.preventDefault();
        const v = Math.round(Math.max(0, Math.min(100, p0.kay.bas + dx / (p0.kay.w * 1.6) * 100)));
        p0.b.classList.add('kaydiriliyor'); const c = p0.b.querySelector('.cubuk i'), y = p0.b.querySelector('.y'); if (c) c.style.width = v + '%'; if (y) y.textContent = '%' + v;
        if (Date.now() - kayGon > 110) { kayGon = Date.now(); gonder({ t: 'deckKaydir', id: p0.t.id, yuzde: v }); }
        p0.kayV = v; return;
      }
      if (duzen || MASA || p0.tut) return;
      if (!p0.kaydir && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.4) { p0.kaydir = true; clearTimeout(bastutZaman); kok.querySelectorAll('.dkk.bas').forEach(x => x.classList.remove('bas')); }
      if (Math.hypot(dx, dy) > 12) { clearTimeout(bastutZaman); if (p0.b) p0.b.classList.remove('bas'); }
    }, { passive: false });
    function birak(e) {
      clearTimeout(bastutZaman); kok.querySelectorAll('.dkk.bas:not(.tutuluyor)').forEach(x => x.classList.remove('bas'));
      if (sk && (!e || e.pointerId === sk.id)) suruklemeBitir(e);
      if (!p0 || (e && e.pointerId !== p0.id)) return;
      const s = p0; p0 = null;
      if (s.tut) { s.b.classList.remove('tutuluyor', 'bas'); gonder({ t: 'deckTut', id: s.t.id, basili: false }); titre(8); yut = Date.now(); return; }
      if (s.kay) {
        s.b.classList.remove('kaydiriliyor'); yut = Date.now();
        if (s.kayBasladi) { if (s.kayV != null) gonder({ t: 'deckKaydir', id: s.t.id, yuzde: s.kayV }); }
        else if (e && e.type === 'pointerup') bas(s.t, Number(s.b.dataset.yer));   // dokununca sessize al / aç
        return;
      }
      if (s.uzun) { yut = Date.now(); return; }
      if (s.kaydir && e && e.type === 'pointerup') {
        yut = Date.now();
        const l = gorunenler(), i = l.findIndex(p => p.id === sayfaId), j = i + (e.clientX < s.x ? 1 : -1);
        if (i >= 0 && j >= 0 && j < l.length) { sayfaId = l[j].id; titre(10); ciz(); }
      }
    }
    document.addEventListener('pointerup', birak); document.addEventListener('pointercancel', birak);
    kok.addEventListener('contextmenu', e => {
      const b = e.target.closest('.dkk[data-yer]'), ch = e.target.closest('.dkx-sayfa[data-sayfa]'); if (b || ch) e.preventDefault();
      if (MASA && b) { if (!coklu.has(Number(b.dataset.yer))) { coklu.clear(); secili = Number(b.dataset.yer); ciz(); } tusMenu(e.clientX, e.clientY); }
      if (MASA && ch) sayfaMenu(ch.dataset.sayfa, e.clientX, e.clientY);
    });
    document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.dkx, .dkx-katman, .dkm-sag')) e.preventDefault(); });

    // sürükle-bırak (tuş, sayfa, eylem satırı, kütüphane öğesi)
    function surukleBaslat(e, s) {
      s.basladi = true; clearTimeout(bastutZaman);
      const r = s.el.getBoundingClientRect(), h = s.el.cloneNode(true);
      h.classList.add('dkx-hayalet'); h.classList.remove('secili', 'bas'); ['data-yer', 'data-tus', 'data-sayfa', 'data-oge'].forEach(a => h.removeAttribute(a));
      Object.assign(h.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, gridColumn: '', gridRow: '' });
      if (s.tur === 'tus') { h.style.setProperty('--k', r.width + 'px'); h.style.setProperty('--g', 1); h.style.setProperty('--y', 1); }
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
        else { kaydet({ islem: 'tasi', sayfa: P.id, yer, hedef: Number(hd.dataset.yer) }); if (MASA && secili === yer) secili = Number(hd.dataset.yer); coklu.clear(); }
      } else if (s.tur === 'sayfa') {
        const l = [...kok.querySelectorAll('.dkx-sayfa[data-sayfa]')]; kaydet({ islem: 'sayfaTasi', sayfa: s.el.dataset.sayfa, hedef: l.indexOf(hd) });
      } else if (s.tur === 'eylem' && taslak) {
        const alan = s.el.dataset.alan || 'eylemler', l = [...document.querySelectorAll(`.dkx-duz .dkx-eylem[data-alan="${alan}"]`)], i = l.indexOf(s.el), j = l.indexOf(hd), E = taslak.tus[alan];
        if (i >= 0 && j >= 0 && i !== j) { const [x] = E.splice(i, 1); E.splice(j, 0, x); duzCiz(); degisti(); }
      } else if (s.tur === 'oge') {
        ogeBirak(s.el.dataset.oge, Number(hd.dataset.yer));
      }
      titre(14);
    }
    function ogeBirak(kod, yer) {
      sikKaydet(kod);
      const P = sayfaAl(), var_ = P.tuslar[yer];
      if (kod === 'tip|klasor') { if (var_) return tost('Klasör boş bir yere eklenir', { hata: true }); return klasorYap(yer); }
      const t = ogeTus(kod); if (!t) return;
      if (var_ && (!var_.tip || var_.tip === 'normal') && !var_.gosterge && !t.gosterge && (!t.tip || t.tip === 'normal')) { var_.eylemler.push(...t.eylemler); kaydet({ islem: 'tus', sayfa: P.id, yer, tus: var_ }); tost('Eylem tuşa eklendi'); }
      else kaydet({ islem: 'tus', sayfa: P.id, yer, tus: t }, var_ ? { geri: 'Tuş değiştirildi' } : null);
      secili = yer; coklu.clear(); taslak = null; setTimeout(ciz, 300);
    }
    async function klasorYap(yer) { const ad = await metinSor('Klasörün adı', ''); if (ad == null) return; kaydet({ islem: 'klasor', sayfa: sayfaAl().id, yer, ad }); tost('Klasör eklendi. Açmak için klasöre dokun.'); }
    // eylem satırı ve kütüphane öğesi sürüklemesi (düzenleyici/yan panelde)
    document.addEventListener('pointerdown', e => {
      if (e.button > 0 || sk) return;
      const tut = e.target.closest('.dkx-tut');
      if (tut) { sk = { tur: 'eylem', el: tut.closest('.dkx-eylem'), x: e.clientX, y: e.clientY, id: e.pointerId, basladi: false }; e.preventDefault(); return; }
      const og = MASA && e.target.closest('.dkm-sag [data-oge]');
      if (og) sk = { tur: 'oge', el: og, x: e.clientX, y: e.clientY, id: e.pointerId, basladi: false };
    });
    document.addEventListener('click', e => { if (Date.now() - yut < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

    // ---------- tıklamalar ----------
    kok.addEventListener('click', async e => {
      const dx = e.target.closest('[data-dx]');
      if (dx) return arac(dx.dataset.dx, dx);
      const ch = e.target.closest('.dkx-sayfa[data-sayfa]');
      if (ch) { if (ch.dataset.sayfa === sayfaId && duzen && !MASA) return sayfaMenu(ch.dataset.sayfa); sayfaId = ch.dataset.sayfa; secili = null; coklu.clear(); ciz(); return; }
      const b = e.target.closest('.dkk[data-yer]'); if (!b) return;
      const yer = Number(b.dataset.yer), P = sayfaAl(), t = P.tuslar[yer];
      if (MASA) {
        if ((e.ctrlKey || e.metaKey || e.shiftKey) && t) { if (secili != null && !coklu.size && P.tuslar[secili]) coklu.add(secili); coklu.has(yer) ? coklu.delete(yer) : coklu.add(yer); if (coklu.size === 1) { secili = [...coklu][0]; coklu.clear(); } else secili = null; taslak = null; ciz(); return; }
        coklu.clear(); secili = yer; taslak = null; ciz(); return;
      }
      if (duzen) return t ? duzenle(yer) : secici({ amac: 'tus', yer });
      if (t && t.tip !== 'tut' && t.tip !== 'kaydirici') bas(t, yer);
    });
    kok.addEventListener('dblclick', e => { if (!MASA) return; const b = e.target.closest('.dkk[data-tus]'); if (b) { const t = tusBul(b.dataset.tus); if (t) bas(t, Number(b.dataset.yer)); } });

    async function arac(a, el) {
      if (a === 'duzen') { duzen = !duzen; ciz(); return; }
      if (a === 'odak') return odak();
      if (a === 'geri') { sayfaId = yigin.pop() || null; secili = null; ciz(); return; }
      if (a === 'geriAl') return kaydet({ islem: 'geriAl' });
      if (a === 'sayfaEkle') { const r = el.getBoundingClientRect(); return sayfaEkleMenu(r.left, r.bottom + 6); }
      if (a === 'menu') { const r = el.getBoundingClientRect(); return deckMenu(r.right, r.bottom + 6); }
      if (a === 'profil') { const r = el.getBoundingClientRect(); return profilMenu(r.left, r.bottom + 6); }
    }

    // ---------- menüler ----------
    function menu(x, y, ogeler) {
      menuKapat();
      const m = document.createElement('div'); m.className = 'dkx-menu'; m.setAttribute('role', 'menu');
      m.innerHTML = ogeler.map(g => g === '-' ? '<hr>' : g.baslik ? `<div class="dkx-menu-bas">${esc(g.baslik)}</div>` : `<button type="button" role="menuitem" class="${g.tehlike ? 'tehlike' : ''}" ${g.kapali ? 'disabled style="opacity:.4"' : ''}>${ik(g.ikon || 'circle', 16)}<span${g.cevirme ? ' data-cevirme' : ''}>${esc(g.ad)}${g.alt ? `<small>${esc(g.alt)}</small>` : ''}</span>${g.kbd ? `<kbd>${esc(g.kbd)}</kbd>` : ''}</button>`).join('');
      document.body.appendChild(m);
      const r = m.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(x - (x > innerWidth / 2 ? r.width : 0), innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
      const btn = [...m.querySelectorAll('button')]; ogeler.filter(g => g !== '-' && !g.baslik).forEach((g, i) => { btn[i].onclick = () => { menuKapat(); g.f(); }; });
      setTimeout(() => document.addEventListener('pointerdown', menuDis, true), 0);
    }
    function menuDis(e) { if (!e.target.closest('.dkx-menu')) menuKapat(); }
    function menuKapat() { document.querySelectorAll('.dkx-menu').forEach(x => x.remove()); document.removeEventListener('pointerdown', menuDis, true); }
    function deckMenu(x, y) {
      menu(x, y, [
        { ad: 'Görünüm ve tema', ikon: 'palette', f: gorunumAc },
        { ad: 'Izgara boyutu', ikon: 'grid-3x3', f: () => setTimeout(() => izgaraMenu(x, y), 0) },
        { ad: 'Hazır sayfa ekle', ikon: 'sparkles', f: () => setTimeout(() => sayfaEkleMenu(x, y), 0) },
        '-', { ad: 'Dışa aktar (dosya)', ikon: 'download', f: () => gonder({ t: 'deckDisa' }) },
        { ad: 'İçe aktar', ikon: 'upload', f: iceAktar },
        '-', { ad: 'Hazır düzene dön', ikon: 'rotate-ccw', tehlike: true, f: async () => { if (await o.onay('Deck hazır düzene dönsün mü? Kendi tuşların silinir (hemen ardından geri alabilirsin).')) kaydet({ islem: 'sifirla' }, { geri: 'Hazır düzene dönüldü' }); } }
      ]);
    }
    function izgaraMenu(x, y) {
      const k = K(), l = [[3, 3], [3, 4], [3, 5], [4, 3], [4, 4], [4, 5], [4, 6], [5, 3], [5, 4], [5, 5], [5, 6], [6, 4], [6, 5], [8, 4], [8, 5]];
      menu(x, y, [{ baslik: 'Izgara boyutu' }, ...l.filter(([a]) => MASA || a <= 5).map(([a, b]) => ({ ad: `${a} × ${b}`, ikon: k.sutun === a && k.satir === b ? 'check' : 'grid-3x3', f: () => kaydet({ islem: 'duzen', sutun: a, satir: b }) }))]);
    }
    function sayfaEkleMenu(x, y) {
      menu(x, y, [
        { ad: 'Boş sayfa', ikon: 'plus', f: async () => { const ad = await metinSor('Yeni sayfanın adı', ''); if (ad == null) return; kaydet({ islem: 'sayfaEkle', ad, profil: profil() }); sonSayfayaGit(); } },
        '-', { baslik: 'Hazır sayfalar' },
        ...Object.entries(PAKET).map(([id, [ad, ikon, alt]]) => ({ ad, ikon, alt, f: () => { kaydet({ islem: 'paket', paket: id, profil: profil() }, { geri: `"${ad}" sayfası eklendi` }); sonSayfayaGit(); } }))
      ]);
    }
    function sonSayfayaGit() { const once = (K().sayfalar || []).length; let n = 0; const b = setInterval(() => { const k = K(); if ((k && k.sayfalar.length > once) || ++n > 20) { clearInterval(b); const g = gorunenler(); if (g.length) { sayfaId = g[g.length - 1].id; ciz(); } } }, 150); }
    function profilMenu(x, y) {
      const k = K(), l = k.profiller || [];
      menu(x, y, [{ baslik: MASA ? 'Bu bilgisayardaki profil' : 'Bu telefondaki profil' },
        ...l.map(p => ({ ad: p.ad, ikon: p.id === profil() ? 'check' : 'user-round', cevirme: true, f: () => { cihaz.profil = p.id; cihazKaydet(); sayfaId = null; yigin = []; secili = null; ciz(); } })),
        '-', { ad: 'Yeni profil', ikon: 'plus', f: async () => { const ad = await metinSor('Profilin adı', ''); if (ad == null) return; kaydet({ islem: 'profilEkle', ad }); const once = l.length; let n = 0; const b = setInterval(() => { const pr = (K().profiller || []); if (pr.length > once || ++n > 20) { clearInterval(b); if (pr.length > once) { cihaz.profil = pr[pr.length - 1].id; cihazKaydet(); sayfaId = null; ciz(); } } }, 150); } },
        { ad: 'Profilin adını değiştir', ikon: 'pencil-line', f: async () => { const p = l.find(z => z.id === profil()); const ad = await metinSor('Profilin adı', p ? p.ad : ''); if (ad) kaydet({ islem: 'profilAd', profil: profil(), ad }); } },
        { ad: 'Profili sil', ikon: 'trash-2', tehlike: true, kapali: l.length < 2, f: async () => { if (await o.onay('Bu profil ve sayfaları silinsin mi?')) { kaydet({ islem: 'profilSil', profil: profil() }, { geri: 'Profil silindi' }); cihaz.profil = null; cihazKaydet(); sayfaId = null; } } }
      ]);
    }
    function sayfaMenu(id, x, y) {
      const k = K(), p = k.sayfalar.find(s => s.id === id); if (!p) return;
      const g = gorunenler(), i = g.indexOf(p);
      const oto = p.otomatik || '', sahneler = ((D().obs || {}).sahneler || []);
      const l = [
        { ad: 'Adını değiştir', ikon: 'pencil-line', f: async () => { const ad = await metinSor('Sayfanın adı', p.ad); if (ad) kaydet({ islem: 'sayfaAd', sayfa: id, ad }); } },
        { ad: 'Sola al', ikon: 'arrow-left', kapali: i === 0, f: () => kaydet({ islem: 'sayfaSira', sayfa: id, yon: -1 }) },
        { ad: 'Sağa al', ikon: 'arrow-right', kapali: i === g.length - 1, f: () => kaydet({ islem: 'sayfaSira', sayfa: id, yon: 1 }) },
        '-', { baslik: 'Kendiliğinden aç' },
        { ad: 'Kapalı', ikon: oto ? 'circle' : 'check', f: () => kaydet({ islem: 'sayfaOtomatik', sayfa: id, otomatik: '' }) },
        { ad: 'Yayın başlayınca', ikon: oto === 'canli' ? 'check' : 'radio', f: () => kaydet({ islem: 'sayfaOtomatik', sayfa: id, otomatik: 'canli' }) },
        { ad: 'Yayın bitince', ikon: oto === 'kapali' ? 'check' : 'flag', f: () => kaydet({ islem: 'sayfaOtomatik', sayfa: id, otomatik: 'kapali' }) },
        ...sahneler.slice(0, 10).map(s => ({ ad: s, alt: 'sahnesine geçince', cevirme: true, ikon: oto === 'sahne:' + s ? 'check' : 'clapperboard', f: () => kaydet({ islem: 'sayfaOtomatik', sayfa: id, otomatik: 'sahne:' + s }) })),
        '-', { ad: 'Sayfayı sil', ikon: 'trash-2', tehlike: true, kapali: g.length < 2, f: () => { kaydet({ islem: 'sayfaSil', sayfa: id }, { geri: `"${p.ad}" sayfası silindi` }); sayfaId = null; } }
      ];
      if (x == null) { const ch = kok.querySelector(`.dkx-sayfa[data-sayfa="${CSS.escape(id)}"]`), r = ch.getBoundingClientRect(); x = r.left; y = r.bottom + 6; }
      menu(x, y, l);
    }
    function tusMenu(x, y) {
      const P = sayfaAl();
      if (coklu.size > 1) return menu(x, y, [{ ad: `${coklu.size} tuşu sil`, ikon: 'trash-2', tehlike: true, f: topluSil }]);
      const t = P.tuslar[secili];
      const l = t ? [
        { ad: t.tip === 'klasor' ? 'Klasörü aç' : 'Çalıştır', ikon: t.tip === 'klasor' ? 'folder' : 'play', kbd: 'Enter', f: () => bas(t, secili) },
        ...(t.uzun && t.uzun.length ? [{ ad: 'Basılı tutmayı çalıştır', ikon: 'hand', f: () => bas(t, secili, { uzun: true }) }] : []),
        ...(t.tip === 'sayac' ? [{ ad: 'Sayacı sıfırla', ikon: 'rotate-ccw', f: () => gonder({ t: 'deck', id: t.id, sifirla: true }) }] : []),
        { ad: 'Çoğalt', ikon: 'copy', kbd: 'Ctrl+D', f: () => kaydet({ islem: 'cogalt', sayfa: P.id, yer: secili }) },
        { ad: 'Kopyala', ikon: 'copy', kbd: 'Ctrl+C', f: () => { kopya = JSON.parse(JSON.stringify(t)); tost('Tuş kopyalandı'); } },
        { ad: 'Yapıştır', ikon: 'clipboard', kbd: 'Ctrl+V', kapali: !kopya, f: yapistir },
        '-', { ad: 'Sil', ikon: 'trash-2', kbd: 'Del', tehlike: true, f: () => tusSil(secili) }
      ] : [{ ad: 'Klasör oluştur', ikon: 'folder', f: () => klasorYap(secili) }, { ad: 'Yapıştır', ikon: 'clipboard', kbd: 'Ctrl+V', kapali: !kopya, f: yapistir }];
      menu(x, y, l);
    }
    function yapistir() { if (!kopya || secili == null) return; const P = sayfaAl(); const t = { ...JSON.parse(JSON.stringify(kopya)), id: undefined, boyut: { g: 1, y: 1 } }; kaydet({ islem: 'tus', sayfa: P.id, yer: secili, tus: t }, P.tuslar[secili] ? { geri: 'Tuşun üstüne yapıştırıldı' } : null); }
    function tusSil(yer) { const P = sayfaAl(), t = P.tuslar[yer]; if (!t) return; kaydet({ islem: 'tus', sayfa: P.id, yer, tus: null }, { geri: `"${t.ad || 'Tuş'}" silindi` }); if (taslak && taslak.yer === yer) { taslak = null; katmanKapat(); } }
    function topluSil() { const P = sayfaAl(), n = coklu.size; kaydet({ islem: 'topluSil', sayfa: P.id, yerler: [...coklu] }, { geri: `${n} tuş silindi` }); coklu.clear(); secili = null; }

    // klavye (bilgisayar)
    if (MASA) document.addEventListener('keydown', e => {
      if (e.target.closest('input, textarea, select, [contenteditable]') || document.querySelector('.dkx-katman')) return;
      const P = sayfaAl(); if (!P) return;
      const c = e.ctrlKey || e.metaKey, k = K();
      if (c && e.key.toLowerCase() === 'z') { e.preventDefault(); kaydet({ islem: 'geriAl' }); return; }
      if (c && e.key.toLowerCase() === 'a') { e.preventDefault(); coklu = new Set(P.tuslar.map((t, i) => t ? i : -1).filter(i => i >= 0)); secili = null; ciz(); return; }
      if (coklu.size > 1 && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); return topluSil(); }
      if (secili == null) return;
      const t = P.tuslar[secili];
      if ((e.key === 'Delete' || e.key === 'Backspace') && t) { e.preventDefault(); tusSil(secili); }
      else if (c && e.key.toLowerCase() === 'd' && t) { e.preventDefault(); kaydet({ islem: 'cogalt', sayfa: P.id, yer: secili }); }
      else if (c && e.key.toLowerCase() === 'c' && t) { kopya = JSON.parse(JSON.stringify(t)); tost('Tuş kopyalandı'); }
      else if (c && e.key.toLowerCase() === 'v') { e.preventDefault(); yapistir(); }
      else if (e.key === 'Enter' && t) bas(t, secili);
      else if (e.key === 'Escape') { secili = null; coklu.clear(); ciz(); }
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
      const k = document.createElement('div'); k.className = 'dkx-katman' + (MASA ? ' masaustu' : ''); k.id = 'dkxKatman';
      k.innerHTML = `<div class="dkx-yaprak${ops.genis ? ' genis' : ''}" role="dialog" aria-modal="true" aria-label="${esc(baslik)}">
        <div class="dkx-yaprak-bas"><button type="button" data-kat="kapat">${ops.kaydet ? 'Vazgeç' : 'Kapat'}</button><h3>${esc(baslik)}</h3>${ops.kaydet ? `<button type="button" class="kaydet" data-kat="kaydet">${esc(ops.kaydet)}</button>` : '<span></span>'}</div>
        <div class="dkx-yaprak-ic">${ic}</div></div>`;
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

    // ---------- görünüm ve tema penceresi ----------
    function gorunumAc() {
      const k = K(), a = k.arkaPlan || null;
      const ornek = tema => `<span class="dkx-tema-ornek dkx tema-${tema} kose-${k.kose || 'yuvarlak'}">${['mic', 'clapperboard', 'heart'].map((s, i) => `<span class="dkk${i === 1 ? ' aktif' : ''}" style="--r:${['#53fc18', '#3ea6ff', '#ff5ca8'][i]};--k:38px"><span class="s">${ik(s, 18)}</span></span>`).join('')}</span>`;
      const ic = `<div class="dkx-duz dkx-gorunum">
        <div class="dkx-bolum"><h4>Tema</h4><div class="dkx-temalar">${Object.entries(TEMA).map(([id, ad]) => `<button type="button" data-tema="${id}" class="${(k.tema || 'koyu') === id ? 'secili' : ''}">${ornek(id)}<b>${esc(ad)}</b></button>`).join('')}</div></div>
        <div class="dkx-bolum"><h4>Tuş köşeleri</h4><div class="dkx-sekmeler">${Object.entries(KOSE).map(([id, ad]) => `<button type="button" data-kose="${id}" class="${(k.kose || 'yuvarlak') === id ? 'secili' : ''}">${esc(ad)}</button>`).join('')}</div></div>
        <div class="dkx-bolum"><h4>Arka plan</h4><div class="dkx-arkalar">
          <button type="button" data-arka="" class="${!a ? 'secili' : ''}" title="Yok" aria-label="Arka plan yok"><span style="background:#0b0d12">${ik('ban', 16)}</span></button>
          ${Object.entries(GECIS).map(([id, css]) => `<button type="button" data-arka="gecis:${id}" class="${a && a.tur === 'gecis' && a.deger === id ? 'secili' : ''}" aria-label="${id}"><span style="background:${css}"></span></button>`).join('')}
          ${['#0b0d12', '#101826', '#1a1024', '#0f1a12'].map(r => `<button type="button" data-arka="renk:${r}" class="${a && a.tur === 'renk' && a.deger === r ? 'secili' : ''}" aria-label="${r}"><span style="background:${r}"></span></button>`).join('')}
          <button type="button" data-arka="resim" class="${a && a.tur === 'resim' ? 'secili' : ''}" title="Görsel yükle" aria-label="Görsel yükle"><span${a && a.tur === 'resim' ? ` style="background:url('${esc(a.deger)}') center/cover"` : ''}>${a && a.tur === 'resim' ? '' : ik('image', 16)}</span></button>
        </div>${a && a.tur === 'resim' ? `<label>Karartma<input type="range" min="0" max="90" step="5" value="${a.karart || 40}" data-karart></label>` : ''}</div>
        <label class="dkx-satir"><span>Hareketli durumlar<small>Kayıt sürerken nabız, yanan tuşlarda ışıma</small></span><span class="dkx-anahtar"><input type="checkbox" data-anim ${k.animasyon !== false ? 'checked' : ''}><span></span></span></label>
        <div class="dkx-bolum"><h4>${MASA ? 'Bu bilgisayar' : 'Bu telefon'}</h4>
          ${MASA ? '' : `<label>Titreşim<div class="dkx-sekmeler">${[['kapali', 'Kapalı'], ['hafif', 'Hafif'], ['guclu', 'Güçlü']].map(([id, ad]) => `<button type="button" data-titresim="${id}" class="${cihaz.titresim === id ? 'secili' : ''}">${ad}</button>`).join('')}</div></label>`}
          <label class="dkx-satir"><span>Basınca ses çıksın</span><span class="dkx-anahtar"><input type="checkbox" data-tikses ${cihaz.ses ? 'checked' : ''}><span></span></span></label>
        </div></div>`;
      const kat = katman('Görünüm ve tema', ic, { genis: true });
      const yenile = () => setTimeout(() => { if (document.getElementById('dkxKatman') === kat) gorunumAc(); }, 350);
      kat.addEventListener('click', async e => {
        const tm = e.target.closest('[data-tema]'); if (tm) { kaydet({ islem: 'gorunum', tema: tm.dataset.tema }); return yenile(); }
        const ko = e.target.closest('[data-kose]'); if (ko) { kaydet({ islem: 'gorunum', kose: ko.dataset.kose }); return yenile(); }
        const ar = e.target.closest('[data-arka]'); if (ar) {
          const v = ar.dataset.arka;
          if (v === 'resim') { const d = await resimSec({ arkaPlan: true }); if (!d) return; kaydet({ islem: 'gorunum', arkaPlan: { tur: 'resim', deger: d, karart: 40 } }); }
          else kaydet({ islem: 'gorunum', arkaPlan: v ? { tur: v.split(':')[0], deger: v.split(':').slice(1).join(':') } : null });
          return yenile();
        }
        const tr = e.target.closest('[data-titresim]'); if (tr) { cihaz.titresim = tr.dataset.titresim; cihazKaydet(); titre(20); return gorunumAc(); }
      });
      kat.addEventListener('change', e => {
        if (e.target.matches('[data-anim]')) kaydet({ islem: 'gorunum', animasyon: e.target.checked });
        if (e.target.matches('[data-tikses]')) { cihaz.ses = e.target.checked; cihazKaydet(); tik(); }
        if (e.target.matches('[data-karart]')) { const a2 = K().arkaPlan; if (a2) kaydet({ islem: 'gorunum', arkaPlan: { ...a2, karart: Number(e.target.value) } }); }
      });
    }
    // dışa / içe aktarma
    function disaIndir(deck) {
      const b = new Blob([JSON.stringify(deck, null, 1)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = 'chatpark-deck.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      tost('Deck dosyası indirildi');
    }
    function iceAktar() {
      const g = document.createElement('input'); g.type = 'file'; g.accept = 'application/json,.json';
      g.onchange = async () => {
        const f = g.files[0]; if (!f) return;
        try { const v = JSON.parse(await f.text()); if (!v || !Array.isArray(v.sayfalar)) throw new Error(); if (!await o.onay('Bu dosyadaki Deck şimdikinin yerine geçsin mi? (Hemen ardından geri alabilirsin.)')) return; kaydet({ islem: 'iceAktar', deck: v }, { geri: 'Deck içe aktarıldı' }); sayfaId = null; }
        catch (e) { tost('Bu dosya bir Chatpark Deck dosyası değil', { hata: true }); }
      };
      g.click();
    }

    // ---------- eylem kütüphanesi / seçici ----------
    function ogeler(amac) {
      const d = D(), O = d.obs || {}, l = [];
      const ekle = (kat, kod, ad, alt, ikon, renk, resim) => l.push({ kat, kod, ad, alt, ikon, renk, resim });
      if (amac !== 'eylem') for (const [id, [ad, ikon, alt, renk]] of Object.entries(TIP)) ekle('Özel', 'tip|' + id, ad, alt, ikon, renk);
      for (const s of O.sahneler || []) ekle('OBS', 'sahne|' + s, s, 'Sahneye geç', 'clapperboard', '#3ea6ff');
      for (const x of (O.ses || [])) ekle('OBS', 'sustur|' + x.ad, x.ad, 'Sesi aç/kapat', /mic|mik|aux/i.test(x.ad) ? 'mic' : 'volume-2', '#53fc18');
      ekle('OBS', 'kaynak', 'Kaynağı göster/gizle', 'Sahnedeki bir kaynak', 'eye', '#2dd4bf');
      ekle('OBS', 'kayit', 'Kayıt', 'Başlat/durdur', 'circle-dot', '#ff4d5e');
      ekle('OBS', 'replay', 'Klibi kaydet', 'Son anları kaydet', 'history', '#a78bfa');
      for (const [id, [ad, ikon]] of Object.entries(EKRAN)) ekle('Yayın', 'ekran|' + id, ad, 'Yayın ekranı', ikon, id === 'kapat' ? '#53fc18' : '#ff9f43');
      ekle('Yayın', 'an', 'Anı işaretle', 'Yayın özetine', 'map-pin', '#ffd23f');
      ekle('Yayın', 'baskin', 'Baskın koruması', 'Aç/kapat', 'shield-check', '#ff9f43');
      ekle('Yayın', 'yaz', 'Sohbete yaz', 'Bot hesabıyla mesaj ya da /komut', 'send', '#3ea6ff');
      for (const s of (d.sesler || [])) ekle('Ses', 'ses|' + s.id, s.ad, 'Ses efekti', null, '#a78bfa', s.ikon);
      for (const g of (d.oyunlar || []).filter(x => !x.widget)) ekle('Ses', 'oyun|' + g.id, g.ad, 'Oyunu aç/kapat', 'gamepad-2', '#ff9f43');
      ekle('Ses', 'oyun', 'Widget aç/kapat', 'Bir widget seç', 'layout-grid', '#ff9f43');
      ekle('Ses', 'aksiyon', 'Oyun düğmesi', 'Çark çevir, oylama aç…', 'zap', '#ff5ca8');
      for (const u of (d.uygulamalar || [])) ekle('Bilgisayar', 'uygulama|' + u.id, u.ad, u.var ? 'Uygulamayı aç' : 'Bu bilgisayarda yok', 'app-window', '#3ea6ff', u.ikon);
      ekle('Bilgisayar', 'link', 'Web sitesi aç', 'Bilgisayarın tarayıcısında', 'globe', '#2dd4bf');
      ekle('Bilgisayar', 'kisayol', 'Kısayol tuşu', 'Ör. Discord\'da sesi kapat', 'keyboard', '#6d7cff');
      if (amac !== 'eylem') for (const [g, [ad, ikon]] of Object.entries(GOSTERGE)) ekle('Gösterge', 'g|' + g, ad, 'Canlı bilgi', ikon, '#53fc18');
      for (const p of gorunenler()) ekle('Özel', 'sayfa|' + p.id, p.ad, 'Sayfaya git', 'layers', '#8b93a7');
      ekle('Özel', 'bekle', 'Bekle', 'Sonraki eylemden önce', 'hourglass', '#8b93a7');
      return l;
    }
    // öğeden eylem / tuş
    function ogeEylem(kod) {
      const tur = kod.split('|')[0], deger = kod.split('|').slice(1).join('|');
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
        case 'link': return { tur, url: '' };
        case 'kisayol': return { tur, kombo: '' };
        default: return { tur };
      }
    }
    function ogeTus(kod) {
      const oge = ogeler('tus').find(x => x.kod === kod) || {}, tur = kod.split('|')[0], deger = kod.split('|')[1];
      if (tur === 'g') return { ad: GOSTERGE[deger][0], gosterge: deger, renk: '#53fc18', eylemler: [], etiket: true, stil: 'sade' };
      if (tur === 'tip') {
        const [ad, ikon, , renk] = TIP[deger], mik = ((D().obs || {}).ses || []).find(x => /mic|mik|aux/i.test(x.ad));
        if (deger === 'tut') return { ad, ikon, renk, tip: 'tut', eylemler: mik ? [{ tur: 'sustur', ad: mik.ad }] : [] };
        if (deger === 'kaydirici') return { ad: mik ? mik.ad : ad, ikon: 'volume-2', renk, tip: 'kaydirici', kaydirici: { ad: mik ? mik.ad : '' }, eylemler: [] };
        if (deger === 'zamanlayici') return { ad: 'Mola', ikon, renk, tip: 'zamanlayici', zamanlayici: { sn: 300 }, eylemler: [] };
        if (deger === 'sayac') return { ad: 'Sayaç', ikon, renk, tip: 'sayac', sayac: { sablon: '', adim: 1 }, eylemler: [] };
      }
      const e = ogeEylem(kod), bos = !kod.includes('|') && ['kaynak', 'oyun', 'aksiyon', 'yaz', 'bekle', 'link', 'kisayol'].includes(tur);
      return { ad: bos ? '' : String(oge.ad || '').slice(0, 24), ikon: tur === 'uygulama' ? 'uygulama' : oge.ikon || TUR[tur][1], emoji: oge.resim && !/^data:/.test(oge.resim) ? oge.resim : '', renk: oge.renk || TUR[tur][3], eylemler: [e], etiket: true, stil: 'sade' };
    }
    // kütüphane: üstte kategori sekmeleri, içeride kompakt kutular; "Sık" en çok eklediklerin
    let kutKat = 'Sık';
    function sikKaydet(kod) { cihaz.sik = cihaz.sik || {}; cihaz.sik[kod] = (cihaz.sik[kod] || 0) + 1; cihazKaydet(); }
    function sikListe(l) {
      const say = cihaz.sik || {}, sirali = l.filter(x => say[x.kod]).sort((a, b) => say[b.kod] - say[a.kod]);
      if (sirali.length >= 6) return sirali.slice(0, 12);
      // henüz az kullanıldıysa en işe yarar olanlarla tamamla
      const oneri = [x => /^sustur\|/.test(x.kod) && /mic|mik|aux/i.test(x.ad), x => /^sahne\|/.test(x.kod), x => x.kod === 'an', x => x.kod === 'replay', x => x.kod === 'ekran|ara', x => x.kod === 'ekran|kapat', x => x.kod === 'tip|tut', x => x.kod === 'g|izleyici', x => /^ses\|/.test(x.kod), x => /^uygulama\|/.test(x.kod), x => x.kod === 'kayit'];
      const ek = []; for (const f of oneri) for (const x of l.filter(f).slice(0, 2)) if (!sirali.includes(x) && !ek.includes(x)) ek.push(x);
      return [...sirali, ...ek].slice(0, 12);
    }
    function oyeHtml(x, altGoster) {
      const oi = x.resim ? (/^data:/.test(x.resim) ? `<img src="${esc(x.resim)}" alt="">` : `<span class="emo">${esc(x.resim)}</span>`) : ik(x.ikon || 'zap', 20);
      return `<button type="button" class="dkx-kutu" data-oge="${esc(x.kod)}" style="--r:${esc(x.renk || '#53fc18')}" title="${esc(x.ad)} · ${esc(x.alt || '')}"><span class="oi">${oi}</span><span class="oa" data-cevirme>${esc(x.ad)}</span>${altGoster && x.alt ? `<span class="ot">${esc(x.alt)}</span>` : ''}</button>`;
    }
    function kutuphaneHtml(amac, ara) {
      const q = String(ara || '').toLocaleLowerCase('tr'), hepsi = ogeler(amac);
      const katlar = KATLAR.filter(([k]) => k === 'Sık' || hepsi.some(x => x.kat === k) || (k === 'Bilgisayar' && MASA));
      if (!katlar.some(([k]) => k === kutKat)) kutKat = 'Sık';
      const uygEkle = MASA ? `<button type="button" class="dkx-kutu ekle" data-uyg-ekle style="--r:#8b93a7"><span class="oi">${ik('plus', 20)}</span><span class="oa">Uygulama ekle</span></button>` : '';
      const l = q ? hepsi.filter(x => (x.ad + ' ' + x.alt + ' ' + x.kat).toLocaleLowerCase('tr').includes(q)) : kutKat === 'Sık' ? sikListe(hepsi) : hepsi.filter(x => x.kat === kutKat);
      const sekmeler = `<div class="dkx-katlar" role="tablist">${katlar.map(([k, i]) => `<button type="button" role="tab" data-kat-sec="${esc(k)}" class="${!q && kutKat === k ? 'secili' : ''}" aria-selected="${!q && kutKat === k}">${ik(i, 14)}<span>${esc(k)}</span></button>`).join('')}</div>`;
      const izgara = l.length || (!q && kutKat === 'Bilgisayar') ? `<div class="dkx-kutular">${l.map(x => oyeHtml(x, q || kutKat === 'Sık')).join('')}${!q && kutKat === 'Bilgisayar' ? uygEkle : ''}</div>` : `<div class="dkx-ipucu">${q ? 'Sonuç yok.' : 'Bu kategoride henüz bir şey yok.'}</div>`;
      return sekmeler + (q ? `<div class="dkx-ipucu sol">"${esc(ara)}" için ${l.length} sonuç</div>` : '') + izgara;
    }
    document.addEventListener('click', e => {
      const ks = e.target.closest('[data-kat-sec]'); if (!ks) return;
      kutKat = ks.dataset.katSec;
      for (const [kut, ara] of [['dkxKut', 'dkxAra'], ['dkxYanKut', 'dkxYanAra']]) { const el = document.getElementById(kut); if (!el) continue; const a = document.getElementById(ara); if (a) a.value = ''; if (kut === 'dkxYanKut') yanAra = ''; el.innerHTML = kutuphaneHtml(el.dataset.amac || 'tus', ''); }
    });
    // telefonda: yeni tuş ya da tuşa eylem eklemek için seçici
    function secici(ops) {
      const ic = `<div class="dkx-secici"><label class="ara">${ik('search', 16)}<input id="dkxAra" placeholder="Ara: sahne, mikrofon, Valorant…" autocomplete="off"></label><div id="dkxKut" data-amac="${ops.amac}">${kutuphaneHtml(ops.amac, '')}</div></div>`;
      const k = katman(ops.amac === 'eylem' ? 'Eylem ekle' : 'Bu tuş ne yapsın?', ic, { kapat: ops.kapat });
      k.querySelector('#dkxAra').oninput = e => { k.querySelector('#dkxKut').innerHTML = kutuphaneHtml(ops.amac, e.target.value); };
      k.addEventListener('click', e => {
        const og = e.target.closest('[data-oge]'); if (og) {
          sikKaydet(og.dataset.oge);
          if (ops.amac === 'eylem') { katmanKapat(); taslak.tus[ops.alan || 'eylemler'].push(ogeEylem(og.dataset.oge)); otoAd(); acikDuzenleyici(); degisti(); return; }
          if (og.dataset.oge === 'tip|klasor') { katmanKapat(); return klasorYap(ops.yer); }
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
      taslak = { sayfa: P.id, yer, yeni: false, tus: tamamla(JSON.parse(JSON.stringify(t))), otoAd: false };
      acikDuzenleyici();
    }
    const tamamla = t => { t.uzun = t.uzun || []; t.eylemler = t.eylemler || []; t.boyut = t.boyut || { g: 1, y: 1 }; t.yazi = t.yazi || { konum: 'alt', boyut: 'o' }; if (t.tip === 'zamanlayici' && !t.zamanlayici) t.zamanlayici = { sn: 300 }; if (t.tip === 'sayac' && !t.sayac) t.sayac = { sablon: '', adim: 1 }; if (t.tip === 'kaydirici' && !t.kaydirici) t.kaydirici = { ad: '' }; return t; };
    function acikDuzenleyici() {
      tamamla(taslak.tus);
      if (MASA) { secili = taslak.yer; ciz(); return; }
      katman(taslak.yeni ? 'Yeni tuş' : 'Tuşu düzenle', `<div class="dkx-duz" id="dkxDuz"></div>`, { kaydet: 'Kaydet', onKaydet: taslakKaydet, kapat: () => { taslak = null; } });
      duzCiz();
    }
    function eksikVar(t) {
      if (t.tip === 'kaydirici') return !(t.kaydirici && t.kaydirici.ad);
      if (t.tip === 'tut') return !t.eylemler.length || t.eylemler.some(x => x.tur === 'sustur' && !x.ad);
      return [...t.eylemler, ...(t.uzun || [])].find(x => (x.tur === 'sahne' && !x.sahne) || (x.tur === 'kaynak' && (!x.sahne || !x.kaynak)) || (x.tur === 'sustur' && !x.ad) || (['ses', 'uygulama', 'sayfa'].includes(x.tur) && !x.id) || (x.tur === 'oyun' && !x.oyun) || (x.tur === 'aksiyon' && (!x.oyun || !x.aksiyon)) || (x.tur === 'yaz' && !String(x.metin || '').trim()) || (x.tur === 'link' && !/^https?:\/\/\S+$/i.test(x.url || '')) || (x.tur === 'kisayol' && !x.kombo));
    }
    function taslakKaydet() {
      const t = taslak.tus;
      if (!t.gosterge && !['zamanlayici', 'sayac', 'kaydirici', 'klasor'].includes(t.tip) && !t.eylemler.length) return tost('En az bir eylem ekle', { hata: true });
      kaydet({ islem: 'tus', sayfa: taslak.sayfa, yer: taslak.yer, tus: t });
      taslak = null; katmanKapat(); titre(15);
    }
    // bilgisayarda değişiklik anında kaydedilir
    let kayitBekle = null;
    function degisti() { onizle(); if (!MASA || !taslak) return; clearTimeout(kayitBekle); const T = taslak; kayitBekle = setTimeout(() => { if (!T.tus.gosterge && !['zamanlayici', 'sayac', 'kaydirici', 'klasor'].includes(T.tus.tip) && !T.tus.eylemler.length) return; kaydet({ islem: 'tus', sayfa: T.sayfa, yer: T.yer, tus: T.tus }); }, 350); }
    function otoAd() {
      const t = taslak.tus; if (!taslak.otoAd || t.gosterge) return;
      const e = t.eylemler[0]; if (!e) return;
      const ad = e.tur === 'sahne' ? e.sahne : e.tur === 'sustur' ? e.ad : e.tur === 'kaynak' ? e.kaynak : e.tur === 'ses' ? ((D().sesler || []).find(x => x.id === e.id) || {}).ad
        : e.tur === 'uygulama' ? (uyg(e.id) || {}).ad : e.tur === 'oyun' ? ((D().oyunlar || []).find(x => x.id === e.oyun) || {}).ad : e.tur === 'ekran' ? (EKRAN[e.id] || [])[0]
        : e.tur === 'aksiyon' ? ((((D().oyunlar || []).find(x => x.id === e.oyun) || {}).aksiyonlar || []).find(a => a.id === e.aksiyon) || {}).ad : e.tur === 'sayfa' ? ((K().sayfalar || []).find(p => p.id === e.id) || {}).ad
        : e.tur === 'link' ? (() => { try { return new URL(e.url).hostname.replace(/^www\./, ''); } catch (x) { return ''; } })() : e.tur === 'kisayol' ? e.kombo : TUR[e.tur][0];
      if (ad) { t.ad = String(ad).slice(0, 24); const g = document.querySelector('.dkx-duz [data-t="ad"]'); if (g && document.activeElement !== g) g.value = t.ad; }
      if (e.tur === 'uygulama' && !t.emoji && !t.resim) t.ikon = 'uygulama';
      if (e.tur === 'ses' && !t.emoji && !t.resim) { const s = (D().sesler || []).find(x => x.id === e.id); if (s && s.ikon) t.emoji = s.ikon; }
    }
    function onizle() {
      const T = taslak; if (!T) return;
      const st = T.onizIkinci ? (T.tus.eylemler.some(e => e.tur === 'sustur') ? { k: true, sessizlik: true } : { a: true }) : {};
      const o2 = document.querySelector('.dkx-duz .dkx-onizle .dkk'); if (o2) { o2.className = tusSinif(T.tus, st); o2.style.setProperty('--r', gorunum(T.tus, st).renk || '#53fc18'); o2.innerHTML = tusIc(T.tus, T.tus.gosterge ? { d: '128' } : T.tus.tip === 'sayac' ? { d: '7' } : T.tus.tip === 'zamanlayici' ? { d: zamanYaz(T.tus.zamanlayici.sn) } : T.tus.tip === 'kaydirici' ? { v: 60, d: '%60' } : st); }
    }
    const zamanYaz = sn => `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`;
    const sec = (veri, ad, liste, secilen, bos) => `<select data-e="${veri}" aria-label="${esc(ad)}">${bos ? `<option value="">${esc(bos)}</option>` : ''}${liste.map(([v, a]) => `<option value="${esc(v)}" ${String(v) === String(secilen ?? '') ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>`;
    function eylemForm(e, i, alan) {
      const d = D(), O = d.obs || {}, sahneler = (O.sahneler || []).map(a => [a, a]), p = `${alan}:${i}`;
      const m = MODLU.includes(e.tur) && taslak.tus.tip !== 'tut' ? sec(`mod:${p}`, 'Ne yapsın', Object.entries(MOD), e.mod || 'degistir') : '';
      const obsYok = '<div class="uyari">OBS bağlı değil. Bağlanınca seçebilirsin.</div>';
      switch (e.tur) {
        case 'sahne': return O.bagli ? sec(`sahne:${p}`, 'Sahne', sahneler, e.sahne, 'Sahne seç') : obsYok;
        case 'kaynak': {
          if (!O.bagli) return obsYok;
          if (e.sahne && !kaynakOn[e.sahne]) gonder({ t: 'deckKaynaklar', sahne: e.sahne });
          const kl = (kaynakOn[e.sahne] || []).map(a => [a, a]); if (e.kaynak && !kl.some(x => x[0] === e.kaynak)) kl.push([e.kaynak, e.kaynak]);
          return `<div class="iki">${sec(`sahne:${p}`, 'Sahne', sahneler, e.sahne, 'Sahne seç')}${sec(`kaynak:${p}`, 'Kaynak', kl, e.kaynak, e.sahne ? 'Kaynak seç' : 'Önce sahne')}</div>${m}`;
        }
        case 'sustur': { const l = (O.ses || []).map(x => [x.ad, x.ad]); if (e.ad && !l.some(x => x[0] === e.ad)) l.push([e.ad, e.ad]); return O.bagli ? sec(`ad:${p}`, 'Ses kaynağı', l, e.ad, 'Ses kaynağı seç') + m : obsYok; }
        case 'ses': return (d.sesler || []).length ? sec(`id:${p}`, 'Ses', d.sesler.map(x => [x.id, `${x.ikon || ''} ${x.ad}`.trim()]), e.id, 'Ses seç') : '<div class="uyari">Ses panosunda ses yok.</div>';
        case 'oyun': return sec(`oyun:${p}`, 'Oyun', (d.oyunlar || []).map(x => [x.id, x.ad]), e.oyun, 'Oyun ya da widget seç') + m;
        case 'aksiyon': { const oy = (d.oyunlar || []).filter(x => x.aksiyonlar.length), x = oy.find(z => z.id === e.oyun); return `<div class="iki">${sec(`oyun:${p}`, 'Oyun', oy.map(z => [z.id, z.ad]), e.oyun, 'Oyun seç')}${sec(`aksiyon:${p}`, 'Düğme', x ? x.aksiyonlar.map(a => [a.id, a.ad]) : [], e.aksiyon, x ? 'Düğme seç' : 'Önce oyun')}</div>`; }
        case 'ekran': return sec(`id:${p}`, 'Ekran', Object.entries(EKRAN).map(([k2, v]) => [k2, v[0]]), e.id || 'ara');
        case 'yaz': return `<input data-e="metin:${p}" maxlength="500" placeholder="Mesaj ya da /komut" value="${esc(e.metin || '')}" autocomplete="off">`;
        case 'bekle': return `<input data-e="sn:${p}" type="number" min="0.1" max="30" step="0.1" inputmode="decimal" value="${esc(e.sn || 1)}" aria-label="Saniye">`;
        case 'link': return `<input data-e="url:${p}" type="url" maxlength="500" placeholder="https://kick.com/…" value="${esc(e.url || '')}" autocomplete="off" inputmode="url">`;
        case 'kisayol': return `<div class="dkx-kisayol"><input data-e="kombo:${p}" maxlength="40" placeholder="Ör. Ctrl+Shift+M" value="${esc(e.kombo || '')}" autocomplete="off" autocapitalize="off"${MASA ? ' readonly' : ''}>${MASA ? `<button type="button" class="dkx-dugme" data-kaydet-kombo="${p}">${ik('keyboard', 15)}Tuşlara bas</button>` : ''}</div><div class="dkx-ipucu sol">Bilgisayarda o an öndeki pencereye ve genel kısayollara (ör. Discord) gider. Yalnız Windows.</div>`;
        case 'uygulama': { const l = (d.uygulamalar || []).map(u => [u.id, u.var ? u.ad : `${u.ad} (bu bilgisayarda yok)`]); return (l.length ? sec(`id:${p}`, 'Uygulama', l, e.id, 'Uygulama seç') : '') + (MASA ? `<button type="button" class="dkx-dugme" data-uyg-ekle="${i}">${ik('plus', 15)}Uygulama ekle</button>` : l.length ? '' : '<div class="uyari">Uygulamaları bilgisayardaki Chatpark\'ta Deck sayfasından ekle.</div>'); }
        case 'sayfa': return sec(`id:${p}`, 'Sayfa', (K().sayfalar || []).filter(x => !x.gizli && x.profil === profil()).map(x => [x.id, x.ad]), e.id, 'Sayfa seç');
        case 'baskin': case 'kayit': return m;
      }
      return '';
    }
    const eylemListe = (t, alan) => t[alan].map((e, i) => `<div class="dkx-eylem" data-i="${i}" data-alan="${alan}"><div class="dkx-eylem-bas">${t[alan].length > 1 ? `<button type="button" class="dkx-tut" aria-label="Sürükleyerek sırala">${ik('grip-vertical', 16)}</button>` : ''}<span class="ei">${ik(TUR[e.tur][1], 15)}</span><span>${esc(TUR[e.tur][0])}</span><button type="button" data-ey-sil="${alan}:${i}" aria-label="Kaldır">${ik('x', 16)}</button></div>${eylemForm(e, i, alan)}</div>`).join('') + (t[alan].length < 12 ? `<button type="button" class="dkx-eylem-ekle" data-dz="eylemEkle" data-alan="${alan}">${ik('plus', 16)}Eylem ekle</button>` : '');
    const anahtar = (veri, acik, yazi, alt) => `<label class="dkx-satir"><span>${yazi}${alt ? `<small>${alt}</small>` : ''}</span><span class="dkx-anahtar"><input type="checkbox" data-t="${veri}" ${acik ? 'checked' : ''}><span></span></span></label>`;
    let gorTab = 'simge';
    const acikBolum = {};
    function duzHtml() {
      const T = taslak, t = T.tus, tip = t.tip || 'normal';
      if (!gorTab || (gorTab === 'uygulama' && !t.eylemler.some(x => x.tur === 'uygulama'))) gorTab = 'simge';
      if (t.resim && gorTab === 'simge' && !t.emoji) gorTab = 'gorsel';
      const onIzleme = `<div class="${tusSinif(t, {})}" style="--r:${esc(t.renk || '#53fc18')};--k:84px">${tusIc(t, {})}</div>`;
      let ne = '';
      if (t.gosterge) ne = `<div class="dkx-bolum"><h4>Ne göstersin</h4>${sec('gosterge', 'Gösterge', Object.entries(GOSTERGE).map(([k2, v]) => [k2, v[0]]), t.gosterge)}<div class="dkx-ipucu sol">Canlı bilgiyi gösterir, basınca bir şey yapmaz.</div></div>`;
      else if (tip === 'kaydirici') { const l = ((D().obs || {}).ses || []).map(x => [x.ad, x.ad]); ne = `<div class="dkx-bolum"><h4>Hangi ses</h4>${(D().obs || {}).bagli ? sec('kaydirici', 'Ses kaynağı', l, t.kaydirici && t.kaydirici.ad, 'Ses kaynağı seç') : '<div class="uyari">OBS bağlı değil.</div>'}<div class="dkx-ipucu sol">Tuşun üstünde parmağını sağa-sola kaydırınca ses açılır-kısılır; dokununca sessize alınır.</div></div>`; }
      else if (tip === 'zamanlayici') { const sn = t.zamanlayici.sn; ne = `<div class="dkx-bolum"><h4>Süre</h4><div class="iki dkx-iki"><label>Dakika<input type="number" min="0" max="1440" inputmode="numeric" data-zaman="dk" value="${Math.floor(sn / 60)}"></label><label>Saniye<input type="number" min="0" max="59" inputmode="numeric" data-zaman="sn" value="${sn % 60}"></label></div><div class="dkx-ipucu sol">Basınca geri sayım başlar, tekrar basınca (ya da basılı tutunca) durur.</div></div><div class="dkx-bolum"><h4>Süre bitince</h4>${eylemListe(t, 'eylemler')}</div>`; }
      else if (tip === 'sayac') ne = `<div class="dkx-bolum"><h4>Sayaç</h4><div class="dkx-sayac"><button type="button" class="dkx-dugme" data-sayac="eksi" aria-label="Bir azalt">${ik('minus', 16)}</button><b>${esc(((K().durum || {})[t.id] || {}).d || '0')}</b><button type="button" class="dkx-dugme" data-sayac="arti" aria-label="Bir artır">${ik('plus', 16)}</button><button type="button" class="dkx-dugme" data-sayac="sifirla">${ik('rotate-ccw', 15)}Sıfırla</button></div>
        <label>Her basışta artış<input type="number" min="1" max="1000" inputmode="numeric" data-sayac-adim value="${t.sayac.adim || 1}"></label>
        <label>Değişince sohbete yaz (boş bırakabilirsin)<input data-sayac-sablon maxlength="200" placeholder="Ör. Ölüm sayısı: {sayi}" value="${esc(t.sayac.sablon || '')}"></label><div class="dkx-ipucu sol">Basınca artar, basılı tutunca azalır. {sayi} yerine güncel sayı yazılır.</div></div>`;
      else if (tip === 'klasor') ne = `<div class="dkx-bolum"><h4>Klasör</h4><div class="dkx-ipucu sol">Dokununca içi açılır; içine dilediğin tuşları koy. Geri dönmek için üstteki geri düğmesine bas.</div><button type="button" class="dkx-dugme" data-dz="klasorAc">${ik('folder', 15)}Klasörü aç</button></div>`;
      else if (tip === 'tut') ne = `<div class="dkx-bolum"><h4>Basılı tuttukça açık</h4>${eylemListe(t, 'eylemler')}<div class="dkx-ipucu sol">Ses, kaynak ve oyunlar basınca açılır, bırakınca kapanır. Bas-konuş için mikrofonu seç.</div></div>`;
      else {
        ne = `<div class="dkx-bolum"><h4>Basınca</h4>${eylemListe(t, 'eylemler')}${t.eylemler.length > 1 ? `<div class="dkx-sekmeler">${[['sirayla', 'Sırayla'], ['ayni', 'Aynı anda'], ['dongu', 'Her basışta sıradaki']].map(([k2, a]) => `<button type="button" data-sira="${k2}" class="${(t.sira || 'sirayla') === k2 ? 'secili' : ''}">${a}</button>`).join('')}</div>` : ''}</div>`;
        ne += `<details class="dkx-bolum dkx-ac" data-bolum="uzun"${acikBolum.uzun || t.uzun.length ? ' open' : ''}><summary><h4>Basılı tutunca${t.uzun.length ? ` (${t.uzun.length})` : ''}</h4></summary><div class="dkx-ipucu sol">${MASA ? 'Telefonda tuşa basılı tutunca bunlar çalışır.' : 'Tuşa basılı tutunca düzenleyici yerine bunlar çalışır (düzenlemek için kalem düğmesini kullan).'}</div>${eylemListe(t, 'uzun')}</details>`;
      }
      const uygVar = t.eylemler.some(x => x.tur === 'uygulama'), ui = uygIkon(t);
      const sekme = [['simge', 'Simge', 'shapes'], ...(uygVar ? [['uygulama', 'Uygulama', 'app-window']] : []), ['emoji', 'Emoji', 'smile'], ['gorsel', 'Görsel', 'image']];
      let gorIc = '';
      if (gorTab === 'simge') gorIc = `<div class="dkx-simgeler">${SIMGELER.map(a => `<button type="button" data-simge="${a}" class="${!t.emoji && !t.resim && t.ikon === a ? 'secili' : ''}" aria-label="${a}">${ik(a, 20)}</button>`).join('')}</div>`;
      if (gorTab === 'uygulama') gorIc = `<div class="dkx-resim">${ui ? `<img src="${esc(ui)}" alt="">` : ik('app-window', 28)}<button type="button" class="dkx-dugme${t.ikon === 'uygulama' && !t.emoji && !t.resim ? ' ana' : ''}" data-simge="uygulama">Uygulamanın simgesini kullan</button></div>`;
      if (gorTab === 'emoji') gorIc = `<input data-t="emoji" maxlength="8" placeholder="Bir emoji yaz ya da yapıştır" value="${esc(t.emoji)}"><div class="dkx-simgeler">${['🎮', '🎤', '🔇', '🎵', '🔊', '📢', '💬', '⭐', '🔥', '💎', '🎁', '🏆', '⚔️', '🎯', '☕', '🍕', '😂', '😎', '👋', '❤️', '✅', '⛔', '⏸️', '▶️', '📸', '🎬', '🌙', '⚡', '💀', '🧠'].map(x => `<button type="button" data-emoji="${x}" class="${t.emoji === x ? 'secili' : ''}" style="font-size:20px">${x}</button>`).join('')}</div>`;
      if (gorTab === 'gorsel') gorIc = `<div class="dkx-resim">${t.resim ? `<img src="${esc(t.resim)}" alt="">` : ''}<button type="button" class="dkx-dugme" data-resim="yukle">${ik('upload', 16)}${t.resim ? 'Görseli değiştir' : 'Görsel yükle'}</button>${t.resim ? `<button type="button" class="dkx-dugme" data-resim="kaldir">${ik('x', 15)}Kaldır</button>` : ''}</div><div class="dkx-ipucu sol">PNG, JPG ya da hareketli GIF (en fazla 250 KB).</div>${t.resim ? anahtar('tamResim', t.tamResim, 'Görsel tüm tuşu kaplasın') : ''}`;
      const renkVar = RENKLER.includes(t.renk), b = t.boyut, ikinci = t.ikinci || null;
      const ikinciBolum = !t.gosterge && tip !== 'klasor' && tip !== 'sayac' ? `<details class="dkx-bolum dkx-ac" data-bolum="ikinci"${acikBolum.ikinci || ikinci ? ' open' : ''}><summary><h4>Açık/kapalı görünümü</h4></summary>
        ${anahtar('ikinciAcik', !!ikinci, 'Durum değişince farklı görünsün', t.eylemler.some(e => e.tur === 'sustur') ? 'Ses kapalıyken bu görünüm kullanılır' : 'Açıkken (ör. kayıt sürerken, sahne yayındayken) bu görünüm kullanılır')}
        ${ikinci ? `<label>O durumdaki ad<input data-ik2="ad" maxlength="24" value="${esc(ikinci.ad || '')}" placeholder="Ör. Mikrofon kapalı"></label>
          <div class="dkx-simgeler kisa">${['mic-off', 'volume-x', 'eye-off', 'square', 'pause', 'circle-dot', 'lock', 'moon', 'ban', 'check'].map(a => `<button type="button" data-ik2-simge="${a}" class="${ikinci.ikon === a ? 'secili' : ''}" aria-label="${a}">${ik(a, 20)}</button>`).join('')}</div>
          <div class="dkx-renkler">${RENKLER.map(r => `<button type="button" data-ik2-renk="${r}" class="${ikinci.renk === r ? 'secili' : ''}" style="background:${r}" aria-label="${r}"></button>`).join('')}</div>
          <button type="button" class="dkx-dugme" data-dz="onizIkinci">${ik(T.onizIkinci ? 'eye-off' : 'eye', 15)}${T.onizIkinci ? 'Normal görünümü göster' : 'Bu görünümü önizle'}</button>` : ''}</details>` : '';
      return `<div class="dkx-onizle">${onIzleme}<label>Tuşun adı<input data-t="ad" maxlength="24" value="${esc(t.ad)}" placeholder="Ad yaz ya da boş bırak"></label></div>
        ${ne}
        <div class="dkx-bolum"><h4>Görünüm</h4>
          ${t.gosterge ? '' : `<div class="dkx-sekmeler" role="tablist">${sekme.map(([k2, a, i2]) => `<button type="button" data-gor="${k2}" class="${gorTab === k2 ? 'secili' : ''}">${ik(i2, 14)}${a}</button>`).join('')}</div>${gorIc}`}
          <div class="dkx-renkler">${RENKLER.map(r => `<button type="button" data-renk="${r}" class="${t.renk === r ? 'secili' : ''}" style="background:${r}" aria-label="${r}"></button>`).join('')}<label class="ozel" title="Özel renk" style="${!renkVar ? 'box-shadow:0 0 0 2px #12151c,0 0 0 4px #eef1f7' : ''}"><input type="color" data-t="renk" value="${esc(t.renk || '#53fc18')}" aria-label="Özel renk"></label></div>
          <div class="dkx-sekmeler"><button type="button" data-stil="sade" class="${t.stil !== 'dolu' ? 'secili' : ''}">Sade</button><button type="button" data-stil="dolu" class="${t.stil === 'dolu' ? 'secili' : ''}">Renkli</button></div>
          <label>Tuş boyutu<div class="dkx-sekmeler">${[[1, 1, '1×1'], [2, 1, '2×1'], [1, 2, '1×2'], [2, 2, '2×2']].map(([g, y, a]) => `<button type="button" data-boyut="${g}x${y}" class="${b.g === g && b.y === y ? 'secili' : ''}">${a}</button>`).join('')}</div></label>
          ${anahtar('etiket', t.etiket !== false, 'Adı tuşta göster')}
          ${t.etiket !== false ? `<div class="iki dkx-iki"><label>Yazı yeri<div class="dkx-sekmeler"><button type="button" data-yazi-konum="alt" class="${t.yazi.konum !== 'ust' ? 'secili' : ''}">Altta</button><button type="button" data-yazi-konum="ust" class="${t.yazi.konum === 'ust' ? 'secili' : ''}">Üstte</button></div></label><label>Yazı boyutu<div class="dkx-sekmeler">${[['k', 'Küçük'], ['o', 'Orta'], ['b', 'Büyük']].map(([k2, a]) => `<button type="button" data-yazi-boyut="${k2}" class="${(t.yazi.boyut || 'o') === k2 ? 'secili' : ''}">${a}</button>`).join('')}</div></label></div>` : ''}
        </div>
        ${ikinciBolum}
        ${t.gosterge || tip === 'klasor' ? '' : `<div class="dkx-bolum"><h4>Güvenlik</h4>${anahtar('onay', t.onay, 'Basınca önce sor', 'Yanlışlıkla basılmasın (ör. kayıt, baskın koruması)')}</div>`}
        ${T.yeni && !MASA ? '' : `<div class="dkx-alt-dugmeler">${MASA ? `<button type="button" class="dkx-dugme" data-dz="calistir">${ik(tip === 'klasor' ? 'folder' : 'play', 15)}${tip === 'klasor' ? 'Aç' : 'Çalıştır'}</button>` : ''}<button type="button" class="dkx-dugme" data-dz="cogalt">${ik('copy', 15)}Çoğalt</button><button type="button" class="dkx-dugme tehlike" data-dz="sil">${ik('trash-2', 15)}Sil</button></div>`}`;
    }
    function duzCiz() {
      const el = MASA ? yan.querySelector('.dkx-duz') : document.getElementById('dkxDuz'); if (!el || !taslak) return;
      const kap = MASA ? yan : el.closest('.dkx-yaprak-ic'), y = kap ? kap.scrollTop : 0;
      el.innerHTML = duzHtml(); if (kap) kap.scrollTop = y;
    }
    // düzenleyici olayları (telefonda katmanda, bilgisayarda yan panelde)
    document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('.dkx-duz details[data-bolum]')) acikBolum[d.dataset.bolum] = d.open; }, true);
    document.addEventListener('input', e => {
      if (!taslak || !e.target.closest('.dkx-duz')) return;
      const g = e.target, t = taslak.tus;
      if (g.dataset.t === 'ad') { t.ad = g.value; taslak.otoAd = !g.value.trim(); degisti(); }
      if (g.dataset.t === 'emoji') { t.emoji = g.value.trim(); if (t.emoji) t.resim = ''; degisti(); }
      if (g.dataset.t === 'renk') { t.renk = g.value; degisti(); }
      if (g.dataset.ik2 === 'ad') { t.ikinci.ad = g.value; degisti(); }
      if (g.dataset.zaman) { const k2 = document.querySelector('.dkx-duz [data-zaman="dk"]'), s2 = document.querySelector('.dkx-duz [data-zaman="sn"]'); t.zamanlayici.sn = Math.max(5, (Number(k2.value) || 0) * 60 + Math.min(59, Number(s2.value) || 0)); degisti(); }
      if (g.matches('[data-sayac-sablon]')) { t.sayac.sablon = g.value; degisti(); }
      if (g.matches('[data-sayac-adim]')) { t.sayac.adim = Math.max(1, Number(g.value) || 1); degisti(); }
      if (g.dataset.e && /^(metin|sn|url|kombo):/.test(g.dataset.e)) { const [a, alan, i] = g.dataset.e.split(':'); t[alan][i][a] = a === 'sn' ? Number(g.value) || 1 : g.value; if (a === 'url' || a === 'kombo') otoAd(); degisti(); }
    });
    document.addEventListener('change', e => {
      if (!taslak || !e.target.closest('.dkx-duz')) return;
      const g = e.target, t = taslak.tus;
      if (g.dataset.t === 'renk') { t.renk = g.value; duzCiz(); degisti(); return; }
      if (['onay', 'etiket', 'tamResim'].includes(g.dataset.t)) { t[g.dataset.t] = g.checked; if (g.dataset.t === 'etiket') duzCiz(); degisti(); return; }
      if (g.dataset.t === 'ikinciAcik') { const ses = t.eylemler.some(x => x.tur === 'sustur'); t.ikinci = g.checked ? { ad: '', ikon: ses ? (KAPALI_SIMGE[t.ikon] || 'volume-x') : t.eylemler.some(x => x.tur === 'kayit') ? 'square' : '', emoji: '', renk: ses || t.eylemler.some(x => x.tur === 'kayit') ? '#ff4d5e' : '' } : null; taslak.onizIkinci = g.checked; duzCiz(); degisti(); return; }
      if (g.dataset.e === 'gosterge') { const eski = GOSTERGE[t.gosterge][0]; t.gosterge = g.value; if (!t.ad || t.ad === eski) t.ad = GOSTERGE[g.value][0]; duzCiz(); degisti(); return; }
      if (g.dataset.e === 'kaydirici') { const eski = t.kaydirici.ad; t.kaydirici = { ad: g.value }; if (taslak.otoAd || !t.ad || t.ad === TIP.kaydirici[0] || t.ad === eski) t.ad = g.value.slice(0, 24); duzCiz(); degisti(); return; }
      if (g.dataset.e && /^\w+:\w+:\d+$/.test(g.dataset.e) && !/^(metin|sn|url|kombo):/.test(g.dataset.e)) {
        const [a, alan, i] = g.dataset.e.split(':'), ey = t[alan][i]; ey[a] = g.value;
        if (a === 'sahne' && ey.tur === 'kaynak') { ey.kaynak = ''; if (!kaynakOn[g.value]) gonder({ t: 'deckKaynaklar', sahne: g.value }); }
        if (a === 'oyun' && ey.tur === 'aksiyon') ey.aksiyon = '';
        if (alan === 'eylemler' && Number(i) === 0 && a !== 'mod') otoAd();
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
      const sr = e.target.closest('[data-sira]'); if (sr) { t.sira = sr.dataset.sira; duzCiz(); degisti(); return; }
      const bo = e.target.closest('[data-boyut]'); if (bo) {
        const [g, y] = bo.dataset.boyut.split('x').map(Number), k = K(), P = K().sayfalar.find(p => p.id === taslak.sayfa) || sayfaAl(), i = taslak.yer, sa = Math.floor(i / k.sutun), su = i % k.sutun;
        // büyük tuş yanındaki yerleri kaplar: o yerler boş ve ızgaranın içinde olmalı
        if (su + g > k.sutun || sa + y > k.satir) return tost('Bu boyut ızgaraya sığmıyor; tuşu sola ya da yukarı taşı', { hata: true });
        for (let a = 0; a < y; a++) for (let c = 0; c < g; c++) { if (!a && !c) continue; const j = (sa + a) * k.sutun + su + c; if (P.tuslar[j]) return tost('Yanındaki yer dolu; önce o tuşu taşı', { hata: true }); }
        t.boyut = { g, y }; duzCiz(); degisti(); if (!MASA && (g > 1 || y > 1)) tost('Büyük tuş yanındaki yerleri kaplar; o yerler boş olmalı'); return; }
      const yk = e.target.closest('[data-yazi-konum]'); if (yk) { t.yazi.konum = yk.dataset.yaziKonum; duzCiz(); degisti(); return; }
      const yb = e.target.closest('[data-yazi-boyut]'); if (yb) { t.yazi.boyut = yb.dataset.yaziBoyut; duzCiz(); degisti(); return; }
      const i2 = e.target.closest('[data-ik2-simge]'); if (i2) { t.ikinci.ikon = i2.dataset.ik2Simge; t.ikinci.emoji = ''; taslak.onizIkinci = true; duzCiz(); degisti(); return; }
      const r2 = e.target.closest('[data-ik2-renk]'); if (r2) { t.ikinci.renk = r2.dataset.ik2Renk; taslak.onizIkinci = true; duzCiz(); degisti(); return; }
      const sy = e.target.closest('[data-sayac]'); if (sy) { const k2 = sy.dataset.sayac; gonder({ t: 'deck', id: t.id, uzun: k2 === 'eksi', sifirla: k2 === 'sifirla' }); return; }
      const kk = e.target.closest('[data-kaydet-kombo]'); if (kk) return komboKaydet(kk);
      const rs = e.target.closest('[data-resim]'); if (rs) { if (rs.dataset.resim === 'kaldir') { t.resim = ''; t.tamResim = false; } else { const d = await resimSec({ gif: true }); if (!d || !taslak) return; taslak.tus.resim = d; taslak.tus.emoji = ''; } duzCiz(); degisti(); return; }
      const es = e.target.closest('[data-ey-sil]'); if (es) { const [alan, i] = es.dataset.eySil.split(':'); t[alan].splice(Number(i), 1); duzCiz(); degisti(); return; }
      const ue = e.target.closest('[data-uyg-ekle]'); if (ue) { uygAc('eylem', Number(ue.dataset.uygEkle)); return; }
      const dz = e.target.closest('[data-dz]'); if (!dz) return;
      const k2 = dz.dataset.dz;
      if (k2 === 'eylemEkle') { const alan = dz.dataset.alan || 'eylemler'; if (MASA) { yanKutuphane = 'eylem'; yanAlan = alan; yanCiz(); } else secici({ amac: 'eylem', alan, kapat: () => acikDuzenleyici() }); return; }
      if (k2 === 'onizIkinci') { taslak.onizIkinci = !taslak.onizIkinci; duzCiz(); return; }
      if (k2 === 'calistir' || k2 === 'klasorAc') { const g = tusBul(t.id), yer = taslak.yer; if (g) { if (!MASA) { taslak = null; katmanKapat(); } bas(g, yer); } return; }
      if (k2 === 'cogalt') { kaydet({ islem: 'cogalt', sayfa: taslak.sayfa, yer: taslak.yer }); tost('Tuş çoğaltıldı'); if (!MASA) { taslak = null; katmanKapat(); } return; }
      if (k2 === 'sil') { tusSil(taslak.yer); taslak = null; katmanKapat(); if (MASA) { secili = null; ciz(); } return; }
    });
    // bilgisayarda kısayolu tuşlara basarak kaydet
    function komboKaydet(btn) {
      const [alan, i] = btn.dataset.kaydetKombo.split(':');
      const g = btn.parentElement.querySelector('input'); g.value = 'Tuşlara bas…'; btn.classList.add('ana');
      const dinle = ev => {
        ev.preventDefault(); ev.stopPropagation();
        if (['Control', 'Shift', 'Alt', 'Meta'].includes(ev.key)) return;
        document.removeEventListener('keydown', dinle, true); btn.classList.remove('ana');
        if (ev.key === 'Escape') { duzCiz(); return; }
        const ad = { ' ': 'Space', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', PageUp: 'PgUp', PageDown: 'PgDn', Delete: 'Delete', Insert: 'Insert', Backspace: 'Backspace', Enter: 'Enter', Tab: 'Tab', Home: 'Home', End: 'End', MediaPlayPause: 'MediaPlay', MediaTrackNext: 'MediaNext', MediaTrackPrevious: 'MediaPrev', AudioVolumeUp: 'VolUp', AudioVolumeDown: 'VolDown', AudioVolumeMute: 'VolMute' }[ev.key] || (/^F\d{1,2}$/.test(ev.key) ? ev.key : /^Key[A-Z]$/.test(ev.code) ? ev.code.slice(3) : /^Digit\d$/.test(ev.code) ? ev.code.slice(5) : null);
        if (!ad) { tost('Bu tuş kullanılamıyor', { hata: true }); duzCiz(); return; }
        const kombo = [ev.ctrlKey && 'Ctrl', ev.shiftKey && 'Shift', ev.altKey && 'Alt', ad].filter(Boolean).join('+');
        taslak.tus[alan][i].kombo = kombo; otoAd(); duzCiz(); degisti();
      };
      document.addEventListener('keydown', dinle, true);
    }

    // ---------- bilgisayar: sağ panel ----------
    let yanKutuphane = null, yanAra = '', yanAlan = 'eylemler';
    function yanCiz() {
      if (!MASA || !yan) return;
      const P = sayfaAl(), t = secili != null && !coklu.size ? P.tuslar[secili] : null;
      if (coklu.size > 1) {
        taslak = null; yan.dataset.tus = '';
        if (yan.dataset.mod === 'coklu' + [...coklu].join(',')) return;
        yan.dataset.mod = 'coklu' + [...coklu].join(',');
        const digerleri = gorunenler().filter(p => p.id !== P.id);
        yan.innerHTML = `<div class="dkm-bas"><div><h2>${coklu.size} tuş seçili</h2><p>Hepsine birden uygula.</p></div><button type="button" class="dkx-arac" data-yan="kapat" aria-label="Seçimi bırak">${ik('x', 17)}</button></div>
          <div class="dkx-duz dkx-toplu"><div class="dkx-bolum"><h4>Renk</h4><div class="dkx-renkler">${RENKLER.map(r => `<button type="button" data-toplu-renk="${r}" style="background:${r}" aria-label="${r}"></button>`).join('')}</div></div>
          <div class="dkx-bolum"><h4>Stil</h4><div class="dkx-sekmeler"><button type="button" data-toplu-stil="sade">Sade</button><button type="button" data-toplu-stil="dolu">Renkli</button></div></div>
          <div class="dkx-bolum"><h4>Ad</h4><div class="dkx-sekmeler"><button type="button" data-toplu-etiket="1">Adları göster</button><button type="button" data-toplu-etiket="0">Gizle</button></div></div>
          ${digerleri.length ? `<div class="dkx-bolum"><h4>Başka sayfaya taşı</h4><div class="dkx-kat-l">${digerleri.map(p => `<button type="button" class="dkx-oge" data-toplu-tasi="${esc(p.id)}" style="--r:#8b93a7"><span class="oi">${ik('layers', 16)}</span><span data-cevirme>${esc(p.ad)}</span></button>`).join('')}</div></div>` : ''}
          <button type="button" class="dkx-dugme tehlike tam" data-toplu-sil>${ik('trash-2', 15)}${coklu.size} tuşu sil</button></div>`;
        return;
      }
      if (t && yanKutuphane !== 'eylem') {
        if (!taslak || taslak.yer !== secili || taslak.sayfa !== P.id || taslak.tus.id !== t.id) taslak = { sayfa: P.id, yer: secili, yeni: false, tus: tamamla(JSON.parse(JSON.stringify(t))), otoAd: false };
        if (!yan.querySelector('.dkx-duz') || yan.dataset.tus !== t.id) { yan.dataset.tus = t.id; yan.dataset.mod = ''; yan.innerHTML = `<div class="dkm-bas"><h2>${t.tip && t.tip !== 'normal' ? esc(TIP[t.tip][0]) : t.gosterge ? 'Gösterge' : 'Tuş'}</h2><button type="button" class="dkx-arac" data-yan="kapat" aria-label="Kapat">${ik('x', 17)}</button></div><div class="dkx-duz"></div>`; duzCiz(); }
        else if (t.tip === 'sayac') { const b = yan.querySelector('.dkx-sayac b'); if (b) b.textContent = ((K().durum || {})[t.id] || {}).d || '0'; }
        return;
      }
      if (yanKutuphane === 'eylem' && !taslak) yanKutuphane = null;
      yan.dataset.tus = '';
      const baslik = yanKutuphane === 'eylem' ? 'Eylem ekle' : secili != null ? 'Bu yere ne gelsin?' : 'Eylemler';
      const alt = yanKutuphane === 'eylem' ? 'Seçtiğin eylem tuşa eklenir.' : secili != null ? 'Tıkla ya da tuş yerine sürükle.' : 'Bir öğeyi tuş yerine sürükle ya da boş bir yere tıklayıp seç.';
      if (!yan.querySelector('#dkxYanKut') || yan.dataset.mod !== String(yanKutuphane) + secili) {
        yan.dataset.mod = String(yanKutuphane) + secili;
        yan.innerHTML = `<div class="dkm-bas"><div><h2>${esc(baslik)}</h2><p>${esc(alt)}</p></div>${yanKutuphane === 'eylem' ? `<button type="button" class="dkx-arac" data-yan="geri" aria-label="Geri">${ik('arrow-left', 17)}</button>` : ''}</div>
          <div class="dkx-secici"><label class="ara">${ik('search', 16)}<input id="dkxYanAra" placeholder="Ara: sahne, mikrofon, Valorant…" autocomplete="off" value="${esc(yanAra)}"></label><div id="dkxYanKut" data-amac="${yanKutuphane === 'eylem' ? 'eylem' : 'tus'}">${kutuphaneHtml(yanKutuphane === 'eylem' ? 'eylem' : 'tus', yanAra)}</div></div>`;
      }
    }
    if (MASA) {
      yan.addEventListener('input', e => { if (e.target.id === 'dkxYanAra') { yanAra = e.target.value; yan.querySelector('#dkxYanKut').innerHTML = kutuphaneHtml(yanKutuphane === 'eylem' ? 'eylem' : 'tus', yanAra); } });
      yan.addEventListener('click', e => {
        const y = e.target.closest('[data-yan]'); if (y) { if (y.dataset.yan === 'kapat') { secili = null; coklu.clear(); taslak = null; ciz(); } else { yanKutuphane = null; yan.dataset.tus = ''; yanCiz(); } return; }
        const P = sayfaAl(), yerler = [...coklu];
        const tr = e.target.closest('[data-toplu-renk]'); if (tr) return kaydet({ islem: 'toplu', sayfa: P.id, yerler, renk: tr.dataset.topluRenk });
        const ts = e.target.closest('[data-toplu-stil]'); if (ts) return kaydet({ islem: 'toplu', sayfa: P.id, yerler, stil: ts.dataset.topluStil });
        const te = e.target.closest('[data-toplu-etiket]'); if (te) return kaydet({ islem: 'toplu', sayfa: P.id, yerler, etiket: te.dataset.topluEtiket === '1' });
        const tt = e.target.closest('[data-toplu-tasi]'); if (tt) { kaydet({ islem: 'topluTasi', sayfa: P.id, yerler, hedefSayfa: tt.dataset.topluTasi }, { geri: `${yerler.length} tuş taşındı` }); coklu.clear(); secili = null; return; }
        if (e.target.closest('[data-toplu-sil]')) return topluSil();
        if (e.target.closest('.dkx-duz')) return;
        const og = e.target.closest('[data-oge]');
        if (og) {
          if (yanKutuphane === 'eylem' && taslak) { sikKaydet(og.dataset.oge); taslak.tus[yanAlan].push(ogeEylem(og.dataset.oge)); otoAd(); yanKutuphane = null; yan.dataset.tus = ''; yanCiz(); degisti(); return; }
          let yer = secili != null && !P.tuslar[secili] ? secili : null;
          if (yer == null) { const n = K().sutun * K().satir, kap = kaplanan(P, K()); for (let i = 0; i < n; i++) if (!P.tuslar[i] && !kap.has(i)) { yer = i; break; } }
          if (yer == null) return tost('Bu sayfada boş yer yok', { hata: true });
          ogeBirak(og.dataset.oge, yer); return;
        }
        if (e.target.closest('[data-uyg-ekle]')) uygAc('yuva', secili);
      });
    }

    // ---------- kendi görseli ----------
    function resimSec(ops = {}) {
      return new Promise(coz => {
        const g = document.createElement('input'); g.type = 'file'; g.accept = 'image/*';
        g.onchange = () => {
          const f = g.files[0]; if (!f) return coz(null);
          // hareketli GIF olduğu gibi kalsın (küçükse)
          if (ops.gif && f.type === 'image/gif') { if (f.size > 250 * 1024) { tost('GIF en fazla 250 KB olabilir', { hata: true }); return coz(null); } const r = new FileReader(); r.onload = () => coz(String(r.result)); r.onerror = () => coz(null); return r.readAsDataURL(f); }
          const im = new Image(), u = URL.createObjectURL(f);
          im.onload = () => {
            const c = document.createElement('canvas'), x = c.getContext('2d');
            if (ops.arkaPlan) { const k = Math.min(1, 1280 / Math.max(im.width, im.height)); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); let d = c.toDataURL('image/jpeg', 0.78); if (d.length > 400000) d = c.toDataURL('image/jpeg', 0.6); return coz(d); }
            const n = 128, k = Math.max(n / im.width, n / im.height), w = im.width * k, h = im.height * k; c.width = c.height = n;
            x.imageSmoothingQuality = 'high'; x.drawImage(im, (n - w) / 2, (n - h) / 2, w, h); URL.revokeObjectURL(u);
            let d = c.toDataURL('image/webp', 0.86); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/png');
            if (d.length > 60000) d = c.toDataURL('image/jpeg', 0.8);
            coz(d);
          };
          im.onerror = () => { URL.revokeObjectURL(u); tost('Bu görsel açılamadı', { hata: true }); coz(null); }; im.src = u;
        };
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
      setTimeout(() => { const p = (K().sayfalar || []).find(x => x.tur === 'uygulama'); if (p) { cihaz.profil = p.profil; cihazKaydet(); sayfaId = p.id; secili = null; ciz(); } }, 450);
    }

    // ---------- sunucudan gelen ----------
    function mesaj(m) {
      if (m.t === 'deckTamam') flasId(m.id, 'ok');
      if (m.t === 'hata' && m.id) flasId(m.id, 'hata');
      // kayıt reddedildiyse düzenleyicideki taslak kayıtlı hâline döner
      if (m.t === 'hata' && !m.id && MASA && taslak) { taslak = null; if (yan) yan.dataset.tus = ''; setTimeout(ciz, 50); }
      if (m.t === 'deckKaynaklar') { kaynakOn[m.sahne] = m.l; if (taslak) duzCiz(); }
      if (m.t === 'uygulamaListe') { uygListe = m.l; uygCiz(); }
      if (m.t === 'uygulamaEklendi') uygEklendi(m.id);
      if (m.t === 'deckDisa') disaIndir(m.deck);
      if (m.t === 'durum') { if (uygHedef) uygCiz(); if (taslak && taslak.tus.tip === 'sayac') { const b = document.querySelector('.dkx-duz .dkx-sayac b'); if (b) b.textContent = ((K().durum || {})[taslak.tus.id] || {}).d || '0'; } }
    }
    return { ciz, mesaj, boyutla, tost, duzenMi: () => duzen };
  };
})();
