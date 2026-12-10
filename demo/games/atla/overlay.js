// Atla — paraşüt oyunu (overlay tarafı): fizik ve çizim.
// Komut, bekleme ve skor işleri uygulamada (server.js); burası sadece görüntü.
Chatpark.register('atla', function (api) {
const { W, H } = api;
let S = {};
let ctx = api.ctx;

// ---------- Hedef ----------
const HEDEF = { x: W / 2, y: H - 50, yari: 210, kenar: 26, basik: 0.2 };
let R = 30; // karakter yarıçapı (çarpışma) — karakter boyutu ayarıyla değişir
let K = 1;  // karakter ölçeği

// ---------- Piksel karakter ----------
const SPRITE = [
  '....2222....',
  '...222222...',
  '..22222222..',
  '..21111112..',
  '..11611611..',
  '..11111111..',
  '...117711...',
  '....1111....',
  '..33333333..',
  '.1333333331.',
  '.1333333331.',
  '.1.333333.1.',
  '...444444...',
  '...44..44...',
  '...44..44...',
  '..555..555..'
];
const TEN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
const SAC = ['#2b1b0e', '#5a3214', '#a0522d', '#e6c35c', '#111111', '#c0392b', '#7f8c8d'];
const GOMLEK = ['#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#f39c12', '#1abc9c', '#ecf0f1', '#34495e', '#e84393'];
const PANTOLON = ['#2c3e50', '#34495e', '#5d4037', '#1e3a8a', '#4a4a4a'];
function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const spriteOnbellek = new Map();
function karakterYap(ad) {
  if (spriteOnbellek.has(ad)) return spriteOnbellek.get(ad);
  const h = hash(ad.toLowerCase());
  const renk = { 1: TEN[h % TEN.length], 2: SAC[(h >>> 3) % SAC.length], 3: GOMLEK[(h >>> 6) % GOMLEK.length],
    4: PANTOLON[(h >>> 10) % PANTOLON.length], 5: '#222222', 6: '#1a1a1a', 7: '#b5523b' };
  const c = document.createElement('canvas'); c.width = 12; c.height = 16;
  const g = c.getContext('2d');
  SPRITE.forEach((satir, y) => [...satir].forEach((k, x) => { if (renk[k]) { g.fillStyle = renk[k]; g.fillRect(x, y, 1, 1); } }));
  spriteOnbellek.set(ad, c);
  return c;
}

// ---------- Avatar üretici (avatarlar.js'teki parça tanımlarından 12×16 piksel karakter) ----------
let AVATARLAR = {};            // id -> tanım (uygulamadan gelir)
const avatarOnbellek = new Map();
function avatarUret(a) {
  if (avatarOnbellek.has(a.id)) return avatarOnbellek.get(a.id);
  const c = document.createElement('canvas'); c.width = 12; c.height = 16;
  const g = c.getContext('2d');
  const p = (x, y, renk) => { if (renk && x >= 0 && x < 12 && y >= 0 && y < 16) { g.fillStyle = renk; g.fillRect(x, y, 1, 1); } };
  const kutu = (x1, y1, x2, y2, renk) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) p(x, y, renk); };
  const ten = a.ten || '#f1c27d';

  if (a.hayalet) {               // hayalet: tek parça dalgalı gövde
    kutu(3, 1, 8, 1, ten); kutu(2, 2, 9, 13, ten);
    [2, 4, 6, 8].forEach(x => { p(x, 14, ten); p(x + 1, 14, ten); }); [3, 7].forEach(x => p(x, 15, ten));
    p(4, 5, a.goz); p(7, 5, a.goz); p(4, 6, a.goz); p(7, 6, a.goz);
    kutu(5, 8, 6, 9, a.agiz); p(3, 7, a.yanak); p(8, 7, a.yanak);
    avatarOnbellek.set(a.id, c); return c;
  }

  // pelerin (arkada)
  if (a.pelerin) { kutu(1, 8, 1, 14, a.pelerin); kutu(10, 8, 10, 14, a.pelerin); kutu(0, 12, 0, 14, a.pelerin); kutu(11, 12, 11, 14, a.pelerin); }
  // yele (başın arkasında)
  if (a.yele) { kutu(2, 1, 9, 1, a.yele); kutu(1, 2, 10, 8, a.yele); p(1, 2, null); }

  // gövde
  const govde = a.govde || '#3a86ff';
  kutu(2, 8, 9, 11, govde);
  if (a.seritli) { kutu(2, 9, 9, 9, a.seritli); kutu(2, 11, 9, 11, a.seritli); }
  if (a.govde2) kutu(4, 9, 7, 11, a.govde2);
  if (a.yirtik) { p(3, 11, a.yirtik); p(8, 10, a.yirtik); p(6, 11, a.yirtik); }
  if (a.amblem) { p(5, 9, a.amblem); p(6, 9, a.amblem); }
  if (a.kemer) kutu(2, 11, 9, 11, a.kemer);
  const kol = a.kol || govde;
  kutu(1, 9, 1, 10, kol); kutu(10, 9, 10, 10, kol);
  p(1, 11, a.el || ten); p(10, 11, a.el || ten);
  kutu(3, 12, 4, 14, a.bacak || '#2c3e50'); kutu(7, 12, 8, 14, a.bacak || '#2c3e50');
  kutu(2, 15, 4, 15, a.ayak || '#222'); kutu(7, 15, 9, 15, a.ayak || '#222');

  // kulaklar (başın arkasında / üstünde)
  const kR = a.kulakRenk || ten;
  switch (a.kulak) {
    case 'sivri': p(2, 0, kR); p(2, 1, kR); p(3, 1, a.kulakIc || kR); p(9, 0, kR); p(9, 1, kR); p(8, 1, a.kulakIc || kR); break;
    case 'yuvarlak': kutu(2, 1, 3, 1, kR); kutu(8, 1, 9, 1, kR); p(2, 2, kR); p(9, 2, kR); if (a.kulakIc) { p(3, 1, a.kulakIc); p(8, 1, a.kulakIc); } break;
    case 'buyuk': kutu(0, 1, 2, 3, kR); kutu(9, 1, 11, 3, kR); p(0, 1, null); p(11, 1, null); if (a.kulakIc) { p(1, 2, a.kulakIc); p(10, 2, a.kulakIc); } break;
    case 'uzun': kutu(3, 0, 4, 1, kR); kutu(7, 0, 8, 1, kR); if (a.kulakIc) { p(4, 0, a.kulakIc); p(4, 1, a.kulakIc); p(7, 0, a.kulakIc); p(7, 1, a.kulakIc); } break;
    case 'kurbaga': kutu(2, 1, 4, 2, kR); kutu(7, 1, 9, 2, kR); p(3, 1, '#ffffff'); p(8, 1, '#ffffff'); p(3, 2, a.goz); p(8, 2, a.goz); break;
  }

  // baş
  kutu(2, 2, 9, 7, ten);
  p(2, 2, a.yele || null); p(9, 2, a.yele || null); p(2, 7, a.yele || null); p(9, 7, a.yele || null);
  if (!a.yele) { g.clearRect(2, 2, 1, 1); g.clearRect(9, 2, 1, 1); g.clearRect(2, 7, 1, 1); g.clearRect(9, 7, 1, 1); if (a.kulak === 'yuvarlak' || a.kulak === 'buyuk') { p(2, 2, kR); p(9, 2, kR); } }
  if (a.kulak === 'sarkik') { kutu(1, 2, 1, 5, kR); kutu(10, 2, 10, 5, kR); p(2, 2, kR); p(9, 2, kR); }
  if (a.kulak === 'yan') { kutu(1, 4, 1, 5, kR); kutu(10, 4, 10, 5, kR); }
  if (a.yuz) { kutu(3, 4, 8, 7, a.yuz); p(3, 7, null); p(8, 7, null); g.clearRect(3, 7, 1, 1); g.clearRect(8, 7, 1, 1); p(3, 7, ten); p(8, 7, ten); }
  if (a.ten2) kutu(4, 5, 7, 7, a.ten2);
  if (a.gozBandi) { kutu(3, 4, 4, 5, a.gozBandi); kutu(7, 4, 8, 5, a.gozBandi); }

  // yüz
  if (a.kulak !== 'kurbaga') { p(4, 4, a.goz || '#1d1d1d'); p(7, 4, a.goz || '#1d1d1d'); }
  if (a.burun) { if (a.buyukBurun) kutu(5, 5, 6, 6, a.burun); else { p(5, 5, a.burun); p(6, 5, a.burun); } }
  if (a.agiz) { if (a.izgara) kutu(4, 6, 7, 6, a.agiz); else if (a.kulak === 'kurbaga') kutu(4, 6, 7, 6, a.agiz); else p(5, 6, a.agiz), p(6, 6, a.agiz); }
  if (a.dis) { p(5, 6, '#ffffff'); p(7, 6, '#ffffff'); }
  if (a.yanak) { p(3, 5, a.yanak); p(8, 5, a.yanak); }
  if (a.biyik) { kutu(4, 6, 7, 6, a.biyik); }
  if (a.sakal) { kutu(3, 6, 8, 7, a.sakal); kutu(4, 8, 7, 8, a.sakal); p(5, 9, a.sakal); p(6, 9, a.sakal); }

  // başlıklar
  const u = a.ustRenk, u2 = a.ustRenk2;
  switch (a.ust) {
    case 'kask': kutu(2, 1, 9, 7, u); kutu(1, 2, 10, 6, u); kutu(3, 3, 8, 6, u2); p(3, 3, '#e1f5fe'); p(4, 3, '#e1f5fe'); p(3, 4, '#e1f5fe'); break;
    case 'ninja': kutu(2, 2, 9, 7, u); kutu(3, 4, 8, 4, ten); p(4, 4, a.goz); p(7, 4, a.goz); kutu(2, 3, 9, 3, u2); p(10, 3, u2); p(11, 4, u2); break;
    case 'migfer': kutu(2, 1, 9, 7, u); kutu(3, 4, 8, 4, '#263238'); p(5, 6, '#78909c'); p(6, 6, '#78909c'); p(5, 0, u2); p(6, 0, u2); p(6, 1, u2); break;
    case 'korsan': kutu(2, 2, 9, 3, u); p(4, 2, '#ffffff'); p(7, 3, '#ffffff'); p(10, 3, u); p(10, 4, u); p(11, 5, u); p(7, 4, '#111111'); kutu(6, 3, 8, 3, '#111111'); break;
    case 'buyucu': kutu(5, 0, 6, 0, u); kutu(4, 1, 7, 1, u); kutu(1, 2, 10, 2, u); p(5, 1, u2); break;
    case 'anten': p(5, 0, u); p(6, 0, u); p(5, 1, '#607d8b'); p(6, 1, '#607d8b'); p(4, 4, u); p(7, 4, u); p(3, 4, u); p(8, 4, u); break;
    case 'tac': p(3, 0, u); p(5, 0, u); p(6, 0, u); p(8, 0, u); kutu(3, 1, 8, 2, u); p(5, 1, u2); p(6, 1, u2); break;
    case 'asci': kutu(3, 0, 8, 1, u); p(2, 0, u); p(9, 0, u); kutu(2, 2, 9, 2, '#e0e0e0'); break;
    case 'kep': kutu(2, 2, 9, 2, u); kutu(3, 1, 8, 1, u); kutu(7, 3, 10, 3, u2 || u); break;
    case 'kovboy': kutu(3, 0, 8, 1, u); kutu(0, 2, 11, 2, u); kutu(3, 1, 8, 1, u2); break;
    case 'sac': kutu(2, 2, 9, 2, u); p(2, 3, u); p(9, 3, u); p(4, 1, u); p(7, 1, u); break;
    case 'maske': kutu(2, 3, 9, 4, u); p(4, 4, a.goz); p(7, 4, a.goz); break;
    case 'dikenler': [3, 5, 7].forEach(x => { p(x, 1, u); }); p(6, 1, u); p(10, 9, u); p(10, 10, u); break;
    case 'sap': p(5, 0, u); p(6, 1, u); p(5, 1, '#5d4037'); break;
  }
  avatarOnbellek.set(a.id, c);
  return c;
}

