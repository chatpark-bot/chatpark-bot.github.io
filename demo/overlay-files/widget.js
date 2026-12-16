// Widget'ların ortak yardımcıları (HTML katmanı): konumlama, stil, emote/emoji, rozet, sayı.
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EMOTE = /\[emote:(\d+):([^\]]*)\]/g;
  const EMOJI = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*/gu;
  const emoteUrl = id => `https://files.kick.com/emotes/${id}/fullsize`;

  // Mesajı HTML'e çevirir: Kick emote'ları resim olur, gerisi güvenli metin
  function mesajHtml(metin) {
    let son = 0, html = '', m;
    const t = String(metin || '');
    EMOTE.lastIndex = 0;
    while ((m = EMOTE.exec(t))) {
      html += esc(t.slice(son, m.index));
      html += `<img class="cw-emote" src="${emoteUrl(m[1])}" alt="${esc(m[2])}" onerror="this.replaceWith(document.createTextNode(this.alt))">`;   // emote yüklenemezse adı yazılır
      son = m.index + m[0].length;
    }
    return html + esc(t.slice(son));
  }
  // Mesajdaki emote ve emojiler (sırasıyla): { tur: 'emote'|'emoji', anahtar, url?, metin? }
  function ifadeler(metin) {
    const t = String(metin || ''), l = [];
    let m; EMOTE.lastIndex = 0;
    while ((m = EMOTE.exec(t))) l.push({ tur: 'emote', anahtar: 'e' + m[1], url: emoteUrl(m[1]), ad: m[2], i: m.index });
    const duz = t.replace(EMOTE, s => ' '.repeat(s.length));
    for (const e of duz.matchAll(EMOJI)) l.push({ tur: 'emoji', anahtar: e[0], metin: e[0], i: e.index });
    return l.sort((a, b) => a.i - b.i);
  }
  const ifadeHtml = (f, boy) => f.tur === 'emote'
    ? `<img src="${f.url}" alt="" style="width:${boy}px;height:${boy}px;object-fit:contain">`
    : `<span style="font-size:${Math.round(boy * 0.86)}px;line-height:1">${esc(f.metin)}</span>`;

  // Ekrandaki yer: Overlay düzeni sayfasında sürüklenip taşındıysa oradaki konum ve ölçek (yalnız ana /overlay'de),
  // yoksa widget ayarındaki 9 hazır konum + kenar boşluğu + ölçek. varsayilan null: CSS'teki yer (ör. ekran ortası).
  const yerKayit = new Map();   // konumlanan kutu → [ayarlar, varsayılan]; yerleşim değişince yeniden uygulanır
  function yerlesimi(el) {
    const Y = window.CHATPARK_YERLESIM, k = el.closest && el.closest('[data-widget]');
    const y = Y && k && Y[k.dataset.widget];
    return y && Number.isFinite(Number(y.x)) && Number.isFinite(Number(y.y)) ? y : null;
  }
  function konum(el, S, varsayilan = 'sol-alt') {
    yerKayit.set(el, [S, varsayilan]);
    const st = el.style, y = yerlesimi(el);
    if (y) {
      st.position = 'absolute'; st.left = Number(y.x) + 'px'; st.top = Number(y.y) + 'px'; st.right = st.bottom = 'auto';
      st.transformOrigin = '0 0'; st.transform = `scale(${Number(y.scale) || 1})`;
      return;
    }
    if (varsayilan === null) { for (const k of ['position', 'left', 'top', 'right', 'bottom', 'transform', 'transformOrigin']) st[k] = ''; return; }
    const k = S.konum || varsayilan, b = Number(S.kenar ?? 40), o = Number(S.boyut) || 1;
    st.position = 'absolute'; st.left = st.right = st.top = st.bottom = 'auto';
    let tx = '0', ty = '0', ox = 'left', oy = 'top';
    if (/sol/.test(k)) st.left = b + 'px'; else if (/sag/.test(k)) { st.right = b + 'px'; ox = 'right'; } else { st.left = '50%'; tx = '-50%'; ox = 'center'; }
    if (/ust/.test(k)) st.top = b + 'px'; else if (/alt/.test(k)) { st.bottom = b + 'px'; oy = 'bottom'; } else { st.top = '50%'; ty = '-50%'; oy = 'center'; }
    st.transformOrigin = `${ox} ${oy}`;
    st.transform = `translate(${tx}, ${ty}) scale(${o})`;
  }
  function yerlesimUygula() { for (const [el, [S, v]] of yerKayit) { if (!el.isConnected) { yerKayit.delete(el); continue; } konum(el, S, v); } }
  // düzen editörü için: taşınabilir kutular ve yerleri
  const yerOgeleri = () => [...yerKayit.keys()].filter(el => el.isConnected).map(el => ({ id: (el.closest('[data-widget]') || {}).dataset?.widget, el }));
  const KONUMLAR = [
    { value: 'sol-ust', label: 'Sol üst' }, { value: 'ust', label: 'Üst orta' }, { value: 'sag-ust', label: 'Sağ üst' },
    { value: 'sol', label: 'Sol orta' }, { value: 'orta', label: 'Orta' }, { value: 'sag', label: 'Sağ orta' },
    { value: 'sol-alt', label: 'Sol alt' }, { value: 'alt', label: 'Alt orta' }, { value: 'sag-alt', label: 'Sağ alt' }
  ];

  const stiller = new Set();
  function stil(id, css) { if (stiller.has(id)) return; stiller.add(id); const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }

  // Kick rozetleri: küçük renkli simgeler
  const ROZET = {
    broadcaster: ['#ff4d5e', '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'],
    moderator: ['#3ddc84', '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>'],
    vip: ['#ff7ad9', '<path d="M6 3h12l4 6-10 13L2 9Z"/>'],
    founder: ['#ffcc3d', '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/>'],
    og: ['#4cc2ff', '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>'],
    subscriber: ['#b36bff', '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>']
  };
  function rozetHtml(badges) {
    return (badges || []).filter(b => ROZET[b]).map(b => `<span class="cw-rozet" style="background:${ROZET[b][0]}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ROZET[b][1]}</svg></span>`).join('');
  }

  // Ad rengi yoksa addan sabit bir renk
  const RENKLER = ['#53fc18', '#ffd400', '#ff7ad9', '#7ad3ff', '#ffb347', '#b28dff', '#ff6b6b', '#4ee6c1'];
  function adRengi(ad, renk) {
    if (renk && /^#[0-9a-f]{6}$/i.test(renk)) return renk;
    let h = 0; for (const c of String(ad || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return RENKLER[h % RENKLER.length];
  }
  const sayi = n => Math.round(Number(n) || 0).toLocaleString(window.CHATPARK_DIL === 'en' ? 'en-US' : 'tr-TR');
  const sure = sn => { sn = Math.max(0, Math.floor(sn)); const s = Math.floor(sn / 3600), d = Math.floor(sn / 60) % 60, n = sn % 60; return (s ? s + ':' + String(d).padStart(2, '0') : d) + ':' + String(n).padStart(2, '0'); };
  const cevir = t => (window.ChatparkCevir ? window.ChatparkCevir(t) : t);
  const sablon = (m, v) => String(m || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

  // Ortak görünüm: koyu cam kutu, açık kutu ya da kutusuz
  stil('cw-ortak', `
    .cw-emote { height: 1.6em; width: auto; vertical-align: middle; margin: -0.3em 0.05em; }
    .cw-rozet { display: inline-flex; width: 1.15em; height: 1.15em; border-radius: 0.3em; align-items: center; justify-content: center; margin-right: 0.25em; vertical-align: -0.18em; }
    .cw-rozet svg { width: 0.78em; height: 0.78em; }
    .cw-tema-koyu { background: rgba(12, 14, 20, .82); color: #fff; border: 1px solid rgba(255,255,255,.08); box-shadow: 0 10px 30px rgba(0,0,0,.35); }
    .cw-tema-acik { background: rgba(255, 255, 255, .94); color: #111318; box-shadow: 0 10px 30px rgba(0,0,0,.25); }
    .cw-tema-seffaf { background: transparent; color: #fff; text-shadow: 0 2px 4px rgba(0,0,0,.85), 0 0 2px rgba(0,0,0,.9); }
    .cw-tema-kick { background: #0b0e0f; color: #fff; border: 2px solid #53fc18; box-shadow: 0 0 24px rgba(83,252,24,.25); }
  `);

  // ---------- Ortak görünüm motoru: yazı tipi, renkler, opaklık, köşe, gölge, animasyonlar ----------
  // Widget'lar ayarları CSS değişkenlerine çevirir; temalar bu değişkenlerle çizilir.
  const GFONT = { 'Inter': 'Inter:wght@400;600;800', 'Poppins': 'Poppins:wght@400;600;800', 'Montserrat': 'Montserrat:wght@400;600;800', 'Nunito': 'Nunito:wght@400;700;900', 'Rubik': 'Rubik:wght@400;600;800', 'Roboto Condensed': 'Roboto+Condensed:wght@400;700', 'Oswald': 'Oswald:wght@400;600', 'Bebas Neue': 'Bebas+Neue', 'Space Grotesk': 'Space+Grotesk:wght@400;700', 'Fredoka': 'Fredoka:wght@400;600', 'Press Start 2P': 'Press+Start+2P', 'Lexend': 'Lexend:wght@400;700;800', 'Outfit': 'Outfit:wght@400;700;800',
    'Pixelify Sans': 'Pixelify+Sans:wght@400;700', 'Orbitron': 'Orbitron:wght@500;700;900', 'Rajdhani': 'Rajdhani:wght@500;700', 'Teko': 'Teko:wght@500;700', 'Russo One': 'Russo+One', 'Audiowide': 'Audiowide', 'Bangers': 'Bangers', 'M PLUS Rounded 1c': 'M+PLUS+Rounded+1c:wght@500;800', 'Creepster': 'Creepster', 'VT323': 'VT323', 'Quicksand': 'Quicksand:wght@500;700', 'Caveat': 'Caveat:wght@500;700', 'Exo 2': 'Exo+2:wght@500;800', 'Kanit': 'Kanit:wght@500;800', 'Black Ops One': 'Black+Ops+One', 'Silkscreen': 'Silkscreen', 'Chakra Petch': 'Chakra+Petch:wght@500;700', 'Righteous': 'Righteous', 'Cinzel': 'Cinzel:wght@600;800', 'Playfair Display': 'Playfair+Display:wght@600;800', 'Zen Dots': 'Zen+Dots' };
  const yuklenen = new Set();
  function fontYukle(ad) {
    if (!GFONT[ad] || yuklenen.has(ad)) return; yuklenen.add(ad);
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${GFONT[ad]}&display=swap`; document.head.appendChild(l);
  }
  const renkRgba = (hex, op) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return `rgba(12,14,20,${op})`; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${op})`; };
  const GOLGE = { yok: 'none', yumusak: '0 8px 24px rgba(0,0,0,.35)', guclu: '0 14px 34px rgba(0,0,0,.6), 0 2px 6px rgba(0,0,0,.5)', parlak: '0 0 18px var(--cw-vurgu), 0 0 4px var(--cw-vurgu)' };
  // S'deki ortak görünüm ayarlarını öğeye CSS değişkeni olarak yazar
  // bozuk ayar değeri (yanlış tür, geçersiz renk) widget'ı çökertmesin: geçerli değilse varsayılana düş
  const gecerliRenk = (x, yedek) => (typeof x === 'string' && /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([^;{}]*\)|[a-z]{3,20})$/i.test(x.trim()) ? x.trim() : yedek);
  const sayiYa = (x, yedek) => { const n = Number(x); return Number.isFinite(n) ? n : yedek; };
  function gorunumUygula(el, S, v = {}) {
    S = S || {};
    const font = String(S.yaziTipi || v.yaziTipi || 'Inter'); fontYukle(font);
    const st = el.style, op = Math.max(0, Math.min(100, sayiYa(S.arkaOpak ?? v.arkaOpak, 85))) / 100;
    st.setProperty('--cw-font', `'${font.replace(/['";{}]/g, '')}', Inter, system-ui, sans-serif`);
    st.setProperty('--cw-yazi', gecerliRenk(S.yaziRengi, gecerliRenk(v.yaziRengi, '#ffffff')));
    const arka = gecerliRenk(S.arkaRenk, gecerliRenk(v.arkaRenk, '#0c0e14'));
    st.setProperty('--cw-arka', renkRgba(arka, op));
    st.setProperty('--cw-arka-tam', arka);
    const vurgu = gecerliRenk(S.renk, gecerliRenk(v.renk, '#53fc18'));
    st.setProperty('--cw-vurgu', vurgu);
    st.setProperty('--cw-vurgu2', gecerliRenk(S.renk2, gecerliRenk(v.renk2, vurgu)));
    st.setProperty('--cw-kose', sayiYa(S.kose ?? v.kose, 14) + 'px');
    st.setProperty('--cw-golge', GOLGE[S.golge || v.golge || 'yumusak'] || GOLGE.yumusak);
    st.setProperty('--cw-kontur', S.kontur ? '0 0 2px #000, 0 2px 4px rgba(0,0,0,.9)' : 'none');
    st.fontFamily = 'var(--cw-font)';
  }
  // giriş / çıkış animasyonları (bütün widget'larda aynı adlar)
  stil('cw-anim', `
    .cw-gir-kay { animation: cwKay .42s cubic-bezier(.2,.8,.3,1) both; }
    .cw-gir-ust { animation: cwUst .42s cubic-bezier(.2,.8,.3,1) both; }
    .cw-gir-sol { animation: cwSol .45s cubic-bezier(.2,.8,.3,1) both; }
    .cw-gir-sag { animation: cwSag .45s cubic-bezier(.2,.8,.3,1) both; }
    .cw-gir-belir { animation: cwBelir .5s ease both; }
    .cw-gir-buyu { animation: cwBuyu .4s cubic-bezier(.3,1.4,.5,1) both; }
    .cw-gir-zipla { animation: cwZipla .7s cubic-bezier(.3,1.6,.5,1) both; }
    .cw-gir-cevir { animation: cwCevir .55s cubic-bezier(.2,.8,.3,1) both; transform-origin: left center; }
    .cw-cik-sol { animation: cwCikSol .45s ease forwards; } .cw-cik-sag { animation: cwCikSag .45s ease forwards; }
    .cw-cik-ust { animation: cwCikUst .45s ease forwards; } .cw-cik-belir { animation: cwCikBelir .5s ease forwards; } .cw-cik-kucul { animation: cwCikKucul .4s ease forwards; }
    @keyframes cwKay { from { opacity: 0; transform: translateY(28px); } }
    @keyframes cwUst { from { opacity: 0; transform: translateY(-28px); } }
    @keyframes cwSol { from { opacity: 0; transform: translateX(-70px); } }
    @keyframes cwSag { from { opacity: 0; transform: translateX(70px); } }
    @keyframes cwBelir { from { opacity: 0; } }
    @keyframes cwBuyu { from { opacity: 0; transform: scale(.6); } }
    @keyframes cwZipla { 0% { opacity: 0; transform: translateY(40px) scale(.9); } 60% { opacity: 1; transform: translateY(-8px) scale(1.02); } }
    @keyframes cwCevir { from { opacity: 0; transform: perspective(600px) rotateY(-70deg); } }
    @keyframes cwCikSol { to { opacity: 0; transform: translateX(-80px); } } @keyframes cwCikSag { to { opacity: 0; transform: translateX(80px); } }
    @keyframes cwCikUst { to { opacity: 0; transform: translateY(-30px); } } @keyframes cwCikBelir { to { opacity: 0; } } @keyframes cwCikKucul { to { opacity: 0; transform: scale(.7); } }
  `);
  // bir öğeyi çıkış animasyonuyla kaldır
  function cikar(el, anim) {
    if (!el || el.dataset.cikiyor) return; el.dataset.cikiyor = '1';
    if (!anim || anim === 'yok') return el.remove();
    el.classList.add('cw-cik-' + anim); setTimeout(() => el.remove(), 520);
  }

  // Bir HTML öğesinin ortasının 1920×1080 sahnedeki yeri (tuvale efekt çizmek için)
  function sahneNokta(el) {
    const r = el.getBoundingClientRect(), k = document.getElementById('katman').getBoundingClientRect(), o = k.width / 1920 || 1;
    return { x: (r.left + r.width / 2 - k.left) / o, y: (r.top + r.height / 2 - k.top) / o };
  }

  // Hedef çubuğu (takipçi / abone / bağış hedefi): 6 stil, renk geçişli çubuk, bitiş tarihi
  const HEDEF_IKON = {
    'takipci-hedefi': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
    'abone-hedefi': '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    'bagis-hedefi': '<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 16 6 6"/><circle cx="16" cy="9" r="2.9"/><circle cx="6" cy="5" r="3"/>'
  };
  // Hedef (takipçi / abone / bağış): 15 stil, artışta kalp/yıldız/konfeti efekti, hedef dolunca havai fişek
  const HD_KALP = 'M50 90 C22 70 4 52 4 33 C4 17 16 6 30 6 C39 6 46 11 50 19 C54 11 61 6 70 6 C84 6 96 17 96 33 C96 52 78 70 50 90 Z';
  const HD_YILDIZ = 'M50 4 L62 36 L96 37 L69 58 L79 92 L50 72 L21 92 L31 58 L4 37 L38 36 Z';
  const HD_SISE = 'M40 10 H60 V32 C78 38 92 52 92 68 C92 86 74 97 50 97 C26 97 8 86 8 68 C8 52 22 38 40 32 Z';
  const HD_STILLER = ['standart', 'ince', 'kapsul', 'kart', 'neon', 'segment', 'kalpler', 'buyukKalp', 'yildizlar', 'seker', 'iksir', 'roket', 'pil', 'termometre', 'halka'];
  const HD_EFEKT = { 'takipci-hedefi': 'kalp', 'abone-hedefi': 'yildiz', 'bagis-hedefi': 'konfeti' };
  let hdSayac = 0;
  function hedef(api) {
    let S = {}, son = '', onceki = null, id = '', para = '', oncekiM = null, oncekiDolu = null, sarjZaman = 0;
    const no = ++hdSayac, efektler = [];
    stil('cw-hedef', `
      .hd { width: var(--hd-gen); border-radius: var(--cw-kose); padding: 16px 20px 18px; color: var(--cw-yazi); background: var(--cw-arka); box-shadow: var(--cw-golge); text-shadow: var(--cw-kontur); box-sizing: border-box; }
      .hd-ust { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-bottom: 10px; }
      .hd-ust b { font-size: 1.1em; font-weight: 850; display: flex; align-items: center; gap: 8px; }
      .hd-ust span { font-size: 1em; font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .hd-ik { width: 1.15em; height: 1.15em; color: var(--cw-vurgu); flex-shrink: 0; }
      .hd-cubuk { position: relative; height: var(--hd-boy); border-radius: calc(var(--hd-boy) / 2); background: var(--hd-bos); overflow: hidden; }
      .hd-dolu { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: linear-gradient(90deg, var(--cw-vurgu), var(--cw-vurgu2)); transition: width .6s cubic-bezier(.2,.8,.3,1); }
      .hd.parla .hd-dolu::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(90deg, transparent, rgba(255,255,255,.4), transparent); animation: hdParla 2.4s infinite; }
      .hd-yuzde { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: .66em; font-weight: 850; color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,.7); }
      .hd-alt { display: flex; justify-content: space-between; gap: 12px; margin-top: 8px; font-size: .66em; opacity: .85; font-weight: 600; }
      .hd-alt:empty { display: none; }
      .hd.tamam { animation: hdZipla .6s ease 3; }
      @keyframes hdParla { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
      @keyframes hdZipla { 50% { transform: scale(1.04); } }
      .hd.s-ince { background: none; box-shadow: none; padding: 0; text-shadow: 0 2px 6px rgba(0,0,0,.8); }
      .hd.s-ince .hd-cubuk { box-shadow: 0 2px 8px rgba(0,0,0,.4); }
      .hd.s-ince .hd-yuzde { display: none; }
      .hd.s-kapsul { padding: 0; background: none; box-shadow: none; }
      .hd.s-kapsul .hd-cubuk { box-shadow: var(--cw-golge); background: var(--cw-arka); }
      .hd.s-kapsul .hd-ust { position: absolute; inset: 0; z-index: 1; margin: 0; padding: 0 calc(var(--hd-boy) * .45); align-items: center; text-shadow: 0 1px 3px rgba(0,0,0,.75); color: #fff; }
      .hd.s-kapsul .hd-yuzde { display: none; }
      .hd.s-kapsul .hd-alt { padding: 0 calc(var(--hd-boy) * .45); text-shadow: 0 2px 6px rgba(0,0,0,.8); }
      .hd.s-kart { padding: 20px 22px; }
      .hd.s-kart .hd-ust { flex-direction: column; align-items: flex-start; gap: 4px; }
      .hd.s-kart .hd-ust b { font-size: .8em; text-transform: uppercase; letter-spacing: .08em; opacity: .85; }
      .hd.s-kart .hd-ust span { font-size: 1.9em; line-height: 1; }
      .hd.s-kart .hd-ust span small { font-size: .5em; opacity: .7; font-weight: 700; }
      .hd.s-kart .hd-yuzde { display: none; }
      .hd.s-neon { border: 2px solid var(--cw-vurgu); box-shadow: 0 0 22px var(--cw-vurgu), inset 0 0 18px rgba(0,0,0,.6); }
      .hd.s-neon .hd-dolu { box-shadow: 0 0 16px var(--cw-vurgu), 0 0 4px var(--cw-vurgu2); }
      .hd.s-neon .hd-ust b, .hd.s-neon .hd-ust span { text-shadow: 0 0 10px var(--cw-vurgu); }
      .hd.s-segment .hd-cubuk { background: none; border-radius: 0; display: grid; grid-template-columns: repeat(var(--hd-seg), 1fr); gap: 4px; overflow: visible; }
      .hd.s-segment .hd-cubuk i { border-radius: 4px; background: var(--hd-bos); transition: background .4s; }
      .hd.s-segment .hd-cubuk i.d { background: linear-gradient(90deg, var(--cw-vurgu), var(--cw-vurgu2)); box-shadow: 0 0 8px color-mix(in srgb, var(--cw-vurgu) 60%, transparent); }
      .hd.s-segment .hd-dolu, .hd.s-segment .hd-yuzde { display: none; }
      /* Kalp sırası / Yıldızlar: tek tek dolan simgeler (yarım dolu olabilir) */
      .hd-simgeler { display: flex; justify-content: space-between; gap: calc(var(--hd-boy) * .12); }
      .hd-simge { position: relative; width: var(--hd-boy); height: var(--hd-boy); flex-shrink: 0; }
      .hd-simge svg { position: absolute; inset: 0; width: var(--hd-boy); height: var(--hd-boy); overflow: visible; }
      .hd-simge .dolu { position: absolute; inset: 0 auto 0 0; overflow: hidden; transition: width .5s ease; }
      .hd-simge .dolu svg { filter: drop-shadow(0 0 calc(var(--hd-boy) * .18) color-mix(in srgb, var(--cw-vurgu) 70%, transparent)); }
      .hd-simge.yeni { animation: hdPat .6s cubic-bezier(.3,1.6,.5,1); }
      .hd.s-kalpler .hd-simge.tam .dolu { animation: hdAtim 1.6s ease-in-out infinite; animation-delay: calc(var(--i) * .08s); }
      @keyframes hdPat { 0% { transform: scale(.4); } 60% { transform: scale(1.35); } 100% { transform: scale(1); } }
      @keyframes hdAtim { 0%, 100% { transform: scale(1); } 14% { transform: scale(1.1); } 28% { transform: scale(1); } 42% { transform: scale(1.08); } }
      /* Büyük şekiller: dolan kalp, iksir şişesi, halka */
      .hd.s-buyukKalp, .hd.s-iksir, .hd.s-halka { width: auto; display: inline-flex; align-items: center; gap: .9em; padding: 16px 26px 16px 18px; }
      .hd-sekil { position: relative; width: var(--hd-sekil); height: var(--hd-sekil); flex-shrink: 0; }
      .hd-sekil svg { width: 100%; height: 100%; overflow: visible; display: block; }
      .hd-sekil .seviye { transition: transform 1s cubic-bezier(.2,.8,.3,1); }
      .hd-dalga { animation: hdDalga 2.4s linear infinite; }
      .hd-dalga.arka { animation-duration: 3.6s; animation-direction: reverse; opacity: .55; }
      @keyframes hdDalga { to { transform: translateX(-50px); } }
      .hd-kabarcik { animation: hdKabarcik 3s ease-in infinite; opacity: 0; }
      @keyframes hdKabarcik { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: .7; } 100% { transform: translateY(-46px); opacity: 0; } }
      .hd-sekil-yazi { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: calc(var(--hd-sekil) * .2); color: #fff; text-shadow: 0 2px 6px rgba(0,0,0,.6); font-variant-numeric: tabular-nums; padding-bottom: 6%; }
      .hd.s-iksir .hd-sekil-yazi { padding: 22% 0 0; }
      .hd.s-halka .hd-sekil-yazi { padding: 0; text-shadow: none; color: var(--cw-yazi); }
      .hd-bilgi { display: flex; flex-direction: column; gap: .18em; min-width: 0; }
      .hd-bilgi b { font-size: .95em; font-weight: 800; display: flex; align-items: center; gap: 8px; white-space: nowrap; }
      .hd-bilgi .sayi { font-size: 1.9em; font-weight: 900; line-height: 1; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .hd-bilgi .sayi small { font-size: .45em; opacity: .7; font-weight: 700; }
      .hd-bilgi .hd-alt { margin-top: .2em; flex-direction: column; gap: 2px; }
      .hd.s-halka .halka-dolu { transition: stroke-dashoffset 1s cubic-bezier(.2,.8,.3,1); }
      /* Pastel şeker: çizgili kayan çubuk, ucunda gülen surat */
      .hd.s-seker .hd-cubuk { overflow: visible; border: 3px solid #fff; box-shadow: 0 3px 10px rgba(0,0,0,.12); }
      .hd.s-seker .hd-dolu { background: repeating-linear-gradient(45deg, rgba(255,255,255,.42) 0 10px, transparent 10px 20px), linear-gradient(90deg, var(--cw-vurgu), var(--cw-vurgu2)); background-size: 28px 28px, 100% 100%; animation: hdSeker 1.2s linear infinite; min-width: var(--hd-boy); }
      .hd.s-seker.parla .hd-dolu::after { display: none; }
      @keyframes hdSeker { to { background-position: 28px 0, 0 0; } }
      .hd-yuz { position: absolute; right: calc(var(--hd-boy) * -.55); top: 50%; width: calc(var(--hd-boy) * 1.45); height: calc(var(--hd-boy) * 1.45); transform: translateY(-50%); border-radius: 50%; background: #fff; box-shadow: 0 3px 8px rgba(0,0,0,.18); animation: hdSalla 1.8s ease-in-out infinite; z-index: 1; }
      .hd-yuz svg { width: 100%; height: 100%; display: block; }
      @keyframes hdSalla { 50% { transform: translateY(-58%) rotate(-6deg); } }
      .hd.s-seker .hd-yuzde { display: none; }
      /* Roket */
      .hd-yol { position: relative; height: calc(var(--hd-boy) * 1.6); }
      .hd-yol .cizgi { position: absolute; left: 0; right: calc(var(--hd-boy) * 1.2); top: 50%; border-top: 3px dashed var(--hd-bos); transform: translateY(-50%); }
      .hd-yol .iz { position: absolute; left: 0; top: 50%; height: calc(var(--hd-boy) * .28); transform: translateY(-50%); border-radius: 99px; background: linear-gradient(90deg, transparent, var(--cw-vurgu) 40%, var(--cw-vurgu2)); transition: width 1s cubic-bezier(.2,.8,.3,1); }
      .hd-gezegen { position: absolute; right: 0; top: 50%; width: calc(var(--hd-boy) * 1.35); height: calc(var(--hd-boy) * 1.35); transform: translateY(-50%); border-radius: 50%; background: radial-gradient(circle at 35% 32%, #ffe2a8, #ff9d4d 55%, #c4561e); box-shadow: 0 0 14px rgba(255,157,77,.55); }
      .hd-gezegen::after { content: ""; position: absolute; left: -22%; right: -22%; top: 42%; height: 18%; border: 2px solid rgba(255,255,255,.75); border-radius: 50%; transform: rotate(-18deg); }
      .hd-roket { position: absolute; top: 50%; width: calc(var(--hd-boy) * 2.3); height: calc(var(--hd-boy) * 1.15); transform: translate(-80%, -50%); transition: left 1s cubic-bezier(.2,.8,.3,1); filter: drop-shadow(0 2px 4px rgba(0,0,0,.4)); }
      .hd-roket svg { width: 100%; height: 100%; overflow: visible; display: block; }
      .hd-alev { transform-origin: 14px 12px; animation: hdAlev .14s ease-in-out infinite alternate; }
      @keyframes hdAlev { to { transform: scaleX(.7); } }
      .hd.s-roket .hd-roket.yuz { animation: hdTitre .25s 3; }
      @keyframes hdTitre { 50% { transform: translate(-78%, -54%); } }
      /* Pil */
      .hd-pil { display: flex; align-items: center; }
      .hd-pil .govde { position: relative; flex: 1; height: var(--hd-boy); border: 3px solid var(--cw-yazi); border-radius: calc(var(--hd-boy) * .22); padding: 3px; box-sizing: border-box; }
      .hd-pil .ic { position: relative; height: 100%; border-radius: calc(var(--hd-boy) * .12); overflow: hidden; background: var(--hd-bos); }
      .hd-pil .hd-dolu { border-radius: calc(var(--hd-boy) * .12); }
      .hd-pil .hucre { position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(20% - 3px), rgba(0,0,0,.28) calc(20% - 3px) 20%); pointer-events: none; }
      .hd-pil .uc { width: calc(var(--hd-boy) * .2); height: calc(var(--hd-boy) * .45); background: var(--cw-yazi); border-radius: 0 4px 4px 0; }
      .hd-pil .simsek { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; color: #fff; filter: drop-shadow(0 0 6px rgba(0,0,0,.6)); }
      .hd-pil .simsek svg { height: 80%; }
      .hd-pil.sarj .simsek { animation: hdSarj 1s ease 2; }
      .hd-pil.sarj .hd-dolu { filter: brightness(1.35); transition: width .6s, filter .6s; }
      @keyframes hdSarj { 50% { opacity: 1; transform: scale(1.15); } }
      /* Termometre */
      .hd-termo { display: flex; align-items: center; }
      .hd-termo .hazne { position: relative; z-index: 1; width: calc(var(--hd-boy) * 1.75); height: calc(var(--hd-boy) * 1.75); border-radius: 50%; border: 3px solid #fff; background: radial-gradient(circle at 35% 32%, color-mix(in srgb, var(--cw-vurgu) 55%, #fff), var(--cw-vurgu) 60%); flex-shrink: 0; box-shadow: 0 0 14px color-mix(in srgb, var(--cw-vurgu) 60%, transparent); }
      .hd-termo .boru { position: relative; flex: 1; height: var(--hd-boy); margin-left: calc(var(--hd-boy) * -.45); border: 3px solid #fff; border-left: 0; border-radius: 0 99px 99px 0; background: var(--hd-bos); overflow: hidden; }
      .hd-termo .hd-dolu { border-radius: 0 99px 99px 0; background: linear-gradient(90deg, var(--cw-vurgu), var(--cw-vurgu2)); }
      .hd-termo .cetvel { position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(10% - 2px), rgba(255,255,255,.45) calc(10% - 2px) 10%); -webkit-mask: linear-gradient(transparent 55%, #000 55%); mask: linear-gradient(transparent 55%, #000 55%); pointer-events: none; }
      .hd.s-termometre .hd-yuzde, .hd.s-pil .hd-yuzde { display: none; }
    `);
    const kutu = document.createElement('div'); api.kok.appendChild(kutu);
    const O = window.ChatparkOrtak, parca = O && O.parcaciklar();
    function kalanGun() {
      if (!S.bitis) return '';
      const t = new Date(S.bitis + 'T23:59:59'); if (isNaN(t)) return '';
      const g = Math.ceil((t - Date.now()) / 86400000);
      return g < 0 ? cevir('Süre doldu') : g === 0 ? cevir('Son gün') : sablon(cevir('{gun} gün kaldı'), { gun: g });
    }
    // dalgalı sıvıyla dolan şekil (kalp ya da şişe); ust/alt: sıvının boş ve tam dolu seviyesi
    function sivi(sekilYol, y, ust, alt, kabarcik, ekstra = '') {
      const sev = alt - (alt - ust) * y / 100, d = 'M0 0 Q12.5 -6 25 0 T50 0 T75 0 T100 0 T125 0 T150 0 T175 0 T200 0 V140 H0 Z';
      return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="hdk${no}"><path d="${sekilYol}"/></clipPath><linearGradient id="hdg${no}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="var(--cw-vurgu)"/><stop offset="1" stop-color="var(--cw-vurgu2)"/></linearGradient></defs>
        <path d="${sekilYol}" fill="var(--hd-bos)"/>
        <g clip-path="url(#hdk${no})"><g class="seviye" style="transform:translateY(${sev}px)"><path class="hd-dalga arka" d="${d}" fill="var(--cw-vurgu2)" transform="translate(0 -2)"/><path class="hd-dalga" d="${d}" fill="url(#hdg${no})"/>
          ${kabarcik ? [[30, 0], [55, 1.1], [42, 2.1], [68, .6]].map(([x, g]) => `<circle class="hd-kabarcik" cx="${x}" cy="40" r="3" fill="#fff" style="animation-delay:${g}s"/>`).join('') : ''}</g>
          <path d="M18 30 C22 20 30 15 36 15" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="5" stroke-linecap="round"/></g>
        <path d="${sekilYol}" fill="none" stroke="#fff" stroke-width="4.5" stroke-linejoin="round"/>${ekstra}</svg>`;
    }
    function ciz() {
      const h = Math.max(1, Number(S.hedef) || 1), m = Math.max(0, Number(S.mevcut) || 0), y = Math.min(100, m / h * 100);
      const stl = HD_STILLER.includes(S.hedefStil) ? S.hedefStil : 'standart';
      gorunumUygula(kutu, S, { arkaOpak: 85 });
      kutu.className = `hd s-${stl}${S.parlama !== false ? ' parla' : ''}`;
      const ozBoy = { ince: 10, kapsul: 52, kalpler: 40, yildizlar: 40, seker: 30, roket: 30, pil: 42, termometre: 24 };
      const boy = Number(S.barYukseklik) || ozBoy[stl] || 26;
      kutu.style.setProperty('--hd-gen', (Number(S.genislik) || 640) + 'px');
      kutu.style.setProperty('--hd-boy', boy + 'px');
      kutu.style.setProperty('--hd-sekil', (Number(S.barYukseklik) ? Number(S.barYukseklik) * 2 : 128) + 'px');
      kutu.style.setProperty('--hd-bos', S.barArka ? renkRgba(S.barArka, .9) : 'rgba(127,127,127,.25)');
      kutu.style.fontSize = (Number(S.yaziBoyu) || 22) + 'px';
      const p = para ? para + ' ' : '';
      const sayiMetni = { yuzde: `%${Math.floor(y)}`, kalan: sablon(cevir('{n} kaldı'), { n: p + sayi(Math.max(0, h - m)) }), ikisi: `${p}${sayi(m)} / ${p}${sayi(h)} · %${Math.floor(y)}` }[S.sayiGoster] || `${p}${sayi(m)} / ${p}${sayi(h)}`;
      const buyuk = ['kart', 'buyukKalp', 'iksir', 'halka'].includes(stl) && (!S.sayiGoster || S.sayiGoster === 'sayi');
      const sayiHtml = buyuk ? `${p}${sayi(m)} <small>/ ${p}${sayi(h)}</small>` : esc(sayiMetni);
      const ik = S.ikonGoster !== false && HEDEF_IKON[id] ? `<svg class="hd-ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${HEDEF_IKON[id]}</svg>` : '';
      const baslik = `${ik}<span data-cevirme>${esc(S.baslik || '')}</span>`;
      const ust = `<div class="hd-ust"><b>${baslik}</b><span>${sayiHtml}</span></div>`;
      const alt = [S.sonuncuGoster !== false && son ? `<span>${esc(cevir('Son:'))} <b data-cevirme>${esc(son)}</b></span>` : '', kalanGun() ? `<span>${esc(kalanGun())}</span>` : ''].join('');
      const altHtml = `<div class="hd-alt">${alt}</div>`;
      const w0 = onceki == null ? y : onceki;
      const seg = Math.max(4, Math.min(30, Number(S.segment) || 10)), dolu = Math.floor(y / 100 * seg + 1e-6);
      const dolCubuk = (ek = '') => `<div class="hd-dolu" data-hd-uc style="width:${w0}%">${ek}</div>`;
      let govde;
      if (stl === 'segment') govde = ust + `<div class="hd-cubuk" style="--hd-seg:${seg}">${Array.from({ length: seg }, (_, i) => `<i class="${i < dolu ? 'd' : ''}"${i === dolu - 1 ? ' data-hd-uc' : ''}></i>`).join('')}</div>` + altHtml;
      else if (stl === 'kalpler' || stl === 'yildizlar') {
        const yol = stl === 'kalpler' ? HD_KALP : HD_YILDIZ, n = Math.min(seg, 20), k = y / 100 * n;
        const svg = r => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${yol}" fill="${r}" stroke="rgba(255,255,255,.85)" stroke-width="${r === 'var(--hd-bos)' ? 0 : 4}" stroke-linejoin="round"/></svg>`;
        const tamOnce = oncekiDolu == null ? Math.floor(k) : oncekiDolu;
        govde = ust + `<div class="hd-simgeler">${Array.from({ length: n }, (_, i) => { const f = Math.max(0, Math.min(1, k - i)); return `<span class="hd-simge${f >= 1 ? ' tam' : ''}${f >= 1 && i >= tamOnce ? ' yeni' : ''}" style="--i:${i}"${i === Math.max(0, Math.ceil(k) - 1) ? ' data-hd-uc' : ''}>${svg('var(--hd-bos)')}<span class="dolu" style="width:${f * 100}%">${svg(`url(#hdsg${no})`)}</span></span>`; }).join('')}</div>`
          + `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="hdsg${no}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--cw-vurgu2)"/><stop offset="1" stop-color="var(--cw-vurgu)"/></linearGradient></defs></svg>` + altHtml;
        oncekiDolu = Math.floor(k);
      } else if (stl === 'buyukKalp' || stl === 'iksir') {
        const sekil = stl === 'buyukKalp' ? sivi(HD_KALP, y, 8, 90, false) : sivi(HD_SISE, y, 30, 97, true, '<rect x="37" y="2" width="26" height="11" rx="3" fill="#c58b5a" stroke="#fff" stroke-width="3"/>');
        govde = `<div class="hd-sekil" data-hd-uc>${sekil}<div class="hd-sekil-yazi">%${Math.floor(y)}</div></div><div class="hd-bilgi"><b>${baslik}</b><span class="sayi">${sayiHtml}</span>${altHtml}</div>`;
      } else if (stl === 'halka') {
        const c = 2 * Math.PI * 40, ofs0 = c * (1 - w0 / 100);
        govde = `<div class="hd-sekil" data-hd-uc><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="hdh${no}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--cw-vurgu)"/><stop offset="1" stop-color="var(--cw-vurgu2)"/></linearGradient></defs><circle cx="50" cy="50" r="40" fill="none" stroke="var(--hd-bos)" stroke-width="11"/><circle class="halka-dolu" cx="50" cy="50" r="40" fill="none" stroke="url(#hdh${no})" stroke-width="11" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${ofs0}" transform="rotate(-90 50 50)" data-c="${c}"/></svg><div class="hd-sekil-yazi">%${Math.floor(y)}</div></div><div class="hd-bilgi"><b>${baslik}</b><span class="sayi">${sayiHtml}</span>${altHtml}</div>`;
      } else if (stl === 'seker') {
        govde = ust + `<div class="hd-cubuk">${dolCubuk(`<span class="hd-yuz"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="13" cy="17" r="3" fill="#4a2b52"/><circle cx="27" cy="17" r="3" fill="#4a2b52"/><circle cx="9" cy="24" r="3.4" fill="#ffb3d1"/><circle cx="31" cy="24" r="3.4" fill="#ffb3d1"/><path d="M15 24 Q20 30 25 24" fill="none" stroke="#4a2b52" stroke-width="2.6" stroke-linecap="round"/></svg></span>`)}</div>` + altHtml;
      } else if (stl === 'roket') {
        govde = ust + `<div class="hd-yol"><span class="cizgi"></span><span class="iz" style="width:calc(${w0}% * .86)"></span><span class="hd-gezegen"></span><span class="hd-roket" data-hd-uc style="left:calc(${w0}% * .86 + 6px)"><svg viewBox="-14 0 62 24" aria-hidden="true">
          <path class="hd-alev" d="M7 8 L-12 12 L7 16 Z" fill="#ffb020"/><path class="hd-alev" d="M7 10 L-4 12 L7 14 Z" fill="#fff3b0"/>
          <path d="M12 4 L4 -2 L8 7 Z M12 20 L4 26 L8 17 Z" fill="var(--cw-vurgu2)"/>
          <path d="M6 12 C6 6 18 3 33 5 C40 6 46 9 47.5 12 C46 15 40 18 33 19 C18 21 6 18 6 12 Z" fill="#f4f6fb" stroke="rgba(0,0,0,.25)" stroke-width="1"/>
          <path d="M40 6.5 C44 8 47 10 47.5 12 C47 14 44 16 40 17.5 Z" fill="var(--cw-vurgu)"/>
          <circle cx="29" cy="12" r="4" fill="var(--cw-vurgu)" stroke="#fff" stroke-width="1.6"/></svg></span></div>` + altHtml;
      } else if (stl === 'pil') {
        govde = ust + `<div class="hd-pil${Date.now() - sarjZaman < 2500 ? ' sarj' : ''}"><div class="govde"><div class="ic">${dolCubuk()}<span class="hucre"></span><span class="simsek"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg></span></div></div><span class="uc"></span></div>` + altHtml;
      } else if (stl === 'termometre') {
        govde = ust + `<div class="hd-termo"><span class="hazne"></span><div class="boru">${dolCubuk()}<span class="cetvel"></span></div></div>` + altHtml;
      } else govde = (stl === 'kapsul' ? '' : ust) + `<div class="hd-cubuk">${stl === 'kapsul' ? ust : ''}${dolCubuk()}<div class="hd-yuzde">%${Math.floor(y)}</div></div>` + altHtml;
      kutu.innerHTML = govde;
      konum(kutu, S, 'ust');
      requestAnimationFrame(() => {
        kutu.querySelectorAll('.hd-dolu').forEach(d => { d.style.width = y + '%'; });
        const iz = kutu.querySelector('.hd-yol .iz'), rk = kutu.querySelector('.hd-roket');
        if (iz) iz.style.width = `calc(${y}% * .86)`; if (rk) rk.style.left = `calc(${y}% * .86 + 6px)`;
        const hl = kutu.querySelector('.halka-dolu'); if (hl) hl.style.strokeDashoffset = Number(hl.dataset.c) * (1 - y / 100);
      });
      onceki = y;
    }
    // sayı artınca dolu kısmın ucundan kalp / yıldız / konfeti
    function efektPatlat() {
      const tur = S.efekt && S.efekt !== 'otomatik' ? S.efekt : HD_EFEKT[id] || 'konfeti';
      if (tur === 'yok') return;
      const uc = kutu.querySelector('[data-hd-uc]') || kutu; const nk = sahneNokta(uc);
      if (tur === 'konfeti') { if (parca) parca.konfeti(nk.x, nk.y, 26, 0.6); return; }
      const st = getComputedStyle(kutu), r1 = st.getPropertyValue('--cw-vurgu').trim() || '#ff4f8b', r2 = st.getPropertyValue('--cw-vurgu2').trim() || '#ffffff';
      const renkler = tur === 'kalp' ? [r1, r2, '#ff4f8b', '#ffffff'] : [r1, r2, '#ffe066', '#ffffff'];
      for (let i = 0; i < 16; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 160 + Math.random() * 300;
        efektler.push({ x: nk.x, y: nk.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, omur: 1.1 + Math.random() * 0.8, r: 7 + Math.random() * 9, renk: renkler[i % renkler.length], tur, don: Math.random() * 6, donHiz: (Math.random() - 0.5) * 6, faz: Math.random() * 6 });
      }
    }
    function sekilCiz(ctx, e) {
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.tur === 'yildiz' ? e.don : Math.sin(e.faz + e.t * 5) * 0.3); ctx.fillStyle = e.renk; ctx.beginPath();
      const r = e.r;
      if (e.tur === 'kalp') { ctx.moveTo(0, r * 0.9); ctx.bezierCurveTo(-r * 1.3, 0, -r * 0.9, -r * 1.1, 0, -r * 0.45); ctx.bezierCurveTo(r * 0.9, -r * 1.1, r * 1.3, 0, 0, r * 0.9); }
      else for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    function havaiFisek() {
      if (!parca) return;
      const nk = sahneNokta(kutu), renk = ['#ff4f8b', '#ffd166', '#53fc18', '#38bdf8', '#a855f7', '#ffffff'];
      for (let i = 0; i < 6; i++) setTimeout(() => { const x = nk.x + (Math.random() - 0.5) * 520, y = nk.y - 60 - Math.random() * 220; parca.kivilcim(x, y, renk[i % renk.length], 36, 520); parca.kivilcim(x, y, '#ffffff', 10, 260); }, 250 + i * 260);
    }
    setInterval(() => { if (S.bitis) ciz(); }, 60 * 60 * 1000);
    return {
      onGame(pub) {
        S = pub.settings || {}; id = pub.id; son = (pub.overlay && pub.overlay.son) || ''; para = (pub.overlay && pub.overlay.para) || '';
        const m = Math.max(0, Number(S.mevcut) || 0), artti = oncekiM != null && m > oncekiM;
        if (artti) sarjZaman = Date.now();
        oncekiM = m; ciz();
        if (artti) { requestAnimationFrame(() => efektPatlat()); const rk = kutu.querySelector('.hd-roket'); if (rk) rk.classList.add('yuz'); }
      },
      onEvent(type) {
        if (type !== 'tamam' || S.bitinceKutla === false) return;
        kutu.classList.add('tamam'); setTimeout(() => kutu.classList.remove('tamam'), 2000);
        if (parca) { const p = sahneNokta(kutu); parca.konfeti(p.x, p.y, 90, 1.2); }
        havaiFisek();
      },
      update: dt => {
        if (parca) parca.guncelle(dt);
        for (let i = efektler.length - 1; i >= 0; i--) { const e = efektler[i]; e.t += dt; if (e.t > e.omur) { efektler.splice(i, 1); continue; } e.vx *= 1 - dt * 1.6; e.vy = e.vy * (1 - dt * 1.6) - 60 * dt; e.don += e.donHiz * dt; e.x += e.vx * dt + Math.sin(e.faz + e.t * 4) * 0.6; e.y += e.vy * dt; }
      },
      draw: ctx => {
        if (parca) parca.ciz(ctx);
        for (const e of efektler) { ctx.globalAlpha = Math.max(0, 1 - e.t / e.omur) * 0.95; sekilCiz(ctx, e); }
        ctx.globalAlpha = 1;
      }
    };
  }

  window.ChatparkWidget = { hedef, gorunumUygula, cikar, fontYukle, renkRgba, sahneNokta, esc, mesajHtml, ifadeler, ifadeHtml, konum, yerlesimUygula, yerOgeleri, KONUMLAR, stil, rozetHtml, adRengi, sayi, sure, cevir, sablon };
})();
