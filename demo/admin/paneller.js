// Paneller: Kick'te kanal sayfasının "Hakkında" kısmına konan panel görselleri.
// Görseller 640×200 çizilir; Kick panelleri 320 genişliğe küçültür, böylece keskin görünür.
// Marka logoları Simple Icons koleksiyonundan gelir (çekirdek indirip saklar: /api/logo).
// Ayarlar bu bilgisayarda saklanır (cp.paneller). Hazır ses panosu afişi de bu sayfada.

const PNL_W = 640, PNL_H = 200;
const PNL_PALET = [
  { a: '#53fc18', b: '#0e9b6b' }, { a: '#a855f7', b: '#ec4899' }, { a: '#38bdf8', b: '#4f46e5' },
  { a: '#ffb020', b: '#ff4d1f' }, { a: '#ff4fa3', b: '#7c3aed' }, { a: '#ff3b3b', b: '#ffcc3d' }
];
// Hazır paneller: sosyal medya ve destek panellerinde markanın gerçek logosu gelir
const PNL_TUR = [
  { k: 'discord', g: 'Sosyal medya', ad: 'Discord', tr: 'DISCORD', en: 'DISCORD', ikon: 'message-square', logo: 'discord' },
  { k: 'instagram', g: 'Sosyal medya', ad: 'Instagram', tr: 'INSTAGRAM', en: 'INSTAGRAM', ikon: 'camera', logo: 'instagram' },
  { k: 'x', g: 'Sosyal medya', ad: 'X', tr: 'X', en: 'X', ikon: 'hash', logo: 'x' },
  { k: 'youtube', g: 'Sosyal medya', ad: 'YouTube', tr: 'YOUTUBE', en: 'YOUTUBE', ikon: 'square-play', logo: 'youtube' },
  { k: 'tiktok', g: 'Sosyal medya', ad: 'TikTok', tr: 'TIKTOK', en: 'TIKTOK', ikon: 'music-2', logo: 'tiktok' },
  { k: 'kick', g: 'Sosyal medya', ad: 'Kick', tr: 'KICK', en: 'KICK', ikon: 'tv', logo: 'kick' },
  { k: 'twitch', g: 'Sosyal medya', ad: 'Twitch', tr: 'TWITCH', en: 'TWITCH', ikon: 'tv', logo: 'twitch' },
  { k: 'threads', g: 'Sosyal medya', ad: 'Threads', tr: 'THREADS', en: 'THREADS', ikon: 'hash', logo: 'threads' },
  { k: 'facebook', g: 'Sosyal medya', ad: 'Facebook', tr: 'FACEBOOK', en: 'FACEBOOK', ikon: 'users', logo: 'facebook' },
  { k: 'spotify', g: 'Sosyal medya', ad: 'Spotify', tr: 'SPOTIFY', en: 'SPOTIFY', ikon: 'music', logo: 'spotify' },
  { k: 'steam', g: 'Sosyal medya', ad: 'Steam', tr: 'STEAM', en: 'STEAM', ikon: 'gamepad-2', logo: 'steam' },
  { k: 'telegram', g: 'Sosyal medya', ad: 'Telegram', tr: 'TELEGRAM', en: 'TELEGRAM', ikon: 'send', logo: 'telegram' },
  { k: 'whatsapp', g: 'Sosyal medya', ad: 'WhatsApp', tr: 'WHATSAPP', en: 'WHATSAPP', ikon: 'message-square', logo: 'whatsapp' },
  { k: 'hakkimda', g: 'Kanal bilgisi', ad: 'Hakkımda', tr: 'HAKKIMDA', en: 'ABOUT ME', ikon: 'user' },
  { k: 'kurallar', g: 'Kanal bilgisi', ad: 'Kurallar', tr: 'KURALLAR', en: 'RULES', ikon: 'scroll-text' },
  { k: 'program', g: 'Kanal bilgisi', ad: 'Yayın programı', tr: 'YAYIN PROGRAMI', en: 'SCHEDULE', ikon: 'calendar-days' },
  { k: 'sistem', g: 'Kanal bilgisi', ad: 'Sistemim', tr: 'SİSTEMİM', en: 'MY SETUP', ikon: 'cpu' },
  { k: 'bagis', g: 'Destek', ad: 'Bağış', tr: 'BAĞIŞ', en: 'DONATE', ikon: 'hand-coins' },
  { k: 'abone', g: 'Destek', ad: 'Abone ol', tr: 'ABONE OL', en: 'SUBSCRIBE', ikon: 'star' },
  { k: 'sponsor', g: 'Destek', ad: 'Sponsorlar', tr: 'SPONSORLAR', en: 'SPONSORS', ikon: 'heart-handshake' },
  { k: 'paypal', g: 'Destek', ad: 'PayPal', tr: 'PAYPAL', en: 'PAYPAL', ikon: 'hand-coins', logo: 'paypal' },
  { k: 'patreon', g: 'Destek', ad: 'Patreon', tr: 'PATREON', en: 'PATREON', ikon: 'heart', logo: 'patreon' },
  { k: 'ozel', g: 'Kendi panelin', ad: 'Boş panel', tr: 'YAZIN', en: 'YOUR TEXT', ikon: 'sparkles' }
];
const PNL_POPULER = ['discord', 'instagram', 'x', 'youtube', 'tiktok', 'kick', 'twitch', 'threads', 'facebook', 'spotify', 'steam', 'telegram', 'whatsapp', 'reddit', 'bluesky', 'snapchat', 'pinterest', 'github', 'paypal', 'patreon', 'kofi', 'buymeacoffee', 'epicgames', 'playstation', 'riotgames', 'valorant', 'leagueoflegends', 'battledotnet', 'ubisoft'];
const PNL_IKONLAR = ['message-square', 'message-square-text', 'camera', 'hash', 'square-play', 'play', 'music-2', 'music', 'video', 'tv', 'radio', 'mic',
  'user', 'users', 'scroll-text', 'calendar-days', 'clock', 'cpu', 'monitor', 'keyboard', 'headphones', 'gamepad-2', 'hand-coins', 'coins', 'gift', 'star',
  'heart', 'heart-handshake', 'crown', 'trophy', 'gem', 'flame', 'zap', 'rocket', 'sparkles', 'smile', 'coffee', 'shopping-bag', 'globe', 'link', 'send', 'info', 'shield', 'flag'];

const pnlYeniPanel = k => ({ tur: k, yazi: '', ikon: '', gorsel: '', logo: (PNL_TUR.find(t => t.k === k) || {}).logo || '' });
const PNL_VARS = () => ({ sablon: 'neon', palet: 0, renkA: '', renkB: '', logoRenk: 'sablon', arka: '', paneller: ['discord', 'instagram', 'hakkimda', 'kurallar', 'bagis'].map(pnlYeniPanel) });
let pnlS = (() => {
  try {
    const v = JSON.parse(localStorage.getItem('cp.paneller') || 'null');
    if (v && Array.isArray(v.paneller)) { const s = { ...PNL_VARS(), ...v }; s.paneller = s.paneller.map(p => ({ ...pnlYeniPanel(p.tur), ...p, logo: p.logo === undefined ? pnlYeniPanel(p.tur).logo : p.logo })); return s; }
  } catch (e) { /* */ }
  return PNL_VARS();
})();
const pnlSakla = () => { try { localStorage.setItem('cp.paneller', JSON.stringify(pnlS)); } catch (e) { hataGoster('Görsel çok büyük, kaydedilemedi. Daha küçük bir görsel dene.'); } };
let pnlGorunum = 'galeri';
const pnlGaleriPalet = {};

const pnlTur = k => PNL_TUR.find(t => t.k === k) || PNL_TUR[PNL_TUR.length - 1];
const pnlEn = () => (durum.dil || 'tr') === 'en';
const pnlYaziVars = p => pnlTur(p.tur)[pnlEn() ? 'en' : 'tr'];
const pnlYaziAl = p => (p.yazi || '').trim() || pnlYaziVars(p);
const pnlPaletAl = () => {
  const R = pnlS.palet === 'ozel' ? { a: pnlS.renkA || PNL_PALET[0].a, b: pnlS.renkB || PNL_PALET[0].b } : { ...(PNL_PALET[pnlS.palet] || PNL_PALET[0]) };
  R.arka = pnlS.arka || ''; return R;
};