// ---------- Skorlar (uygulamadan gelir) ----------
let skor = { top: [], last: null };
function yaziEkle(x, y, metin, renk, boy) { yazilar.push({ x, y, metin, renk, boy: boy || 40, t: 0 }); }

// ---------- Görseller ----------
const EMOJILER = ['🐸','🐱','🐶','🦊','🐼','🐧','🦆','🐵','👽','🤖','💀','🐔','🦄','🐢','🐙','🐷','🐻','🐨','🦖','🎃'];
const RENKLER = ['#8e5cf7','#e94560','#ff9f1c','#2ec4b6','#3a86ff','#ff5ad1','#06d6a0','#ef476f'];
const resimler = new Map();
function resim(url) {
  if (!resimler.has(url)) { const i = new Image(); i.src = url; resimler.set(url, i); }
  return resimler.get(url);
}
const rastgele = a => a[Math.floor(Math.random() * a.length)];
function gorselBul(metin) {
  const emote = metin.match(/\[emote:(\d+):[^\]]*\]/);
  if (emote) return { tip: 'img', img: resim('https://files.kick.com/emotes/' + emote[1] + '/fullsize') };
  const emo = metin.match(/\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*/u);
  if (emo) return { tip: 'emoji', deger: emo[0] };
  return { tip: 'piksel' };
}

// ---------- Oyun nesneleri ----------
const dusenler = [];
const yazilar = [];
const damlalar = [];
const dalgalar = [];
function sicrat(x, y) {
  const T = tema();
  const e = T.efekt;
  const n = e === 'konfeti' ? 34 : e === 'yaprak' ? 18 : 24;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.25 + Math.random() * (Math.PI - 0.5);
    const v = (e === 'kar' ? 120 : 160) + Math.random() * (e === 'konfeti' ? 420 : 320);
    damlalar.push({
      x, y, vx: Math.cos(a) * v * 0.6, vy: Math.sin(a) * v, t: 0,
      r: (e === 'kar' ? 3 : 2.5) + Math.random() * 3.5,
      renk: T.damla[Math.floor(Math.random() * T.damla.length)],
      sekil: e, don: Math.random() * 6.28, donHiz: (Math.random() - 0.5) * 14
    });
  }
  if (e === 'su' || e === 'iksir') for (let i = 0; i < 3; i++) dalgalar.push({ x, y, t: -i * 0.22 });
}

let zaman = 0;
// Pixel Plush tarzı düşüş:
//  - ekranın üstünden serbest düşer, ACILIS_Y'yi geçince paraşüt açılır ve iniş çok yavaşlar
//  - rüzgar yok: her karakter rastgele hızlı bir yatay hızla başlar, ekran kenarlarından seker
//  - karakterler birbirine esnek çarpar (bilardo gibi), havuzun kenarı serttir
//  - ıskalayan yere düşer, orada kalır; herkes inince ekran toplu temizlenir
const ACILIS_Y = 300;
let rastgeleX = W / 2;
function yeniKonum() { const m = HEDEF.yari + HEDEF.kenar + 40; rastgeleX = m + Math.random() * Math.max(0, W - 2 * m); }
// Havuz görünürlüğü: 'hep' ya da 'atlayinca' (son atlayıştan sonra havuzSure saniye görünür)
let sonAtlama = -Infinity, havuzAlfa = 1, havuzIlk = true;
// Rastgele modda havuz asla kayarak yer değiştirmez: önce kaybolur, yeni yerde belirir.
let yerDegisecek = false;
function yerDegistir() { if (S.hedefKonum === 'rastgele') yerDegisecek = true; }
function havuzGorunmeli() {
  if ((S.havuzGorunum || 'hep') !== 'atlayinca') return true;
  if (dusenler.length || tur) return true;
  return performance.now() - sonAtlama < (Number(S.havuzSure) || 60) * 1000;
}
const YER_Y = H - 8;
let temizlemeZaman = 0;

function atla(e) {
  const k = e.name.toLowerCase();
  ses('ucus');
  // havuz gizliyken biri atlarsa: rastgele moddaysa yeni yerde belirsin
  if (havuzAlfa < 0.05 && S.hedefKonum === 'rastgele') { yeniKonum(); HEDEF.x = rastgeleX; yerDegisecek = false; }
  sonAtlama = performance.now();
  const yatay = Number(S.yatayHiz ?? 1);
  dusenler.push({
    id: e.id, ad: e.name, k, renk: tema().parasut[hash(k) % tema().parasut.length], isimRenk: e.color || '#53fc18', kickRenk: e.color || null,
    gorsel: S.emojiAvatar === false ? { tip: 'piksel' } : gorselBul(e.text || ''),
    x: R + Math.random() * (W - 2 * R), y: -100 - Math.random() * 50,
    vx: (Math.floor(Math.random() * 24) - 12) * 40 * yatay, vy: 0,
    faz: Math.random() * Math.PI, t: 0, acilis: 0,
    durum: 'dusuyor', bitis: 0, ofs: 0, aci: 0, puan: null, alfa: 1, altin: !!e.altin, sesAcildi: false, avatar: e.avatar || null
  });
  temizlemeZaman = 0;
}

