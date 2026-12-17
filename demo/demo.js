// Chatpark demo: uygulamanın gerçek paneli, bilgisayardaki Chatpark yerine bu dosyadaki taklit bağlantıyla çalışır.
// Hiçbir şey gerçek bir hesaba ya da sunucuya gitmez; sayfa yenilenince her şey başa döner.
(function () {
  const KOK = '/demo';
  const ADMIN = location.pathname.indexOf(KOK + '/admin') === 0;
  const yayin = 'BroadcastChannel' in window ? new BroadcastChannel('chatpark-demo') : null;
  const veri = ad => fetch(KOK + '/veri/' + ad + '.json').then(r => r.ok ? r.json() : null).catch(() => null);
  const bekle = ms => new Promise(r => setTimeout(r, ms));
  const hepsi = new Set();
  let S = null, C = null; const SENARYO = {}, grupYuklu = {};
  const grupAl = g => grupYuklu[g] || (grupYuklu[g] = veri('senaryo-' + g).then(o => Object.assign(SENARYO, o || {})));
  const grupAdi = ad => { const p = ad.split('|'); return p[0] === 'aksiyon' ? p[1] : p[0]; };

  class DemoWS {
    constructor(u) {
      this.url = u; this.readyState = 0; this._d = {};
      this.onopen = this.onmessage = this.onclose = this.onerror = null;
      const q = new URL(String(u).replace(/^ws/, 'http')).searchParams;
      this.rol = q.get('role'); this.oyun = q.get('game') || 'all';
      hepsi.add(this); this._ac();
    }
    addEventListener(t, f) { (this._d[t] = this._d[t] || []).push(f); }
    removeEventListener(t, f) { this._d[t] = (this._d[t] || []).filter(x => x !== f); }
    _yay(t, e) { if (this['on' + t]) this['on' + t](e); (this._d[t] || []).forEach(f => f.call(this, e)); }
    _ver(m) { if (this.readyState === 1) this._yay('message', { data: typeof m === 'string' ? m : JSON.stringify(m) }); }
    async _ac() {
      if (this.rol === 'admin') {
        if (!S) { [S, C] = await Promise.all([veri('durum'), veri('cevap')]); }
        if (S.kanal) S.kanal.basladi = new Date(Date.now() - 7900000).toISOString();
        this.readyState = 1; this._yay('open', {}); this._ver(Object.assign({}, S, { t: 'state' }));
        const akis = C && C['sohbetIslem|akis'];
        if (akis && !akis.kaydirildi) { const l = akis[0][1].akis, fark = Date.now() - 60000 - (l.length ? l[l.length - 1].zaman : 0); l.forEach(x => x.zaman += fark); akis.kaydirildi = true; }
        if (akis) setTimeout(() => this._ver(akis[0][1]), 120);
        // yayın sağlığı: OBS istatistikleri 2 saniyede bir (sorunsuz bir yayın gibi)
        if (!window.__demoIstat) window.__demoIstat = setInterval(() => {
          const o = S && S.obsCanli; if (!o) return;
          const n = (window.__demoN = (window.__demoN || 0) + 1), kare = n * 120;
          const istat = { fps: 59.9 + Math.random() * 0.1, cpu: 11 + Math.random() * 4, render: { atlanan: 0, toplam: kare }, cikti: { atlanan: 0, toplam: kare }, ag: { atlanan: 0, toplam: kare, bayt: n * 1500000 + Math.round(Math.random() * 60000), zaman: Date.now() }, yeniKayip: false };
          const yayin = Object.assign({}, o.yayin || {}, { aktif: true, baslangic: (o.yayin && o.yayin.baslangic) || Date.now() - 7900000 });
          admine({ t: 'obsIstat', istat, yayin, kayit: o.kayit || { aktif: false }, hedefFps: o.hedefFps || 60, simdi: Date.now() });
        }, 2000);
      } else {
        const h = (await veri('merhaba-' + this.oyun)) || (await veri('merhaba-all'));
        this.readyState = 1; this._yay('open', {}); if (h) this._ver(h);
      }
    }
    send(d) { let m; try { m = JSON.parse(d); } catch (e) { return; } if (this.rol === 'admin') setTimeout(() => adminMesaj(m), 30); }
    close() { this.readyState = 3; hepsi.delete(this); }
  }
  DemoWS.CONNECTING = 0; DemoWS.OPEN = 1; DemoWS.CLOSING = 2; DemoWS.CLOSED = 3;
  Object.assign(DemoWS.prototype, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
  window.WebSocket = DemoWS;

  // panellere ve overlay'lere dağıt (önizleme çerçeveleri ayrı sayfa olduğu için BroadcastChannel ile)
  const admine = m => hepsi.forEach(w => w.rol === 'admin' && w._ver(m));
  const overlayeYerel = m => hepsi.forEach(w => { if (w.rol !== 'admin' && (w.oyun === 'all' || !m.game || (typeof m.game === 'string' ? m.game : m.game.id) === w.oyun)) w._ver(m); });
  const overlaye = m => { overlayeYerel(m); if (yayin) yayin.postMessage(m); };
  if (yayin) yayin.onmessage = e => overlayeYerel(e.data);

  const oyunBul = id => S && S.games.find(g => g.id === id);
  const oyunGonder = g => { admine({ t: 'game', game: g }); overlaye({ t: 'game', game: g }); };
  const anaOyun = g => g && !g.widget && !g.yanOyun;
  let senaryoNo = 0;
  // kayıtlı oyun mesajı yalnızca değişen kısımları taşır: demo'daki oyunun tamamıyla birleştirilir
  const tamOyun = m => { if (!m.kismi) return m; const g = oyunBul(m.game.id); const birlesik = Object.assign({}, g || {}, m.game, { enabled: g ? g.enabled : m.game.enabled }); if (g) Object.assign(g, birlesik); return { t: 'game', game: birlesik }; };
  function senaryoOynat(ad) {
    const l = SENARYO[ad]; if (!l) return false;
    const no = ++senaryoNo;
    l.forEach(([ms, hedef, m]) => setTimeout(() => { const x = m.t === 'game' ? tamOyun(m) : m; if (hedef === 'ov') overlaye(x); else admine(x); }, ms));
    return no;
  }
  // senaryo dosyasını yükleyip oynat; yoksa yedek davranış
  function senaryoDene(adlar, yoksa) {
    Promise.all([...new Set(adlar.map(grupAdi))].map(grupAl)).then(() => { for (const a of adlar) if (senaryoOynat(a)) return; if (yoksa) yoksa(); });
  }
  function tost(metin) { admine({ t: 'uyari', baslik: 'Demo', metin }); }

  function adminMesaj(m) {
    switch (m.t) {
      case 'deckPanel': {
        // Deck sayfası: kayıtlı bir Deck görünümü gösterilir; tuşlar ve düzenlemeler demoda bilgisayarda çalışmaz
        const k = m.m || {};
        if (k.t === 'yenile') { veri('deck').then(c => c && admine({ t: 'deckPanel', cevap: c })); return; }
        const s = Date.now(); if (s - (window.__deckTost || 0) > 4000) { window.__deckTost = s; admine({ t: 'deckPanel', cevap: { t: 'hata', mesaj: 'Demo: tuşlar ve değişiklikler yalnızca uygulamada çalışır.' } }); }
        return;
      }
      case 'gameEnabled': {
        const g = oyunBul(m.id); if (!g) return;
        const diger = m.enabled && anaOyun(g) && S.games.find(x => x !== g && anaOyun(x) && x.enabled);
        if (diger) { admine({ t: 'uyari', baslik: `${diger.name} çalışıyor`, metin: `Aynı anda tek oyun çalışabilir. ${g.name} oyununu başlatmak için önce ${diger.name} oyununu durdur.`, durdur: diger.id, baslat: g.id }); oyunGonder(g); return; }
        g.enabled = !!m.enabled; oyunGonder(g); return;
      }
      case 'gameSettings': { const g = oyunBul(m.id); if (!g || !m.settings) return; Object.assign(g.settings, m.settings); oyunGonder(g); return; }
      case 'gameSettingsReset': { const g = oyunBul(m.id); if (!g) return; g.settings = JSON.parse(JSON.stringify(g.defaults || g.settings)); oyunGonder(g); admine({ t: 'gameSettingsReplaced', id: g.id }); return; }
      case 'gameAction': {
        const g = oyunBul(m.id);
        const k = 'aksiyon|' + m.id + '|' + m.action;
        const adlar = (typeof m.data === 'string' ? [k + '|' + m.data] : []).concat([k]);
        grupAl(m.id).then(() => {
          // kayıtta oyun açıktı: demo da aynı şekilde açar (aynı anda tek ana oyun)
          if (g && adlar.some(a => SENARYO[a]) && !g.enabled) {
            if (anaOyun(g)) S.games.forEach(x => { if (x !== g && anaOyun(x) && x.enabled) { x.enabled = false; oyunGonder(x); } });
            g.enabled = true; oyunGonder(g);
          }
          senaryoDene(adlar, () => cevapla(m));
        });
        return;
      }
      case 'kickOlayTest': {
        const tip = m.tip === 'abone' ? 'sub' : m.tip === 'sub' && m.ev && m.ev.gifter ? 'hediye' : m.tip;
        senaryoDene(['olay|' + tip], () => cevapla(m)); return;
      }
      case 'tema': if (m.islem === 'uygula') { senaryoDene(['tema|uygula|' + m.id], () => cevapla(m)); return; } cevapla(m); return;
      case 'testMode': S.testMode = !!m.on; admine({ t: 'testMode', on: S.testMode }); return;
      case 'testChat': {
        const msg = { t: 'chat', name: m.name || 'izleyici', text: m.text || '' };
        admine(msg); return;
      }
      case 'kickLogin': case 'kickLogout': case 'kickBotLogin': case 'kickBotCikis': case 'hesapSifirla': case 'guncellemeKur': case 'guncellemeDenetle': case 'yedekAl': case 'yedekYukle':
        tost('Bu, tanıtım için hazırlanmış bir demo. Gerçek hesap ve dosya işlemleri yalnızca uygulamada çalışır.'); return;
      case 'dilSec': return;
      case 'kickOynatici': admine({ t: 'kickOynatici', slug: 'novaoyun', url: KOK + '/veri/yayin.webm', canli: true }); return;
      case 'sohbetIslem': sohbetIslem(m); return;
      case 'istemciHata': case 'rehberTamam': return;
      default: cevapla(m);
    }
  }
  let botNo = 0;
  function sohbetMesaj(ad, metin, ek) {
    const id = 'demo-' + Date.now() + '-' + (botNo++);
    const m = { id, platform: 'kick', zaman: Date.now(), metin, kullanici: Object.assign({ id: ad, ad, renk: null, rozetler: [], mod: false, abone: false, yayinci: false }, ek || {}) };
    const ak = C && C['sohbetIslem|akis']; if (ak) { const l = ak[0][1].akis; l.push(m); if (l.length > 300) l.shift(); }
    admine({ t: 'sohbetMesaj', m });
    admine({ t: 'chat', msg: { platform: 'kick', id, text: metin, user: { id: ad, name: ad, color: null, badges: [], isMod: false, isSub: false, isBroadcaster: false } } });
    overlaye({ t: 'ev', game: 'chat-kutusu', type: 'mesaj', data: { id, ad, renk: null, rozetler: [], metin } });
  }
  function sohbetIslem(m) {
    const ad = m.kullanici && (m.kullanici.ad || m.kullanici.id || m.kullanici);
    const sonuc = metin => admine({ t: 'ozel', type: 'sonuc', data: { ok: true, mesaj: metin } });
    switch (m.islem) {
      case 'yaz': if (m.metin) sohbetMesaj('ChatparkBot', String(m.metin).slice(0, 500), { rozetler: ['bot'] }); return;
      case 'sil': admine({ t: 'sohbetGuncel', id: m.id, silindi: true, neden: 'Yayıncı sildi' }); sonuc('Mesaj silindi'); return;
      case 'ban': sonuc(`${ad} banlandı (demo)`); return;
      case 'kaldir': sonuc(`${ad} için ceza kaldırıldı (demo)`); return;
      case 'timeout': sonuc(`${ad} susturuldu (demo)`); return;
      case 'uyar': sonuc(`${ad} uyarıldı (demo)`); return;
      case 'puan': sonuc(`${ad}: puan güncellendi (demo)`); return;
      default: cevapla(m);
    }
  }
  // sohbet canlı aksın
  const CANLI = [['kaanx', 'bu oyun çok iyi ya'], ['mira.tr', '!atla'], ['DemirFPS', 'gg'], ['eflatun', 'selam yayın 👋'], ['zeyno', '!rank'], ['tuna_07', 'sıradaki oyun ne?'], ['Bora', 'KEKW'], ['selin', '!atla'], ['arda', 'abone olmaya değer'], ['ece_live', 'hype hype 🔥'], ['yagmur', 'ilk kez geldim, selam'], ['onur.tv', 'tema çok güzel'], ['cansu', '!plan'], ['emre_k', 'bir tur daha!'], ['lara', 'çark çevirelim'], ['nil', 'sesler efsane 😂']];
  if (ADMIN) { let i = 0; const akis = () => { if (S && !document.hidden) { const [a, t] = CANLI[i++ % CANLI.length]; sohbetMesaj(a, t); } setTimeout(akis, 3500 + Math.random() * 4500); }; setTimeout(akis, 5000); }

  // canlı yayın kutusu: Kick yerine örnek görüntü (HLS oynatıcının yerine basit bir taklit)
  if (ADMIN) {
    function DemoHls() { this._d = {}; this.levels = [{ height: 1080, bitrate: 6000000 }, { height: 720, bitrate: 3000000 }]; this.currentLevel = -1; this.autoLevelEnabled = true; }
    DemoHls.isSupported = () => true;
    DemoHls.Events = { MANIFEST_PARSED: 'mp', LEVEL_SWITCHED: 'ls', ERROR: 'er' };
    DemoHls.ErrorTypes = { MEDIA_ERROR: 'media', NETWORK_ERROR: 'net' };
    DemoHls.prototype.on = function (e, f) { (this._d[e] = this._d[e] || []).push(f); };
    DemoHls.prototype.loadSource = function (u) { this._u = u; };
    DemoHls.prototype.attachMedia = function (v) { v.loop = true; v.muted = true; v.src = this._u || (KOK + '/veri/yayin.webm'); setTimeout(() => (this._d.mp || []).forEach(f => f()), 300); };
    DemoHls.prototype.recoverMediaError = function () { };
    DemoHls.prototype.startLoad = function () { };
    DemoHls.prototype.stopLoad = function () { };
    DemoHls.prototype.destroy = function () { };
    Object.defineProperty(window, 'Hls', { get: () => DemoHls, set: () => { }, configurable: true });
    // küçük demo rozeti
    addEventListener('DOMContentLoaded', () => {
      const a = document.createElement('a');
      a.href = '/'; a.className = 'demo-rozet';
      a.innerHTML = '<b>Demo</b><span>Değişiklikler kaydedilmez. Chatpark\'ı indir →</span>';
      const st = document.createElement('style');
      st.textContent = '.demo-rozet{position:fixed;left:12px;bottom:12px;width:216px;z-index:99999;display:flex;align-items:center;gap:10px;padding:8px 10px 8px 8px;border-radius:12px;line-height:1.3;background:#ffcc3d;color:#17130a;font:600 13px Inter,system-ui,sans-serif;text-decoration:none;box-shadow:0 10px 30px rgba(0,0,0,.45)}.demo-rozet b{background:#17130a;color:#ffcc3d;padding:3px 8px;border-radius:7px;font-weight:800}.demo-rozet:hover{filter:brightness(1.05)}';
      document.head.appendChild(st); document.body.appendChild(a);
    });
  }

  function anahtar(m) { return m.t + '|' + (m.islem || m.sekme || m.tip || ''); }
  function cevapla(m) {
    const l = C && (C[anahtar(m)] || C[m.t + '|']); if (!l) return;
    l.forEach(([ms, c]) => setTimeout(() => admine(c), ms));
  }
  window.CHATPARK_DEMO = true;
})();