// ---------- logolar ----------
const pnlLogoBellek = new Map();
const PNL_LOGO_CDN = 'https://cdn.jsdelivr.net/npm/simple-icons@16';
function pnlLogo(slug) {
  if (!slug || !/^[a-z0-9_]{1,60}$/.test(slug)) return Promise.resolve(null);
  if (pnlLogoBellek.has(slug)) return pnlLogoBellek.get(slug);
  const s = fetch('/api/logo?ad=' + encodeURIComponent(slug)).then(r => r.ok ? r.json() : null).then(j => j && j.ok ? j.logo : null)
    .catch(() => null)
    // çekirdek yoksa (ör. sitedeki demo) logoyu doğrudan koleksiyondan al
    .then(l => l || fetch(`${PNL_LOGO_CDN}/icons/${slug}.svg`).then(r => r.ok ? r.text() : '').then(t => { const d = [...t.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map(m => m[1]).filter(x => /^[0-9MmLlHhVvCcSsQqTtAaZzEe.,\s+-]+$/.test(x)); return d.length ? { slug, ad: slug, renk: '', d } : null; }).catch(() => null));
  s.then(l => { if (!l) pnlLogoBellek.delete(slug); });
  pnlLogoBellek.set(slug, s); return s;
}
let pnlLogoListe = null;
async function pnlLogoAra(q) {
  try { const r = await fetch('/api/logo-ara?q=' + encodeURIComponent(q)); if (r.ok) { const j = await r.json(); if (j.ok) return j.logolar; if (j.mesaj) throw new Error(j.mesaj); } } catch (e) { if (e.message && !/fetch|JSON|Unexpected/i.test(e.message)) throw e; }
  if (!pnlLogoListe) pnlLogoListe = fetch(`${PNL_LOGO_CDN}/data/simple-icons.json`).then(r => r.json()).then(l => (Array.isArray(l) ? l : l.icons || []).map(x => ({ slug: x.slug, ad: x.title, renk: x.hex ? '#' + x.hex : '' })));
  const k = q.toLocaleLowerCase('tr'); return (await pnlLogoListe).filter(x => x.ad.toLocaleLowerCase('tr').includes(k)).slice(0, 30);
}
const pnlLogoSvg = (l, renk) => `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24">${l.d.map(d => `<path fill="${renk}" d="${d}"/>`).join('')}</svg>`;
const pnlParlaklik = h => { const n = parseInt(String(h).slice(1, 7), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };

// ---------- çizim yardımcıları ----------
let pnlFontSoz = null;
function pnlFontlar() {
  if (!pnlFontSoz) pnlFontSoz = Promise.all(['800 40px Inter', '900 40px Inter', '700 40px "Pixelify Sans"', '40px Bungee', '40px "Russo One"', '40px Pacifico', '40px Audiowide', '40px "Press Start 2P"']
    .map(f => document.fonts.load(f, 'AĞŞİÜÖÇ abc').catch(() => null)));
  return pnlFontSoz;
}
const pnlResimler = new Map();
function pnlResim(src) {
  if (pnlResimler.has(src)) return pnlResimler.get(src);
  const s = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  pnlResimler.set(src, s); if (pnlResimler.size > 400) pnlResimler.delete(pnlResimler.keys().next().value);
  return s;
}
const pnlSvgSrc = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
function pnlIkonSvg(ad, renk) {
  const yol = (typeof IKONLAR !== 'undefined' && IKONLAR[ad]) || IKONLAR.sparkles;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${renk}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${yol}</svg>`;
}
// panelin simgesi: yüklenen görsel > seçilen logo > seçilen ikon > türün logosu/ikonu
async function pnlSimgeResim(p, renk) {
  if (p.gorsel) return pnlResim(p.gorsel);
  if (p.logo && !p.ikon) {
    const l = await pnlLogo(p.logo);
    if (l) {
      let r = renk;
      if (pnlS.logoRenk === 'marka' && l.renk && (pnlParlaklik(l.renk) > 0.18 || pnlParlaklik(renk) < 0.5)) r = l.renk;
      return pnlResim(pnlSvgSrc(pnlLogoSvg(l, r)));
    }
  }
  return pnlResim(pnlSvgSrc(pnlIkonSvg(p.ikon || pnlTur(p.tur).ikon, renk)));
}
// simge verilen merkeze, verilen boyda çizilir
async function pnlIkon(c, p, renk, x, y, boy, golge, blur = 18) {
  const img = await pnlSimgeResim(p, renk); if (!img) return;
  let w = boy, h = boy;
  if (p.gorsel) { const o = img.width / img.height; if (o > 1) h = boy / o; else w = boy * o; }
  c.save(); if (golge) { c.shadowColor = golge; c.shadowBlur = blur; }
  c.drawImage(img, x - w / 2, y - h / 2, w, h); c.restore();
}
function pnlKose(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
// yazıyı sığana kadar küçültür ve çizer. o.dolgu: renk ya da (c, x0, x1, ust, alt) => stil.
// o.kontur: { renk, kalin }, o.derinlik: { n, dx, dy, renk } (3B kabartma), o.golge: parıltı/gölge rengi
function pnlYazi(c, t, o) {
  let b = o.boy;
  const kur = () => { c.font = `${o.stil || ''} ${o.agirlik || 400} ${b}px ${o.aile}`; if ('letterSpacing' in c) c.letterSpacing = (o.iz || 0) + 'px'; };
  const pay = (o.kontur ? o.kontur.kalin : 0) + (o.derinlik ? o.derinlik.n * Math.abs(o.derinlik.dx || 0) : 0);
  kur(); while (c.measureText(t).width + pay > o.maxW && b > 16) { b -= 2; kur(); }
  const w = c.measureText(t).width, hz = o.hiza || 'center';
  const x0 = hz === 'left' ? o.x : hz === 'right' ? o.x - w : o.x - w / 2;
  c.save(); c.textAlign = hz; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (o.derinlik) { c.fillStyle = o.derinlik.renk; if (o.kontur) { c.strokeStyle = o.derinlik.renk; c.lineWidth = o.kontur.kalin; } for (let i = o.derinlik.n; i > 0; i--) { const xx = o.x + i * (o.derinlik.dx || 0), yy = o.y + i * (o.derinlik.dy ?? 1); if (o.kontur) c.strokeText(t, xx, yy); c.fillText(t, xx, yy); } }
  if (o.golge) { c.shadowColor = o.golge; c.shadowBlur = o.golgeBlur ?? 16; c.shadowOffsetY = o.golgeY || 0; }
  if (o.kontur) { c.strokeStyle = o.kontur.renk; c.lineWidth = o.kontur.kalin; c.strokeText(t, o.x, o.y); if (!o.golgeHep) { c.shadowColor = 'transparent'; } }
  c.fillStyle = typeof o.dolgu === 'function' ? o.dolgu(c, x0, x0 + w, o.y - b / 2, o.y + b / 2) : o.dolgu || '#fff';
  c.fillText(t, o.x, o.y);
  if (o.tekrar) c.fillText(t, o.x, o.y);
  c.restore(); if ('letterSpacing' in c) c.letterSpacing = '0px';
  return { w, b, x0 };
}
const pnlDikey = (...renkler) => (c, x0, x1, ust, alt) => { const g = c.createLinearGradient(0, ust, 0, alt); renkler.forEach((r, i) => g.addColorStop(i / (renkler.length - 1), r)); return g; };
function pnlRastgele(tohum) { let a = tohum >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function pnlKoyu(hex, k = 0.55) { const n = parseInt(String(hex).slice(1, 7), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); }
function pnlAcik(hex, k = 0.5) { const n = parseInt(String(hex).slice(1, 7), 16); const f = v => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); }
const pnlA = (hex, a) => hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
let pnlGrenC = null;
function pnlGren(c, alfa, mod = 'overlay') {
  if (!pnlGrenC) { pnlGrenC = document.createElement('canvas'); pnlGrenC.width = pnlGrenC.height = 200; const x = pnlGrenC.getContext('2d'); const d = x.createImageData(200, 200); const r = pnlRastgele(3); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }
  c.save(); c.globalAlpha = alfa; c.globalCompositeOperation = mod; c.fillStyle = c.createPattern(pnlGrenC, 'repeat'); c.fillRect(0, 0, PNL_W, PNL_H); c.restore();
}
function pnlRadyal(c, x, y, r, renk, alfa, mod) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, pnlA(renk, alfa)); g.addColorStop(1, pnlA(renk, 0)); c.save(); if (mod) c.globalCompositeOperation = mod; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
// yayıncının arka plan görseli: kutuyu tamamen kaplar
async function pnlArkaGorsel(c, R, x, y, w, h, karart = 0.45) {
  if (!R.arka) return false;
  const img = await pnlResim(R.arka); if (!img) return false;
  const k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
  c.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  if (karart) { c.fillStyle = `rgba(0,0,0,${karart})`; c.fillRect(x, y, w, h); }
  return true;
}
function pnlBulut(c, cx, cy, s, alfa = 1) {
  c.save(); c.globalAlpha = alfa;
  const g = c.createLinearGradient(0, cy - s, 0, cy + s); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dfe9f5');
  c.fillStyle = g; c.shadowColor = 'rgba(0,30,80,.25)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
  c.beginPath(); [[0, 0, 1], [-0.95, 0.28, 0.68], [0.95, 0.3, 0.72], [0.42, -0.52, 0.7], [-0.45, -0.4, 0.58], [1.55, 0.45, 0.45], [-1.5, 0.5, 0.42]].forEach(([dx, dy, r]) => { c.moveTo(cx + dx * s + r * s, cy + dy * s); c.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); });
  c.fill(); c.restore();
}
function pnlYildiz(c, x, y, r, renk) { c.fillStyle = renk; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
function pnlCokgen(c, x, y, r, n, aci = -Math.PI / 2) { c.beginPath(); for (let i = 0; i < n; i++) { const a = aci + i * Math.PI * 2 / n; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }
function pnlTirtikli(c, x, y, r1, r2, n) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }

// ---------- şablonlar ----------
// arka: yayıncının kendi arka plan görselini kullanabilen şablonlar
const PNL_SABLON = [
  { id: 'neon', ad: 'Neon tabela', arka: true, async ciz(c, R, t, p) {
    c.save(); pnlKose(c, 0, 0, PNL_W, PNL_H, 18); c.clip();
    if (!await pnlArkaGorsel(c, R, 0, 0, PNL_W, PNL_H, 0.62)) {
      c.fillStyle = '#120c0e'; c.fillRect(0, 0, PNL_W, PNL_H);
      const r = pnlRastgele(5);
      for (let y = 0, s = 0; y < PNL_H; y += 26, s++) for (let x = (s % 2) * -34; x < PNL_W; x += 68) { const v = 30 + r() * 16; c.fillStyle = `rgb(${v + 8},${v - 6},${v - 4})`; pnlKose(c, x + 2, y + 2, 64, 22, 3); c.fill(); }
      pnlGren(c, 0.18);
    }
    pnlRadyal(c, 280, 100, 300, R.a, 0.28, 'lighter');
    pnlRadyal(c, 548, 100, 140, R.b, 0.24, 'lighter');
    const v = c.createRadialGradient(320, 100, 120, 320, 100, 400); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)'); c.fillStyle = v; c.fillRect(0, 0, PNL_W, PNL_H);
    c.restore();
    const o = { aile: 'Pacifico', boy: 66, maxW: 400, x: 272, y: 92 };
    pnlYazi(c, t, { ...o, dolgu: R.a, golge: R.a, golgeBlur: 34, tekrar: true });
    pnlYazi(c, t, { ...o, dolgu: pnlAcik(R.a, 0.75), golge: R.a, golgeBlur: 8 });
    c.save(); c.strokeStyle = pnlA(R.b, 0.95); c.lineWidth = 5; c.shadowColor = R.b; c.shadowBlur = 24; pnlKose(c, 498, 50, 100, 100, 26); c.stroke(); c.stroke(); c.restore();
    c.save(); c.strokeStyle = pnlAcik(R.b, 0.7); c.lineWidth = 1.5; pnlKose(c, 498, 50, 100, 100, 26); c.stroke(); c.restore();
    await pnlIkon(c, p, pnlAcik(R.b, 0.8), 548, 100, 58, R.b, 26); await pnlIkon(c, p, pnlAcik(R.b, 0.85), 548, 100, 58, R.b, 6);
  } },
  { id: 'arcade', ad: 'Arcade', async ciz(c, R, t, p) {
    let g = c.createLinearGradient(0, 0, 0, PNL_H); g.addColorStop(0, pnlAcik(R.a, 0.25)); g.addColorStop(0.5, R.a); g.addColorStop(1, pnlKoyu(R.a, 0.55));
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 4; c.fillStyle = g; pnlKose(c, 4, 4, 632, 188, 30); c.fill(); c.restore();
    c.strokeStyle = pnlKoyu(R.a, 0.4); c.lineWidth = 4; pnlKose(c, 4, 4, 632, 188, 30); c.stroke();
    g = c.createLinearGradient(0, 8, 0, 60); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 3; pnlKose(c, 10, 9, 620, 178, 26); c.stroke();
    c.fillStyle = pnlKoyu(R.a, 0.35); pnlKose(c, 24, 18, 592, 138, 20); c.fill();
    c.save(); pnlKose(c, 28, 22, 584, 130, 17); c.clip();
    g = c.createRadialGradient(320, 87, 30, 320, 87, 330); g.addColorStop(0, '#1a1d24'); g.addColorStop(1, '#030304'); c.fillStyle = g; c.fillRect(0, 0, PNL_W, PNL_H);
    pnlRadyal(c, 300, 87, 260, R.a, 0.16, 'lighter');
    c.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 22; y < 152; y += 4) c.fillRect(28, y, 584, 2);
    const o = { aile: '"Press Start 2P"', boy: 46, maxW: 400, x: 56, y: 90, hiza: 'left' };
    c.globalCompositeOperation = 'lighter';
    pnlYazi(c, t, { ...o, x: o.x - 3, dolgu: 'rgba(255,40,110,.75)' }); pnlYazi(c, t, { ...o, x: o.x + 3, dolgu: 'rgba(5,217,232,.75)' });
    c.globalCompositeOperation = 'source-over';
    pnlYazi(c, t, { ...o, dolgu: '#ffffff', golge: 'rgba(255,255,255,.6)', golgeBlur: 12 });
    await pnlIkon(c, p, '#ffffff', 546, 86, 66, pnlAcik(R.a, 0.3), 16);
    g = c.createLinearGradient(28, 22, 260, 152); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(28, 22, 584, 130);
    c.restore();
    for (let i = 0; i < 5; i++) { c.fillStyle = pnlKoyu(R.a, 0.35); pnlKose(c, 52 + i * 16, 166, 8, 16, 4); c.fill(); }
    [[548, R.b], [584, '#ffffff']].forEach(([x, r]) => { c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 4; c.shadowOffsetY = 2; const gg = c.createRadialGradient(x - 3, 170, 1, x, 174, 10); gg.addColorStop(0, pnlAcik(r, 0.6)); gg.addColorStop(1, r); c.fillStyle = gg; c.beginPath(); c.arc(x, 174, 9, 0, Math.PI * 2); c.fill(); c.restore(); });
  } },
  { id: 'cikartma', ad: 'Çıkartma', async ciz(c, R, t, p) {
    c.save(); c.translate(320, 100); c.rotate(-0.03); c.translate(-320, -100);
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 16; c.shadowOffsetY = 8; c.fillStyle = '#ffffff'; pnlKose(c, 66, 24, 556, 152, 40); c.fill(); c.restore();
    c.save(); pnlKose(c, 76, 34, 536, 132, 32); c.clip();
    let g = c.createLinearGradient(76, 0, 612, 0); g.addColorStop(0, R.a); g.addColorStop(1, R.b); c.fillStyle = g; c.fillRect(0, 0, PNL_W, PNL_H);
    c.fillStyle = 'rgba(255,255,255,.16)'; for (let y = 38; y < 170; y += 11) for (let x = 80 + (y % 22 ? 5 : 0); x < 612; x += 11) { const r = 0.6 + (x - 80) / 536 * 3.2; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    g = c.createLinearGradient(0, 34, 0, 110); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(76, 34, 536, 60);
    c.restore();
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 6; c.fillStyle = '#fff'; c.beginPath(); c.arc(92, 100, 74, 0, Math.PI * 2); c.fill(); c.restore();
    g = c.createLinearGradient(0, 36, 0, 164); g.addColorStop(0, '#2a2d35'); g.addColorStop(1, '#0d0e12'); c.fillStyle = g; c.beginPath(); c.arc(92, 100, 63, 0, Math.PI * 2); c.fill();
    await pnlIkon(c, p, '#ffffff', 92, 100, 66);
    pnlYazi(c, t, { aile: 'Bungee', boy: 52, maxW: 390, x: 382, y: 98, dolgu: pnlDikey('#ffffff', pnlAcik(R.a, 0.75)), kontur: { renk: '#16171b', kalin: 9 }, derinlik: { n: 6, dx: 1, dy: 1, renk: '#16171b' } });
    c.restore();
  } },
  { id: 'cam', ad: 'Cam', arka: true, async ciz(c, R, t, p) {
    c.save(); pnlKose(c, 0, 0, PNL_W, PNL_H, 28); c.clip();
    if (!await pnlArkaGorsel(c, R, 0, 0, PNL_W, PNL_H, 0.15)) {
      c.fillStyle = '#0b0c14'; c.fillRect(0, 0, PNL_W, PNL_H);
      pnlRadyal(c, 110, 30, 230, R.a, 0.95); pnlRadyal(c, 540, 190, 250, R.b, 0.9); pnlRadyal(c, 380, -30, 150, pnlAcik(R.a, 0.5), 0.6); pnlRadyal(c, 330, 230, 120, R.a, 0.5);
    }
    c.fillStyle = 'rgba(255,255,255,.12)'; pnlKose(c, 16, 18, 608, 164, 22); c.fill();
    let g = c.createLinearGradient(0, 18, 0, 182); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,.3)'); c.strokeStyle = g; c.lineWidth = 2; pnlKose(c, 17, 19, 606, 162, 21); c.stroke();
    g = c.createLinearGradient(0, 18, 0, 90); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; pnlKose(c, 18, 20, 604, 70, [20, 20, 0, 0]); c.fill();
    pnlGren(c, 0.08);
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(98, 100, 52, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.stroke();
    await pnlIkon(c, p, '#ffffff', 98, 100, 54, 'rgba(0,0,0,.25)', 10);
    pnlYazi(c, t, { aile: 'Inter', agirlik: 800, boy: 64, maxW: 420, x: 176, y: 100, hiza: 'left', dolgu: '#fff', golge: 'rgba(0,0,0,.28)', golgeBlur: 14, golgeY: 2, iz: -1 });
  } },
  { id: 'metal', ad: 'Metal plaka', async ciz(c, R, t, p) {
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 12; c.shadowOffsetY = 6;
    let g = c.createLinearGradient(0, 10, 0, 190); g.addColorStop(0, '#eef0f3'); g.addColorStop(0.45, '#a9afb8'); g.addColorStop(0.55, '#959ca6'); g.addColorStop(1, '#d4d8de');
    c.fillStyle = g; pnlKose(c, 8, 10, 624, 180, 22); c.fill(); c.restore();
    c.save(); pnlKose(c, 8, 10, 624, 180, 22); c.clip();
    const r = pnlRastgele(9); for (let y = 10; y < 190; y += 1.5) { c.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.16})` : `rgba(0,0,0,${r() * 0.08})`; c.fillRect(8, y, 624, 1); }
    g = c.createLinearGradient(0, 0, PNL_W, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, PNL_W, PNL_H);
    c.restore();
    c.strokeStyle = '#5d636c'; c.lineWidth = 3; pnlKose(c, 8, 10, 624, 180, 22); c.stroke();
    g = c.createLinearGradient(0, 14, 0, 186); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,.1)'); c.strokeStyle = g; c.lineWidth = 2; pnlKose(c, 13, 15, 614, 170, 18); c.stroke();
    [[30, 32], [610, 32], [30, 168], [610, 168]].forEach(([x, y], i) => { const gg = c.createRadialGradient(x - 2, y - 2, 1, x, y, 8); gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#6d737c'); c.fillStyle = gg; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#4a4f57'; c.lineWidth = 1.5; c.stroke(); c.save(); c.translate(x, y); c.rotate(0.6 + i); c.fillStyle = '#4a4f57'; c.fillRect(-5, -1, 10, 2); c.restore(); });
    const o = { aile: '"Russo One"', boy: 66, maxW: 380, x: 58, y: 100, hiza: 'left' };
    pnlYazi(c, t, { ...o, y: o.y + 2, dolgu: 'rgba(255,255,255,.85)' });
    pnlYazi(c, t, { ...o, y: o.y - 1, dolgu: 'rgba(0,0,0,.5)' });
    pnlYazi(c, t, { ...o, dolgu: pnlDikey('#3b4048', '#1d2025') });
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
    g = c.createLinearGradient(0, 44, 0, 156); g.addColorStop(0, pnlAcik(R.a, 0.2)); g.addColorStop(1, pnlKoyu(R.b, 0.75)); c.fillStyle = g; c.beginPath(); c.arc(540, 100, 56, 0, Math.PI * 2); c.fill(); c.restore();
    c.strokeStyle = '#d9dde2'; c.lineWidth = 5; c.beginPath(); c.arc(540, 100, 56, 0, Math.PI * 2); c.stroke(); c.strokeStyle = '#6b717a'; c.lineWidth = 1.5; c.beginPath(); c.arc(540, 100, 59, 0, Math.PI * 2); c.stroke();
    g = c.createLinearGradient(0, 44, 0, 100); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(540, 76, 40, 24, 0, 0, Math.PI * 2); c.fill();
    await pnlIkon(c, p, '#ffffff', 540, 100, 56, 'rgba(0,0,0,.35)', 6);
  } },
  { id: 'siber', ad: 'Siber', arka: true, async ciz(c, R, t, p) {
    const yol = (k = 0) => { c.beginPath(); c.moveTo(26 + k, 4 + k); c.lineTo(636 - k, 4 + k); c.lineTo(636 - k, 170 - k); c.lineTo(610 - k, 196 - k); c.lineTo(4 + k, 196 - k); c.lineTo(4 + k, 26 + k); c.closePath(); };
    c.save(); yol(); c.clip();
    if (!await pnlArkaGorsel(c, R, 0, 0, PNL_W, PNL_H, 0.55)) {
      c.fillStyle = '#06070c'; c.fillRect(0, 0, PNL_W, PNL_H);
      const hz = 112, g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, pnlA(R.b, 0)); g.addColorStop(1, pnlA(R.b, 0.35)); c.fillStyle = g; c.fillRect(0, 0, PNL_W, hz);
      c.strokeStyle = pnlA(R.a, 0.5); c.lineWidth = 1.5;
      for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(320, hz); c.lineTo(320 + i * 70, PNL_H); c.stroke(); }
      for (let k = 0; k < 9; k++) { const y = hz + Math.pow(k / 8, 2) * (PNL_H - hz); c.globalAlpha = 0.3 + k / 12; c.beginPath(); c.moveTo(0, y); c.lineTo(PNL_W, y); c.stroke(); }
      c.globalAlpha = 1;
      pnlRadyal(c, 320, hz, 200, R.a, 0.25, 'lighter');
    }
    const v = c.createLinearGradient(0, 0, PNL_W, 0); v.addColorStop(0, 'rgba(0,0,0,.65)'); v.addColorStop(0.7, 'rgba(0,0,0,.1)'); v.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = v; c.fillRect(0, 0, PNL_W, PNL_H);
    c.restore();
    c.save(); c.strokeStyle = R.a; c.lineWidth = 3; c.shadowColor = R.a; c.shadowBlur = 12; yol(1.5); c.stroke(); c.restore();
    c.fillStyle = R.b; [[4, 26, 4, 54], [26, 4, 70, 4], [636, 170, 636, 142], [610, 196, 566, 196]].forEach(([x1, y1, x2, y2]) => { c.save(); c.strokeStyle = R.b; c.lineWidth = 6; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); });
    const o = { aile: 'Audiowide', boy: 56, maxW: 420, x: 40, y: 86, hiza: 'left', iz: 2 };
    const ol = pnlYazi(c, t, { ...o, dolgu: '#ffffff', golge: R.a, golgeBlur: 18 });
    const r = pnlRastgele(t.length * 7 + 3);
    for (let i = 0; i < 3; i++) { const y = o.y - ol.b / 2 + r() * ol.b, h = 4 + r() * 7; c.save(); c.beginPath(); c.rect(0, y, PNL_W, h); c.clip(); pnlYazi(c, t, { ...o, x: o.x + (r() - 0.5) * 18, dolgu: i % 2 ? R.b : R.a }); c.restore(); }
    c.fillStyle = R.a; c.fillRect(40, 130, Math.min(ol.w, 200), 4); c.fillStyle = R.b; for (let i = 0; i < 6; i++) c.fillRect(40 + Math.min(ol.w, 200) + 10 + i * 10, 130, 5, 4);
    c.save(); c.fillStyle = pnlA(R.a, 0.12); c.strokeStyle = R.a; c.lineWidth = 3; c.shadowColor = R.a; c.shadowBlur = 14; pnlCokgen(c, 546, 92, 56, 6, 0); c.fill(); c.stroke(); c.restore();
    await pnlIkon(c, p, '#ffffff', 546, 92, 54, R.a, 14);
  } },
  { id: 'gokyuzu', ad: 'Gökyüzü', async ciz(c, R, t, p) {
    c.save(); c.shadowColor = 'rgba(0,20,60,.45)'; c.shadowBlur = 16; c.shadowOffsetY = 7;
    let g = c.createLinearGradient(0, 36, 0, 166); g.addColorStop(0, pnlAcik(R.a, 0.35)); g.addColorStop(1, R.b); c.fillStyle = g; pnlKose(c, 34, 40, 572, 124, 62); c.fill(); c.restore();
    c.save(); pnlKose(c, 34, 40, 572, 124, 62); c.clip();
    pnlRadyal(c, 470, 30, 170, '#ffffff', 0.55);
    g = c.createLinearGradient(0, 40, 0, 90); g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; pnlKose(c, 52, 46, 536, 50, 30); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; pnlKose(c, 34, 40, 572, 124, 62); c.stroke();
    pnlBulut(c, 78, 52, 30); pnlBulut(c, 586, 158, 26);
    pnlYazi(c, t, { aile: 'Inter', agirlik: 900, boy: 58, maxW: 320, x: 296, y: 104, dolgu: '#ffffff', derinlik: { n: 5, dx: 0, dy: 1, renk: pnlKoyu(R.b, 0.55) }, golge: 'rgba(0,0,0,.25)', golgeBlur: 8, golgeY: 6 });
    c.fillStyle = 'rgba(255,255,255,.95)'; c.save(); c.shadowColor = 'rgba(0,30,80,.3)'; c.shadowBlur = 8; c.shadowOffsetY = 3; c.beginPath(); c.arc(508, 102, 40, 0, Math.PI * 2); c.fill(); c.restore();
    await pnlIkon(c, p, pnlKoyu(R.b, 0.8), 508, 102, 46);
  } },
  { id: 'alev', ad: 'Alev', async ciz(c, R, t, p) {
    c.save(); pnlKose(c, 0, 0, PNL_W, PNL_H, 20); c.clip();
    c.fillStyle = '#0c0504'; c.fillRect(0, 0, PNL_W, PNL_H);
    const r = pnlRastgele(21); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const x = r() * PNL_W, h = 50 + r() * 120, w = 18 + r() * 40, sag = (r() - 0.5) * 40;
      const g = c.createLinearGradient(0, PNL_H, 0, PNL_H - h); g.addColorStop(0, pnlA(i % 3 ? R.a : R.b, 0.55)); g.addColorStop(0.6, pnlA(R.b, 0.2)); g.addColorStop(1, pnlA(R.b, 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, PNL_H + 4); c.bezierCurveTo(x - w / 2, PNL_H - h * 0.5, x + sag - w * 0.1, PNL_H - h * 0.7, x + sag, PNL_H - h); c.bezierCurveTo(x + sag + w * 0.1, PNL_H - h * 0.7, x + w / 2, PNL_H - h * 0.5, x + w / 2, PNL_H + 4); c.fill();
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = pnlA(pnlAcik(R.b, 0.4), 0.4 + r() * 0.6); c.beginPath(); c.arc(r() * PNL_W, r() * 150, 0.8 + r() * 1.8, 0, Math.PI * 2); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    const g = c.createLinearGradient(0, 0, 0, PNL_H); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.6, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, PNL_W, PNL_H);
    pnlGren(c, 0.1); c.restore();
    pnlYazi(c, t, { aile: 'Bungee', boy: 56, maxW: 410, x: 56, y: 94, hiza: 'left', dolgu: pnlDikey('#fffbe8', pnlAcik(R.b, 0.3), R.a), kontur: { renk: '#1a0904', kalin: 7 }, golge: R.a, golgeBlur: 26, golgeHep: true });
    await pnlIkon(c, p, '#fff4d6', 548, 94, 68, R.a, 24);
  } },
  { id: 'kagit', ad: 'Kâğıt bant', async ciz(c, R, t, p) {
    const r = pnlRastgele(13);
    const yol = () => { c.beginPath(); c.moveTo(22, 42); for (let x = 22; x <= 618; x += 8) c.lineTo(x, 40 + (r() - 0.5) * 5 - x * 0.006); for (let y = 40; y <= 160; y += 8) c.lineTo(618 + (r() - 0.5) * 4, y); for (let x = 618; x >= 22; x -= 8) c.lineTo(x, 162 + (r() - 0.5) * 5 - x * 0.006); for (let y = 162; y >= 42; y -= 8) c.lineTo(22 + (r() - 0.5) * 4, y); c.closePath(); };
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 6; c.fillStyle = '#f3eee4'; yol(); c.fill(); c.restore();
    c.save(); yol(); c.clip(); pnlGren(c, 0.22, 'multiply'); const g = c.createLinearGradient(0, 40, 0, 162); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(120,100,70,.12)'); c.fillStyle = g; c.fillRect(0, 0, PNL_W, PNL_H); c.restore();
    const bant = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = pnlA(R.a, 0.78); c.beginPath(); c.moveTo(-48, -14); for (let k = -14; k <= 14; k += 4) c.lineTo(-48 + (k % 8 ? 3 : 0), k); c.lineTo(48, 14); for (let k = 14; k >= -14; k -= 4) c.lineTo(48 + (k % 8 ? -3 : 0), k); c.closePath(); c.fill(); c.globalAlpha = 0.35; c.fillStyle = R.b; for (let k = -40; k < 48; k += 14) c.fillRect(k, -14, 6, 28); c.restore(); };
    bant(56, 44, -0.5); bant(590, 156, -0.45);
    const ol = pnlYazi(c, t, { aile: '"Russo One"', boy: 62, maxW: 380, x: 290, y: 96, dolgu: '#1f1c19' });
    c.save(); c.strokeStyle = pnlA(R.a, 0.85); c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); for (let x = ol.x0; x <= ol.x0 + ol.w; x += 6) c[x === ol.x0 ? 'moveTo' : 'lineTo'](x, 136 + Math.sin(x / 22) * 2.5); c.globalCompositeOperation = 'multiply'; c.stroke(); c.restore();
    await pnlIkon(c, p, '#1f1c19', 540, 100, 62);
  } },
  { id: 'aura', ad: 'Aura', arka: true, async ciz(c, R, t, p) {
    c.save(); pnlKose(c, 0, 0, PNL_W, PNL_H, 26); c.clip();
    if (!await pnlArkaGorsel(c, R, 0, 0, PNL_W, PNL_H, 0.3)) {
      c.fillStyle = R.b; c.fillRect(0, 0, PNL_W, PNL_H);
      pnlRadyal(c, 90, 200, 300, R.a, 1); pnlRadyal(c, 360, -50, 190, '#ffffff', 0.45); pnlRadyal(c, 640, 20, 260, pnlKoyu(R.b, 0.35), 0.9); pnlRadyal(c, 560, 220, 180, pnlAcik(R.a, 0.3), 0.8);
    }
    pnlGren(c, 0.14); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; pnlKose(c, 1, 1, PNL_W - 2, PNL_H - 2, 26); c.stroke();
    pnlYazi(c, t, { aile: 'Inter', agirlik: 900, boy: 76, maxW: 430, x: 46, y: 102, hiza: 'left', dolgu: '#ffffff', golge: 'rgba(0,0,0,.25)', golgeBlur: 24, iz: -2 });
    await pnlIkon(c, p, '#ffffff', 560, 100, 72, 'rgba(0,0,0,.25)', 20);
  } },
  { id: 'piksel', ad: '8-bit', async ciz(c, R, t, p) {
    const k = 4, w = PNL_W / k, h = PNL_H / k, a = document.createElement('canvas'); a.width = w; a.height = h; const x = a.getContext('2d');
    const kutu = (x0, y0, ww, hh, renk) => { x.fillStyle = renk; x.fillRect(x0 + 2, y0, ww - 4, hh); x.fillRect(x0 + 1, y0 + 1, ww - 2, hh - 2); x.fillRect(x0, y0 + 2, ww, hh - 4); };
    kutu(1, 3, w - 2, h - 5, '#0b0b10'); kutu(2, 4, w - 4, h - 7, R.a);
    x.fillStyle = pnlAcik(R.a, 0.45); x.fillRect(4, 5, w - 10, 1); x.fillRect(3, 6, 1, h - 14);
    x.fillStyle = pnlKoyu(R.a, 0.6); x.fillRect(6, h - 4, w - 10, 1); x.fillRect(w - 4, 8, 1, h - 14);
    kutu(6, 8, w - 12, h - 15, '#0e0f1c');
    const r = pnlRastgele(17); for (let i = 0; i < 22; i++) { x.fillStyle = r() > 0.7 ? R.b : 'rgba(255,255,255,.55)'; x.fillRect(8 + Math.floor(r() * (w - 18)), 10 + Math.floor(r() * (h - 19)), 1, 1); }
    // yazı ve simge ayrı katmanda çizilip keskinleştirilir: gerçek piksel görünümü
    const y = document.createElement('canvas'); y.width = w; y.height = h; const yc = y.getContext('2d');
    let b = 16; yc.font = `${b}px "Press Start 2P"`; while (yc.measureText(t).width > 108 && b > 6) { b -= b > 8 ? 4 : 1; yc.font = `${b}px "Press Start 2P"`; }
    yc.textBaseline = 'middle'; yc.fillStyle = pnlKoyu(R.b, 0.5); yc.fillText(t, 13, 26); yc.fillStyle = '#ffffff'; yc.fillText(t, 12, 25);
    const img = await pnlSimgeResim(p, R.b); if (img) yc.drawImage(img, w - 34, 12, 22, 22);
    const d = yc.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 100 ? 255 : 0; yc.putImageData(d, 0, 0);
    x.drawImage(y, 0, 0);
    c.save(); c.imageSmoothingEnabled = false; c.drawImage(a, 0, 0, PNL_W, PNL_H); c.restore();
  } },
  { id: 'kurdele', ad: 'Kurdele', async ciz(c, R, t, p) {
    const kuyruk = (yon) => { c.save(); if (yon < 0) { c.translate(PNL_W, 0); c.scale(-1, 1); } c.fillStyle = pnlKoyu(R.b, 0.62); c.beginPath(); c.moveTo(560, 72); c.lineTo(634, 72); c.lineTo(612, 106); c.lineTo(634, 140); c.lineTo(560, 140); c.closePath(); c.fill(); c.fillStyle = pnlKoyu(R.b, 0.38); c.beginPath(); c.moveTo(560, 128); c.lineTo(584, 140); c.lineTo(560, 140); c.closePath(); c.fill(); c.restore(); };
    kuyruk(1);
    c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
    let g = c.createLinearGradient(0, 58, 0, 130); g.addColorStop(0, pnlAcik(R.b, 0.25)); g.addColorStop(1, pnlKoyu(R.b, 0.85)); c.fillStyle = g; c.fillRect(150, 58, 434, 72); c.restore();
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(150, 62, 434, 3); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(150, 124, 434, 3);
    c.save(); c.setLineDash([7, 6]); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.5; c.strokeRect(158, 69, 418, 50); c.restore();
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 12; c.shadowOffsetY = 6; c.fillStyle = pnlKoyu(R.a, 0.7); pnlTirtikli(c, 100, 98, 90, 80, 24); c.fill(); c.restore();
    g = c.createLinearGradient(0, 14, 0, 182); g.addColorStop(0, pnlAcik(R.a, 0.35)); g.addColorStop(1, pnlKoyu(R.a, 0.8)); c.fillStyle = g; c.beginPath(); c.arc(100, 98, 76, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(100, 98, 66, 0, Math.PI * 2); c.stroke();
    c.save(); c.setLineDash([3, 5]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(100, 98, 58, 0, Math.PI * 2); c.stroke(); c.restore();
    await pnlIkon(c, p, '#ffffff', 100, 98, 62, 'rgba(0,0,0,.3)', 6);
    pnlYazi(c, t, { aile: 'Bungee', boy: 44, maxW: 370, x: 372, y: 96, dolgu: '#ffffff', golge: 'rgba(0,0,0,.35)', golgeBlur: 3, golgeY: 3 });
  } },
  { id: 'galaksi', ad: 'Galaksi', arka: true, async ciz(c, R, t, p) {
    c.save(); pnlKose(c, 0, 0, PNL_W, PNL_H, 22); c.clip();
    if (!await pnlArkaGorsel(c, R, 0, 0, PNL_W, PNL_H, 0.35)) {
      let g = c.createRadialGradient(320, 100, 20, 320, 100, 380); g.addColorStop(0, '#1b1236'); g.addColorStop(1, '#04030a'); c.fillStyle = g; c.fillRect(0, 0, PNL_W, PNL_H);
      pnlRadyal(c, 170, 70, 230, R.a, 0.5, 'lighter'); pnlRadyal(c, 430, 170, 240, R.b, 0.45, 'lighter'); pnlRadyal(c, 300, 20, 120, '#ffffff', 0.08, 'lighter');
    }
    const r = pnlRastgele(29); for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.8})`; c.beginPath(); c.arc(r() * PNL_W, r() * PNL_H, 0.4 + r() * 1.3, 0, Math.PI * 2); c.fill(); }
    for (let i = 0; i < 5; i++) { const x = r() * 440, y = r() * PNL_H; pnlYildiz(c, x, y, 6 + r() * 5, 'rgba(255,255,255,.9)'); }
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; pnlKose(c, 1, 1, PNL_W - 2, PNL_H - 2, 22); c.stroke();
    pnlYazi(c, t, { aile: 'Audiowide', boy: 52, maxW: 400, x: 46, y: 100, hiza: 'left', dolgu: '#ffffff', golge: R.a, golgeBlur: 20, iz: 3 });
    const px = 548, py = 100, halka = (on) => { c.save(); c.translate(px, py); c.rotate(-0.38); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 78, 20, 0, on ? 0 : Math.PI, on ? Math.PI : Math.PI * 2); c.stroke(); c.strokeStyle = pnlA(R.a, 0.8); c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 86, 23, 0, on ? 0 : Math.PI, on ? Math.PI : Math.PI * 2); c.stroke(); c.restore(); };
    halka(false);
    const g = c.createRadialGradient(px - 16, py - 18, 4, px, py, 50); g.addColorStop(0, pnlAcik(R.a, 0.4)); g.addColorStop(0.6, R.b); g.addColorStop(1, pnlKoyu(R.b, 0.35));
    c.save(); c.shadowColor = R.a; c.shadowBlur = 24; c.fillStyle = g; c.beginPath(); c.arc(px, py, 48, 0, Math.PI * 2); c.fill(); c.restore();
    halka(true);
    await pnlIkon(c, p, '#ffffff', px, py, 46, 'rgba(0,0,0,.3)', 8);
  } },
  { id: 'sade', ad: 'Sade', async ciz(c, R, t, p) {
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 16; c.shadowOffsetY = 7;
    let g = c.createLinearGradient(24, 30, 164, 170); g.addColorStop(0, R.a); g.addColorStop(1, R.b); c.fillStyle = g; pnlKose(c, 24, 30, 140, 140, 38); c.fill(); c.restore();
    g = c.createLinearGradient(0, 30, 0, 110); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; pnlKose(c, 30, 34, 128, 70, [34, 34, 12, 12]); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; pnlKose(c, 25, 31, 138, 138, 37); c.stroke();
    await pnlIkon(c, p, '#ffffff', 94, 100, 76, 'rgba(0,0,0,.25)', 8);
    const ol = pnlYazi(c, t, { aile: 'Inter', agirlik: 800, boy: 62, maxW: 430, x: 192, y: 90, hiza: 'left', dolgu: '#ffffff', golge: 'rgba(0,0,0,.6)', golgeBlur: 10, golgeY: 2, iz: -1 });
    g = c.createLinearGradient(192, 0, 192 + ol.w, 0); g.addColorStop(0, R.a); g.addColorStop(1, R.b); c.fillStyle = g; pnlKose(c, 194, 130, Math.max(40, ol.w * 0.55), 7, 4); c.fill();
    c.fillStyle = pnlA(R.b, 0.8); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(194 + Math.max(40, ol.w * 0.55) + 14 + i * 13, 133.5, 3.5, 0, Math.PI * 2); c.fill(); }
  } }
];
const pnlSablon = id => PNL_SABLON.find(s => s.id === id) || PNL_SABLON[0];

async function pnlCizPanel(cv, sablonId, R, p) {
  await pnlFontlar();
  const sb = pnlSablon(sablonId);
  // çizim önce ayrı tuvale yapılır: yarım çizilmiş panel görünmesin
  const a = document.createElement('canvas'); a.width = PNL_W; a.height = PNL_H;
  const c = a.getContext('2d');
  try { await sb.ciz(c, { ...R, arka: sb.arka ? R.arka : '' }, pnlYaziAl(p), p); } catch (e) { console.warn('panel çizilemedi', e); }
  const h = cv.getContext('2d'); h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, cv.width, cv.height); h.drawImage(a, 0, 0, cv.width, cv.height);
}

// ---------- sayfa ----------
const PNL_ORNEK = { tur: 'discord', yazi: '', ikon: '', gorsel: '', logo: 'discord' };
function pnlCiz() {
  const k = $('pnlIcerik'); if (!k) return;
  if (pnlGorunum === 'duzen') return pnlDuzenCiz();
  $('pnlBasArac').innerHTML = '';
  const ses = durum.oduller && durum.oduller.sayfa && durum.oduller.sayfa.link;
  k.innerHTML = `<div class="pnl-galeri">
    ${PNL_SABLON.map(s => { const pi = pnlGaleriPalet[s.id] ?? (s.id === pnlS.sablon && pnlS.palet !== 'ozel' ? pnlS.palet : 0); return `<div class="pnl-sablon${s.id === pnlS.sablon ? ' secili' : ''}">
      <div class="pnl-sablon-gorsel"><canvas width="${PNL_W}" height="${PNL_H}" data-pnl-galeri="${s.id}"></canvas></div>
      <div class="pnl-sablon-alt"><b>${esc(s.ad)}</b>${s.id === pnlS.sablon ? `<span class="pnl-kullanilan" title="Kullanılan şablon">${ikon('circle-check', 15)}</span>` : ''}
        <span class="pnl-noktalar">${PNL_PALET.map((r, i) => `<button type="button" class="pnl-nokta${i === pi ? ' secili' : ''}" data-pnl-nokta="${s.id}:${i}" style="--a:${r.a};--b:${r.b}" title="Renk ${i + 1}" aria-label="Renk ${i + 1}"></button>`).join('')}</span></div>
      <button class="pnl-ozellestir" data-pnl-sec="${s.id}">${ikon('pencil', 15)}Özelleştir</button></div>`; }).join('')}
    <div class="pnl-sablon pnl-afis-kart">
      <div class="pnl-sablon-gorsel pnl-afis-gorsel">${ikon('volume-2', 40)}<span>Ses panosu afişi</span></div>
      <div class="pnl-sablon-alt"><b>Ses panosu afişi</b></div>
      <p class="pnl-afis-not">${ses ? 'İzleyicileri ses sayfana yönlendiren hazır, büyük panel.' : 'Önce Ses panosunda ses sayfanı yayımla.'}</p>
      <button class="pnl-ozellestir" data-pnl-afis="1">${ikon(ses ? 'pencil' : 'volume-2', 15)}${ses ? 'Özelleştir' : 'Ses panosuna git'}</button></div>
  </div>`;
  k.querySelectorAll('[data-pnl-galeri]').forEach(cv => pnlGaleriCiz(cv));
}
function pnlGaleriCiz(cv) {
  const id = cv.dataset.pnlGaleri; const pi = pnlGaleriPalet[id] ?? (id === pnlS.sablon && pnlS.palet !== 'ozel' ? pnlS.palet : 0);
  const R = id === pnlS.sablon && pnlGaleriPalet[id] === undefined ? pnlPaletAl() : { ...PNL_PALET[pi], arka: '' };
  pnlCizPanel(cv, id, R, PNL_ORNEK);
}
// satırdaki küçük simge: logo seçiliyse logo (sonradan yüklenir), yoksa ikon ya da görsel
function pnlSimgeHtml(p) {
  if (p.gorsel) return `<img src="${esc(p.gorsel)}" alt="">`;
  if (p.logo && !p.ikon) return `<span class="pnl-logo-yer" data-pnl-logo="${esc(p.logo)}">${ikon(pnlTur(p.tur).ikon, 18)}</span>`;
  return ikon(p.ikon || pnlTur(p.tur).ikon, 18);
}
function pnlLogoYerleri(kok) {
  kok.querySelectorAll('[data-pnl-logo]').forEach(el => pnlLogo(el.dataset.pnlLogo).then(l => { if (l && el.isConnected) el.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${l.d.map(d => `<path fill="currentColor" d="${esc(d)}"/>`).join('')}</svg>`; }));
}