let muzik = null;
function guncelle(dt) {
  if (!muzik && window.ChatparkOrtak) muzik = window.ChatparkOrtak.muzikMotoru(() => S, 'atla');
  if (muzik) muzik.guncelle(!!tur);
  zaman += dt;
  ortamGuncelle(dt);
  const atlayinca = (S.havuzGorunum || 'hep') === 'atlayinca';
  const havuzHedef = havuzGorunmeli() && !yerDegisecek ? 1 : 0;
  if (havuzIlk) { havuzAlfa = havuzHedef; havuzIlk = false; }
  havuzAlfa += (havuzHedef - havuzAlfa) * Math.min(1, dt * (havuzHedef ? 5 : (yerDegisecek ? 6 : 2.2)));
  if (havuzAlfa < 0.01 && !havuzHedef) havuzAlfa = 0;
  // görünmezken yeni yere geç (atlayınca modunda bir sonraki atlayışı bekle)
  if (havuzAlfa === 0 && yerDegisecek && !atlayinca) { yeniKonum(); HEDEF.x = rastgeleX; yerDegisecek = false; }
  const konum = S.hedefKonum || (S.hareket ? 'hareketli' : 'orta');
  const ortaX = W * (Number(S.hedefX ?? 50) / 100);
  HEDEF.y = H - 50 - Number(S.hedefY || 0);
  if (konum === 'hareketli') HEDEF.x = W / 2 + Math.sin(zaman * 0.4 * Number(S.hareketHizi ?? 1)) * (W / 2 - HEDEF.yari - HEDEF.kenar - 40);
  else {
    // sabit modda ayar değişince yeni yerine kayar; rastgele modda yer sadece havuz görünmezken değişir
    if (konum !== 'rastgele') HEDEF.x += (ortaX - HEDEF.x) * Math.min(1, dt * 2.5);
  }
  const simdi = performance.now();
  const inis = Number(S.dususHizi) || 45;           // paraşütle iniş hızı (px/sn)
  const havuzUst = HEDEF.y;
  const icYari = HEDEF.yari, disYari = HEDEF.yari + HEDEF.kenar;
  const MAXVX = 900;

  for (const d of dusenler) {
    if (d.durum !== 'dusuyor') continue;
    d.t += dt;
    const acilisY = Number(S.acilisY ?? ACILIS_Y);
    if (d.y < acilisY) {
      d.vy = Math.min(d.vy + 1800 * dt, 600);       // serbest düşüş
    } else if (d.vy > inis) {
      d.vy = Math.max(inis, d.vy - 2400 * dt);      // paraşüt açıldı: hızla yavaşla
    } else {
      d.vy = Math.min(inis, d.vy + 300 * dt);       // çarpışmadan sonra tekrar inişe dön
    }
    d.acilis = Math.max(0, Math.min(1, (d.y - acilisY) * 0.1));
    if (d.acilis > 0 && !d.sesAcildi) { d.sesAcildi = true; ses('acilis'); }
    d.onceY = d.y;
    d.x += d.vx * dt; d.y += d.vy * dt;
    // ekran kenarları: sekme (biraz hızlandırarak)
    if (S.kenarSekme !== false) {
      if (d.x < R) { d.x = R; d.vx = Math.min(MAXVX, Math.abs(d.vx) * 1.05); }
      if (d.x > W - R) { d.x = W - R; d.vx = -Math.min(MAXVX, Math.abs(d.vx) * 1.05); }
    } else if (d.x < -R * 2 || d.x > W + R * 2) { d.y = H + R * 3; }
    d.aci = Math.sin(d.faz + d.t) * Math.PI / 16;
  }

  // karakterler arası esnek çarpışma (havuza inmiş olanlar sabit engel, yerdekiler yok sayılır)
  if (S.cekisme !== false) for (let i = 0; i < dusenler.length; i++) {
    const a = dusenler[i];
    if (a.durum === 'kacti') continue;
    for (let j = i + 1; j < dusenler.length; j++) {
      const b = dusenler[j];
      if (b.durum === 'kacti') continue;
      const aH = a.durum === 'dusuyor', bH = b.durum === 'dusuyor';
      if (!aH && !bH) continue;
      const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy), en = R * 2;
      if (m === 0 || m >= en) continue;
      const nx = dx / m, ny = dy / m, ic = en - m;
      if (aH && bH) { a.x -= nx * ic / 2; a.y -= ny * ic / 2; b.x += nx * ic / 2; b.y += ny * ic / 2; }
      else if (aH) { a.x -= nx * ic; a.y -= ny * ic; }
      else { b.x += nx * ic; b.y += ny * ic; }
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rv < 0) {
        if (aH && bH) { a.vx += rv * nx; a.vy += rv * ny; b.vx -= rv * nx; b.vy -= rv * ny; }
        else if (aH) { a.vx += 2 * rv * nx; a.vy += 2 * rv * ny; }
        else { b.vx -= 2 * rv * nx; b.vy -= 2 * rv * ny; }
      }
    }
  }

  // iniş / havuz kenarı / yer
  for (const d of dusenler) {
    if (d.durum !== 'dusuyor') continue;
    const alt = d.y + R, onceAlt = (d.onceY ?? d.y) + R;
    const dx = Math.abs(d.x - HEDEF.x);
    if (onceAlt <= havuzUst + 2 && alt >= havuzUst && d.vy > 0) {
      if (dx <= icYari) {
        // suya indi
        d.y = havuzUst - R + 10; d.durum = 'indi'; d.bitis = simdi; d.ofs = d.x - HEDEF.x; d.aci = 0;
        const p = Math.round(Math.max(0, (1 - dx / icYari) * 100) * 100) / 100;
        d.puan = p;
        sicrat(d.x, havuzUst);
        ses(p >= 95 ? 'mukemmel' : 'inis');
        if (p >= 95) kutla(d.x, havuzUst - 60);
        api.send('result', { id: d.id, score: p, color: d.isimRenk });
        continue;
      }
      if (dx <= disYari + R * 0.5) {
        // havuzun kenarına çarptı: yukarı ve dışarı sek
        d.y = havuzUst - R;
        d.vy = -Math.abs(d.vy) * 0.6 - 60;
        d.vx = Math.sign(d.x - HEDEF.x || 1) * Math.max(Math.abs(d.vx), 150);
        continue;
      }
    }
    // havuzun yan duvarı: yandan gelen içeri girmesin
    if (alt > havuzUst && dx < disYari + R && dx > disYari - 4) {
      d.x = HEDEF.x + Math.sign(d.x - HEDEF.x || 1) * (disYari + R);
      d.vx = Math.sign(d.x - HEDEF.x) * Math.abs(d.vx);
    }
    if (alt >= YER_Y || d.y > H + R * 2) {
      d.y = YER_Y - R; d.durum = 'kacti'; d.bitis = simdi; d.aci = 0; d.puan = 0;
      ses('iska');
      api.send('miss', { id: d.id, mesafe: Math.round(Math.abs(d.x - HEDEF.x)), color: d.isimRenk });
    }
  }

  for (const d of dusenler) {
    if (d.durum === 'indi') { d.x = HEDEF.x + d.ofs; d.y = havuzUst - R + 10 + Math.sin((simdi - d.bitis) / 280) * 3; }
  }
  // herkes indiyse bir süre sonra ekranı toplu temizle
  const dusen = dusenler.some(d => d.durum === 'dusuyor');
  if (dusenler.length && !dusen) {
    if (!temizlemeZaman) temizlemeZaman = simdi + (Number(S.temizlemeSn) || 10) * 1000;
    if (simdi > temizlemeZaman) {
      for (const d of dusenler) d.alfa -= dt * 1.5;
      if (dusenler.every(d => d.alfa <= 0)) { dusenler.length = 0; temizlemeZaman = 0; if (!tur && !atlayinca) yerDegistir(); }
    }
  } else temizlemeZaman = 0;

  for (let i = damlalar.length - 1; i >= 0; i--) {
    const p = damlalar[i];
    const hava = p.sekil === 'konfeti' || p.sekil === 'yaprak' || p.sekil === 'kar' || p.sekil === 'piksel' || p.kisa;
    p.vy += (hava ? 520 : 900) * dt; if (hava) p.vx *= (1 - 1.5 * dt);
    p.x += p.vx * dt; p.y += p.vy * dt; p.don += p.donHiz * dt;
    if ((p.kisa && p.t > 0.6) || (p.t > 0.2 && p.y > HEDEF.y + (hava ? 40 : 0))) damlalar.splice(i, 1);
  }
  for (let i = dalgalar.length - 1; i >= 0; i--) { dalgalar[i].t += dt; if (dalgalar[i].t > 1.4) dalgalar.splice(i, 1); }
  for (let i = yazilar.length - 1; i >= 0; i--) {
    const y = yazilar[i];
    y.t += dt; y.y -= 40 * dt;
    if (y.t > 2.2) yazilar.splice(i, 1);
  }
}

// ---------- Tur modu bantları ----------
let tur = null;        // { asama, bitisZaman, sayi, sonIsim }
let ilan = null;       // { kazanan, ilk3, kisi, bitis }
function turBandiCiz() {
  const simdi = performance.now();
  const T = tema();
  if (tur && tur.asama === 'toplama') {
    const kalan = Math.max(0, Math.ceil((tur.bitisZaman - simdi) / 1000));
    const w = 760, h = 150, x = W / 2 - w / 2, y = 40;
    ctx.save();
    ctx.fillStyle = 'rgba(10,12,20,.82)'; yuvarlakDikdortgen(x, y, w, h, 22); ctx.fill();
    ctx.strokeStyle = T.vurgu; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 40px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText('🪂 ATLAMA TURU', W / 2 - 90, y + 48);
    ctx.font = '700 26px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = T.vurgu;
    ctx.fillText(`Katılmak için chat'e ${S.komut} yaz`, W / 2 - 90, y + 96);
    ctx.font = '600 20px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = '#c9cfdb';
    ctx.fillText(`${tur.sayi} kişi katıldı${tur.sonIsim ? ' · son: ' + tur.sonIsim : ''}`, W / 2 - 90, y + 128);
    // geri sayım dairesi
    const cx = x + w - 90, cy = y + h / 2, r = 52;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
    const oran = tur.toplam ? Math.max(0, (tur.bitisZaman - simdi) / (tur.toplam * 1000)) : 0;
    ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + oran * Math.PI * 2);
    ctx.strokeStyle = kalan <= 5 ? '#ff4d5e' : T.vurgu; ctx.lineWidth = 8; ctx.stroke();
    ctx.font = '900 44px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = kalan <= 5 ? '#ff4d5e' : '#fff';
    ctx.fillText(String(kalan), cx, cy + 2);
    ctx.restore();
    if (kalan <= 5 && kalan > 0 && kalan !== tur.sonTik) { tur.sonTik = kalan; ses('tik'); }
  } else if (tur && tur.asama === 'dusus') {
    ctx.save();
    ctx.fillStyle = 'rgba(10,12,20,.7)'; yuvarlakDikdortgen(W / 2 - 200, 40, 400, 56, 16); ctx.fill();
    ctx.font = '800 26px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`🪂 ${tur.sayi} kişi atlıyor…`, W / 2, 69);
    ctx.restore();
  }
  if (ilan && simdi < ilan.bitis) {
    const a = Math.min(1, (ilan.bitis - simdi) / 600, (simdi - ilan.basla) / 300);
    const w = 820, h = ilan.ilk3.length > 1 ? 250 : 190, x = W / 2 - w / 2, y = H * 0.24;
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = 'rgba(10,12,20,.88)'; yuvarlakDikdortgen(x, y, w, h, 26); ctx.fill();
    ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 4; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (ilan.kazanan) {
      ctx.font = '800 30px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd700';
      ctx.fillText(ilan.kazanan.yakin ? '🏆 KAZANAN · havuza en yakın inen' : '🏆 KAZANAN', W / 2, y + 44);
      ctx.font = '900 62px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = ilan.kazanan.color || '#fff';
      ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(ilan.kazanan.name, W / 2, y + 106); ctx.fillText(ilan.kazanan.name, W / 2, y + 106);
      ctx.font = '800 30px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = '#fff';
      ctx.fillText(ilan.kazanan.yakin ? `Kimse havuza inemedi · ${ilan.kisi} kişi katıldı` : `${ilan.kazanan.score.toFixed(2)} puan · ${ilan.kisi} kişi katıldı`, W / 2, y + 154);
      if (ilan.ilk3.length > 1) {
        ctx.font = '700 24px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = '#c9cfdb';
        ctx.fillText(ilan.ilk3.slice(1).map((o, i) => `${i + 2}. ${o.name}${o.yakin ? '' : ' ' + o.score.toFixed(2)}`).join('     '), W / 2, y + 210);
      }
    } else {
      ctx.font = '900 44px system-ui, "Segoe UI", sans-serif'; ctx.fillStyle = '#fff';
      ctx.fillText(ilan.kisi ? 'Kimse havuza inemedi! 😅' : 'Tura kimse katılmadı', W / 2, y + h / 2);
    }
    ctx.restore();
  }
}