function pnlDuzenCiz() {
  const S = pnlS, sb = pnlSablon(S.sablon), R = pnlPaletAl();
  $('pnlBasArac').innerHTML = `<button class="kick-buton" id="pnlHepsi">${ikon('download', 16)}Hepsini indir</button>`;
  $('pnlIcerik').innerHTML = `<div class="pnl-duzen">
    <div class="pnl-ayar">
      <div class="kart pnl-kart">
        <div class="pnl-kart-bas"><button class="sade pnl-geri" data-pnl-galeri-don="1">${ikon('arrow-left', 16)}Şablonlar</button></div>
        <div class="pnl-alan"><span class="pnl-etiket">Şablon</span><div class="pnl-sablon-ad"><b>${esc(sb.ad)}</b><button class="kucuk-buton" data-pnl-galeri-don="1">${ikon('layout-grid', 14)}Değiştir</button></div></div>
        <div class="pnl-alan"><span class="pnl-etiket">Renkler</span><div class="pnl-renk-sec">
          ${PNL_PALET.map((r, i) => `<button type="button" class="pnl-nokta buyuk${S.palet === i ? ' secili' : ''}" data-pnl-palet="${i}" style="--a:${r.a};--b:${r.b}" title="Renk ${i + 1}" aria-label="Renk ${i + 1}"></button>`).join('')}
          <label class="pnl-ozel-renk${S.palet === 'ozel' ? ' secili' : ''}" title="Kendi renklerin"><input type="color" id="pnlRenkA" value="${esc(R.a)}"><input type="color" id="pnlRenkB" value="${esc(R.b)}"></label>
        </div></div>
        <div class="pnl-alan"><span class="pnl-etiket">Logo rengi</span><div class="secim kucuk" id="pnlLogoRenk">
          <button type="button" data-pnl-logo-renk="sablon" class="${S.logoRenk !== 'marka' ? 'secili' : ''}">Şablona uygun</button><button type="button" data-pnl-logo-renk="marka" class="${S.logoRenk === 'marka' ? 'secili' : ''}">Markanın rengi</button></div></div>
        ${sb.arka ? `<div class="pnl-alan"><span class="pnl-etiket">Arka plan görseli</span><div class="satir pnl-arka">
          ${S.arka ? `<img class="pnl-arka-kucuk" src="${esc(S.arka)}" alt="">` : ''}
          <button class="kucuk-buton" id="pnlArkaYukle">${ikon('image', 14)}${S.arka ? 'Değiştir' : 'Görsel yükle'}</button>${S.arka ? `<button class="kucuk-buton" id="pnlArkaKaldir">${ikon('x', 14)}Kaldır</button>` : ''}
          <input type="file" id="pnlArkaDosya" accept="image/png,image/jpeg,image/webp" class="gizli"></div></div>` : ''}
      </div>
      <div class="kart pnl-kart">
        <div class="pnl-kart-bas"><h2>Paneller</h2><span class="pnl-sayi">${S.paneller.length} / 12</span></div>
        <div class="pnl-liste">${S.paneller.map((p, i) => `<div class="pnl-satir">
          <button class="pnl-ikon-sec" data-pnl-ikon="${i}" title="Logoyu ya da ikonu değiştir" aria-label="Logoyu ya da ikonu değiştir">${pnlSimgeHtml(p)}</button>
          <input data-pnl-yazi="${i}" value="${esc(p.yazi)}" placeholder="${esc(pnlYaziVars(p))}" maxlength="28" aria-label="Panel yazısı" data-cevirme>
          <button class="sade pnl-mini" data-pnl-yukari="${i}" title="Yukarı taşı" aria-label="Yukarı taşı" ${i ? '' : 'disabled'}>${ikon('chevron-up', 16)}</button>
          <button class="sade pnl-mini" data-pnl-asagi="${i}" title="Aşağı taşı" aria-label="Aşağı taşı" ${i < S.paneller.length - 1 ? '' : 'disabled'}>${ikon('chevron-down', 16)}</button>
          <button class="sade pnl-mini" data-pnl-sil="${i}" title="Paneli sil" aria-label="Paneli sil">${ikon('trash-2', 15)}</button></div>`).join('') || '<p class="pnl-bos">Henüz panel yok. Aşağıdan ekle.</p>'}</div>
        <button class="pnl-ekle" id="pnlEkle" ${S.paneller.length >= 12 ? 'disabled' : ''}>${ikon('plus', 16)}Panel ekle</button>
      </div>
      <div class="kart pnl-kart pnl-nasil">
        <h2>Kick'e nasıl eklenir?</h2>
        <ol><li>Kick'te kanalına git, Hakkında sekmesinde Panelleri düzenle'ye tıkla.</li><li>Yeni bir panel ekle ve indirdiğin görseli yükle.</li><li>İstersen panele bağlantı ekle (ör. Discord davet linkin).</li></ol>
      </div>
    </div>
    <div class="pnl-onizle">${S.paneller.map((p, i) => `<div class="pnl-onizle-oge">
        <canvas width="${PNL_W}" height="${PNL_H}" data-pnl-tuval="${i}"></canvas>
        <button class="kucuk-buton pnl-indir" data-pnl-indir="${i}" title="Bu paneli indir (PNG)">${ikon('download', 14)}İndir</button></div>`).join('')}
      <p class="pnl-boyut">Görseller 640×200 boyutunda iner. Kick panelleri 320 genişliğe küçültür.</p>
    </div>
  </div>`;
  pnlLogoYerleri($('pnlIcerik'));
  document.querySelectorAll('[data-pnl-tuval]').forEach(cv => pnlCizPanel(cv, S.sablon, R, S.paneller[+cv.dataset.pnlTuval]));
}
function pnlTuvalYenile(i) { const cv = document.querySelector(`[data-pnl-tuval="${i}"]`); if (cv) pnlCizPanel(cv, pnlS.sablon, pnlPaletAl(), pnlS.paneller[i]); }
const pnlDosyaAdi = (p, i) => `kick-panel-${i + 1}-${(pnlYaziAl(p).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'panel')}.png`;
async function pnlPng(p) {
  const cv = document.createElement('canvas'); cv.width = PNL_W; cv.height = PNL_H;
  await pnlCizPanel(cv, pnlS.sablon, pnlPaletAl(), p);
  return new Promise(r => cv.toBlob(r, 'image/png'));
}
function pnlIndirBlob(b, ad) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