// ---------- Kutlama ve parıltı ----------
function kutla(x, y) {
  const renk = ['#ffd700', '#ff595e', '#8ac926', '#1982c4', '#ff8fab', '#ffffff'];
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2, v = 200 + Math.random() * 420;
    damlalar.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 250, t: 0, r: 3 + Math.random() * 3,
      renk: renk[i % renk.length], sekil: 'konfeti', don: Math.random() * 6, donHiz: (Math.random() - 0.5) * 16 });
  }
}
function parilti(x, y) {
  damlalar.push({ x, y, vx: (Math.random() - 0.5) * 40, vy: 30 + Math.random() * 40, t: 0, r: 2 + Math.random() * 2,
    renk: Math.random() < 0.5 ? '#ffe680' : '#ffffff', sekil: 'kivilcim', don: 0, donHiz: 0, kisa: true });
}

// ---------- Ses (WebAudio ile anında üretilir, dosya gerekmez) ----------
let actx = null;
function ses(tur) {
  if (S.ses === false) return;
  // yayıncının yüklediği özel ses varsa onu çal
  if (window.ChatparkOrtak && window.ChatparkOrtak.ozelSes('atla', tur, Number(S.sesSeviyesi ?? 0.5))) return;
  if (window.CHATPARK_SESSIZ) return;
  if ((tur === 'ucus' || tur === 'acilis') && S.sesParasut === false) return;
  if ((tur === 'inis' || tur === 'iska') && S.sesInis === false) return;
  if ((tur === 'mukemmel' || tur === 'kazanan' || tur === 'turBasla' || tur === 'tik') && S.sesKutlama === false) return;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const sev = Math.max(0, Math.min(1, Number(S.sesSeviyesi ?? 0.5)));
    if (sev <= 0) return;
    const t = actx.currentTime;
    const cikis = actx.createGain(); cikis.gain.value = sev; cikis.connect(actx.destination);
    const gurultu = (sure, f1, f2, tip, hacim) => {
      const n = Math.floor(actx.sampleRate * sure), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = actx.createBufferSource(); src.buffer = buf;
      const fl = actx.createBiquadFilter(); fl.type = tip; fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(f2, t + sure);
      const g = actx.createGain(); g.gain.setValueAtTime(hacim, t); g.gain.exponentialRampToValueAtTime(0.001, t + sure);
      src.connect(fl); fl.connect(g); g.connect(cikis); src.start(t);
    };
    const ton = (f, bas, sure, dalga = 'triangle', hacim = 0.25, f2) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = dalga; o.frequency.setValueAtTime(f, t + bas); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + bas + sure);
      g.gain.setValueAtTime(0.0001, t + bas); g.gain.exponentialRampToValueAtTime(hacim, t + bas + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + bas + sure);
      o.connect(g); g.connect(cikis); o.start(t + bas); o.stop(t + bas + sure + 0.02);
    };
    const efekt = tema().efekt;
    switch (tur) {
      case 'ucus': gurultu(0.25, 2500, 700, 'bandpass', 0.12); break;
      case 'acilis': gurultu(0.22, 900, 250, 'bandpass', 0.5); ton(180, 0, 0.12, 'sine', 0.15, 120); break;
      case 'inis':
        if (efekt === 'su' || efekt === 'iksir') { gurultu(0.45, 1800, 300, 'lowpass', 0.6); ton(420, 0, 0.18, 'sine', 0.18, 140); }
        else if (efekt === 'konfeti') { gurultu(0.12, 3000, 1500, 'highpass', 0.5); ton(660, 0.02, 0.15, 'triangle', 0.15); }
        else if (efekt === 'kivilcim') { ton(880, 0, 0.12, 'square', 0.08, 1760); ton(1320, 0.06, 0.15, 'square', 0.06); }
        else gurultu(0.3, 1200, 200, 'lowpass', 0.45);
        break;
      case 'iska': ton(140, 0, 0.18, 'sine', 0.3, 55); gurultu(0.12, 400, 100, 'lowpass', 0.25); break;
      case 'mukemmel': [523, 659, 784, 1047].forEach((f, i) => ton(f, i * 0.08, 0.22, 'triangle', 0.22)); gurultu(0.45, 1800, 300, 'lowpass', 0.4); break;
      case 'tik': ton(1000, 0, 0.06, 'square', 0.08); break;
      case 'turBasla': ton(660, 0, 0.15, 'triangle', 0.25); ton(880, 0.15, 0.25, 'triangle', 0.25); break;
      case 'kazanan': [523, 659, 784, 659, 784, 1047].forEach((f, i) => ton(f, i * 0.12, i === 5 ? 0.6 : 0.16, 'triangle', 0.25)); break;
    }
  } catch (e) { /* ses yoksa oyun yine çalışır */ }
}