// sıkıştırmasız ZIP (PNG zaten sıkışık): tüm paneller tek dosyada iner
const PNL_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function pnlCrc(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = PNL_CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function pnlZip(dosyalar) {
  const parca = [], merkez = []; let ofs = 0;
  const d = new Date(), zaman = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), tarih = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const f of dosyalar) {
    const ad = new TextEncoder().encode(f.ad), crc = pnlCrc(f.veri), n = f.veri.length;
    const y = new DataView(new ArrayBuffer(30)); y.setUint32(0, 0x04034b50, true); y.setUint16(4, 20, true); y.setUint16(6, 0x0800, true); y.setUint16(8, 0, true); y.setUint16(10, zaman, true); y.setUint16(12, tarih, true); y.setUint32(14, crc, true); y.setUint32(18, n, true); y.setUint32(22, n, true); y.setUint16(26, ad.length, true); y.setUint16(28, 0, true);
    parca.push(new Uint8Array(y.buffer), ad, f.veri);
    const m = new DataView(new ArrayBuffer(46)); m.setUint32(0, 0x02014b50, true); m.setUint16(4, 20, true); m.setUint16(6, 20, true); m.setUint16(8, 0x0800, true); m.setUint16(10, 0, true); m.setUint16(12, zaman, true); m.setUint16(14, tarih, true); m.setUint32(16, crc, true); m.setUint32(20, n, true); m.setUint32(24, n, true); m.setUint16(28, ad.length, true); m.setUint32(42, ofs, true);
    merkez.push(new Uint8Array(m.buffer), ad);
    ofs += 30 + ad.length + n;
  }
  const mBoy = merkez.reduce((t, x) => t + x.length, 0);
  const s = new DataView(new ArrayBuffer(22)); s.setUint32(0, 0x06054b50, true); s.setUint16(8, dosyalar.length, true); s.setUint16(10, dosyalar.length, true); s.setUint32(12, mBoy, true); s.setUint32(16, ofs, true);
  return new Blob([...parca, ...merkez, new Uint8Array(s.buffer)], { type: 'application/zip' });
}

function pnlEkleMenu() {
  const gruplar = [...new Set(PNL_TUR.map(t => t.g))];
  pencere('Panel ekle', `<div class="pnl-ekle-menu">${gruplar.map(g => `<div class="pnl-ekle-grup"><b>${esc(g)}</b><div class="pnl-ekle-izgara">${PNL_TUR.filter(t => t.g === g).map(t => `<button type="button" data-pnl-tur="${t.k}">${t.logo ? `<span class="pnl-logo-yer" data-pnl-logo="${t.logo}">${ikon(t.ikon, 18)}</span>` : ikon(t.ikon, 18)}<span>${esc(t.ad)}</span></button>`).join('')}</div></div>`).join('')}</div>`, null, false, { tamam: 'Kapat', sinif: 'pnl-pencere' });
  pnlLogoYerleri($('botPerde'));
  $('botPerde').querySelectorAll('[data-pnl-tur]').forEach(b => b.onclick = () => {
    if (pnlS.paneller.length >= 12) return;
    pnlS.paneller.push(pnlYeniPanel(b.dataset.pnlTur)); pnlSakla();
    $('botPerde').classList.add('gizli'); pnlDuzenCiz();
  });
}

let pnlAramaZaman = null, pnlAramaNo = 0;
function pnlLogoIzgara(liste) {
  const k = $('pnlLogoSonuc'); if (!k) return;
  if (!liste.length) { k.innerHTML = '<p class="pnl-ikon-not">Bu adla bir logo bulunamadı.</p>'; return; }
  k.innerHTML = liste.map(l => `<button type="button" data-pnl-lg="${esc(l.slug)}" title="${esc(l.ad)}"><span class="pnl-logo-yer" data-pnl-logo="${esc(l.slug)}">${ikon('loader-circle', 16)}</span><span class="pnl-lg-ad" data-cevirme>${esc(l.ad)}</span></button>`).join('');
  pnlLogoYerleri(k);
}
function pnlIkonMenu(i) {
  const p = pnlS.paneller[i]; if (!p) return;
  const su = p.gorsel ? '' : p.ikon || '';
  pencere('Panelin logosu', `
    <div class="secim kucuk pnl-sekme" id="pnlSimgeSekme"><button type="button" data-pnl-sekme="logo" class="secili">Logolar</button><button type="button" data-pnl-sekme="ikon">İkonlar</button></div>
    <div data-pnl-bolum="logo">
      <div class="pnl-logo-ara">${ikon('search', 15)}<input id="pnlLogoAra" placeholder="Marka ara: Discord, Steam, Valorant…" maxlength="40" data-cevirme></div>
      <div class="pnl-logo-izgara" id="pnlLogoSonuc"></div>
      <p class="pnl-ikon-not">Logolar Simple Icons koleksiyonundan gelir. İlk kullanımda internetten iner, sonra bilgisayarında saklanır.</p>
    </div>
    <div data-pnl-bolum="ikon" class="gizli"><div class="pnl-ikon-izgara">${PNL_IKONLAR.map(a => `<button type="button" data-pnl-ik="${a}" class="${a === su ? 'secili' : ''}" title="${a}" aria-label="${a}">${ikon(a, 20)}</button>`).join('')}</div></div>
    <div class="satir pnl-ikon-alt"><button class="kucuk-buton" id="pnlGorselYukle">${ikon('upload', 14)}Kendi görselini yükle</button>${p.gorsel ? `<button class="kucuk-buton" id="pnlGorselKaldir">${ikon('x', 14)}Görseli kaldır</button>` : ''}${pnlTur(p.tur).logo && (p.logo !== pnlTur(p.tur).logo || p.ikon || p.gorsel) ? `<button class="kucuk-buton" id="pnlSimgeVars">${ikon('rotate-ccw', 14)}Varsayılana dön</button>` : ''}<input type="file" id="pnlGorselDosya" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="gizli"></div>`, null, false, { tamam: 'Kapat', sinif: 'pnl-pencere' });
  const bitir = () => { pnlSakla(); $('botPerde').classList.add('gizli'); pnlDuzenCiz(); };
  $('pnlSimgeSekme').onclick = e => { const b = e.target.closest('[data-pnl-sekme]'); if (!b) return; $('pnlSimgeSekme').querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); document.querySelectorAll('[data-pnl-bolum]').forEach(x => x.classList.toggle('gizli', x.dataset.pnlBolum !== b.dataset.pnlSekme)); };
  pnlLogoIzgara(PNL_POPULER.map(s => ({ slug: s, ad: (PNL_TUR.find(t => t.logo === s) || {}).ad || s })));
  $('pnlLogoAra').oninput = e => {
    clearTimeout(pnlAramaZaman); const q = e.target.value.trim(), no = ++pnlAramaNo;
    pnlAramaZaman = setTimeout(async () => {
      if (!q) { pnlLogoIzgara(PNL_POPULER.map(s => ({ slug: s, ad: (PNL_TUR.find(t => t.logo === s) || {}).ad || s }))); return; }
      try { const l = await pnlLogoAra(q); if (no === pnlAramaNo) pnlLogoIzgara(l); }
      catch (er) { if (no === pnlAramaNo && $('pnlLogoSonuc')) $('pnlLogoSonuc').innerHTML = `<p class="pnl-ikon-not">${esc(er.message || 'Logolar indirilemedi. İnternet bağlantını kontrol et.')}</p>`; }
    }, 250);
  };
  $('pnlLogoSonuc').onclick = e => { const b = e.target.closest('[data-pnl-lg]'); if (!b) return; p.logo = b.dataset.pnlLg; p.ikon = ''; p.gorsel = ''; if (!p.yazi.trim() && pnlTur(p.tur).logo && b.dataset.pnlLg !== pnlTur(p.tur).logo) p.yazi = (b.title || '').toLocaleUpperCase(pnlEn() ? 'en' : 'tr'); bitir(); };
  $('botPerde').querySelectorAll('[data-pnl-ik]').forEach(b => b.onclick = () => { p.ikon = b.dataset.pnlIk; p.gorsel = ''; bitir(); });
  if ($('pnlSimgeVars')) $('pnlSimgeVars').onclick = () => { p.logo = pnlTur(p.tur).logo; p.ikon = ''; p.gorsel = ''; bitir(); };
  $('pnlGorselYukle').onclick = () => $('pnlGorselDosya').click();
  if ($('pnlGorselKaldir')) $('pnlGorselKaldir').onclick = () => { p.gorsel = ''; bitir(); };
  $('pnlGorselDosya').onchange = e => pnlGorselOku(e.target.files[0], 256, 'image/png', v => { p.gorsel = v; bitir(); });
}
// yüklenen görsel küçültülüp saklanır (localStorage dolmasın)
function pnlGorselOku(f, enCok, tur, bitti) {
  if (!f) return;
  if (f.size > 8 * 1024 * 1024) { hataGoster('Görsel 8 MB\'tan küçük olmalı.'); return; }
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => {
    const k = Math.min(1, enCok / Math.max(img.width, img.height)), t = document.createElement('canvas');
    t.width = Math.max(1, Math.round(img.width * k)); t.height = Math.max(1, Math.round(img.height * k));
    t.getContext('2d').drawImage(img, 0, 0, t.width, t.height); URL.revokeObjectURL(url);
    bitti(t.toDataURL(tur, 0.86));
  };
  img.onerror = () => { URL.revokeObjectURL(url); hataGoster('Bu görsel açılamadı.'); };
  img.src = url;
}