// ---------- Çizim ----------
function yuvarlakDikdortgen(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// =====================================================================
//  TEMALAR — her tema: hedef çizimi, paraşüt renkleri, iniş efekti, ortam efekti
// =====================================================================
const TEMALAR = {
  klasik:    { ad: 'Klasik Havuz', hedef: 'havuz', efekt: 'su', ortam: null, vurgu: '#53fc18',
               parasut: ['#8e5cf7','#e94560','#ff9f1c','#2ec4b6','#3a86ff','#ff5ad1','#06d6a0','#ef476f'],
               damla: ['rgba(200,240,255,.95)'] },
  plaj:      { ad: 'Plaj', hedef: 'plaj', efekt: 'su', ortam: null, vurgu: '#ffd166',
               parasut: ['#ff6b6b','#ffd166','#06d6a0','#118ab2','#f78c6b','#4cc9f0'],
               damla: ['rgba(210,250,255,.95)', 'rgba(150,235,230,.95)'] },
  kis:       { ad: 'Kış', hedef: 'buz', efekt: 'kar', ortam: 'kar', vurgu: '#9fe3ff',
               parasut: ['#e63946','#2a9d8f','#1d3557','#e63946','#457b9d','#f4a261'],
               damla: ['#ffffff', '#e8f7ff'] },
  sonbahar:  { ad: 'Sonbahar', hedef: 'yaprak', efekt: 'yaprak', ortam: 'yaprak', vurgu: '#ff9f1c',
               parasut: ['#d1495b','#edae49','#c1666b','#8d5524','#e76f51','#606c38'],
               damla: ['#e76f51', '#f4a261', '#e9c46a', '#d1495b', '#bc6c25'] },
  neon:      { ad: 'Neon Gece', hedef: 'neon', efekt: 'kivilcim', ortam: 'yildiz', vurgu: '#00f5ff',
               parasut: ['#ff00e5','#00f5ff','#b4ff00','#7b2cff','#ff2e63','#00ff9d'],
               damla: ['#ff00e5', '#00f5ff', '#b4ff00', '#ffffff'] },
  dogumgunu: { ad: 'Doğum Günü', hedef: 'pasta', efekt: 'konfeti', ortam: 'konfeti', vurgu: '#ff8fab',
               parasut: ['#ffafcc','#bde0fe','#cdb4db','#ffc8dd','#a2d2ff','#fdffb6'],
               damla: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff8fab'] },
  cadilar:   { ad: 'Cadılar Bayramı', hedef: 'kazan', efekt: 'iksir', ortam: 'ruh', vurgu: '#ff8c1a',
               parasut: ['#ff8c1a','#7b2cbf','#2b2d42','#55a630','#9d4edd','#e85d04'],
               damla: ['#7cff4f', '#b9ff8a', '#3ddc4b'] }
};
Object.assign(TEMALAR, {
  uzay:     { ad: 'Uzay', hedef: 'uzay', efekt: 'kivilcim', ortam: 'yildiz', vurgu: '#7cf3ff',
              parasut: ['#7b2cbf','#3a86ff','#ff006e','#8338ec','#00b4d8','#f72585'],
              damla: ['#ffffff', '#7cf3ff', '#b388ff'] },
  okyanus:  { ad: 'Okyanus', hedef: 'simit', efekt: 'su', ortam: 'kabarcik', vurgu: '#4dd0e1',
              parasut: ['#ff7043','#26c6da','#ffca28','#ef5350','#42a5f5','#66bb6a'],
              damla: ['rgba(200,245,255,.95)', 'rgba(130,220,240,.95)'] },
  lav:      { ad: 'Lav', hedef: 'lav', efekt: 'kivilcim', ortam: 'kor', vurgu: '#ff6d00',
              parasut: ['#263238','#ff6d00','#d50000','#ffab00','#4e342e','#ff3d00'],
              damla: ['#ff6d00', '#ffab00', '#ff3d00', '#ffd180'] },
  sakura:   { ad: 'Sakura', hedef: 'sakura', efekt: 'yaprak', ortam: 'cicek', vurgu: '#ff8fb1',
              parasut: ['#ffb7c5','#ffffff','#e5989b','#b5838d','#ffcad4','#f4acb7'],
              damla: ['#ffc2d1', '#ffb3c6', '#ffe5ec', '#ff8fab'] },
  retro:    { ad: 'Retro Arcade', hedef: 'retro', efekt: 'piksel', ortam: 'piksel', vurgu: '#ff2fd0',
              parasut: ['#ff2fd0','#00e5ff','#ffe600','#39ff14','#ff6b00','#7c4dff'],
              damla: ['#ff2fd0', '#00e5ff', '#ffe600', '#39ff14'] },
  yilbasi:  { ad: 'Yılbaşı', hedef: 'hediye', efekt: 'konfeti', ortam: 'kar', vurgu: '#ffd54f',
              parasut: ['#c62828','#2e7d32','#ffd54f','#ffffff','#b71c1c','#1b5e20'],
              damla: ['#c62828', '#2e7d32', '#ffd54f', '#ffffff'] },
  seker:    { ad: 'Şeker Diyarı', hedef: 'seker', efekt: 'konfeti', ortam: 'konfeti', vurgu: '#ff70a6',
              parasut: ['#ff70a6','#70d6ff','#ffd670','#e9ff70','#ff9770','#c77dff'],
              damla: ['#ff70a6', '#70d6ff', '#ffd670', '#e9ff70', '#c77dff'] },
  orman:    { ad: 'Orman Gölü', hedef: 'gol', efekt: 'su', ortam: 'atesbocegi', vurgu: '#b5e48c',
              parasut: ['#606c38','#dda15e','#bc6c25','#283618','#52b788','#e9c46a'],
              damla: ['rgba(190,235,220,.95)', 'rgba(150,210,190,.95)'] }
});
const TEMA_SIRA = ['klasik', 'plaj', 'kis', 'sonbahar', 'neon', 'dogumgunu', 'cadilar', 'uzay', 'okyanus', 'lav', 'sakura', 'retro', 'yilbasi', 'seker', 'orman'];

function otomatikTema() {
  const d = new Date(), ay = d.getMonth() + 1, gun = d.getDate();
  if ((ay === 10 && gun >= 20) || (ay === 11 && gun <= 2)) return 'cadilar';
  if ((ay === 12 && gun >= 20) || (ay === 1 && gun <= 2)) return 'yilbasi';
  if (ay === 4) return 'sakura';
  if (ay === 12 || ay <= 2) return 'kis';
  if (ay >= 9 && ay <= 11) return 'sonbahar';
  if (ay >= 6 && ay <= 8) return 'plaj';
  return 'klasik';
}
function tema() {
  const id = S.tema === 'otomatik' ? otomatikTema() : S.tema;
  return TEMALAR[id] || TEMALAR.klasik;
}

// sabit rastgelelik (her karede aynı süsleme için)
function tohum(n) { let t = n * 9301 + 49297; return () => ((t = (t * 9301 + 49297) % 233280) / 233280); }

// Ortak gövde: gölge + yan yüz + üst kenar halkası
function govde(kenarRenk, yanRenk, kal = 30, parlak = true) {
  const { x, y, yari, kenar, basik } = HEDEF;
  const dis = yari + kenar;
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(x, y + kal + 8, dis + 10, dis * basik + 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = yanRenk;
  ctx.beginPath();
  ctx.ellipse(x, y, dis, dis * basik, 0, 0, Math.PI);
  ctx.ellipse(x, y + kal, dis, dis * basik, 0, Math.PI, 0, true);
  ctx.closePath(); ctx.fill();
  const yan = ctx.createLinearGradient(0, y, 0, y + kal + dis * basik);
  yan.addColorStop(0, 'rgba(255,255,255,.22)'); yan.addColorStop(0.4, 'rgba(255,255,255,0)'); yan.addColorStop(1, 'rgba(0,0,0,.28)');
  ctx.fillStyle = yan; ctx.fill();
  if (kenarRenk) {
    ctx.fillStyle = kenarRenk;
    ctx.beginPath(); ctx.ellipse(x, y, dis, dis * basik, 0, 0, Math.PI * 2); ctx.fill();
    if (parlak) {
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y - 2, dis - kenar / 2, (dis - kenar / 2) * basik, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  }
}
function icElips() { const { x, y, yari, basik } = HEDEF; ctx.beginPath(); ctx.ellipse(x, y, yari, yari * basik, 0, 0, Math.PI * 2); }
function suCiz(ust, alt) {
  const { x, y, yari, basik } = HEDEF;
  const g = ctx.createLinearGradient(0, y - yari * basik, 0, y + yari * basik);
  g.addColorStop(0, ust); g.addColorStop(1, alt);
  ctx.fillStyle = g; icElips(); ctx.fill();
  ctx.save(); icElips(); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2;
  for (let k = 0; k < 5; k++) {
    const px = x - yari + ((zaman * 25 + k * 95) % (yari * 2));
    const py = y - 18 + (k % 3) * 15;
    ctx.beginPath(); ctx.moveTo(px - 18, py); ctx.quadraticCurveTo(px, py - 4, px + 18, py); ctx.stroke();
  }
  dalgaCiz('#fff');
  ctx.restore();
}
function dalgaCiz(renk) {
  const { basik } = HEDEF;
  for (const d of dalgalar) {
    if (d.t < 0) continue;
    const r = 14 + d.t * 90;
    ctx.globalAlpha = Math.max(0, 1 - d.t / 1.4);
    ctx.strokeStyle = renk; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(d.x, d.y, r, r * basik * 1.2, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// kenar boyunca eşit aralıklı noktalar (süsleme için)
function kenarNoktalari(n, r) {
  const { x, y, basik } = HEDEF; const out = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push([x + Math.cos(a) * r, y + Math.sin(a) * r * basik, a]); }
  return out;
}

const HEDEF_CIZ = {
  uzay() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    govde('#546e7a', '#37474f', 24);
    const g = ctx.createLinearGradient(0, y - yari * basik, 0, y + yari * basik);
    g.addColorStop(0, '#263238'); g.addColorStop(1, '#455a64');
    ctx.fillStyle = g; icElips(); ctx.fill();
    ctx.strokeStyle = 'rgba(124,243,255,.55)'; ctx.lineWidth = 3;
    [0.75, 0.45].forEach(k => { ctx.beginPath(); ctx.ellipse(x, y, yari * k, yari * k * basik, 0, 0, Math.PI * 2); ctx.stroke(); });
    ctx.fillStyle = '#7cf3ff'; ctx.font = `900 ${Math.round(yari * 0.28)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.translate(x, y); ctx.scale(1, basik * 2.2); ctx.fillText('H', 0, 0); ctx.restore();
    kenarNoktalari(14, dis - kenar / 2).forEach(([px, py], i) => {
      const yan = Math.sin(zaman * 4 + i) > 0.3;
      ctx.fillStyle = yan ? (i % 2 ? '#ff1744' : '#7cf3ff') : '#37474f';
      ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
    });
  },
  simit() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar + 8;
    // etrafta deniz
    ctx.fillStyle = 'rgba(41,182,246,.35)'; ctx.beginPath(); ctx.ellipse(x, y + 6, dis + 60, (dis + 60) * basik, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) { const r = dis + 20 + ((zaman * 20 + k * 15) % 45); ctx.globalAlpha = 1 - (r - dis - 20) / 45; ctx.beginPath(); ctx.ellipse(x, y + 6, r, r * basik, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1;
    const n = 8;           // can simidi: turuncu-beyaz
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ff5722';
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.ellipse(x, y, dis, dis * basik, 0, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#bf360c'; ctx.beginPath(); ctx.ellipse(x, y + 10, dis, dis * basik, 0, 0, Math.PI); ctx.ellipse(x, y, dis, dis * basik, 0, Math.PI, 0, true); ctx.fill();
    suCiz('#0277bd', '#4fc3f7');
  },
  lav() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    govde('#3e2723', '#2b1d19', 34, false);
    const r0 = tohum(11);
    ctx.fillStyle = '#4e342e';
    for (const [px, py] of kenarNoktalari(22, dis - kenar * 0.4)) { ctx.beginPath(); ctx.ellipse(px, py - 2, kenar * (0.5 + r0() * 0.3), kenar * 0.4, r0(), 0, Math.PI * 2); ctx.fill(); }
    const g = ctx.createRadialGradient(x, y, 10, x, y, yari);
    g.addColorStop(0, '#ffea00'); g.addColorStop(0.45, '#ff9100'); g.addColorStop(1, '#d50000');
    ctx.fillStyle = g; icElips(); ctx.fill();
    ctx.save(); icElips(); ctx.clip();
    ctx.strokeStyle = 'rgba(80,20,0,.45)'; ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) { const px = x + Math.sin(zaman * 0.3 + i * 2) * yari * 0.7; ctx.beginPath(); ctx.ellipse(px, y + Math.cos(i * 1.7) * yari * basik * 0.5, 28, 7, 0.3, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 6; i++) { const f = (zaman * 0.8 + i * 0.29) % 1; ctx.globalAlpha = 1 - f; ctx.fillStyle = '#ffea00'; ctx.beginPath(); ctx.arc(x + Math.sin(i * 5.3) * yari * 0.7, y + Math.cos(i * 2.9) * yari * basik * 0.5, 3 + f * 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1; dalgaCiz('#ffea00'); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25;
    const pr = ctx.createRadialGradient(x, y, 10, x, y, dis * 1.2); pr.addColorStop(0, '#ff6d00'); pr.addColorStop(1, 'rgba(255,109,0,0)');
    ctx.fillStyle = pr; ctx.beginPath(); ctx.ellipse(x, y - 20, dis * 1.2, dis * 0.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  },
  sakura() {
    govde('#d7b98e', '#a1866f');
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * yari, y + Math.sin(a) * yari * basik); ctx.lineTo(x + Math.cos(a) * dis, y + Math.sin(a) * dis * basik); ctx.stroke(); }
    suCiz('#3a7ca5', '#81c3d7');
    ctx.save(); icElips(); ctx.clip();
    ctx.fillStyle = '#52b788'; ctx.beginPath(); ctx.ellipse(x - yari * 0.55, y + 6, 30, 10, 0, 0.3, Math.PI * 2 - 0.3); ctx.lineTo(x - yari * 0.55, y + 6); ctx.fill();
    const r = tohum(5);
    for (let i = 0; i < 16; i++) { ctx.fillStyle = ['#ffc2d1', '#ffb3c6', '#ffe5ec'][i % 3]; ctx.beginPath(); ctx.ellipse(x + (r() * 2 - 1) * yari * 0.9 + Math.sin(zaman + i) * 4, y + (r() * 2 - 1) * yari * basik * 0.8, 7, 4, r() * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  },
  retro() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    ctx.save();
    const adim = 8;                       // pikselli çizim: her şeyi 8 px kareye yuvarla
    const pikselElips = (rx, ry, renk) => {
      ctx.fillStyle = renk;
      for (let py = -ry; py <= ry; py += adim) {
        const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (py / ry) ** 2)) / adim) * adim;
        ctx.fillRect(Math.round((x - w) / adim) * adim, Math.round((y + py) / adim) * adim, w * 2, adim);
      }
    };
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - dis, y + 30, dis * 2, 16);
    for (let k = 0; k < 4; k++) pikselElips(dis, dis * basik + 24 - k * 8, k % 2 ? '#2b0f3a' : '#3d1552');
    pikselElips(dis, dis * basik, '#00e5ff');
    const renkler = ['#ff2fd0', '#1a0b2e', '#ffe600', '#1a0b2e', '#39ff14'];
    renkler.forEach((c, i) => { const r = yari * (1 - i / renkler.length); pikselElips(r, r * basik, c); });
    ctx.restore();
  },
  hediye() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    govde('#c62828', '#8e0000', 52, false);
    ctx.fillStyle = '#ffd54f';             // kurdele (yanlarda)
    ctx.fillRect(x - 14, y, 28, 52 + dis * basik);
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.ellipse(x, y, dis, dis * basik, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd54f';
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, dis, dis * basik, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillRect(x - 14, y - dis, 28, dis * 2); ctx.fillRect(x - dis, y - 6, dis * 2, 12); ctx.restore();
    ctx.fillStyle = '#ffeb3b';             // fiyonk
    ctx.beginPath(); ctx.ellipse(x - 26, y - 14, 26, 14, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 26, y - 14, 26, 14, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fbc02d'; ctx.beginPath(); ctx.arc(x, y - 8, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [px, py] of kenarNoktalari(18, dis - 6)) if (py < y) { ctx.beginPath(); ctx.arc(px, py - 3, 6, 0, Math.PI * 2); ctx.fill(); }
  },
  seker() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    govde(null, '#ff9ebb', 34, false);
    const n = 20;                          // nane şekeri gibi pembe-beyaz kenar
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ff4d8d';
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.ellipse(x, y, dis, dis * basik, 0, (i / n) * Math.PI * 2 + zaman * 0.2, ((i + 1) / n) * Math.PI * 2 + zaman * 0.2); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#fff0f6'; icElips(); ctx.fill();
    ctx.save(); icElips(); ctx.clip();
    const r = tohum(9), renk = ['#ff70a6', '#70d6ff', '#ffd670', '#e9ff70', '#c77dff', '#ff9770'];
    for (let i = 0; i < 46; i++) {
      const px = x + (r() * 2 - 1) * yari, py = y + (r() * 2 - 1) * yari * basik, rr = 7 + r() * 6;
      ctx.fillStyle = renk[i % renk.length]; ctx.beginPath(); ctx.ellipse(px, py, rr, rr * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(px - rr * 0.3, py - rr * 0.25, rr * 0.25, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },
  gol() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 20, dis + 20, dis * basik + 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4c7a34'; ctx.beginPath(); ctx.ellipse(x, y + 8, dis + 14, dis * basik + 10, 0, 0, Math.PI * 2); ctx.fill();
    const r0 = tohum(4);
    for (const [px, py] of kenarNoktalari(26, dis - kenar * 0.35)) {   // taşlar
      ctx.fillStyle = ['#8d99ae', '#adb5bd', '#6c757d'][Math.floor(r0() * 3)];
      ctx.beginPath(); ctx.ellipse(px, py, kenar * (0.45 + r0() * 0.25), kenar * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    }
    suCiz('#1b4332', '#2d6a4f');
    ctx.save(); icElips(); ctx.clip();
    const r = tohum(2);
    for (let i = 0; i < 5; i++) {         // nilüferler
      const px = x + (r() * 2 - 1) * yari * 0.8, py = y + (r() * 2 - 1) * yari * basik * 0.7;
      ctx.fillStyle = '#74c69d'; ctx.beginPath(); ctx.ellipse(px, py, 22, 8, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(px, py); ctx.fill();
      if (i % 2 === 0) { ctx.fillStyle = '#ffafcc'; ctx.beginPath(); ctx.arc(px + 4, py - 3, 5, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  },

  havuz() { govde('#e03a3e', '#9e1b24'); suCiz('#1f7fd1', '#6ad0ff'); },

  plaj() {
    govde(null, '#1c5fb8');
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar, n = 16;
    for (let i = 0; i < n; i++) {         // şişme havuz: mavi-beyaz dilimli kenar
      ctx.fillStyle = i % 2 ? '#ffffff' : '#2f80ed';
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.ellipse(x, y, dis, dis * basik, 0, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y - 2, dis - kenar / 2, (dis - kenar / 2) * basik, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    suCiz('#13b5c8', '#7ff0e6');
    // yüzen top
    const bx = x + yari * 0.55, by = y - 6 + Math.sin(zaman * 2) * 3;
    ['#ff6b6b', '#ffffff', '#ffd166', '#ffffff', '#118ab2', '#ffffff'].forEach((c, i) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(bx, by);
      ctx.arc(bx, by, 14, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2); ctx.closePath(); ctx.fill();
    });
  },

  buz() {
    govde('#f4fbff', '#b9cfe0');
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    // buz yüzeyi
    const g = ctx.createLinearGradient(0, y - yari * basik, 0, y + yari * basik);
    g.addColorStop(0, '#bfe9ff'); g.addColorStop(1, '#eafaff');
    ctx.fillStyle = g; icElips(); ctx.fill();
    ctx.save(); icElips(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
    for (let k = 0; k < 4; k++) { const px = x - yari * 0.7 + k * yari * 0.45; ctx.beginPath(); ctx.moveTo(px, y + 14); ctx.lineTo(px + 40, y - 14); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(120,180,220,.35)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - 60, y + 4); ctx.lineTo(x - 20, y - 6); ctx.lineTo(x + 30, y + 8); ctx.lineTo(x + 80, y - 2); ctx.stroke();
    ctx.restore();
    // kar tümsekleri
    ctx.fillStyle = '#ffffff';
    for (const [px, py] of kenarNoktalari(26, dis - kenar * 0.4)) { ctx.beginPath(); ctx.arc(px, py - 3, kenar * 0.55, 0, Math.PI * 2); ctx.fill(); }
  },

  yaprak() {
    // tahta fıçı + içinde yaprak yığını
    govde('#8b5a2b', '#6b4220');
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2;
    for (let i = -5; i <= 5; i++) { const px = x + (i / 5.5) * dis; ctx.beginPath(); ctx.moveTo(px, y + 6); ctx.lineTo(px, y + 30 + Math.sqrt(Math.max(0, 1 - (i / 5.5) ** 2)) * dis * basik); ctx.stroke(); }
    ctx.strokeStyle = '#3d2a1a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, y + 16, dis, dis * basik, 0, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#5a3a1c'; icElips(); ctx.fill();
    ctx.save(); icElips(); ctx.clip();
    const r = tohum(7), renk = TEMALAR.sonbahar.damla;
    for (let i = 0; i < 70; i++) {
      const px = x + (r() * 2 - 1) * yari, py = y + (r() * 2 - 1) * yari * basik;
      ctx.fillStyle = renk[Math.floor(r() * renk.length)];
      ctx.beginPath(); ctx.ellipse(px, py, 13, 6, r() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },

  neon() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    govde(null, '#14082a', 26, false);
    ctx.fillStyle = 'rgba(20,8,42,.85)'; icElips(); ctx.fill();
    const nabiz = 0.7 + Math.sin(zaman * 3) * 0.3;
    ctx.save();
    ctx.shadowBlur = 22;
    [[dis - 6, '#ff00e5', 6], [yari * 0.72, '#00f5ff', 3], [yari * 0.42, '#00f5ff', 3], [yari * 0.14, '#b4ff00', 4]].forEach(([r, c, w]) => {
      ctx.shadowColor = c; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.globalAlpha = r > yari ? 1 : nabiz;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * basik, 0, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.restore();
    ctx.strokeStyle = '#ff00e5'; ctx.lineWidth = 2; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.ellipse(x, y + 26, dis, dis * basik, 0, 0, Math.PI); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.save(); icElips(); ctx.clip(); dalgaCiz('#00f5ff'); ctx.restore();
  },

  pasta() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar, kal = 46;
    govde(null, '#ff8fab', kal, false);
    ctx.fillStyle = '#ffe5ec';           // krem katmanı
    ctx.beginPath(); ctx.ellipse(x, y + kal * 0.5, dis, dis * basik, 0, 0, Math.PI);
    ctx.ellipse(x, y + kal * 0.5 + 8, dis, dis * basik, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff5f8';           // üst krema
    ctx.beginPath(); ctx.ellipse(x, y, dis, dis * basik, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 14; i++) {       // akan krema
      const a = (i / 14) * Math.PI, px = x + Math.cos(a) * dis, py = y + Math.sin(a) * dis * basik;
      ctx.beginPath(); ctx.ellipse(px, py + 6, 7, 12 + (i % 3) * 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fffafc'; icElips(); ctx.fill();
    const r = tohum(3), sekerler = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
    ctx.save(); icElips(); ctx.clip();
    for (let i = 0; i < 60; i++) {       // renkli şekerlemeler
      ctx.fillStyle = sekerler[i % sekerler.length];
      ctx.save(); ctx.translate(x + (r() * 2 - 1) * yari, y + (r() * 2 - 1) * yari * basik); ctx.rotate(r() * 3);
      ctx.fillRect(-4, -1.5, 8, 3); ctx.restore();
    }
    ctx.restore();
    for (const [px, py] of kenarNoktalari(8, yari * 0.86)) {   // mumlar
      if (py > y + 4) continue;
      ctx.fillStyle = '#bde0fe'; ctx.fillRect(px - 4, py - 26, 8, 26);
      ctx.fillStyle = '#ff8fab'; ctx.fillRect(px - 4, py - 20, 8, 4); ctx.fillRect(px - 4, py - 10, 8, 4);
      const t = Math.sin(zaman * 12 + px) * 1.5;
      ctx.fillStyle = '#ffca3a'; ctx.beginPath(); ctx.ellipse(px + t * 0.3, py - 33, 4, 8 + t, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(px, py - 31, 1.6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  },

  kazan() {
    const { x, y, yari, kenar, basik } = HEDEF, dis = yari + kenar;
    // ayaklar
    ctx.fillStyle = '#1b1b22';
    for (const f of [-0.6, 0, 0.6]) ctx.fillRect(x + f * dis - 9, y + 40, 18, 24);
    govde('#2b2b33', '#1f1f27', 52, false);
    ctx.strokeStyle = '#4a4a58'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y - 2, dis - kenar / 2, (dis - kenar / 2) * basik, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    // iksir
    const g = ctx.createRadialGradient(x, y, 10, x, y, yari);
    g.addColorStop(0, '#b9ff8a'); g.addColorStop(1, '#2fae2f');
    ctx.fillStyle = g; icElips(); ctx.fill();
    ctx.save(); icElips(); ctx.clip();
    for (let i = 0; i < 9; i++) {         // fokurdayan kabarcıklar
      const faz = (zaman * 0.7 + i * 0.37) % 1;
      const px = x + Math.sin(i * 7.1) * yari * 0.8, py = y + Math.cos(i * 3.3) * yari * basik * 0.6;
      ctx.globalAlpha = 1 - faz; ctx.strokeStyle = '#e4ffd0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, 3 + faz * 10, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1; dalgaCiz('#e4ffd0'); ctx.restore();
    // buhar
    ctx.save(); ctx.globalAlpha = 0.09; ctx.fillStyle = '#c8ffb0';
    for (let i = 0; i < 4; i++) { const t = (zaman * 0.3 + i / 4) % 1; ctx.beginPath(); ctx.arc(x + Math.sin(t * 6 + i) * 60 - 90 + i * 60, y - t * 120, 20 + t * 30, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
};

function hedefCiz() {
  const { x, y, yari, kenar, basik } = HEDEF;
  const dis = yari + kenar;
  const alfa = havuzAlfa;
  if (alfa <= 0.01) {
    // önizlemede havuzun gizli olduğunu belirt (OBS'te hiçbir şey çizilmez)
    if (window.CHATPARK_SESSIZ) {
      ctx.save(); ctx.font = '600 34px system-ui, "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText('Havuz gizli: biri atlayınca görünür', W / 2, H - 120); ctx.restore();
    }
    return;
  }
  ctx.save();
  ctx.globalAlpha = alfa;
  (HEDEF_CIZ[tema().hedef] || HEDEF_CIZ.havuz)();
  ctx.restore();
  // ipucu (ekran boşken)
  ctx.font = '700 22px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 5;
  const ipucu = "Chat'e " + S.komut + ' yaz 🪂';
  const iy = y - dis * basik - (tema().hedef === 'pasta' ? 50 : 22);
  ctx.globalAlpha = dusenler.length || S.ipucuGoster === false ? 0 : 0.9 * havuzAlfa;
  ctx.strokeText(ipucu, x, iy);
  ctx.fillStyle = '#fff'; ctx.fillText(ipucu, x, iy);
  ctx.globalAlpha = 1;
}

// ---------- iniş efekti parçacıkları ----------
function damlaCiz() {
  for (const p of damlalar) {
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.don);
    ctx.fillStyle = p.renk || 'rgba(200,240,255,.95)';
    if (p.sekil === 'konfeti') ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
    else if (p.sekil === 'yaprak') { ctx.beginPath(); ctx.ellipse(0, 0, p.r * 2, p.r, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (p.sekil === 'piksel') { ctx.rotate(-p.don); ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); }
    else if (p.sekil === 'kivilcim') { ctx.shadowBlur = 12; ctx.shadowColor = p.renk; ctx.fillRect(-p.r * 0.4, -p.r * 1.4, p.r * 0.8, p.r * 2.8); }
    else { ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

// ---------- ortam efekti (kar, yaprak, yıldız, konfeti, ruhlar) ----------
const ortam = [];
function ortamGuncelle(dt) {
  const tur = S.ortam === false ? null : tema().ortam;
  if (tur) {
    const oran = { kar: 14, yaprak: 3, yildiz: 6, konfeti: 4, ruh: 3, kabarcik: 5, kor: 8, cicek: 4, piksel: 6, atesbocegi: 3 }[tur] || 4;
    const yogun = Number(S.ortamYogunluk ?? 1);
    if (ortam.length < 140 && Math.random() < oran * yogun * dt) {
      const T = tema();
      const yukselen = tur === 'ruh' || tur === 'kabarcik' || tur === 'kor';
      const yerinde = tur === 'yildiz' || tur === 'piksel' || tur === 'atesbocegi';
      ortam.push({
        tur, x: Math.random() * W, y: yukselen ? H + 20 : yerinde ? Math.random() * H * 0.85 : -20,
        vx: (Math.random() - 0.5) * (tur === 'atesbocegi' ? 60 : 40),
        vy: tur === 'kar' ? 40 + Math.random() * 50 : tur === 'yaprak' || tur === 'cicek' ? 45 + Math.random() * 40 : tur === 'konfeti' ? 60 + Math.random() * 50
          : tur === 'ruh' ? -(30 + Math.random() * 30) : tur === 'kabarcik' ? -(50 + Math.random() * 60) : tur === 'kor' ? -(70 + Math.random() * 90) : tur === 'atesbocegi' ? (Math.random() - 0.5) * 30 : 0,
        r: tur === 'kar' ? 1.5 + Math.random() * 3 : 3 + Math.random() * 4,
        t: 0, omur: yerinde ? 2 + Math.random() * 3 : tur === 'kor' ? 4 + Math.random() * 4 : 30, faz: Math.random() * 6.28,
        renk: tur === 'ruh' ? (Math.random() < 0.5 ? '#ff8c1a' : '#b388ff') : tur === 'atesbocegi' ? '#e9ff70' : tur === 'kabarcik' ? 'rgba(220,250,255,.9)' : T.damla[Math.floor(Math.random() * T.damla.length)],
        don: Math.random() * 6.28
      });
    }
  }
  for (let i = ortam.length - 1; i >= 0; i--) {
    const o = ortam[i];
    o.t += dt; o.x += (o.vx + Math.sin(o.t * 1.5 + o.faz) * 25) * dt; o.y += o.vy * dt; o.don += dt * 2;
    if (o.t > o.omur || o.y > H + 30 || o.y < -40) ortam.splice(i, 1);
  }
}
function ortamCiz() {
  for (const o of ortam) {
    ctx.save(); ctx.translate(o.x, o.y);
    const sol = Math.min(1, o.t * 2, (o.omur - o.t) * 2);
    const yerinde = o.tur === 'yildiz' || o.tur === 'piksel' || o.tur === 'atesbocegi';
    ctx.globalAlpha = yerinde ? Math.max(0, Math.sin((o.t / o.omur) * Math.PI)) * (o.tur === 'atesbocegi' ? (0.6 + Math.sin(o.t * 9) * 0.4) : 1) : 0.85 * Math.max(0, sol) * (o.tur === 'kor' ? Math.max(0, 1 - o.t / o.omur) : 1);
    ctx.fillStyle = o.renk;
    if (o.tur === 'kar') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, o.r, 0, Math.PI * 2); ctx.fill(); }
    else if (o.tur === 'yaprak') { ctx.rotate(o.don); ctx.beginPath(); ctx.ellipse(0, 0, o.r * 2.2, o.r, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (o.tur === 'konfeti') { ctx.rotate(o.don * 2); ctx.fillRect(-o.r, -o.r * 0.4, o.r * 2, o.r * 0.8); }
    else if (o.tur === 'yildiz') { ctx.shadowBlur = 10; ctx.shadowColor = o.renk; ctx.fillRect(-1, -o.r, 2, o.r * 2); ctx.fillRect(-o.r, -1, o.r * 2, 2); }
    else if (o.tur === 'kabarcik') { ctx.strokeStyle = o.renk; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, o.r * 1.2, 0, Math.PI * 2); ctx.stroke(); }
    else if (o.tur === 'kor') { ctx.shadowBlur = 10; ctx.shadowColor = o.renk; ctx.beginPath(); ctx.arc(0, 0, o.r * 0.5, 0, Math.PI * 2); ctx.fill(); }
    else if (o.tur === 'cicek') { ctx.rotate(o.don); ctx.beginPath(); ctx.ellipse(0, 0, o.r * 1.6, o.r, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (o.tur === 'piksel') { const k = Math.round(o.r); ctx.fillRect(-k, -k, k * 2, k * 2); }
    else if (o.tur === 'atesbocegi') { ctx.shadowBlur = 16; ctx.shadowColor = o.renk; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill(); }
    else if (o.tur === 'ruh') { ctx.shadowBlur = 14; ctx.shadowColor = o.renk; ctx.beginPath(); ctx.arc(0, 0, o.r * 0.7, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

function parasutCiz(renk, acilis, stil) {
  const cy = -88, r = 54 * acilis, ry = r * 0.62;
  if (r < 4) return;
  stil = stil || S.parasutStil || 'serit';
  // ipler
  ctx.strokeStyle = 'rgba(235,235,235,.9)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const px of [-r + 2, -r * 0.45, r * 0.45, r - 2]) { ctx.moveTo(px, cy + 4); ctx.lineTo(px * 0.15, -22); }
  ctx.stroke();
  const kubbe = () => {
    ctx.beginPath();
    ctx.ellipse(0, cy, r, ry, 0, Math.PI, 0);
    const n = 6, seg = (2 * r) / n;
    for (let i = 0; i < n; i++) { const x1 = r - seg * i, x2 = r - seg * (i + 1); ctx.quadraticCurveTo((x1 + x2) / 2, cy - 9 * acilis, x2, cy); }
    ctx.closePath();
  };
  kubbe();
  ctx.fillStyle = stil === 'duz' || stil === 'benekli' ? renk : '#ffffff'; ctx.fill();
  ctx.save(); kubbe(); ctx.clip();
  if (stil === 'serit') {
    ctx.fillStyle = renk;
    for (let i = 0; i < 6; i += 2) {
      const a1 = Math.PI + (i / 6) * Math.PI, a2 = Math.PI + ((i + 1) / 6) * Math.PI;
      ctx.beginPath(); ctx.moveTo(0, cy + 6);
      ctx.lineTo(Math.cos(a1) * r * 1.4, cy + Math.sin(a1) * ry * 1.4);
      ctx.lineTo(Math.cos(a2) * r * 1.4, cy + Math.sin(a2) * ry * 1.4);
      ctx.closePath(); ctx.fill();
    }
  } else if (stil === 'benekli') {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [px, py, pr] of [[-0.55, -0.45, 0.16], [0, -0.75, 0.14], [0.5, -0.4, 0.17], [-0.2, -0.25, 0.1], [0.25, -0.2, 0.09]])
      { ctx.beginPath(); ctx.arc(px * r, cy + py * ry, pr * r, 0, Math.PI * 2); ctx.fill(); }
  } else if (stil === 'gokkusagi') {
    const renkler = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
    renkler.forEach((c, i) => {
      const a1 = Math.PI + (i / 6) * Math.PI, a2 = Math.PI + ((i + 1) / 6) * Math.PI;
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, cy + 6);
      ctx.lineTo(Math.cos(a1) * r * 1.4, cy + Math.sin(a1) * ry * 1.4);
      ctx.lineTo(Math.cos(a2) * r * 1.4, cy + Math.sin(a2) * ry * 1.4);
      ctx.closePath(); ctx.fill();
    });
  }
  const g = ctx.createLinearGradient(0, cy - ry, 0, cy);
  g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
  ctx.fillStyle = g; ctx.fillRect(-r, cy - ry, r * 2, ry + 6);
  ctx.restore();
  kubbe(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(30,20,50,.8)'; ctx.stroke();
}

function parasutRengi(d) {
  if (d.altin) return '#ffc400';
  if (S.parasutRenk === 'ozel') return S.parasutOzelRenk || '#8e5cf7';
  if (S.parasutRenk === 'kick' && d.kickRenk) return d.kickRenk;
  return d.renk;
}

function dusenCiz(d) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, d.alfa));
  ctx.translate(d.x, d.y);
  // karakter + paraşüt (karakter boyutu ayarıyla ölçeklenir)
  ctx.save();
  ctx.scale(K, K);
  ctx.rotate(d.aci);
  if (d.durum === 'dusuyor' && d.acilis > 0) {
    ctx.save(); const pk = Number(S.parasutBoyut || 1); ctx.translate(0, -22); ctx.scale(pk, pk); ctx.translate(0, 22);
    parasutCiz(parasutRengi(d), d.acilis, d.altin ? 'serit' : undefined); ctx.restore();
    if (d.altin && Math.random() < 0.5) parilti(d.x + (Math.random() - 0.5) * 90 * K, d.y - 80 * K + Math.random() * 30);
  }
  if (d.gorsel.tip === 'img' && d.gorsel.img.complete && d.gorsel.img.naturalWidth) {
    ctx.drawImage(d.gorsel.img, -30, -30, 60, 60);
  } else if (d.gorsel.tip === 'emoji') {
    ctx.font = '42px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(d.gorsel.deger, 0, 2);
  } else {
    ctx.imageSmoothingEnabled = false;
    const av = d.avatar && AVATARLAR[d.avatar];
    ctx.drawImage(av && d.avatar !== 'insan' ? avatarUret(av) : karakterYap(d.ad), -24, -32, 48, 64);
    ctx.imageSmoothingEnabled = true;
  }
  ctx.restore();
  // isim (ıskalayanın ismi soluk) — yazı boyutu karakter boyutundan bağımsız
  const ustY = -32 * K - 4;
  if (S.isimGoster !== false) {
    if (d.durum === 'kacti') ctx.globalAlpha *= 0.35;
    const boy = Number(S.isimBoyut || 19);
    ctx.font = `800 ${boy}px system-ui, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = Math.max(3, boy / 4.5); ctx.strokeStyle = 'rgba(0,0,0,.9)';
    ctx.strokeText(d.ad, 0, ustY);
    ctx.fillStyle = S.isimRenkModu === 'sabit' ? (S.isimRenk || '#ffffff') : d.isimRenk;
    ctx.fillText(d.ad, 0, ustY);
  }
  // puan: ismin üstünde sabit
  if (d.durum === 'indi' && d.puan !== null && S.puanGoster !== false) {
    const boy = Number(S.puanBoyut || 30);
    const py = ustY - (S.isimGoster !== false ? Number(S.isimBoyut || 19) + 4 : 0);
    ctx.font = `900 ${boy}px system-ui, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = Math.max(4, boy / 5); ctx.strokeStyle = '#000';
    ctx.strokeText(d.puan.toFixed(2), 0, py);
    ctx.fillStyle = S.puanRenk || '#ffd700'; ctx.fillText(d.puan.toFixed(2), 0, py);
  }
  ctx.restore();
}

function yaziCiz(y) {
  const a = y.t < 1.4 ? 1 : Math.max(0, 1 - (y.t - 1.4) / 0.8);
  const s = y.t < 0.15 ? 0.6 + y.t / 0.15 * 0.4 : 1;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(y.x, y.y); ctx.scale(s, s);
  ctx.font = '900 ' + y.boy + 'px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,.85)';
  ctx.strokeText(y.metin, 0, 0);
  ctx.fillStyle = y.renk; ctx.fillText(y.metin, 0, 0);
  ctx.restore();
}

function tabloCiz() {
  const liste = skor.top;
  if (!liste.length) return;
  const k = Number(S.tabloBoyut || 1);
  const w = 390, sonInis = skor.last;
  const sonVar = S.sonInisGoster !== false && sonInis && Date.now() - sonInis.time < 15000;
  const h = 70 + liste.length * 44 + (sonVar ? 54 : 0);
  const konum = S.tabloKonum || 'sag-ust';
  const x0 = konum.includes('sol') ? 30 : W - 30 - w * k;
  const y0 = konum.includes('alt') ? H - 30 - h * k : 30;
  ctx.save();
  ctx.translate(x0, y0); ctx.scale(k, k);
  const x = 0, y = 0;
  ctx.fillStyle = `rgba(10,12,18,${Number(S.tabloSaydamlik ?? 0.72)})`;
  yuvarlakDikdortgen(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = tema().vurgu; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
  ctx.textBaseline = 'middle';
  ctx.font = '900 26px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'left'; ctx.fillStyle = tema().vurgu;
  ctx.fillText(S.tabloBaslik || '🪂 EN İYİ ATLAYIŞLAR', x + 20, y + 34, w - 40);
  liste.forEach((o, i) => {
    const ry = y + 80 + i * 44;
    ctx.font = '800 22px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = ['#ffd400', '#d9d9d9', '#cd7f32'][i] || '#9aa0aa';
    ctx.fillText((i + 1) + '.', x + 20, ry);
    ctx.fillStyle = o.color || '#53fc18';
    let ad = o.name; if (ad.length > 16) ad = ad.slice(0, 15) + '…';
    ctx.fillText(ad, x + 58, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
    ctx.fillText(o.best.toFixed(2), x + w - 20, ry);
  });
  if (sonVar) {
    const ry = y + 80 + liste.length * 44 + 14;
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(x + 20, ry - 22, w - 40, 1);
    ctx.font = '700 20px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = 'left'; ctx.fillStyle = '#9aa0aa'; ctx.fillText('Son:', x + 20, ry + 4);
    ctx.fillStyle = (sonInis.color || '#53fc18'); ctx.fillText(sonInis.name.slice(0, 16), x + 70, ry + 4);
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.fillText(sonInis.score.toFixed(2), x + w - 20, ry + 4);
  }
  ctx.restore();
}

function ciz() {
  ortamCiz();
  hedefCiz();
  for (const d of dusenler) dusenCiz(d);
  damlaCiz();
  for (const y of yazilar) yaziCiz(y);
  if (S.tablo) tabloCiz();
  turBandiCiz();
}


return {
  onGame(pub) {
    const eskiTema = tema();
    const eskiKonum = S.hedefKonum;
    S = pub.settings || {};
    if (S.hedefKonum === 'rastgele' && eskiKonum !== 'rastgele') { if (eskiKonum === undefined) { yeniKonum(); HEDEF.x = rastgeleX; } else yerDegistir(); }
    if (pub.veri && pub.veri.avatarlar && !Object.keys(AVATARLAR).length) { pub.veri.avatarlar.forEach(a => AVATARLAR[a.id] = a); }
    if (tema() !== eskiTema) ortam.length = 0;
    HEDEF.yari = Number(S.hedefBoyut) || 210;
    K = Number(S.karakterBoyut || 1); R = 30 * K;
    if (pub.overlay) {
      skor = pub.overlay;
      const t = pub.overlay.tur;
      if (t && !tur) tur = t.asama === 'toplama' ? { asama: 'toplama', bitisZaman: performance.now() + t.kalan * 1000, toplam: Math.max(t.kalan, 1), sayi: t.sayi } : { asama: 'dusus', sayi: t.sayi };
      if (!t && tur && tur.asama === 'toplama') tur = null;
    }
  },
  onEvent(type, data) {
    if (type === 'drop') atla(data);
    else if (type === 'temizle') { dusenler.length = 0; damlalar.length = 0; temizlemeZaman = 0; yerDegistir(); }
    else if (type === 'turBasladi') { tur = { asama: 'toplama', bitisZaman: performance.now() + data.sure * 1000, toplam: data.sure, sayi: 0 }; ilan = null; ses('turBasla'); yerDegistir(); }
    else if (type === 'turKatilim') { if (tur) { tur.sayi = data.sayi; tur.sonIsim = data.isim; } }
    else if (type === 'turBirakildi') { tur = { asama: 'dusus', sayi: data.sayi }; }
    else if (type === 'turSonu') {
      tur = null;
      const simdi = performance.now();
      ilan = { kazanan: data.kazanan, ilk3: data.ilk3 || [], kisi: data.kisi, basla: simdi, bitis: simdi + Number(S.kazananSure || 9) * 1000 };
      if (data.kazanan) { ses('kazanan'); kutla(W / 2, H * 0.3); kutla(W / 2 - 300, H * 0.35); kutla(W / 2 + 300, H * 0.35); }
    }
    else if (type === 'scores') skor = data;
    else if (type === 'reset') yaziEkle(W / 2, H / 2, 'Skorlar sıfırlandı', '#fff', 46);
  },
  update: guncelle,
  temalar: () => TEMA_SIRA.map(id => ({ id, ad: TEMALAR[id].ad })),
  avatarResmi: id => id === 'insan' ? karakterYap('ornek' + Math.random()) : (AVATARLAR[id] ? avatarUret(AVATARLAR[id]) : null),
  draw: c => { ctx = c; ciz(); }
};
});