document.addEventListener('click', async e => {
  if (!e.target.closest('#sayfa-paneller')) return;
  const t = e.target;
  const nokta = t.closest('[data-pnl-nokta]');
  if (nokta) { const [id, i] = nokta.dataset.pnlNokta.split(':'); pnlGaleriPalet[id] = +i; nokta.parentElement.querySelectorAll('.pnl-nokta').forEach(x => x.classList.toggle('secili', x === nokta)); const cv = document.querySelector(`[data-pnl-galeri="${id}"]`); if (cv) pnlGaleriCiz(cv); return; }
  const sec = t.closest('[data-pnl-sec]');
  if (sec) { const id = sec.dataset.pnlSec; if (pnlGaleriPalet[id] !== undefined || id !== pnlS.sablon) pnlS.palet = pnlGaleriPalet[id] ?? (pnlS.palet === 'ozel' ? 'ozel' : 0); pnlS.sablon = id; for (const k in pnlGaleriPalet) delete pnlGaleriPalet[k]; pnlSakla(); pnlGorunum = 'duzen'; pnlCiz(); document.querySelector('main').scrollTop = 0; return; }
  if (t.closest('[data-pnl-afis]')) { if (durum.oduller && durum.oduller.sayfa && durum.oduller.sayfa.link) afisPenceresi(); else sayfaAc('sesler'); return; }
  if (t.closest('[data-pnl-galeri-don]')) { pnlGorunum = 'galeri'; pnlCiz(); document.querySelector('main').scrollTop = 0; return; }
  const pal = t.closest('[data-pnl-palet]');
  if (pal) { pnlS.palet = +pal.dataset.pnlPalet; pnlSakla(); pnlDuzenCiz(); return; }
  const lr = t.closest('[data-pnl-logo-renk]');
  if (lr) { pnlS.logoRenk = lr.dataset.pnlLogoRenk; pnlSakla(); pnlDuzenCiz(); return; }
  if (t.closest('#pnlArkaYukle')) { $('pnlArkaDosya').click(); return; }
  if (t.closest('#pnlArkaKaldir')) { pnlS.arka = ''; pnlSakla(); pnlDuzenCiz(); return; }
  if (t.closest('#pnlEkle')) { pnlEkleMenu(); return; }
  const ik = t.closest('[data-pnl-ikon]'); if (ik) { pnlIkonMenu(+ik.dataset.pnlIkon); return; }
  const L = pnlS.paneller;
  const yu = t.closest('[data-pnl-yukari]'); if (yu) { const i = +yu.dataset.pnlYukari; if (i > 0) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; pnlSakla(); pnlDuzenCiz(); } return; }
  const as = t.closest('[data-pnl-asagi]'); if (as) { const i = +as.dataset.pnlAsagi; if (i < L.length - 1) { [L[i + 1], L[i]] = [L[i], L[i + 1]]; pnlSakla(); pnlDuzenCiz(); } return; }
  const sil = t.closest('[data-pnl-sil]'); if (sil) { L.splice(+sil.dataset.pnlSil, 1); pnlSakla(); pnlDuzenCiz(); return; }
  const ind = t.closest('[data-pnl-indir]');
  if (ind) { const i = +ind.dataset.pnlIndir, p = L[i]; const b = await pnlPng(p); if (b) { pnlIndirBlob(b, pnlDosyaAdi(p, i)); kaydedildiGoster('Panel indirildi'); } return; }
  if (t.closest('#pnlHepsi')) {
    if (!L.length) { hataGoster('İndirilecek panel yok.'); return; }
    const dosyalar = []; for (let i = 0; i < L.length; i++) { const b = await pnlPng(L[i]); if (b) dosyalar.push({ ad: pnlDosyaAdi(L[i], i), veri: new Uint8Array(await b.arrayBuffer()) }); }
    pnlIndirBlob(pnlZip(dosyalar), 'kick-panelleri.zip'); kaydedildiGoster('Paneller indirildi');
  }
});
document.addEventListener('change', e => {
  if (e.target.id !== 'pnlArkaDosya') return;
  pnlGorselOku(e.target.files[0], 1280, 'image/jpeg', v => { pnlS.arka = v; pnlSakla(); pnlDuzenCiz(); });
});
document.addEventListener('input', e => {
  if (!e.target.closest('#sayfa-paneller')) return;
  const y = e.target.closest('[data-pnl-yazi]');
  if (y) { const i = +y.dataset.pnlYazi; if (pnlS.paneller[i]) { pnlS.paneller[i].yazi = y.value; pnlSakla(); pnlTuvalYenile(i); } return; }
  if (e.target.id === 'pnlRenkA' || e.target.id === 'pnlRenkB') {
    pnlS.palet = 'ozel'; pnlS.renkA = $('pnlRenkA').value; pnlS.renkB = $('pnlRenkB').value; pnlSakla();
    document.querySelectorAll('[data-pnl-palet]').forEach(x => x.classList.remove('secili')); document.querySelector('.pnl-ozel-renk')?.classList.add('secili');
    pnlS.paneller.forEach((_, i) => pnlTuvalYenile(i));
  }
});
