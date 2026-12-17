// Chatpark admin paneli
const $ = id => document.getElementById(id);
const DURUM_YAZI = { kapali: 'Bağlı değil', cozuluyor: 'Kanal aranıyor…', baglaniyor: 'Bağlanıyor…', bagli: 'Bağlı', hata: 'Bağlantı hatası' };

let durum = { games: [], connection: {}, logs: [], recentChat: [] };
let sayfa = 'panel';
// Ayrı pencere: ?ayri=panel bütün yayıncı panelini, ?ayri=sohbet gibi bir kutu adı sadece o kutuyu gösterir
const AYRI = (() => { try { return new URLSearchParams(location.search).get('ayri'); } catch (e) { return null; } })();
let ayriAcildi = false;
if (AYRI) document.body.classList.add('ayri-pencere');
let seciliOyun = null;
let seciliSekme = {};          // oyun id -> sekme id
let ws = null;
let rehberGosterildi = false;
window.addEventListener('error', e => gonder({ t: 'istemciHata', mesaj: String(e.message).slice(0, 500), yigin: String(e.error && e.error.stack || '').slice(0, 3000) }));
window.addEventListener('unhandledrejection', e => gonder({ t: 'istemciHata', mesaj: String(e.reason && e.reason.message || e.reason).slice(0, 500), yigin: String(e.reason && e.reason.stack || '') }));
ikonlariYerlestir();

// Chatpark'la bağlantı kısa süre kopsa da (uygulama yeniden başlarken vb.) yapılan değişiklikler kaybolmasın:
// kalıcı değişiklikler sıraya alınır, bağlantı gelince gönderilir. Sık tekrarlanan anlık istekler (önizleme, yenileme) sıraya girmez.
const GECICI = new Set(['kanalYenile', 'panelVeri', 'kickOynatici', 'yayinBilgi', 'istemciHata', 'testChat', 'sohbetIslem', 'gameAction', 'kickOlayTest', 'odulTest', 'odulSesDene', 'testMode', 'obsKomut', 'hesapSifirla']);
let bekleyenMesaj = [];
function gonder(m) {
  if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(m)); return; } catch (e) { /* kapanıyor: sıraya al */ } }
  if (!m || GECICI.has(m.t) || (m.t === 'obsKomut' && (m.islem === 'onizleme' || m.surukle || m.sessiz))) return;
  if (m.t === 'yerlesim') bekleyenMesaj = bekleyenMesaj.filter(x => x.t !== 'yerlesim');   // yerleşimin yalnız son hali yeter
  bekleyenMesaj.push(m); if (bekleyenMesaj.length > 300) bekleyenMesaj.shift();
  baglantiSeridiCiz();
}
function baglantiSeridiCiz() {
  let el = document.getElementById('baglantiKopuk');
  const kopuk = !ws || ws.readyState !== 1;
  if (!el) { el = document.createElement('div'); el.id = 'baglantiKopuk'; el.className = 'baglanti-kopuk gizli'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = kopuk ? `Chatpark'a yeniden bağlanılıyor…${bekleyenMesaj.length ? ` (${bekleyenMesaj.length} değişiklik bağlanınca kaydedilecek)` : ''}` : '';
  el.classList.toggle('gizli', !kopuk);
}
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const oyun = () => durum.games.find(x => x.id === seciliOyun);

function baglan() {
  ws = new WebSocket('ws://' + location.host + '/ws?role=admin');
  ws.onopen = () => {
    clearTimeout(baglan.serit); baglan.serit = null;
    const l = bekleyenMesaj; bekleyenMesaj = [];
    // önce sunucunun gönderdiği güncel durum gelsin, sonra bekleyen değişiklikler
    setTimeout(() => { for (const m of l) gonder(m); if (l.length) kaydedildiGoster(`${l.length} değişiklik kaydedildi`); baglantiSeridiCiz(); }, 300);
    baglantiSeridiCiz();
  };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    switch (m.t) {
      case 'dilDegisti':
        // giriş penceresindeyken: seçici kaysın, pencere yumuşakça solsun, sonra yeniden yükle
        if (document.body.classList.contains('giris-acik')) { document.body.classList.add('gp-gecis'); setTimeout(() => location.reload(), 260); }
        else location.reload();
        return;
      case 'yayinRengi': durum.yayinRengi = m.yayinRengi; if (sayfa === 'ekranlar') yrCiz(); return;
      case 'gorunum':
        durum.gorunum = m.gorunum || {}; gorunumUygula();
        if (sayfa === 'ayarlar' && ayarSon === 'gorunum') gorunumCiz();
        return;
      case 'state':
        durum = m;
        gorunumUygula();
        if (m.obsCanli && m.obsCanli.simdi) obsFark = Date.now() - m.obsCanli.simdi;
        $('surum').textContent = 'Sürüm ' + m.version;
        // bir bölüm çizilemezse (bozuk/eksik ayar) diğerleri yine çizilsin: hesap, oyunlar, bağlantı…
        for (const f of [
          () => guncellemeCiz(m.guncelleme),
          () => { if ($('overlayUrl')) $('overlayUrl').value = m.overlayUrl; },
          () => { $('hataRaporu').checked = m.hataRaporu !== false; $('istatistikAyar').checked = m.istatistik !== false; $('vitrinAyar').checked = !!m.vitrin; },
          () => puanCiz(),
          () => document.querySelectorAll('#dilSecim button').forEach(b => b.classList.toggle('secili', b.dataset.dil === (m.dil || 'tr'))),
          () => olayAyarCiz(m.kickOlay),
          () => { durum.kisayol = m.kisayol; kisayolCiz(); },
          () => { durum.program = m.program; programCiz(); },
          () => yayinCiz(m.kanal),
          () => {
            $('portUyari').classList.toggle('gizli', !m.portDegisti);
            if (m.portDegisti) $('portYazi').innerHTML = `${m.portDegisti} numaralı port başka bir program tarafından kullanıldığı için Chatpark <b>${m.port}</b> portuna geçti. OBS'teki tarayıcı kaynağının adresini <code>${esc(m.overlayUrl)}</code> olarak güncelle.`;
          },
          () => { $('testModu').checked = m.testMode; },
          () => girisDurumuCiz(), () => sohbetBotuCiz(), () => izgaraCiz(), () => baglantiCiz(), () => kayitlariCiz(), () => kickAuthCiz(),
          () => { if (seciliOyun) oyunSayfasi(seciliOyun); },
          () => kurulumKontrol(), () => ozetDugmeCiz(),
          () => { istekGorulen = new Set(istekBekleyenler((m.games || []).find(x => x.id === 'medya-istegi'))); }
        ]) { try { f(); } catch (e) { console.error(e); try { gonder({ t: 'istemciHata', mesaj: e.message, yigin: e.stack }); } catch (_) { /* */ } } }
        if (!ayriAcildi) { ayriAcildi = true; sayfaAc(AYRI ? 'panel' : acilisSayfasi()); }
        break;
      case 'connection': durum.connection = m.connection; baglantiCiz(); break;
      case 'game': {
        const i = durum.games.findIndex(g => g.id === m.game.id);
        if (i >= 0) durum.games[i] = m.game; else durum.games.push(m.game);
        izgaraCiz();
        if (m.game.id === 'yayin-ekrani' && sayfa === 'panel') pnEkranCiz();
        if (m.game.id === 'medya-istegi') { istekBildir(m.game); if (sayfa === 'panel') pnIstekCiz(); }
        if (sayfa === 'ekranlar' && durum.temaParca && durum.temaParca[m.game.id] && ['katmanlar', 'widgetlar'].includes(tmSekme)) tmParcaListe(tmSekme);
        if (m.game.id === 'yayin-ekrani' && sayfa === 'ekranlar') yeDurumCiz();
        if (seciliOyun === m.game.id) {
          oyunUstCiz(m.game); skorCiz(m.game); aksiyonCiz(m.game);
          // widget ayarı uygulamadan değiştiyse (ör. hedef sayacı) yazmıyorken formu yenile
          if (m.game.widget && !$('oyunAyarlar').contains(document.activeElement)) oyunSayfasi(m.game.id);
        }
        if (m.game.id === 'magaza' && sayfa === 'sadakat' && sdSekme !== 'siralama' && $('botPerde').classList.contains('gizli')) sadakatCiz();
        if (m.game.id === 'uyarilar' && sayfa === 'uyarilar') { $('uyAcik').checked = !!m.game.enabled; $('uyDurum').textContent = m.game.enabled ? 'Açık: yeni olaylar uyarı olarak çıkar' : 'Kapalı: şu an sadece basit kutlama kartı çıkar'; }
        break;
      }
      case 'gameSettingsReplaced': if (seciliOyun === m.id) setTimeout(() => oyunSayfasi(m.id), 50); break;
      case 'testMode': $('testModu').checked = m.on; break;
      case 'guncelleme': guncellemeCiz(m.guncelleme); break;
      case 'uyari': uyariGoster(m); break;
      case 'program': durum.program = m.program; programCiz(); break;
      case 'kisayol': durum.kisayol = m.kisayol; kisayolCiz(); break;
      case 'kanal': durum.kanal = m.kanal; yayinCiz(m.kanal); ozetDugmeCiz(); if (sayfa === 'panel') pnKanalCiz(); break;
      case 'kickOynatici': kpGeldi(m); break;
      case 'panelVeri': pnOlaylar = m.olaylar || []; pnDenetim = m.denetim || []; if (sayfa === 'panel') { pnListeCiz('olaylar'); pnListeCiz('denetim'); } break;
      case 'panelOlay': pnOlaylar.unshift(m.o); pnOlaylar.length = Math.min(pnOlaylar.length, 60); if (sayfa === 'panel') pnListeCiz('olaylar'); break;
      case 'panelDenetim': pnDenetim.unshift(m.d); pnDenetim.length = Math.min(pnDenetim.length, 60); if (sayfa === 'panel') pnListeCiz('denetim'); break;
      case 'sohbetBotu': durum.sohbetBotu = m.sohbetBotu; sohbetBotuCiz(); break;
      case 'uyariDosya': if (String(m.istek || '').startsWith('oa:')) obsAyarDosyaGeldi(m); else if (String(m.istek || '').startsWith('obs:')) obsDosyaGeldi(m); else if (String(m.istek || '').startsWith('gm:')) medyaGeldi(m); else if (String(m.istek || '').startsWith('dc:')) dcDosyaGeldi(m); else if (String(m.istek || '').startsWith('mg:')) { if (m.hata) uyariGoster({ baslik: 'Dosya yüklenemedi', metin: m.hata }); else mgDosyaGeldi(m.istek.split(':')[1], m.url); } else uyDosyaGeldi(m); break;
      case 'sadakatListe': sadakatListeGeldi(m); break;
      case 'sohbetAkis': shAkis = m.akis || []; shCiz(true); break;
      case 'sohbetMesaj': shEkle(m.m); break;
      case 'sohbetGuncel': for (const x of shAkis) if (x.id && x.id === m.id) { x.silindi = m.silindi; x.neden = m.neden; } if (sayfa === 'sohbet' || sayfa === 'panel') shCiz(); break;
      case 'sohbetKart': shKart = m.kart; shKartCiz(); break;
      case 'ozel': if (m.type === 'sonuc' && m.data) bildirimGoster(m.data.mesaj, m.data.ok ? 'basari' : 'hata'); break;
      case 'sohbetSonuc': if (m.ok) { kaydedildiGoster(m.mesaj); if (shKart) gonder({ t: 'sohbetIslem', islem: 'kart', kullanici: { ad: shKart.ad } }); } else hataGoster(m.mesaj); break;
      case 'yayinBilgi': yayinBilgiGeldi(m); break;
      case 'kategoriSonuc': kategoriSonucGeldi(m); break;
      case 'yayinGuncellendi': if (m.ok) { $('botPerde').classList.add('gizli'); kaydedildiGoster('Yayın bilgisi güncellendi'); } else { const e = $('ybSonuc'); if (e) { e.className = 'ent-sonuc hata'; e.innerHTML = ikon('circle-alert', 16) + `<span>${esc(m.hata)}</span>`; } else hataGoster(m.hata); } break;
      case 'telefon': telefonDurum = m.telefon; if (sayfa === 'ayarlar' && ayarSon === 'telefon') telefonCiz(); break;
      case 'yedek': yedekGeldi(m); break;
      case 'yedekYuklendi': yedekYuklendi(m); break;
      case 'overlaySayi': durum.overlaySayi = m.sayi; rehberYenile(); break;
      case 'entegrasyon': entegrasyonGeldi(m); break;
      case 'entegrasyonSonuc': entSonucGeldi(m); break;
      case 'obsListe': obsSahneler = m.sahneler; obsListeGeldi(); break;
      case 'bulut': durum.bulut = m.bulut; bulutCiz(); kurulumKontrol(); break;
      case 'yayinOzeti': durum.yayinOzetleri = [m.ozet, ...(durum.yayinOzetleri || []).filter(x => x.id !== m.ozet.id)].slice(0, 10); ozetDugmeCiz(); if (m.yeni) yayinOzetAc(m.ozet); break;
      case 'yayinOzetAyar': durum.yayinOzetAyar = m.ayar; break;
      case 'anIsaretlendi': bildirimGoster(`📍 An işaretlendi · ${m.an.zaman}${m.an.not ? ' · ' + m.an.not : ''}`, 'basari'); break;
      case 'kurulum': durum.kurulum = m.kurulum; if (m.sonuc) kurulumBitti(m.sonuc); else kurulumKontrol(); break;
      case 'obsCanli': obsGeldi(m.obs); break;
      case 'sohbetSistem': shSistemGeldi(m); break;
      case 'slashKomutlar': durum.slashKomutlar = m.liste; slashTaslak = null; slashAyarCiz(); break;
      case 'yerlesim': odUzaktan(m); break;
      case 'obsIstat': obsIstatGeldi(m); break;
      case 'obsHata': if (/^kurulum/.test(m.islem || '')) obsKurulumMesgul = false, obsKurulumCiz(); hataGoster(m.mesaj); break;
      case 'obsKurulum': obsKur = m.durum; obsKurulumCiz(); break;
      case 'obsKurulumBitti': obsKurulumBitti(m); break;
      case 'obsKurulumKaydedildi': obsKurulumMesgul = false; bildirimGoster('Bu OBS\'teki sahneler hesabına kaydedildi'); break;
      case 'obsOnizleme': obsOnizlemeGeldi(m); break;
      case 'obsKaynakEklendi': obsKaynakEklendi(m); break;
      case 'obsKaynakDetay': obsDetayGeldi(m); break;
      case 'obsKutu': obsKutuGeldi(m); break;
      case 'tema': durum.tema = m.tema; if (sayfa === 'ekranlar') tmCiz(true); break;
      case 'temaSonuc': if (m.ok) kaydedildiGoster(m.mesaj); else uyariGoster({ baslik: m.islem === 'obsKur' ? 'OBS sahneleri kurulamadı' : 'Tema uygulanamadı', metin: m.mesaj }); break;
      case 'obsGirdiler': obsGirdilerGeldi(m); break;
      case 'kickAuth': durum.kickAuth = m.kickAuth; kurulumKontrol(); girisDurumuCiz(); kickAuthCiz(); if (botSekme === 'isim') sohbetBotuCiz(); rehberYenile(); puanCiz(); break;
      case 'sesSayfaBakiye': bakiyeCiz(m.liste || []); break;
      case 'sesSayfaHata': hataGoster(m.mesaj || 'Ses sayfası işlemi yapılamadı'); break;
      case 'oduller': durum.oduller = m.oduller; puanCiz(); if (sayfa === 'sadakat' && sdSekme === 'magaza' && $('botPerde').classList.contains('gizli')) magazaCiz(); break;
      case 'openUrl': window.open(m.url, '_blank'); break;
      case 'chat': durum.recentChat.push(m.msg); if (durum.recentChat.length > 50) durum.recentChat.shift(); if (sayfa === 'kayitlar') kayitlariCiz(); break;
      case 'log': durum.logs.push(m.entry); if (durum.logs.length > 200) durum.logs.shift(); if (sayfa === 'kayitlar') kayitlariCiz(); break;
    }
  };
  ws.onclose = () => { if (!baglan.serit) baglan.serit = setTimeout(baglantiSeridiCiz, 2500); setTimeout(baglan, 1500); };
}

// ---------- Sayfa geçişleri ----------
// Kick girişi yoksa yalnızca kütüphane gezilebilir; oyun, ses ve ayar sayfaları kilitli
function girisKilitli() { const k = durum.kickAuth || {}; return durum.girisZorunlu !== false && !!k.configured && !k.loggedIn; }
function girisUyarisi() { uyariGoster({ baslik: 'Önce Kick ile giriş yap', metin: 'Oyunları başlatmak, ses panosunu ve ayarları kullanmak için Kick hesabınla giriş yapman gerekiyor.', giris: true }); }
function girisDurumuCiz() {
  const kilit = girisKilitli();
  document.body.classList.toggle('girissiz', kilit);
  girisPerdesiCiz(kilit);
}
function sayfaAc(ad, oyunId) {
  if (ad === 'sohbet') ad = 'panel';   // ayrı Sohbet sayfası kaldırıldı: sohbet yayıncı panelinde
  if (ad === 'duzen') ad = 'obs';   // Overlay düzeni artık OBS sayfasındaki önizlemenin içinde
  if (ad === 'oyun' && oyunId === 'yayin-ekrani') ad = 'ekranlar';   // yayın ekranlarının kendi düzenleme sayfası var
  if (ad !== 'oyunlar' && ad !== 'widgetlar' && ad !== 'panel' && ad !== 'paneller' && girisKilitli()) { girisUyarisi(); return; }
  sayfa = ad;
  if (!AYRI) try { localStorage.setItem('cp.sonSayfa', JSON.stringify({ ad, id: oyunId || null })); } catch (e) { /* */ }
  document.querySelectorAll('.sayfa').forEach(s => s.classList.add('gizli'));
  // Overlay düzeni, OBS sayfasının ikinci sekmesi
  const bolum = ad === 'duzen' ? 'obs' : ad;
  $('sayfa-' + bolum).classList.remove('gizli');
  if (bolum === 'obs') {
    document.querySelectorAll('[data-obs-ic]').forEach(x => x.classList.toggle('gizli', x.dataset.obsIc !== ad));
    document.querySelectorAll('[data-obs-sekme]').forEach(b => { b.classList.toggle('secili', b.dataset.obsSekme === ad); b.setAttribute('aria-selected', b.dataset.obsSekme === ad); });
  }
  const og = ad === 'oyun' && durum.games.find(x => x.id === oyunId);
  const sekme = ad === 'oyun' ? (og && og.widget ? 'widgetlar' : 'oyunlar') : bolum;
  document.querySelectorAll('#sekmeler a').forEach(a => a.classList.toggle('aktif', a.dataset.sayfa === sekme));
  document.body.classList.toggle('genis', ad === 'oyun');
  document.body.classList.toggle('studyo', bolum === 'obs'); bmKapat && bmKapat();
  if (bolum !== 'obs' && typeof odOzellikKapat === 'function') odOzellikKapat();
  seciliOyun = ad === 'oyun' ? oyunId || null : null;
  if (ad === 'ayarlar') ayarBolum(oyunId || ayarSon);
  hesapMenuKapat();
  if (ad === 'oyun' && oyunId) { oyunSayfasi(oyunId); onizlemeAc(oyunId); } else $('onizlemeCerceve').removeAttribute('src');
  if (ad === 'kayitlar') kayitlariCiz();
  if (ad === 'uyarilar') uyarilarCiz();
  if (ad === 'paneller' && typeof pnlCiz === 'function') pnlCiz();
  if (ad === 'entegrasyonlar') { entegrasyonlarCiz(); gonder({ t: 'entegrasyon' }); }
  if (ad === 'moderasyon') { gonder({ t: 'sohbetIslem', islem: 'akis' }); mdCiz(); shKartCiz(); }
  document.body.classList.toggle('panel-acik', ad === 'panel');
  if (ad === 'ekranlar') tmCiz();
  if (ad === 'obs') odAc(); else if (typeof odKapat === 'function') odKapat();
  if (ad === 'obs') { obsCiz(); obsOnizlemeIste(); }
  if (ad === 'sohbetbotu' && durum.sohbetBotu) sohbetBotuCiz();
  if (ad === 'panel') { pnCiz(); gonder({ t: 'panelVeri' }); gonder({ t: 'kanalYenile' }); } else kpKapat();
  if ($('pnKart')) { $('pnKart').classList.add('gizli'); if (ad === 'panel') shKart = null; }
  if (ad === 'sadakat') { sadakatCiz(); if (sdSekme === 'siralama') siralamaIste(); }
  document.querySelector('main').scrollTop = 0;
}
document.addEventListener('click', e => {
  const git = e.target.closest('[data-git]'); if (git) { sayfaAc(git.dataset.git); return; }
  const os = e.target.closest('[data-obs-sekme]'); if (os) { if (sayfa !== os.dataset.obsSekme) sayfaAc(os.dataset.obsSekme); return; }
  const sekme = e.target.closest('#sekmeler a'); if (sekme) { sayfaAc(sekme.dataset.sayfa); return; }
  const kart = e.target.closest('.oyun-kart[data-oyun]'); if (kart) { sayfaAc('oyun', kart.dataset.oyun); return; }
});
$('baglantiOzet').onclick = () => sayfaAc('ayarlar', 'hesap');
document.addEventListener('click', e => { const b = e.target.closest('.rehber-dil [data-dil]'); if (b && !b.classList.contains('secili')) gonder({ t: 'dilSec', dil: b.dataset.dil }); });
$('dilSecim').onclick = e => { const b = e.target.closest('[data-dil]'); if (b && !b.classList.contains('secili')) gonder({ t: 'dilSec', dil: b.dataset.dil }); };
$('hataRaporu').onchange = e => gonder({ t: 'hataRaporu', acik: e.target.checked });
$('istatistikAyar').onchange = e => gonder({ t: 'istatistikAyar', acik: e.target.checked });
$('vitrinAyar').onchange = e => { gonder({ t: 'vitrinAyar', acik: e.target.checked }); kaydedildiGoster(e.target.checked ? 'Kanalın birkaç dakika içinde sitede görünecek' : 'Kanalın siteden kaldırılacak'); };

// ---------- Otomatik program ----------
function programCiz() {
  const P = durum.program; if (!P || !durum.games) return;
  $('programAcik').checked = !!P.acik;
  if (document.activeElement !== $('programAralik')) $('programAralik').value = P.aralik;
  $('programBar').classList.toggle('acik', !!P.acik);
  const sec = P.oyunlar || [];
  $('programOyunlar').innerHTML = durum.games.filter(g => !g.widget && !g.gizli).map(g => {
    const i = sec.indexOf(g.id);
    return `<button class="program-oyun ${i >= 0 ? 'secili' : ''}" data-oyun="${g.id}" title="${i >= 0 ? 'Programdan çıkar' : 'Programa ekle'}">${i >= 0 ? `<b>${i + 1}</b>` : ''}${esc(g.name)}</button>`;
  }).join('');
  programSayac();
}
function programSayac() {
  const P = durum.program; if (!P) return;
  if (!P.acik || !P.sonraki) { $('programSonraki').textContent = ''; return; }
  const kalan = Math.max(0, P.sonraki - Date.now()), dk = Math.floor(kalan / 60000), sn = Math.floor(kalan / 1000) % 60;
  const calisan = durum.games.find(g => g.enabled), l = P.oyunlar || [];
  const sonraki = l.length ? durum.games.find(g => g.id === l[(l.indexOf(calisan ? calisan.id : '') + 1) % l.length]) : null;
  $('programSonraki').textContent = sonraki ? `Sıradaki: ${sonraki.name} · ${dk}:${String(sn).padStart(2, '0')}` : '';
}
setInterval(programSayac, 1000);
const programGonder = ek => gonder({ t: 'programKaydet', program: { acik: $('programAcik').checked, aralik: Number($('programAralik').value) || 15, oyunlar: durum.program.oyunlar }, ...ek });
$('programAcik').onchange = () => programGonder();
$('programAralik').onchange = () => programGonder({ yeniAralik: true });
$('programOyunlar').addEventListener('click', e => {
  const b = e.target.closest('.program-oyun'); if (!b) return;
  const l = (durum.program.oyunlar || []).slice(), i = l.indexOf(b.dataset.oyun);
  if (i >= 0) l.splice(i, 1); else l.push(b.dataset.oyun);
  durum.program.oyunlar = l; programCiz(); programGonder();
});
$('programHemen').onclick = () => { if (!$('programAcik').checked) $('programAcik').checked = true; programGonder({ hemen: true }); };

// ---------- Kısayollar ve Stream Deck ----------
const OZEL_AKSIYON = [{ id: 'ana', label: 'Turu başlat' }, { id: 'ac', label: 'Oyunu aç' }, { id: 'kapat', label: 'Oyunu kapat' }];
function aksiyonlar(oyunId) {
  if (oyunId === 'yayin') return [{ id: 'an', label: 'Anı işaretle' }];
  if (oyunId === 'aktif') return OZEL_AKSIYON.filter(a => a.id !== 'ac');
  const g = durum.games.find(x => x.id === oyunId); if (!g) return OZEL_AKSIYON;
  return OZEL_AKSIYON.filter(a => a.id !== 'ana' || g.anaAksiyon).concat((g.actions || []).filter(a => !a.link && !a.danger && a.id !== g.anaAksiyon));
}
function kisayolCiz() {
  const K = durum.kisayol; if (!K || !Array.isArray(K.tuslar) || !durum.games) return;
  if (!document.activeElement || !document.activeElement.closest('#kisayolListe')) {
    const oyunSec = v => `<option value="aktif" ${v === 'aktif' ? 'selected' : ''}>Çalışan oyun</option><option value="yayin" ${v === 'yayin' ? 'selected' : ''}>Yayın</option>` + durum.games.filter(g => !g.gizli).map(g => `<option value="${g.id}" ${v === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
    $('kisayolListe').innerHTML = K.tuslar.map((k, i) => `<div class="kisayol-satir" data-i="${i}">
      <input class="tus ${K.hatalar.includes(k.tus) ? 'hatali' : ''}" readonly value="${esc(k.tus)}" title="${K.hatalar.includes(k.tus) ? 'Bu kısayolu başka bir program kullanıyor' : 'Değiştirmek için tıkla ve tuşlara bas'}">
      <select class="oyun">${oyunSec(k.oyun)}</select>
      <select class="aksiyon">${aksiyonlar(k.oyun).map(a => `<option value="${a.id}" ${a.id === k.aksiyon ? 'selected' : ''}>${esc(a.label)}</option>`).join('')}</select>
      <button class="sade kucuk-buton sil" title="Sil">${ikon('x', 14)}</button></div>`).join('') || '<p class="aciklama">Kısayol yok.</p>';
  }
  const taban = `${location.origin}/api/aksiyon?anahtar=${K.anahtar}`;
  const satir = (ad, url) => `<div class="deck-satir"><span>${esc(ad)}</span><code>${esc(url)}</code><button class="kucuk-buton deck-kopya" data-url="${esc(url)}">${ikon('copy', 13)}</button></div>`;
  $('deckListe').innerHTML = `<details open><summary>Çalışan oyun</summary>${satir('Turu başlat', taban + '&oyun=aktif&aksiyon=ana')}${satir('Oyunu kapat', taban + '&oyun=aktif&aksiyon=kapat')}</details><details><summary>Yayın</summary>${satir('Anı işaretle', taban + '&oyun=yayin&aksiyon=an')}</details>` +
    durum.games.filter(g => !g.gizli).map(g => `<details><summary>${esc(g.name)}</summary>${aksiyonlar(g.id).map(a => satir(a.label, `${taban}&oyun=${g.id}&aksiyon=${a.id}`)).join('')}</details>`).join('');
}
function kisayolTopla() {
  return [...document.querySelectorAll('.kisayol-satir')].map(r => ({ tus: r.querySelector('.tus').value, oyun: r.querySelector('.oyun').value, aksiyon: r.querySelector('.aksiyon').value }));
}
function kisayolGonder(l) { gonder({ t: 'kisayolKaydet', tuslar: l }); durum.kisayol.tuslar = l; kaydedildiGoster(); }
$('kisayolListe').addEventListener('change', e => {
  const l = kisayolTopla();
  if (e.target.classList.contains('oyun')) { const i = +e.target.closest('.kisayol-satir').dataset.i; l[i].aksiyon = aksiyonlar(l[i].oyun)[0].id; document.activeElement.blur(); }
  kisayolGonder(l); kisayolCiz();
});
$('kisayolListe').addEventListener('click', e => {
  const b = e.target.closest('.sil'); if (!b) return;
  const l = kisayolTopla(); l.splice(+b.closest('.kisayol-satir').dataset.i, 1); kisayolGonder(l); kisayolCiz();
});
// tuş yakalama: Ctrl/Alt/Shift + tuş → Electron biçimi (Ctrl+Alt+P)
$('kisayolListe').addEventListener('keydown', e => {
  if (!e.target.classList.contains('tus')) return;
  e.preventDefault();
  if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) { e.target.value = 'Tuşa bas…'; return; }
  if (e.key === 'Escape') { e.target.blur(); kisayolCiz(); return; }
  const tus = e.code.startsWith('Key') ? e.code.slice(3) : e.code.startsWith('Digit') ? e.code.slice(5) : e.code.startsWith('Numpad') ? 'num' + e.code.slice(6).toLowerCase() : /^F\d+$/.test(e.code) ? e.code
    : ({ Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', Insert: 'Insert', Delete: 'Delete' })[e.code];
  if (!tus) return;
  const parca = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super'].filter(Boolean);
  if (!parca.length && !/^F\d+$/.test(tus)) { e.target.value = 'Ctrl, Alt ya da Shift ile birlikte bas'; return; }
  e.target.value = parca.concat(tus).join('+');
  e.target.blur();
  kisayolGonder(kisayolTopla());
});
$('kisayolListe').addEventListener('focusin', e => { if (e.target.classList.contains('tus')) e.target.value = 'Tuşa bas…'; });
$('kisayolListe').addEventListener('focusout', e => { if (e.target.classList.contains('tus')) setTimeout(kisayolCiz, 50); });
$('kisayolEkle').onclick = () => { const l = kisayolTopla(); l.push({ tus: 'Ctrl+Alt+' + (l.length + 1), oyun: 'aktif', aksiyon: 'ana' }); kisayolGonder(l); kisayolCiz(); };
$('kisayolAnahtar').onclick = async () => { if (await onay('Stream Deck\'e eklediğin eski adresler çalışmayı bırakacak. Yenilensin mi?')) gonder({ t: 'kisayolAnahtarYenile' }); };
$('deckListe').addEventListener('click', e => {
  const b = e.target.closest('.deck-kopya'); if (!b) return;
  navigator.clipboard.writeText(b.dataset.url).catch(() => {}); b.innerHTML = ikon('check', 13); setTimeout(() => b.innerHTML = ikon('copy', 13), 1200);
});

// ---------- Kick olayları ----------
function olayAyarCiz(A) {
  if (!A) return;
  document.querySelectorAll('[data-olay]').forEach(el => {
    if (document.activeElement === el) return;
    const v = A[el.dataset.olay];
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v ?? '';
  });
}
let olayZaman = null;
document.querySelectorAll('[data-olay]').forEach(el => el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
  clearTimeout(olayZaman);
  olayZaman = setTimeout(() => {
    const ayar = {};
    document.querySelectorAll('[data-olay]').forEach(x => { ayar[x.dataset.olay] = x.type === 'checkbox' ? x.checked : x.type === 'number' ? Number(x.value) || 0 : x.value; });
    gonder({ t: 'kickOlayAyar', ayar }); kaydedildiGoster();
  }, el.type === 'checkbox' ? 0 : 500);
}));
document.querySelectorAll('[data-olaytest]').forEach(b => b.onclick = () => gonder({ t: 'kickOlayTest', tip: b.dataset.olaytest }));

// ---------- Yayın bilgisi (Kick) ----------
let yayinBasladi = null;
function yayinCiz(k) {
  const h = $('yayinHap');
  if (!h) return;
  if (!k) { h.classList.add('gizli'); return; }
  h.classList.remove('gizli');
  h.classList.toggle('canli', k.canli);
  yayinBasladi = k.canli && k.basladi ? new Date(k.basladi).getTime() : null;
  h.title = k.canli ? `${k.baslik || ''}${k.kategori ? ' · ' + k.kategori : ''}` : 'Kanalın şu an yayında değil';
  h.innerHTML = k.canli
    ? `<b>CANLI</b>${ikon('users', 14)}${Number(k.izleyici).toLocaleString('tr-TR')}<span id="yayinSure"></span>`
    : 'Yayın kapalı';
  yayinSureYaz();
}
function yayinSureYaz() {
  const e = $('yayinSure'); if (!e || !yayinBasladi) return;
  const dk = Math.max(0, Math.floor((Date.now() - yayinBasladi) / 60000));
  e.textContent = ` · ${Math.floor(dk / 60)} sa ${dk % 60} dk`;
}
setInterval(yayinSureYaz, 30000);

// ---------- Kütüphane ----------
function izgaraCiz() {
  widgetGaleriCiz();
  $('oyunIzgara').innerHTML = durum.games.filter(g => !g.widget && !g.gizli).map(g => `
    <div class="oyun-kart" data-oyun="${g.id}">
      ${g.enabled ? '<div class="rozet">YAYINDA</div>' : ''}
      <div class="resim" style="background-image:url('${g.cover || ''}')"></div>
      <div class="govde"><div class="ad">${esc(g.name)}</div>
      <div class="alt">${esc(g.tag || '')}</div></div>
    </div>`).join('') + `
    <div class="oyun-kart yakinda">
      <div class="resim">${ikon('gamepad-2', 34)}</div>
      <div class="govde"><div class="ad">Sıradaki oyun</div>
      <div class="alt">Güncellemeyle kütüphanene eklenecek</div></div>
    </div>`;
}

// ---------- Bağlantı ----------
function baglantiCiz() {
  const c = durum.connection || {};
  const k = durum.kickAuth || {};
  const st = c.status || 'kapali';
  const kanal = c.channel || c.resolvedId;
  $('baglantiOzet').className = 'durum-hap ' + st;
  $('baglantiOzet').textContent = st === 'bagli' ? (k.loggedIn ? `${k.user} · ${k.botAktif !== false ? 'Bot açık' : 'Bot kapalı'}` : 'Bağlı: ' + kanal) : DURUM_YAZI[st];
  const uyari = !k.loggedIn || !(st === 'bagli' || st === 'baglaniyor' || st === 'cozuluyor');
  $('baglantiUyari').classList.toggle('gizli', !uyari);
  $('uyariYazi').textContent = !k.loggedIn
    ? 'Kick hesabınla giriş yap: kanalın otomatik bağlansın, bot çalışsın.'
    : 'Kick chat\'ine bağlı değilsin. Oyunlar chat komutlarını duyamaz.';
  $('uyariGiris').textContent = k.loggedIn ? 'Bağlantıya git' : 'Kick ile giriş yap';
  $('kaChatDurum').className = 'durum-hap ' + st;
  $('kaChatDurum').textContent = st === 'bagli' ? 'Chat bağlı' : DURUM_YAZI[st];
  const sorun = k.loggedIn && (st === 'hata' || st === 'kapali');
  $('kaChatHata').classList.toggle('gizli', !sorun);
  $('kaChatHataYazi').textContent = c.error || 'Chat bağlantısı kurulamadı.';
  // hesap menüsündeki chat durumu
  $('hesapNokta').className = st;
  $('hmDurum').className = 'hm-durum ' + st;
  $('hmDurum').textContent = st === 'bagli' ? `Chat bağlı · ${k.botAktif !== false ? 'Bot açık' : 'Bot kapalı'}` : DURUM_YAZI[st];
  $('baglantiOzet').classList.toggle('gizli', !k.loggedIn || st === 'bagli');
}

// ---------- Hesap (sağ üst) ----------
function hesapCiz() {
  const k = durum.kickAuth || {}, girisli = !!k.loggedIn;
  $('hesap').classList.toggle('gizli', !girisli);
  $('ustGiris').classList.toggle('gizli', girisli || !k.configured);
  if (!girisli) { hesapMenuKapat(); return; }
  const harf = String(k.user || '?').slice(0, 1).toLocaleUpperCase('tr');
  for (const [r, h] of [['hesapResim', 'hesapHarf'], ['hmResim', 'hmHarf']]) {
    if (k.avatar) $(r).src = k.avatar; else $(r).removeAttribute('src');
    $(h).textContent = k.avatar ? '' : harf;
  }
  $('hesapAd').textContent = k.user || '';
  $('hmAd').textContent = k.user || '';
  $('hmKanal').textContent = k.kanal ? 'kick.com/' + k.kanal : '';
  $('hmKanalAc').href = k.kanal ? 'https://kick.com/' + k.kanal : 'https://kick.com';
  $('hmBot').checked = k.botAktif !== false;
  document.querySelectorAll('#hmDil button').forEach(b => b.classList.toggle('secili', b.dataset.dil === (durum.dil || 'tr')));
}
function hesapMenuKapat() { const m = $('hesapMenu'); if (m) { m.classList.add('gizli'); $('hesapDugme').setAttribute('aria-expanded', 'false'); } }
$('hesapDugme').onclick = e => { e.stopPropagation(); const acik = $('hesapMenu').classList.toggle('gizli'); $('hesapDugme').setAttribute('aria-expanded', String(!acik)); };
$('hesapMenu').addEventListener('click', e => {
  e.stopPropagation();
  const a = e.target.closest('[data-git-ayar]'); if (a) { sayfaAc('ayarlar', a.dataset.gitAyar); return; }
  // menüdeki tıklama belgeye ulaşmaz (stopPropagation): sayfaya gitme ve başlık penceresi burada açılır
  const g = e.target.closest('[data-git]'); if (g) { sayfaAc(g.dataset.git); return; }
  if (e.target.closest('#hmYayin')) { hesapMenuKapat(); yayinBilgisiAc(); return; }
  const d = e.target.closest('#hmDil [data-dil]'); if (d && !d.classList.contains('secili')) gonder({ t: 'dilSec', dil: d.dataset.dil });
  if (e.target.closest('a[target]')) hesapMenuKapat();
});
document.addEventListener('click', hesapMenuKapat);
document.addEventListener('keydown', e => { if (e.key === 'Escape') hesapMenuKapat(); });
$('hmBot').onchange = e => gonder({ t: 'kickAuthSave', botAktif: e.target.checked });
$('hmCikis').onclick = () => { hesapMenuKapat(); $('kaCikis').click(); };
$('ustGiris').onclick = () => kickGiris();

// ---------- Ayarlar: bölümler ----------
var ayarSon = 'genel';
const AYAR_BOLUM = {
  genel: ['Genel', 'Chatpark açılınca ne görüneceği ve dil.'],
  gorunum: ['Görünüm', 'Paneli kendine göre ayarla: renk, tema, yazı boyutu ve sol menü. Değişiklikler hemen uygulanır, diğer bilgisayarlarına da geçer.'],
  hesap: ['Hesap ve bot', 'Kick hesabın, chat bağlantısı ve botun.'],
  gizlilik: ['Gizlilik', "Chatpark'ın geliştiriciye ne gönderdiği. İkisini de istediğin zaman kapatabilirsin."],
  kisayol: ['Kısayollar ve Stream Deck', 'Klavye kısayolları, sohbet kısayolları ve Stream Deck düğmeleri.'],
  telefon: ['Telefonla kontrol', 'Chatpark’ı aynı ağdaki telefonundan yönet.'],
  deck: ['Deck', 'Telefondaki tuşları buradan da düzenle; bilgisayardaki uygulamaları ekle.'],
  test: ['Test modu', 'Yayına çıkmadan oyunları ve komutları dene.'],
  yedek: ['Yedekleme ve taşıma', 'Ayarlarını dosyaya al, başka bilgisayara taşı ya da sıfırla.'],
  yardim: ['Güncellemeler ve yardım', 'Sürüm, rehber ve kurulum sihirbazı.'],
};
function ayarBolum(b) {
  if (!document.querySelector(`#ayarIcerik [data-bolum="${b}"]`)) b = 'genel';
  ayarSon = b;
  const [bAd, bYazi] = AYAR_BOLUM[b] || ['', ''];
  $('ayBasAd').textContent = bAd; $('ayBasYazi').textContent = bYazi;
  if (b === 'gorunum') gorunumCiz();
  document.querySelectorAll('#ayarIcerik > [data-bolum]').forEach(k => k.classList.toggle('bolum-acik', k.dataset.bolum === b));
  document.querySelectorAll('#ayarMenu [data-bolum-ac]').forEach(a => a.classList.toggle('aktif', a.dataset.bolumAc === b));
  if (b === 'telefon') { telefonCiz(); gonder({ t: 'telefon' }); }
  if (b === 'deck') { const f = $('deckCerceve'); if (f && !f.getAttribute('src')) f.setAttribute('src', '/demo/admin/telefon.html?panel=1'); }
  if (b === 'yedek') yedekCiz();
  if (b === 'kisayol') { slashTaslak = null; slashAyarCiz(); }
}
$('ayarMenu').addEventListener('click', e => { const a = e.target.closest('[data-bolum-ac]'); if (a) { ayarBolum(a.dataset.bolumAc); document.querySelector('main').scrollTop = 0; } });
// ---------- Ayarlar › Görünüm (panelin kişiselleştirilmesi) ----------
const GR_VURGU = [['#ffcc3d', 'Altın'], ['#53fc18', 'Kick yeşili'], ['#4cc2ff', 'Gök'], ['#8b7bff', 'Mor'], ['#ff5fa2', 'Pembe'], ['#ff8a3d', 'Turuncu'], ['#ff5c6c', 'Kırmızı'], ['#2ee6c5', 'Turkuaz'], ['#eceff6', 'Beyaz']];
const GR_ZEMIN = {
  // kabuk: pencere çerçevesi (üst çubuk + sol menü), bg: içerik sayfası, panel: kart, panel2: alan/üzerine gelme, panel3: seçili
  gece: ['Gece', { bg: '#141518', zemin2: '#17181b', panel: '#1b1c20', panel2: '#232429', panel3: '#2c2d33', cizgi: '#26272c', cizgi2: '#34353c', kabuk: '#0e0f11', 'kabuk-cizgi': '#1e1f23', 'kabuk-koyu': '#0a0b0c' }],
  siyah: ['Siyah', { bg: '#09090a', zemin2: '#0c0c0e', panel: '#111113', panel2: '#18181b', panel3: '#202024', cizgi: '#1c1c20', cizgi2: '#2a2a2f', kabuk: '#000000', 'kabuk-cizgi': '#151518', 'kabuk-koyu': '#000000' }],
  grafit: ['Grafit', { bg: '#1c1c1f', zemin2: '#202023', panel: '#242428', panel2: '#2c2c31', panel3: '#36363c', cizgi: '#2f2f34', cizgi2: '#3d3d44', kabuk: '#111113', 'kabuk-cizgi': '#252528', 'kabuk-koyu': '#0c0c0e' }],
  lacivert: ['Lacivert', { bg: '#0c1522', zemin2: '#0f1928', panel: '#121d2e', panel2: '#182539', panel3: '#1f2e46', cizgi: '#1c2a3f', cizgi2: '#283a55', kabuk: '#060d18', 'kabuk-cizgi': '#14203a', 'kabuk-koyu': '#040912' }],
  mor: ['Mor gece', { bg: '#130e1d', zemin2: '#171122', panel: '#1b1428', panel2: '#231a33', panel3: '#2c213f', cizgi: '#291f39', cizgi2: '#382a4d', kabuk: '#0c0814', 'kabuk-cizgi': '#1d1529', 'kabuk-koyu': '#08050e' }],
  orman: ['Orman', { bg: '#0d1511', zemin2: '#101914', panel: '#141e19', panel2: '#1a271f', panel3: '#213028', cizgi: '#1d2b23', cizgi2: '#2a3d32', kabuk: '#070d0a', 'kabuk-cizgi': '#16221b', 'kabuk-koyu': '#050907' }],
};
// hazır görünüm paketleri: tek tıkla renk, zemin, köşe ve yazı tipi birlikte değişir (sol menü düzenine dokunulmaz)
const GR_PAKET = [
  ['varsayilan', 'Chatpark', { vurgu: '#ffcc3d', dugme: 'kick', zemin: 'gece', kose: 'normal', yazi: 'inter' }],
  ['neon', 'Neon', { vurgu: '#ff2bd6', dugme: '#00e5ff', zemin: 'siyah', kose: 'yumusak', yazi: 'inter' }],
  ['minimal', 'Minimal', { vurgu: '#eceff6', dugme: 'vurgu', zemin: 'grafit', kose: 'keskin', yazi: 'sistem' }],
  ['retro', 'Retro', { vurgu: '#ff8a3d', dugme: '#ffcc3d', zemin: 'mor', kose: 'keskin', yazi: 'mono' }],
  ['okyanus', 'Okyanus', { vurgu: '#4cc2ff', dugme: 'vurgu', zemin: 'lacivert', kose: 'yumusak', yazi: 'inter' }],
  ['orman', 'Orman', { vurgu: '#53fc18', dugme: 'vurgu', zemin: 'orman', kose: 'normal', yazi: 'bahnschrift' }],
  ['gul', 'Gül', { vurgu: '#ff5fa2', dugme: '#8b7bff', zemin: 'mor', kose: 'yumusak', yazi: 'inter' }],
  ['kizil', 'Kızıl', { vurgu: '#ff5c6c', dugme: 'vurgu', zemin: 'siyah', kose: 'normal', yazi: 'bahnschrift' }],
];
const grPaketSecili = g => (GR_PAKET.find(([, , p]) => Object.entries(p).every(([k, v]) => String(g[k]) === String(v))) || [])[0];
const GR_KOSE = { keskin: ['Keskin', 3, 4, 6], normal: ['Normal', 6, 8, 12], yumusak: ['Yumuşak', 9, 13, 18] };
const GR_BOYUT = [[85, 'Çok küçük'], [90, 'Küçük'], [100, 'Normal'], [110, 'Büyük'], [125, 'Çok büyük']];
const GR_YAZI = { inter: ['Inter', '"Inter", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif'], sistem: ['Windows', '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif'], bahnschrift: ['Bahnschrift', 'Bahnschrift, "Segoe UI", system-ui, sans-serif'], mono: ['Kod', '"Cascadia Code", Consolas, "Courier New", monospace'] };
const grAl = () => ({ vurgu: '#ffcc3d', dugme: 'kick', zemin: 'gece', boyut: 100, kose: 'normal', yazi: 'inter', animasyon: true, ...(durum.gorunum || {}), menu: { gizli: [], sira: [], ...((durum.gorunum && durum.gorunum.menu) || {}) } });
const grRgb = h => { const n = parseInt(String(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const grAcik = h => { const [r, g, b] = grRgb(h); return 0.299 * r + 0.587 * g + 0.114 * b > 150; };
const grKoyu = (h, o) => '#' + grRgb(h).map(v => Math.round(v * (1 - o)).toString(16).padStart(2, '0')).join('');
const grHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
// sol menünün varsayılan dizilişi (başlık + sayfalar); sıralama yalnızca kendi bölümünün içinde yapılır
const GR_MENU = (() => { const l = []; let grup = null; document.querySelectorAll('#sekmeler > *').forEach(el => { if (el.classList.contains('menu-baslik')) { grup = { el, ad: el.textContent.trim(), ogeler: [] }; l.push(grup); } else if (el.dataset.sayfa && grup) grup.ogeler.push(el); }); return l; })();
function grMenuSirali(grup, g) { const sira = g.menu.sira; return [...grup.ogeler].sort((a, b) => { const ia = sira.indexOf(a.dataset.sayfa), ib = sira.indexOf(b.dataset.sayfa); return (ia < 0 ? 999 + grup.ogeler.indexOf(a) : ia) - (ib < 0 ? 999 + grup.ogeler.indexOf(b) : ib); }); }
function gorunumUygula() {
  const g = grAl(), v = {}, c = [];
  const vurgu = grHex(g.vurgu) ? g.vurgu : '#ffcc3d';
  v['--vurgu'] = vurgu; v['--vurgu-koyu'] = grKoyu(vurgu, .1); v['--vurgu-rgb'] = grRgb(vurgu).join(', '); v['--vurgu-yazi'] = grAcik(vurgu) ? '#14110a' : '#ffffff';
  const dugme = g.dugme === 'vurgu' ? vurgu : grHex(g.dugme) ? g.dugme : '#53fc18';
  v['--kick'] = dugme; v['--kick-koyu'] = grKoyu(dugme, .12); v['--kick-rgb'] = grRgb(dugme).join(', '); v['--kick-yazi'] = grAcik(dugme) ? '#0b0d12' : '#ffffff';
  const z = (GR_ZEMIN[g.zemin] || GR_ZEMIN.gece)[1]; for (const k in z) v['--' + k] = z[k];
  const k = GR_KOSE[g.kose] || GR_KOSE.normal; v['--r-s'] = k[1] + 'px'; v['--r-m'] = k[2] + 'px'; v['--r-l'] = k[3] + 'px'; v['--kose'] = g.kose === 'keskin' ? '.45' : g.kose === 'yumusak' ? '1.45' : '1';
  v['--yazi-tipi'] = (GR_YAZI[g.yazi] || GR_YAZI.inter)[1];
  if (g.animasyon === false) c.push('hareketsiz');
  if (g.kose === 'keskin') c.push('kose-keskin'); if (g.kose === 'yumusak') c.push('kose-yumusak');
  const kok = document.documentElement;
  for (const n in v) kok.style.setProperty(n, v[n]);
  kok.classList.toggle('hareketsiz', c.includes('hareketsiz')); kok.classList.toggle('kose-keskin', c.includes('kose-keskin')); kok.classList.toggle('kose-yumusak', c.includes('kose-yumusak'));
  document.querySelector('meta[name="theme-color"]') && document.querySelector('meta[name="theme-color"]').setAttribute('content', z.bg);
  // sol menü: gizlenen sayfalar ve sıra
  const nav = $('sekmeler');
  if (nav && GR_MENU.length) {
    for (const grup of GR_MENU) {
      let onceki = grup.el, gorunen = 0;
      for (const a of grMenuSirali(grup, g)) { onceki.after(a); onceki = a; const gizli = g.menu.gizli.includes(a.dataset.sayfa); a.classList.toggle('menu-gizli', gizli); if (!gizli) gorunen++; }
      grup.el.classList.toggle('menu-gizli', gorunen === 0);
    }
  }
  try { localStorage.setItem('cp.gorunumVars', JSON.stringify({ v, c })); } catch (e) { /* */ }
}
let grZaman = null;
function grKaydet(degisiklik) {
  const g = grAl(); Object.assign(g, degisiklik);
  durum.gorunum = g; gorunumUygula(); gorunumCiz();
  clearTimeout(grZaman); grZaman = setTimeout(() => { gonder({ t: 'gorunumKaydet', gorunum: durum.gorunum }); kaydedildiGoster(); }, 350);
}
function gorunumCiz() {
  const kart = $('gorunumKart'); if (!kart) return;
  if (kart.contains(document.activeElement) && document.activeElement.type === 'color') return;   // renk seçerken yeniden çizilmesin
  const g = grAl();
  const sec = (ad, liste, deger) => `<div class="secim" data-gr="${ad}">${liste.map(([v, y]) => `<button data-v="${v}" class="${String(v) === String(deger) ? 'secili' : ''}">${esc(y)}</button>`).join('')}</div>`;
  const renkler = (ad, deger, ekler) => `<div class="gr-renkler" data-gr-renk="${ad}">${ekler || ''}${GR_VURGU.map(([r, y]) => `<button class="gr-renk${deger === r ? ' secili' : ''}" data-v="${r}" title="${esc(y)}" aria-label="${esc(y)}" style="--r:${r}"></button>`).join('')}<label class="gr-renk gr-ozel${grHex(deger) && !GR_VURGU.some(x => x[0] === deger) ? ' secili' : ''}" title="Kendi rengin" style="--r:${grHex(deger) ? deger : '#ffffff'}"><input type="color" value="${grHex(deger) ? deger : '#ffffff'}" data-gr-ozel="${ad}">${ikon('plus', 14)}</label></div>`;
  const secPaket = grPaketSecili(g);
  kart.innerHTML = `
    <div class="ay-alt-baslik">Hazır görünümler</div>
    <div class="gr-paketler">${GR_PAKET.map(([id, ad, p]) => { const z = (GR_ZEMIN[p.zemin] || GR_ZEMIN.gece)[1], d = p.dugme === 'vurgu' ? p.vurgu : p.dugme === 'kick' ? '#53fc18' : p.dugme, k = GR_KOSE[p.kose][2] * .7; return `<button class="gr-paket${secPaket === id ? ' secili' : ''}" data-paket="${id}" style="--z1:${z.bg};--z2:${z.panel};--z3:${z.panel3};--pv:${p.vurgu};--pd:${d};--pk:${k}px;font-family:${(GR_YAZI[p.yazi] || GR_YAZI.inter)[1].replace(/"/g, "'")}">
      <span class="gr-p-on"><b class="gr-p-kenar"><i></i><i></i><i></i></b><b class="gr-p-ic"><i class="gr-p-baslik"></i><i class="gr-p-satir"></i><i class="gr-p-dugme"></i></b></span><span class="gr-p-ad">${esc(ad)}</span></button>`; }).join('')}</div>
    <div class="ay-alt-baslik">Renkler</div>
    <div class="ay-satir"><div><h3>Vurgu rengi</h3><p class="aciklama">Seçili menü, anahtarlar, işaretler ve vurgular.</p></div>${renkler('vurgu', g.vurgu)}</div>
    <div class="ay-satir"><div><h3>Düğme rengi</h3><p class="aciklama">"Kaydet", "Ekle" gibi ana düğmeler. Kick ile giriş düğmesi her zaman Kick yeşili kalır.</p></div>${renkler('dugme', g.dugme === 'vurgu' ? g.vurgu : g.dugme === 'kick' ? '#53fc18' : g.dugme, `<button class="gr-renk gr-ayni${g.dugme === 'vurgu' ? ' secili' : ''}" data-v="vurgu" title="Vurguyla aynı" style="--r:${grHex(g.vurgu) ? g.vurgu : '#ffcc3d'}">${ikon('link', 13)}</button>`)}</div>
    <div class="ay-satir gr-zemin-satir"><div><h3>Arka plan</h3><p class="aciklama">Panelin zemini ve kartlar.</p></div>
      <div class="gr-zeminler">${Object.entries(GR_ZEMIN).map(([id, [ad, z]]) => `<button class="gr-zemin${g.zemin === id ? ' secili' : ''}" data-zemin="${id}" style="--z1:${z.bg};--z2:${z.panel};--z3:${z.panel3}"><span class="gr-onizleme"><b class="gr-o-kenar"></b><b class="gr-o-kart"><b style="background:${grHex(g.vurgu) ? g.vurgu : '#ffcc3d'}"></b></b></span>${esc(ad)}</button>`).join('')}</div></div>
    <div class="ay-alt-baslik">Yazı ve şekil</div>
    <div class="ay-satir"><div><h3>Boyut</h3><p class="aciklama">Panelin tamamını büyütür ya da küçültür (yazılar, düğmeler, boşluklar).</p></div>${sec('boyut', GR_BOYUT, g.boyut)}</div>
    <div class="ay-satir"><div><h3>Yazı tipi</h3><p class="aciklama">Paneldeki yazıların tipi. Overlay'e ve chat'e etki etmez.</p></div>${sec('yazi', Object.entries(GR_YAZI).map(([id, [ad]]) => [id, ad]), g.yazi)}</div>
    <div class="ay-satir"><div><h3>Köşeler</h3><p class="aciklama">Kartların ve düğmelerin köşe yuvarlaklığı.</p></div>${sec('kose', Object.entries(GR_KOSE).map(([id, [ad]]) => [id, ad]), g.kose)}</div>
    <div class="ay-satir"><div><h3>Animasyonlar</h3><p class="aciklama">Kapatınca geçişler ve kayma efektleri olmadan, anında açılır.</p></div><label class="anahtar"><input type="checkbox" data-gr-anahtar="animasyon" ${g.animasyon !== false ? 'checked' : ''}><span></span></label></div>
    <div class="ay-satir"><div><h3>Varsayılana dön</h3><p class="aciklama">Renkleri, arka planı, yazıyı ve sol menüyü ilk hâline getirir.</p></div><button id="grSifirla"><i data-ik="rotate-ccw"></i>Sıfırla</button></div>`;
  const mk = $('gorunumMenuKart');
  mk.innerHTML = `<div class="gr-menu-bas"><div><h3>Sol menü</h3><p class="aciklama">Kullanmadığın sayfaları gizle, kalanları istediğin sıraya koy. Gizlenen sayfalara arama kutusundan (Ctrl K) yine ulaşabilirsin.</p></div></div>
    <div class="gr-menu">${GR_MENU.map(grup => `<div class="gr-menu-grup"><div class="ay-grup">${esc(grup.ad)}</div>${grMenuSirali(grup, g).map((a, i, l) => { const id = a.dataset.sayfa, gizli = g.menu.gizli.includes(id); return `<div class="gr-menu-oge${gizli ? ' kapali' : ''}" data-id="${id}">${a.querySelector('svg') ? a.querySelector('svg').outerHTML : ''}<span>${esc(a.querySelector('span').textContent)}</span>
      <button class="ikon-buton" data-yon="-1" ${i === 0 ? 'disabled' : ''} title="Yukarı" aria-label="Yukarı">${ikon('chevron-up', 16)}</button><button class="ikon-buton" data-yon="1" ${i === l.length - 1 ? 'disabled' : ''} title="Aşağı" aria-label="Aşağı">${ikon('chevron-down', 16)}</button>
      <button class="ikon-buton" data-goz title="${gizli ? 'Göster' : 'Gizle'}" aria-label="${gizli ? 'Göster' : 'Gizle'}">${ikon(gizli ? 'eye-off' : 'eye', 16)}</button></div>`; }).join('')}</div>`).join('')}</div>`;
  ikonlariYerlestir(kart);
}
$('gorunumKart').addEventListener('click', async e => {
  const s = e.target.closest('[data-gr] [data-v]'); if (s) { const ad = s.closest('[data-gr]').dataset.gr; grKaydet({ [ad]: ad === 'boyut' ? Number(s.dataset.v) : s.dataset.v }); return; }
  const r = e.target.closest('[data-gr-renk] button[data-v]'); if (r) { grKaydet({ [r.closest('[data-gr-renk]').dataset.grRenk]: r.dataset.v === '#53fc18' && r.closest('[data-gr-renk]').dataset.grRenk === 'dugme' ? 'kick' : r.dataset.v }); return; }
  const z = e.target.closest('[data-zemin]'); if (z) { grKaydet({ zemin: z.dataset.zemin }); return; }
  const pk = e.target.closest('[data-paket]'); if (pk) { const p = GR_PAKET.find(x => x[0] === pk.dataset.paket); if (p) grKaydet({ ...p[2] }); return; }
  if (e.target.closest('#grSifirla')) { if (await onay('Görünüm ayarları varsayılana dönsün mü?')) { durum.gorunum = {}; gorunumUygula(); gorunumCiz(); gonder({ t: 'gorunumKaydet', gorunum: {} }); kaydedildiGoster(); } }
});
$('gorunumKart').addEventListener('input', e => { const o = e.target.closest('[data-gr-ozel]'); if (!o) return; const ad = o.dataset.grOzel; durum.gorunum = { ...grAl(), [ad]: o.value }; gorunumUygula(); o.closest('.gr-renk').style.setProperty('--r', o.value); });
$('gorunumKart').addEventListener('change', e => {
  const o = e.target.closest('[data-gr-ozel]'); if (o) { const ad = o.dataset.grOzel; o.blur(); grKaydet({ [ad]: o.value }); return; }
  const a = e.target.closest('[data-gr-anahtar]'); if (a) grKaydet({ [a.dataset.grAnahtar]: a.checked });
});
$('gorunumMenuKart').addEventListener('click', e => {
  const oge = e.target.closest('.gr-menu-oge'); if (!oge) return;
  const g = grAl(), id = oge.dataset.id;
  if (e.target.closest('[data-goz]')) { const gizli = g.menu.gizli.includes(id) ? g.menu.gizli.filter(x => x !== id) : [...g.menu.gizli, id]; grKaydet({ menu: { ...g.menu, gizli } }); return; }
  const y = e.target.closest('[data-yon]'); if (!y) return;
  const grup = GR_MENU.find(gr => gr.ogeler.some(a => a.dataset.sayfa === id)); if (!grup) return;
  const l = grMenuSirali(grup, g).map(a => a.dataset.sayfa), i = l.indexOf(id), j = i + Number(y.dataset.yon);
  if (j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j], l[i]];
  const sira = [...g.menu.sira.filter(x => !l.includes(x)), ...l];
  grKaydet({ menu: { ...g.menu, sira } });
});
// ---------- Kick hesabı (giriş + bot) ----------
function kickAuthCiz() {
  const k = durum.kickAuth || {};
  const girisli = !!k.loggedIn;
  $('kaGirisYok').classList.toggle('gizli', girisli);
  $('kaGirisVar').classList.toggle('gizli', !girisli);
  $('kaGiris').disabled = !k.configured;
  $('kaGirisHata').innerHTML = !k.configured ? '<span class="hata">Bu Chatpark sürümünde Kick girişi ayarlı değil.</span>' : (k.error && !girisli ? `<span class="hata">${esc(k.error)}</span>` : '');
  if (girisli) {
    $('kaAd').textContent = k.user || '';
    $('kaKanal').textContent = k.kanal ? 'kick.com/' + k.kanal : '';
    if (k.avatar) $('kaResim').src = k.avatar; else $('kaResim').removeAttribute('src');
    $('kaResim').classList.toggle('gizli', !k.avatar);
    $('kaBot').checked = k.botAktif !== false;
    $('kaDurum').innerHTML = k.error ? `<span class="hata">${esc(k.error)}</span>` : '';
  }
  bulutCiz();
  hesapCiz();
  baglantiCiz();
}
// bulut eşitleme durumu (ayarlar Kick hesabına bağlı saklanır)
function bulutCiz() {
  const el = $('kaBulut'), b = durum.bulut; if (!el) return;
  if (!b || !b.acik || !(durum.kickAuth || {}).loggedIn) { el.innerHTML = ''; return; }
  const saat = b.son ? new Date(b.son).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '';
  el.innerHTML = b.durum === 'hazir' ? `<span class="ok">${ikon('check', 14)} Ayarların hesabına kaydediliyor${saat ? ` · son kayıt ${saat}` : ''}</span>`
    : b.durum === 'baglaniyor' ? `<span>Ayarlar hesabınla eşitleniyor…</span>`
    : b.durum === 'hata' ? `<span class="hata">Ayarlar şu an hesabına kaydedilemiyor, bu bilgisayarda saklanıyor. Birazdan yeniden denenecek.</span>` : '';
  const d = b.dosya;
  if (b.durum === 'hazir' && d) {
    const satir = d.bekleyen ? `${d.bekleyen} dosya eşitleniyor…`
      : d.hata ? '' : d.son ? `Sesler, görseller ve izleyici puanları yedekli${d.toplam ? ` · ${d.toplam} dosya` : ''}` : '';
    if (satir) el.innerHTML += `<span class="soluk bulut-dosya">${ikon('cloud', 13)} ${satir}</span>`;
    if (d.atlanan && d.atlanan.length) el.innerHTML += `<span class="soluk bulut-dosya">${d.atlanan.length} dosya 50 MB'tan büyük olduğu için yalnızca bu bilgisayarda: ${esc(d.atlanan.slice(0, 3).join(', '))}${d.atlanan.length > 3 ? '…' : ''}</span>`;
    if (d.hata) el.innerHTML += `<span class="hata">Dosyalar şu an yedeklenemiyor, birazdan yeniden denenecek.</span>`;
  }
}
function kickGiris() { gonder({ t: 'kickLogin' }); gpBekliyor = Date.now(); girisPerdesiCiz(girisKilitli()); }
// ---------- Giriş penceresi: Kick girişi yoksa uygulama arkada bulanık, önde bu pencere ----------
let gpBekliyor = 0;
function girisPerdesiCiz(kilit) {
  const p = $('girisPerde'); if (!p) return;
  const acik = !!kilit && !AYRI;
  document.body.classList.toggle('giris-acik', acik);
  document.documentElement.classList.toggle('giris-on', acik);
  try { if (acik) sessionStorage.setItem('cp.girisKilit', '1'); else sessionStorage.removeItem('cp.girisKilit'); } catch (e) { /* */ }
  if (!acik) { gpBekliyor = 0; return; }
  const k = durum.kickAuth || {};
  const d = $('gpDurum');
  if (k.error && !gpBekliyor) d.innerHTML = `<span class="gp-hata">${ikon('circle-alert', 15)}${esc(k.error)}</span>`;
  else if (gpBekliyor) d.innerHTML = `<span class="gp-bekle"><i class="gp-don"></i>Tarayıcında Kick açıldı. Giriş yapınca bu pencere kendiliğinden kapanır.</span><button type="button" class="gp-tekrar" id="gpTekrar">Tarayıcı açılmadıysa tekrar dene</button>`;
  else d.innerHTML = '';
  const t = $('gpTekrar'); if (t) t.onclick = () => gonder({ t: 'kickLogin' });
  document.querySelectorAll('#gpDil button').forEach(b => b.classList.toggle('secili', b.dataset.dil === (durum.dil || 'tr')));
  $('gpDil').classList.toggle('en', (durum.dil || 'tr') === 'en');
}
$('gpGiris').onclick = () => kickGiris();
$('gpDil').onclick = e => {
  const b = e.target.closest('[data-dil]'); if (!b || b.classList.contains('secili')) return;
  // seçici hemen kayar; dil değişince sayfa arka planı bulanık kalarak yenilenir
  document.querySelectorAll('#gpDil button').forEach(x => x.classList.toggle('secili', x === b));
  $('gpDil').classList.toggle('en', b.dataset.dil === 'en');
  gonder({ t: 'dilSec', dil: b.dataset.dil });
};
// giriş penceresi açıkken klavyeyle arkadaki uygulamaya geçilmesin
document.addEventListener('keydown', e => { if (document.body.classList.contains('giris-acik') && (e.key === 'Escape' || (e.ctrlKey && /^[kz]$/i.test(e.key)))) { e.preventDefault(); e.stopPropagation(); } }, true);
// ---------- Açılış sayfası (Ayarlar › Genel) ----------
function acilisAyar() { try { return localStorage.getItem('cp.acilis') || 'panel'; } catch (e) { return 'panel'; } }
function acilisSayfasi() {
  const a = acilisAyar();
  if (a === 'oyunlar') return 'oyunlar';
  if (a === 'son') {
    try {
      const s = JSON.parse(localStorage.getItem('cp.sonSayfa') || 'null');
      if (s && s.ad && $('sayfa-' + (s.ad === 'duzen' ? 'obs' : s.ad)) && !girisKilitli()) {
        if (s.ad === 'oyun') { if ((durum.games || []).some(g => g.id === s.id && !g.gizli)) setTimeout(() => sayfaAc('oyun', s.id), 0); return 'panel'; }
        return s.ad;
      }
    } catch (e) { /* */ }
  }
  return 'panel';
}
function acilisCiz() { document.querySelectorAll('#acilisSecim [data-acilis]').forEach(b => b.classList.toggle('secili', b.dataset.acilis === acilisAyar())); }
$('acilisSecim').onclick = e => { const b = e.target.closest('[data-acilis]'); if (!b) return; try { localStorage.setItem('cp.acilis', b.dataset.acilis); } catch (er) { /* */ } acilisCiz(); kaydedildiGoster(); };
acilisCiz();
$('kaGiris').onclick = kickGiris;
$('uyariGiris').onclick = () => { if ((durum.kickAuth || {}).loggedIn) sayfaAc('ayarlar', 'hesap'); else kickGiris(); };
$('kaBot').onchange = e => gonder({ t: 'kickAuthSave', botAktif: e.target.checked });
$('kaCikis').onclick = async () => { if (await onay('Kick hesabından çıkış yapılsın mı? Bot chat\'e yazmayı bırakır.')) gonder({ t: 'kickLogout' }); };
$('kaYeniden').onclick = () => { const k = durum.kickAuth || {}; if (k.kanal) gonder({ t: 'connect', channel: k.kanal, chatroomId: '', pusherKey: '' }); };
$('kaTest').onclick = () => gonder({ t: 'kickTest', text: 'Chatpark bağlı ve çalışıyor.' });

// ---------- Test ----------
$('testModu').onchange = e => gonder({ t: 'testMode', on: e.target.checked });
$('testGonder').onclick = () => {
  const text = $('testMesaj').value.trim(); if (!text) return;
  gonder({ t: 'testChat', text, name: $('testMod').checked ? 'Yayıncı' : 'testizleyici' + Math.floor(Math.random() * 1000), mod: $('testMod').checked });
};
$('testMesaj').addEventListener('keydown', e => { if (e.key === 'Enter') $('testGonder').click(); });

// ---------- Kopyala ----------
document.addEventListener('click', e => {
  const b = e.target.closest('.kopyala'); if (!b) return;
  const inp = $(b.dataset.hedef);
  (navigator.clipboard ? navigator.clipboard.writeText(inp.value) : Promise.reject()).catch(() => { inp.select(); document.execCommand('copy'); });
  if (b._eski) return; b._eski = b.innerHTML; b.innerHTML = ikon('check') + 'Kopyalandı'; setTimeout(() => { b.innerHTML = b._eski; b._eski = null; }, 1300);
});

// =====================================================================
//  OYUN SAYFASI
// =====================================================================
function oyunUstCiz(g) {
  const w = !!g.widget;
  document.body.classList.toggle('widget-sayfa', w);
  const geri = document.querySelector('#sayfa-oyun .geri');
  geri.dataset.git = w ? 'widgetlar' : 'oyunlar'; geri.lastChild.textContent = w ? "Widget'lar" : 'Oyunlar';
  $('widgetSimge').innerHTML = w ? ikon(g.ikon || 'layout-grid', 54) : '';
  $('oyunAd').textContent = g.name;
  $('oyunEtiket').textContent = g.tag || '';
  $('oyunAciklama').textContent = g.description || '';
  if (g.cover && $('oyunKapak').getAttribute('src') !== g.cover) $('oyunKapak').src = g.cover;
  const b = $('baslatBtn');
  b.innerHTML = w ? (g.enabled ? ikon('square', 16) + 'Ekrandan kaldır' : ikon('eye', 16) + 'Ekranda göster') : g.enabled ? ikon('square', 16) + 'Durdur' : ikon('play', 16) + 'Başlat';
  b.className = 'buyuk-buton' + (g.enabled ? ' durdur' : '');
  $('oyunDurum').textContent = w ? (g.enabled ? 'Ekranda görünüyor' : 'Gizli') : g.enabled ? 'Yayında, chat dinleniyor' : 'Kapalı';
  const ga = $('ayarGeriAl'); if (ga) { ga.classList.toggle('gizli', !g.geriAl); ga.querySelector('span').textContent = g.geriAl > 1 ? `Geri al (${g.geriAl})` : 'Geri al'; }
  $('oyunDurum').className = 'oyun-durum' + (g.enabled ? ' acik' : '');
  $('oyunUrl').value = durum.overlayUrl + '/' + g.id;
}

const WIDGET_PANEL_KALSIN = new Set(['klip', 'sabit-mesaj']);
function skorCiz(g) {
  // widget'lar burada kendi listesini gösterebilir: overlay.panel = { baslik, bos, satirlar: [{ metin, alt, renk, dugme: { id, etiket, veri } }] }
  const P = g.overlay && g.overlay.panel;
  // widget sayfası yalnız ayarlar içindir: bilgi listeleri (son olaylar vb.) gösterilmez.
  // Yalnız başka yerde karşılığı olmayan işlem listeleri kalır (klip silme, mesaj sabitleme).
  $('skorKart').classList.toggle('gizli', !!g.widget && !(P && WIDGET_PANEL_KALSIN.has(g.id)));
  if (P) {
    $('skorBaslik').textContent = P.baslik || '';
    $('oyunSkor').innerHTML = (P.satirlar || []).length ? P.satirlar.map(r => `<tr><td class="panel-metin" data-cevirme><span style="${r.renk ? 'color:' + esc(r.renk) : ''}">${esc(r.metin)}</span>${r.alt ? `<small>${esc(r.alt)}</small>` : ''}</td>
      <td class="panel-dugme">${(r.dugmeler || (r.dugme ? [r.dugme] : [])).map(d => `<button class="kucuk-buton${d.tehlike ? ' tehlike' : d.birincil ? ' birincil' : ''}" data-panel-aksiyon="${esc(d.id)}" data-panel-veri="${esc(JSON.stringify(d.veri ?? null))}">${d.ikon ? ikon(d.ikon, 13) : ''}${esc(d.etiket)}</button>`).join('')}</td></tr>`).join('')
      : `<tr><td class="aciklama">${esc(P.bos || 'Henüz bir şey yok.')}</td></tr>`;
    return;
  }
  $('skorBaslik').textContent = 'Skor tablosu';
  const top = (g.overlay && g.overlay.top) || [];
  $('oyunSkor').innerHTML = top.length
    ? top.map((o, i) => `<tr><td>${i + 1}.</td><td style="color:${esc(o.color || '#ffcc3d')}">${esc(o.name)}</td><td>${Number(o.best).toFixed(2)}</td></tr>`).join('')
    : '<tr><td colspan="3" class="aciklama">Henüz skor yok.</td></tr>';
}

function gorunur(f, ayar) { return !f.when || (Array.isArray(f.when[1]) ? f.when[1].includes(ayar[f.when[0]]) : ayar[f.when[0]] === f.when[1]); }

function aksiyonCiz(g) {
  $('oyunAksiyonlar').innerHTML = g.actions.filter(a => !a.gizli && gorunur(a, g.settings) && (!a.enAzSecenek || String(g.settings.secenekler || '').split('\n').filter(x => x.trim()).length >= a.enAzSecenek)).map(a =>
    `<button data-aksiyon="${a.id}" class="${a.danger ? 'tehlike' : a.primary ? 'birincil' : ''}" data-onay="${esc(a.confirm || '')}" data-link="${esc(a.link || '')}">${a.ikon ? ikon(a.ikon, 15) : ''}${esc(a.label)}</button>`).join('');
}

function sayiYaz(v, f) {
  const n = Number(v);
  const ondalik = f.step && f.step < 1 ? (String(f.step).split('.')[1] || '').length : 0;
  return n.toFixed(Math.min(2, ondalik)) + (f.birim ? ' ' + f.birim : '');
}

let cokluAcik = null;
function alanHtml(g, f) {
  const v = g.settings[f.key];
  const varsayilan = g.defaults ? g.defaults[f.key] : undefined;
  const degisti = varsayilan !== undefined && JSON.stringify(v) !== JSON.stringify(varsayilan);
  const sifirla = degisti && f.type !== 'tema' && f.type !== 'avatar' && f.type !== 'stilsec' ? `<button class="alan-sifirla" data-sifirla="${f.key}" title="Varsayılana dön">${ikon('rotate-ccw', 13)}</button>` : '';
  const yardim = f.help ? `<div class="yardim">${esc(f.help)}</div>` : '';

  if (f.type === 'baslik') return `<h3 class="alan-baslik">${esc(f.label)}</h3>`;
  // Streamlabs tarzı tema seçici: her seçenek kendi küçük önizlemesiyle; seçince temanın renk paketi de uygulanır
  // Stil seçici: sayfada yalnız seçili stil durur; Değiştir'e basınca kategorili galeri penceresi açılır
  if (f.type === 'stilsec') {
    const o = f.options.find(x => x.value === v) || f.options[0];
    return `<div class="ayar genis stil-sec-satir"><label class="ad">${esc(f.label)}</label>
      <div class="stil-secili"><button type="button" class="stil-secili-on" data-stil-ac="${f.key}" title="Stili değiştir" aria-label="Stili değiştir"><span class="stil-onizleme">${o.ornek || ''}</span></button>
        <div class="stil-secili-bilgi"><b>${esc(o.label)}</b><span>${f.options.length} stil var</span></div>
        <button type="button" class="kucuk-buton" data-stil-ac="${f.key}">${ikon('layout-grid', 14)}Değiştir</button></div>${yardim}</div>`;
  }
  if (f.type === 'tema') {
    return `<div class="tema-izgara" data-tema-key="${f.key}">` +
      f.options.map(o => `<div class="tema-kart ${o.value === v ? 'secili' : ''}" data-deger="${esc(o.value)}">
        <div class="tema-resim" style="background-image:url('/demo/games/${g.id}/${o.image}')"></div>
        <div class="tema-ad">${esc(o.label)}</div>${o.help ? `<div class="tema-not">${esc(o.help)}</div>` : ''}</div>`).join('') + `</div>`;
  }
  if (f.type === 'avatar') {
    const acik = new Set(v || []);
    const avatarlar = (g.veri && g.veri.avatarlar) || [];
    const gruplar = [...new Set(avatarlar.map(a => a.grup))];
    return `<div class="avatar-ust"><span><b id="avatarSayi">${acik.size}</b> / ${avatarlar.length} avatar seçili</span>
        <div class="satir">${gruplar.map(gr => `<button class="kucuk-buton" data-avatar-grup="${esc(gr)}">${esc(gr)}</button>`).join('')}
        <button class="kucuk-buton" data-avatar-hepsi="1">Hepsi</button><button class="kucuk-buton" data-avatar-hepsi="0">Hiçbiri</button></div></div>
      ${yardim}` +
      gruplar.map(gr => `<h3 class="avatar-grup">${esc(gr)}</h3><div class="avatar-izgara" data-avatar-key="${f.key}">` +
        avatarlar.filter(a => a.grup === gr).map(a => `<div class="avatar-kart ${acik.has(a.id) ? 'secili' : ''}" data-avatar="${a.id}" title="${esc(a.ad)}"><b class="isaret">${ikon('check', 11)}</b>
          <img src="/demo/games/${g.id}/assets/avatar-${a.id}.png" alt=""><span>${esc(a.ad)}</span></div>`).join('') + `</div>`).join('');
  }
  if (f.type === 'cark') return carkHtml(g, f, sifirla);
  // Açılır çoklu seçim: her satır kendi açık/kapalı ayarını değiştirir (ör. hangi olaylar listelensin)
  if (f.type === 'coklusec') {
    const sec = f.items.filter(i => g.settings[i.key]);
    const ozet = sec.length === f.items.length ? '<span>Hepsi</span>' : sec.length ? sec.map(i => `<span>${esc(i.label)}</span>`).join(', ') : '<span class="soluk">Hiçbiri seçili değil</span>';
    return `<div class="ayar"><label class="ad">${esc(f.label)}</label><div class="coklu-sec${cokluAcik === f.key ? ' acik' : ''}" data-coklu="${f.key}">
      <button type="button" class="coklu-dugme" data-coklu-ac="${f.key}" aria-expanded="${cokluAcik === f.key}"><span class="coklu-ozet">${ozet}</span><b class="coklu-sayi">${sec.length}/${f.items.length}</b>${ikon('chevron-down', 15)}</button>
      <div class="coklu-liste">${f.items.map(i => `<label class="coklu-oge"><input type="checkbox" data-key="${i.key}" ${g.settings[i.key] ? 'checked' : ''}><span class="coklu-kutu">${ikon('check', 12)}</span><span>${esc(i.label)}</span></label>`).join('')}</div></div>${yardim}</div>`;
  }
  let input;
  if (f.type === 'checkbox') return `<div class="ayar ayar-anahtar"><label class="ad">${esc(f.label)}${sifirla}</label><label class="anahtar"><input type="checkbox" data-key="${f.key}" ${v ? 'checked' : ''}><span></span></label>${yardim}</div>`;
  if (f.type === 'range') input = `<div class="kaydirici"><input type="range" data-key="${f.key}" min="${f.min}" max="${f.max}" step="${f.step || 1}" value="${v}"><output>${sayiYaz(v, f)}</output></div>`;
  else if (f.type === 'number') input = `<input type="number" data-key="${f.key}" min="${f.min ?? ''}" max="${f.max ?? ''}" step="${f.step || 1}" value="${v}">`;
  else if (f.type === 'select') input = `<select data-key="${f.key}">${((f.dinamik && g.overlay && g.overlay[f.dinamik] && g.overlay[f.dinamik].length) ? g.overlay[f.dinamik] : f.options).map(o => `<option value="${esc(o.value)}" ${o.value == v ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
  else if (f.type === 'textarea') return `<div class="ayar genis"><label class="ad">${esc(f.label)}${sifirla}</label><textarea data-key="${f.key}" rows="${f.satir || 6}" spellcheck="false" placeholder="${esc(f.ornek || '')}">${esc(v ?? '')}</textarea>${yardim}</div>`;
  else if (f.type === 'medya') input = `<div class="uy-dosya"><input type="text" data-key="${f.key}" value="${esc(v ?? '')}" placeholder="Resim, GIF ya da video adresi" data-cevirme><button class="kick-buton" data-medya-yukle="${f.key}" title="Bilgisayarından yükle" aria-label="Yükle">${ikon('upload', 16)}</button>${v ? `<button class="kucuk-buton" data-medya-bosalt="${f.key}" title="Kaldır" aria-label="Kaldır">${ikon('x', 14)}</button>` : ''}</div>`;
  else if (f.type === 'tarih') input = `<div class="satir"><input type="date" data-key="${f.key}" value="${esc(v || '')}">${v ? `<button class="kucuk-buton" data-tarih-sil="${f.key}">${ikon('x', 13)}Kaldır</button>` : ''}</div>`;
  else if (f.type === 'color') input = `<div class="renk-sec"><input type="color" data-key="${f.key}" value="${esc(v)}"><code>${esc(v)}</code></div>`;
  else input = `<input type="text" data-key="${f.key}" value="${esc(v ?? '')}">`;
  return `<div class="ayar"><label class="ad">${esc(f.label)}${sifirla}</label>${input}${yardim}</div>`;
}

// stil galerisi: kategoriler (seçeneklerde 'kat' varsa) ve küçük önizleme kartları
let stilKat = {};
function stilSec(key, i) {
  const g = oyun(), f = g && g.schema.find(x => x.key === key), o = f && f.options[i]; if (!o) return;
  // başka temanın paketinden kalan değerler (ör. neon parıltısı) varsayılana döner, sonra seçilen paket uygulanır
  const sifir = {}; f.options.forEach(x => Object.keys(x.paket || {}).forEach(k => { sifir[k] = g.defaults[k]; }));
  ayarGonder({ ...sifir, [key]: o.value, ...(o.paket || {}) }, true);
}
function stilGalerisi(key) {
  const g = oyun(), f = g && g.schema.find(x => x.key === key); if (!f) return;
  const v = g.settings[key], katlar = [...new Set(f.options.map(o => o.kat).filter(Boolean))];
  const su = stilKat[g.id + key] && katlar.includes(stilKat[g.id + key]) ? stilKat[g.id + key] : 'hepsi';
  const kartlar = kat => f.options.map((o, i) => (kat === 'hepsi' || o.kat === kat) ? `<button type="button" class="stil-kart${o.value === v ? ' secili' : ''}" data-stil-i="${i}" aria-pressed="${o.value === v}">
      <span class="stil-onizleme">${o.ornek || ''}</span><span class="stil-ad">${o.value === v ? ikon('check', 13) : ''}${esc(o.label)}</span></button>` : '').join('');
  pencere(f.label === 'Stil' ? 'Stil seç' : f.label, `${katlar.length > 1 ? `<div class="secim kucuk stil-katlar" id="stilKatlar">${[['hepsi', 'Hepsi'], ...katlar.map(k => [k, k])].map(([k, a]) => `<button type="button" data-kat="${esc(k)}" class="${k === su ? 'secili' : ''}">${esc(a)}</button>`).join('')}</div>` : ''}
    <div class="stil-izgara stil-galeri" id="stilGaleri">${kartlar(su)}</div>`, null, false, { tamam: 'Kapat', sinif: 'stil-pencere' });
  const izg = $('stilGaleri');
  izg.onclick = e => { const k = e.target.closest('[data-stil-i]'); if (!k) return; stilSec(key, +k.dataset.stilI); $('botPerde').classList.add('gizli'); };
  if ($('stilKatlar')) $('stilKatlar').onclick = e => { const b = e.target.closest('[data-kat]'); if (!b) return; stilKat[g.id + key] = b.dataset.kat; $('stilKatlar').querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); izg.innerHTML = kartlar(b.dataset.kat); };
}

function oyunSayfasi(id) {
  const g = durum.games.find(x => x.id === id); if (!g) return;
  oyunUstCiz(g); skorCiz(g); aksiyonCiz(g);
  const sekmeler = g.tabs || [{ id: '_', ad: 'Ayarlar', ikon: 'settings' }];
  if (!seciliSekme[id] || !sekmeler.some(s => s.id === seciliSekme[id])) seciliSekme[id] = sekmeler[0].id;
  const aktif = seciliSekme[id];
  $('sekmeListe').innerHTML = sekmeler.map(s =>
    `<a data-sekme="${s.id}" class="${s.id === aktif ? 'aktif' : ''}">${ikon(s.ikon || 'chevron-right', 17)}${esc(s.ad)}</a>`).join('');
  const sk = sekmeler.find(s => s.id === aktif);
  const alanlar = g.schema.filter(f => f.key && (g.tabs ? f.sekme === aktif : true) && gorunur(f, g.settings));
  $('oyunAyarlar').innerHTML = `<div class="kart"><h2 class="sekme-baslik">${ikon(sk.ikon || 'settings', 18)}${esc(sk.ad)}</h2>${alanlar.map(f => alanHtml(g, f)).join('')}</div>`
    + (aktif === 'ses' ? ozelSesHtml(g) : '');
  carkGuncelle();
}

// ---------- Özel sesler ve müzik ----------
function ozelSesHtml(g) {
  const slotlar = (g.sesler || []).concat(g.muzik ? [{ tip: 'muzik', ad: 'Tur müziği (döngü)' }] : []);
  if (!slotlar.length) return '';
  const o = g.ozelSesler || {};
  return `<div class="kart"><h2 class="sekme-baslik">${ikon('volume-2', 18)}Kendi seslerin</h2>
    <p class="aciklama kucuk-ust">İstediğin olay için kendi ses dosyanı yükle (MP3, WAV, OGG; ses en fazla 4 MB, müzik 15 MB). Yüklemediğin olaylarda Chatpark'ın kendi sesi çalar.</p>
    ${slotlar.map(x => `<div class="ses-satir" data-tip="${x.tip}">
      <span class="ad">${esc(x.ad)}</span>
      <span class="ses-durum ${o[x.tip] ? 'yuklu' : ''}">${o[x.tip] ? ikon('check', 13) + 'Kendi sesin' : 'Varsayılan'}</span>
      ${o[x.tip] ? `<button class="kucuk-buton ses-dinle">${ikon('play', 13)}Dinle</button>` : ''}
      <button class="kucuk-buton ses-yukle">${ikon('upload', 13)}${o[x.tip] ? 'Değiştir' : 'Yükle'}</button>
      ${o[x.tip] ? `<button class="sade kucuk-buton ses-sil" title="Varsayılana dön">${ikon('rotate-ccw', 13)}</button>` : ''}
    </div>`).join('')}
    <input type="file" id="sesDosya" accept="audio/*,.mp3,.wav,.ogg,.m4a" hidden></div>`;
}
let sesHedef = null, dinlenen = null;
$('oyunAyarlar').addEventListener('click', e => {
  const r = e.target.closest('.ses-satir'); if (!r) return;
  const g = durum.games.find(x => x.id === seciliOyun), tip = r.dataset.tip;
  if (e.target.closest('.ses-yukle')) { sesHedef = tip; $('sesDosya').value = ''; $('sesDosya').click(); }
  if (e.target.closest('.ses-sil')) gonder({ t: 'sesSil', oyun: seciliOyun, tip });
  if (e.target.closest('.ses-dinle')) {
    if (dinlenen) { dinlenen.pause(); dinlenen = null; return; }
    dinlenen = new Audio(g.ozelSesler[tip]); dinlenen.play().catch(() => {}); dinlenen.onended = () => { dinlenen = null; };
    if (tip === 'muzik') setTimeout(() => { if (dinlenen) { dinlenen.pause(); dinlenen = null; } }, 12000);
  }
});
$('oyunAyarlar').addEventListener('change', e => {
  if (e.target.id !== 'sesDosya' || !e.target.files[0] || !sesHedef) return;
  const f = e.target.files[0], sinir = sesHedef === 'muzik' ? 15 : 4;
  if (f.size > sinir * 1024 * 1024) { uyariGoster({ baslik: 'Dosya çok büyük', metin: `Bu dosya ${(f.size / 1048576).toFixed(1)} MB. En fazla ${sinir} MB olabilir.` }); return; }
  const r = new FileReader();
  r.onload = () => gonder({ t: 'sesYukle', oyun: seciliOyun, tip: sesHedef, ad: f.name, veri: String(r.result).split(',')[1] });
  r.readAsDataURL(f);
});

$('sekmeListe').addEventListener('click', e => {
  const a = e.target.closest('a[data-sekme]'); if (!a) return;
  seciliSekme[seciliOyun] = a.dataset.sekme;
  oyunSayfasi(seciliOyun);
});

// ---------- canlı önizleme ----------
function onizlemeAc(id) {
  const src = `/demo/overlay/${id}?onizleme=1`;
  if ($('onizlemeCerceve').getAttribute('src') !== src) $('onizlemeCerceve').src = src;
  onizlemeOlcek();
}
// Önizleme yakınlaştırma: widget sayfalarında önizleme, 1920×1080 ekranın tamamı yerine widget'ın kendisine odaklanır
// (OBS'teki yerinde küçücük görünmesin). Oyunlar tuvale çizildiği için onlarda ekranın tamamı gösterilir.
let onizOdak = (() => { try { return localStorage.getItem('cp.onizOdak') !== '0'; } catch (e) { return true; } })(), onizSon = null;
function onizlemeKutusu() {
  try {
    const d = $('onizlemeCerceve').contentDocument, k = d && d.querySelector('[data-widget]'); if (!k) return null;
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    for (const el of k.querySelectorAll('*')) {
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const st = d.defaultView.getComputedStyle(el); if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) continue;
      x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom);
    }
    x1 = Math.max(0, x1); y1 = Math.max(0, y1); x2 = Math.min(1920, x2); y2 = Math.min(1080, y2);
    if (x2 - x1 < 20 || y2 - y1 < 20) return null;
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  } catch (e) { return null; }
}
function onizlemeOlcek() {
  const kutu = $('onizleme'), f = $('onizlemeCerceve'); const w = kutu.clientWidth, h = kutu.clientHeight || w * 9 / 16;
  let s = w / 1920, tx = 0, ty = 0;
  const r = onizOdak && sayfa === 'oyun' ? onizlemeKutusu() : null;
  if (r) {
    const bosluk = 48, gw = r.w + bosluk * 2, gh = r.h + bosluk * 2;
    s = Math.min(w / gw, h / gh, 1.25); s = Math.max(s, w / 1920);
    tx = (w - r.w * s) / 2 - r.x * s; ty = (h - r.h * s) / 2 - r.y * s;
    // yazı satırı geldikçe kutu biraz büyür / küçülür: küçük değişimlerde kıpırdamasın
    if (onizSon && Math.abs(onizSon.s - s) / s < 0.04 && Math.abs(onizSon.tx - tx) < 10 && Math.abs(onizSon.ty - ty) < 10) return;
  }
  onizSon = { s, tx, ty };
  f.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
}
setInterval(() => { if (sayfa === 'oyun' && onizOdak && !document.hidden) onizlemeOlcek(); }, 600);
$('onizlemeCerceve').addEventListener('load', () => { onizSon = null; setTimeout(onizlemeOlcek, 300); });
function onizOdakCiz() { const b = $('onizOdak'); if (!b) return; b.classList.toggle('acik', onizOdak); b.setAttribute('aria-pressed', String(onizOdak)); b.title = onizOdak ? 'Ekranın tamamını göster' : "Widget'a yakınlaştır"; }
$('onizOdak').onclick = () => { onizOdak = !onizOdak; try { localStorage.setItem('cp.onizOdak', onizOdak ? '1' : '0'); } catch (e) { /* */ } onizSon = null; onizOdakCiz(); onizlemeOlcek(); };
onizOdakCiz();
addEventListener('resize', onizlemeOlcek);
new ResizeObserver(onizlemeOlcek).observe($('onizleme'));
$('onizlemeArka').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $('onizlemeArka').querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b));
  $('onizleme').dataset.arka = b.dataset.arka;
});

// ---------- ayar değişiklikleri ----------
// Bildirimler: sağ altta üst üste dizilen kartlar (başarı / hata / bilgi)
function bildirimGoster(metin, tur = 'basari', sure) {
  const kap = $('bildirimler'); if (!kap) return;
  const IK = { basari: 'check', hata: 'circle-alert', bilgi: 'info' };
  const ayni = [...kap.children].find(x => x.dataset.metin === metin && x.dataset.tur === tur && !x.classList.contains('cikis'));
  if (ayni) { ayni.remove(); }
  const el = document.createElement('div');
  el.className = 'bildirim ' + tur; el.dataset.metin = metin; el.dataset.tur = tur;
  el.setAttribute('role', tur === 'hata' ? 'alert' : 'status');
  const ms = sure || (tur === 'hata' ? 5000 : metin.length > 18 ? 2600 : 1600);
  el.innerHTML = `<span class="bildirim-ik">${ikon(IK[tur] || 'check', 16)}</span><span class="bildirim-yazi">${esc(metin)}</span><button class="bildirim-kapat" aria-label="Kapat">${ikon('x', 14)}</button><i class="bildirim-sure" style="animation-duration:${ms}ms"></i>`;
  kap.appendChild(el);
  while (kap.children.length > 4) kap.firstElementChild.remove();
  const kapat = () => { if (el.classList.contains('cikis')) return; el.classList.add('cikis'); setTimeout(() => el.remove(), 260); };
  let z = setTimeout(kapat, ms);
  el.onmouseenter = () => { clearTimeout(z); el.classList.add('durdu'); };
  el.onmouseleave = () => { el.classList.remove('durdu'); z = setTimeout(kapat, 1400); };
  el.querySelector('.bildirim-kapat').onclick = kapat;
}
function kaydedildiGoster(metin) { bildirimGoster(metin && typeof metin === 'string' ? metin : 'Kaydedildi', 'basari'); }
function hataGoster(metin) { bildirimGoster(String(metin || 'Bir şeyler ters gitti'), 'hata'); }

function ayarGonder(degisen, yenidenCiz) {
  const g = oyun(); if (!g) return;
  Object.assign(g.settings, degisen);
  gonder({ t: 'gameSettings', id: seciliOyun, settings: degisen });
  kaydedildiGoster();
  const kosullu = g.schema.concat(g.actions).some(f => f.when && f.when[0] in degisen);
  if (kosullu) aksiyonCiz(g);
  if (yenidenCiz || kosullu) oyunSayfasi(seciliOyun);
}

$('baslatBtn').onclick = () => {
  const g = oyun(); if (!g) return;
  const diger = !g.enabled && !g.yanOyun && durum.games.find(x => x.enabled && !x.yanOyun && x.id !== g.id);
  if (diger) return uyariGoster({ baslik: `${diger.name} çalışıyor`, metin: `Aynı anda tek oyun çalışabilir. ${g.name} oyununu başlatmak için önce ${diger.name} oyununu durdur.`, durdur: diger.id, baslat: g.id });
  gonder({ t: 'gameEnabled', id: g.id, enabled: !g.enabled });
};

// ---------- Uyarı penceresi ----------
function uyariGoster(u) {
  const ad = id => (durum.games.find(x => x.id === id) || {}).name || '';
  $('uyariPerde').innerHTML = `<div class="rehber uyari-kutu" role="alertdialog" aria-modal="true">
    <div class="rehber-govde">
      <div class="uyari-ikon${u.giris ? ' giris' : ''}">${ikon(u.giris ? 'lock' : 'triangle-alert', 26)}</div>
      <h2>${esc(u.baslik)}</h2>
      <p class="aciklama">${esc(u.metin)}</p>
    </div>
    <div class="rehber-alt">
      <button class="sade" id="uyariKapat">${u.durdur || u.giris ? "Vazgeç" : "Tamam"}</button>
      ${u.giris ? `<button class="kick-buton" id="uyariGirisYap">Kick ile giriş yap</button>` : ''}
      ${u.durdur && u.baslat ? `<button class="birincil" id="uyariGecis">${ikon('refresh-cw', 16)}${esc(ad(u.durdur))} kapansın, ${esc(ad(u.baslat))} başlasın</button>` : ''}
    </div></div>`;
  $('uyariPerde').classList.remove('gizli');
  $('uyariKapat').onclick = () => $('uyariPerde').classList.add('gizli');
  const gy = $('uyariGirisYap');
  if (gy) gy.onclick = () => { $('uyariPerde').classList.add('gizli'); kickGiris(); };
  const gecis = $('uyariGecis');
  if (gecis) gecis.onclick = () => {
    gonder({ t: 'gameEnabled', id: u.durdur, enabled: false });
    gonder({ t: 'gameEnabled', id: u.baslat, enabled: true });
    $('uyariPerde').classList.add('gizli');
  };
}
$('uyariPerde').addEventListener('click', e => { if (e.target.id === 'uyariPerde') $('uyariPerde').classList.add('gizli'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('uyariPerde').classList.add('gizli'); });
$('oyunAksiyonlar').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.link) { window.open(location.origin + b.dataset.link, '_blank'); return; }
  if (b.dataset.onay && !await onay(b.dataset.onay)) return;
  gonder({ t: 'gameAction', id: seciliOyun, action: b.dataset.aksiyon });
});

$('oyunAyarlar').addEventListener('click', e => {
  const g = oyun(); if (!g) return;
  const sif = e.target.closest('[data-sifirla]');
  if (sif) { e.preventDefault(); ayarGonder({ [sif.dataset.sifirla]: g.defaults[sif.dataset.sifirla] }, true); return; }
  const sa = e.target.closest('[data-stil-ac]'); if (sa) { stilGalerisi(sa.dataset.stilAc); return; }
  const ts = e.target.closest('[data-tarih-sil]'); if (ts) { ayarGonder({ [ts.dataset.tarihSil]: '' }, true); return; }
  const kart = e.target.closest('.tema-kart');
  if (kart) {
    const izgara = kart.closest('.tema-izgara');
    izgara.querySelectorAll('.tema-kart').forEach(k => k.classList.toggle('secili', k === kart));
    ayarGonder({ [izgara.dataset.temaKey]: kart.dataset.deger });
    return;
  }
  const av = e.target.closest('.avatar-kart');
  const grupBtn = e.target.closest('[data-avatar-grup]'), hepsiBtn = e.target.closest('[data-avatar-hepsi]');
  if (av || grupBtn || hepsiBtn) {
    const tum = (g.veri && g.veri.avatarlar) || [];
    let liste = new Set(g.settings.avatarlar || []);
    if (av) { liste.has(av.dataset.avatar) ? liste.delete(av.dataset.avatar) : liste.add(av.dataset.avatar); }
    if (grupBtn) liste = new Set(tum.filter(a => a.grup === grupBtn.dataset.avatarGrup).map(a => a.id));
    if (hepsiBtn) liste = new Set(hepsiBtn.dataset.avatarHepsi === '1' ? tum.map(a => a.id) : []);
    if (!liste.size) liste.add('insan');
    const dizi = tum.map(a => a.id).filter(id => liste.has(id));
    ayarGonder({ avatarlar: dizi }, !av);
    if (av) {
      document.querySelectorAll('.avatar-kart').forEach(k => k.classList.toggle('secili', liste.has(k.dataset.avatar)));
      $('avatarSayi').textContent = liste.size;
    }
  }
});

$('oyunAyarlar').addEventListener('click', e => {
  const d = e.target.closest('[data-coklu-ac]'); if (!d) return;
  const k = d.dataset.cokluAc; cokluAcik = cokluAcik === k ? null : k;
  document.querySelectorAll('.coklu-sec').forEach(x => { const a = x.dataset.coklu === cokluAcik; x.classList.toggle('acik', a); x.querySelector('.coklu-dugme').setAttribute('aria-expanded', a); });
});
function cokluKapat() { if (!cokluAcik) return; cokluAcik = null; document.querySelectorAll('.coklu-sec.acik').forEach(x => { x.classList.remove('acik'); x.querySelector('.coklu-dugme').setAttribute('aria-expanded', false); }); }
document.addEventListener('click', e => { if (cokluAcik && !e.target.closest('.coklu-sec')) cokluKapat(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') cokluKapat(); });

let kayitZaman = null;
const bekleyen = {};
$('oyunAyarlar').addEventListener('input', e => {
  const el = e.target; const key = el.dataset.key; if (!key) return;
  const g = oyun(); const f = g.schema.find(x => x.key === key);
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'range' || el.type === 'number') v = Number(v);
  if (el.type === 'range') el.nextElementSibling.textContent = sayiYaz(v, f);
  if (el.type === 'color') el.nextElementSibling.textContent = v;
  bekleyen[key] = v;
  clearTimeout(kayitZaman);
  // kaydırıcılar sürüklenirken önizleme anında değişsin diye kısa gecikme
  kayitZaman = setTimeout(() => {
    const degisen = Object.assign({}, bekleyen);
    for (const k in bekleyen) delete bekleyen[k];
    const yeniden = el.type === 'checkbox' || el.tagName === 'SELECT';
    ayarGonder(degisen, yeniden);
  }, el.type === 'text' || el.tagName === 'TEXTAREA' ? 600 : 60);
});
// kaydırıcı bırakılınca "varsayılana dön" düğmesi görünsün
$('oyunAyarlar').addEventListener('change', e => { if (e.target.closest('.cark-duzen')) return; if (e.target.type === 'range' || e.target.type === 'color') setTimeout(() => oyunSayfasi(seciliOyun), 120); });

// ---------- ayar yedeği ----------
$('ayarDisa').onclick = () => {
  const g = oyun(); if (!g) return;
  const veri = { chatpark: 1, oyun: g.id, tarih: new Date().toISOString(), ayarlar: g.settings };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(veri, null, 2)], { type: 'application/json' }));
  a.download = `chatpark-${g.id}-ayarlar.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('ayarIce').onclick = () => $('ayarDosya').click();
$('ayarDosya').onchange = async e => {
  const dosya = e.target.files[0]; e.target.value = ''; if (!dosya) return;
  try {
    const j = JSON.parse(await dosya.text());
    const ayarlar = j.ayarlar || j;
    if (j.oyun && j.oyun !== seciliOyun && !await onay(`Bu dosya "${j.oyun}" oyununa ait. Yine de içe aktarılsın mı?`)) return;
    gonder({ t: 'gameSettingsImport', id: seciliOyun, settings: ayarlar });
    kaydedildiGoster();
  } catch (err) { hataGoster('Dosya okunamadı: ' + err.message); }
};
$('ayarGeriAl').onclick = () => { if (seciliOyun) gonder({ t: 'gameSettingsUndo', id: seciliOyun }); };
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z' || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return;
  // widget sayfasında ya da Stüdyo'daki özellik panelinde: o widget'ın son değişikliği
  const id = sayfa === 'oyun' ? seciliOyun : (sayfa === 'obs' && odoId) ? odoId : null;
  if (!id) return;
  e.preventDefault(); gonder({ t: 'gameSettingsUndo', id });
});
$('ayarSifirla').onclick = async () => {
  if (await onay('Bu oyunun bütün ayarları varsayılana dönecek (skorlar silinmez). Emin misin?')) gonder({ t: 'gameSettingsReset', id: seciliOyun });
};

// ---------- Kayıtlar ----------
function saat(t) { return new Date(t).toLocaleTimeString('tr-TR'); }
function kayitlariCiz() {
  $('chatListe').innerHTML = durum.recentChat.slice().reverse().map(m =>
    `<div><span class="ad" style="color:${esc(m.user.color || '#53fc18')}">${esc(m.user.name)}</span>${esc(m.text)}</div>`).join('') || '<div class="aciklama">Henüz mesaj yok.</div>';
  $('logListe').innerHTML = durum.logs.slice().reverse().map(l =>
    `<div class="${l.level === 'error' ? 'hata' : ''}"><span class="zaman">${saat(l.time)}</span>${esc(l.text)}</div>`).join('');
}

// ---------- Güncellemeler ----------
function guncellemeCiz(g) {
  g = g || { durum: 'yok' };
  const yazi = {
    yok: 'Otomatik güncelleme sadece kurulum dosyasıyla kurulan sürümde çalışır.',
    bekliyor: 'Chatpark her açılışta yeni sürümü denetler; varsa panel açılmadan önce kurulur.',
    denetleniyor: 'Yeni sürüm denetleniyor…',
    guncel: 'Chatpark güncel. Her açılışta yeniden denetlenir.',
    iniyor: `Sürüm ${g.surum || ''} indiriliyor… %${g.yuzde || 0}`,
    hazir: `Sürüm ${g.surum} indirildi. Chatpark kapanınca ya da yeniden başlatınca kurulacak.`,
    hata: g.hata || 'Güncelleme denetlenemedi.'
  }[g.durum] || '';
  $('guncelYazi').textContent = yazi;
  $('guncelYazi').classList.toggle('hata', g.durum === 'hata');
  $('guncelCubuk').classList.toggle('gizli', g.durum !== 'iniyor');
  $('guncelDolu').style.width = (g.yuzde || 0) + '%';
  $('guncelKur').classList.toggle('gizli', g.durum !== 'hazir');
  $('guncelHap').classList.toggle('gizli', g.durum !== 'hazir');
  $('guncelDenetle').disabled = g.durum === 'yok' || g.durum === 'denetleniyor' || g.durum === 'iniyor';
}
$('guncelDenetle').onclick = () => gonder({ t: 'guncellemeDenetle' });
$('guncelKur').onclick = async () => { if (await onay('Chatpark kapanıp yeni sürüm kurulacak, ardından kendiliğinden açılacak. Yayındaysan oyun birkaç saniye duracak. Devam edilsin mi?')) gonder({ t: 'guncellemeKur' }); };
$('guncelHap').onclick = () => sayfaAc('ayarlar', 'yardim');

// =====================================================================
//  İLK AÇILIŞ REHBERİ
// =====================================================================
let rehberAdim = 0;
const REHBER_ADIM = 5;
// ---------- İlk kurulum sihirbazı (3 adım) ----------
// Yalnızca yeni yayıncıya: onboardingCompleted değil + Kick girişi var + (bulut açıksa bulutta bu hesabın ayarı yok; kapalıysa bu bilgisayarda ilk açılış)
const KR_TARZ = [
  { id: 'fps', ad: 'FPS / Rekabetçi', alt: 'Valorant, CS2, LoL …', komutlar: ['!rank', '!sens', '!crosshair', '!dc', '!insta'], alanlar: ['sens', 'crosshair', 'dc', 'insta'],
    ozet: 'Rank Kartı sol üstte, kamera sağ altta, ses bildirimi üst ortada.', kutular: [['rank', 4, 6, 26, 14, 'Rank'], ['kamera', 66, 62, 30, 32, 'Kamera'], ['ses', 37, 4, 26, 10, 'Ses']] },
  { id: 'sohbet', ad: 'Sohbet & Just Chatting', alt: 'Muhabbet, tepki, IRL', komutlar: ['!dc', '!insta', '!youtube', '!komutlar', '!şarkı'], alanlar: ['dc', 'insta', 'youtube'],
    ozet: 'Kamera daha büyük, sohbet kutusu sol altta, Rank Kartı gizli.', kutular: [['kamera', 56, 44, 40, 50, 'Kamera'], ['sohbet', 4, 52, 26, 42, 'Sohbet'], ['ses', 70, 4, 26, 10, 'Ses']] },
  { id: 'karma', ad: 'Karma / Genel', alt: 'Her şeyden biraz', komutlar: ['!dc', '!insta', '!youtube', '!komutlar'], alanlar: ['dc', 'insta', 'youtube'],
    ozet: 'Standart 1920×1080 yerleşim: etiketler sol üstte, kamera sağ altta.', kutular: [['etiket', 4, 6, 24, 12, 'Etiketler'], ['kamera', 66, 62, 30, 32, 'Kamera'], ['ses', 70, 46, 26, 10, 'Ses']] }
];
const KR_ALAN = { dc: ['Discord linki', 'discord.gg/…'], insta: ['Instagram', '@kullaniciadi'], youtube: ['YouTube', 'youtube.com/@…'], sens: ['Hassasiyet', 'ör. 0.35 · 800 DPI'], crosshair: ['Crosshair kodu', 'ör. 0;P;c;5;h;0;…'] };
const KR_MOD = [
  { id: 'rahat', ad: 'Rahat', alt: 'Sadece ağır küfür ve link', madde: ['Ağır küfürler silinir', 'İzinsiz linkler silinir', 'Timeout atılmaz'] },
  { id: 'dengeli', ad: 'Dengeli', alt: 'Önerilen', oneri: true, madde: ['Türkçe küfür + kaçış yazımları (s.i.k, s1k…)', 'Link, büyük harf ve spam koruması', 'Kademeli ceza: uyarı → 60 sn → 10 dk', 'VIP ve aboneler muaf'] },
  { id: 'siki', ad: 'Sıkı Koruma', alt: 'Maksimum hassasiyet', madde: ['Bütün filtreler açık, düşük eşikler', 'Emoji ve sembol sınırı', '2. ihlalde 1 saat timeout', 'Kimse muaf değil (modlar hariç)'] }
];
let kr = { adim: 0, tarz: 'karma', moderasyon: 'dengeli', sosyal: {}, acik: false, gosterildi: false, bekliyor: false };
function kurulumGerekli() {
  const k = durum.kurulum || {}, b = durum.bulut || {}, a = durum.kickAuth || {};
  if (AYRI || !a.loggedIn) return false;
  // bulut varsa karar veritabanının: bu Kick hesabının hiç kaydı yoksa hızlı kurulum açılır (hangi bilgisayar olduğu önemsiz)
  if (b.acik) return b.hazir === true && b.bulutBos === true && !k.tamam;
  return !k.tamam;   // bulutsuz geliştirme sürümü
}
function kurulumKontrol() {
  if (kr.acik || kr.gosterildi || !kurulumGerekli()) return;
  if (!$('rehber').classList.contains('gizli')) return;   // önce karşılama rehberi kapansın
  kr.gosterildi = true; kurulumAc();
}
function kurulumAc() {
  kr = { ...kr, adim: 0, acik: true, bekliyor: false, tarz: (durum.kurulum && durum.kurulum.kurulum && durum.kurulum.kurulum.tarz) || 'karma', moderasyon: (durum.kurulum && durum.kurulum.kurulum && durum.kurulum.kurulum.moderasyon) || 'dengeli' };
  $('kurulumPerde').classList.remove('gizli'); kurulumCiz();
}
function kurulumKapat() { kr.acik = false; $('kurulumPerde').classList.add('gizli'); }
function krMini(t) {   // 16:9 küçük yerleşim çizimi
  return `<div class="kr-mini">${t.kutular.map(([c, x, y, w, h, ad]) => `<span class="kr-mk kr-mk-${c}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">${esc(ad)}</span>`).join('')}</div>`;
}
function kurulumCiz() {
  const el = $('krPencere'), A = kr.adim;
  const adimlar = ['Yayın tarzı', 'Moderasyon', 'OBS ve test'];
  const t = KR_TARZ.find(x => x.id === kr.tarz) || KR_TARZ[2];
  const ob = durum.obsCanli || {}, obsBagli = ob.kod === 'bagli', url = durum.overlayUrl || 'http://localhost:3939/overlay';
  let govde = '';
  if (A === 0) govde = `<h2 id="krBaslik">Nasıl yayın yapıyorsun?</h2><p class="kr-alt">Seçtiğin pakete göre hazır komutlar oluşturulur ve overlay yerleşimi ayarlanır. Sonradan her şeyi değiştirebilirsin.</p>
    <div class="kr-kartlar">${KR_TARZ.map(x => `<button type="button" class="kr-kart${x.id === kr.tarz ? ' secili' : ''}" data-kr-tarz="${x.id}">${krMini(x)}<b>${esc(x.ad)}</b><small>${esc(x.alt)}</small>
      <span class="kr-komutlar">${x.komutlar.map(k => `<code>${esc(k)}</code>`).join('')}</span><span class="kr-ozet">${esc(x.ozet)}</span></button>`).join('')}</div>
    <div class="kr-linkler"><b>İsteğe bağlı: komutların cevabı</b><div class="kr-link-izgara">${t.alanlar.map(a => `<label><span>${esc(KR_ALAN[a][0])} <code>!${a === 'dc' ? 'dc' : a}</code></span><input data-kr-alan="${a}" value="${esc(kr.sosyal[a] || '')}" placeholder="${esc(KR_ALAN[a][1])}" maxlength="200" data-cevirme></label>`).join('')}</div><small>Boş bıraktıklarını sonra Sohbet botu › Komutlar'dan ekleyebilirsin.</small></div>`;
  else if (A === 1) govde = `<h2 id="krBaslik">Sohbet ne kadar korunsun?</h2><p class="kr-alt">Türkçe küfür filtresi kaçış yazımlarını (s.i.k, s1k, siiik) da yakalar. Modlar ve sen her zaman muafsınız.</p>
    <div class="kr-kartlar">${KR_MOD.map(x => `<button type="button" class="kr-kart kr-mod${x.id === kr.moderasyon ? ' secili' : ''}" data-kr-mod="${x.id}">${x.oneri ? '<span class="kr-oneri">Önerilen</span>' : ''}<span class="kr-kalkan kr-kalkan-${x.id}">${ikon('shield', 26)}</span><b>${esc(x.ad)}</b><small>${esc(x.alt)}</small>
      <ul>${x.madde.map(m => `<li>${ikon('check', 13)}${esc(m)}</li>`).join('')}</ul></button>`).join('')}</div>`;
  else govde = `<h2 id="krBaslik">Overlay'i OBS'e bağla</h2><p class="kr-alt">Bütün widget'lar ve uyarılar tek bir adreste. OBS'e bir kez eklemen yeter.</p>
    <div class="kr-url"><code id="krUrl">${esc(url)}</code><button type="button" class="kr-buton" data-kr="kopyala">${ikon('copy', 15)}Linki Kopyala</button></div>
    ${obsBagli ? `<button type="button" class="kr-buton kr-buyuk" data-kr="obsEkle">${ikon('monitor-play', 17)}OBS'e Tek Tıkla Otomatik Ekle (1920×1080)</button><small class="kr-not">"${esc(ob.aktif || '')}" sahnesine eklenir.</small>`
      : `<div class="kr-rehber"><b>OBS bağlı değil, elle eklemek 20 saniye:</b><ol><li>OBS'te <b>Kaynaklar › + › Tarayıcı</b>'yı seç.</li><li>Linki yapıştır, genişlik <b>1920</b>, yükseklik <b>1080</b> yaz, Tamam'a bas.</li></ol><button type="button" class="kucuk-buton" data-obs="ayar">${ikon('plug', 14)}Ya da OBS'i bağla</button></div>`}
    <div class="kr-test"><div><b>Çalışıyor mu?</b><span>Overlay'de örnek bir bağış uyarısı çıkar. OBS'e baktığında görmelisin.</span></div><button type="button" class="kr-buton" data-kr="test">${ikon('zap', 15)}Test Bildirimi Gönder</button></div>`;
  el.innerHTML = `<div class="kr-ust"><span class="kr-etiket">${ikon('sparkles', 14)}Hızlı kurulum</span><div class="kr-adimlar">${adimlar.map((a, i) => `<span class="kr-adim${i === A ? ' simdi' : i < A ? ' bitti' : ''}"><i>${i < A ? ikon('check', 13) : i + 1}</i>${esc(a)}</span>${i < 2 ? '<span class="kr-cizgi"></span>' : ''}`).join('')}</div>
      <button type="button" class="kr-atla" data-kr="atla" title="Karma paket ve Dengeli moderasyonla başlar; her şeyi sonra ayarlardan değiştirebilirsin">Kurulumu geç</button></div>
    <div class="kr-govde">${govde}</div>
    <div class="kr-alt-cubuk">${A > 0 ? `<button type="button" class="kr-geri" data-kr="geri">${ikon('arrow-left', 15)}Geri</button>` : '<span></span>'}
      ${A < 2 ? `<button type="button" class="kr-buton kr-ileri" data-kr="ileri">İleri${ikon('arrow-right', 15)}</button>` : `<button type="button" class="kr-buton kr-ileri" data-kr="tamamla"${kr.bekliyor ? ' disabled' : ''}>${kr.bekliyor ? 'Kaydediliyor…' : 'Kurulumu Tamamla'}${ikon('check', 15)}</button>`}</div>`;
}
function kurulumBitti(r) {
  kr.bekliyor = false; kurulumKapat();
  if (!AYRI) sayfaAc('panel');
  kaydedildiGoster('Kurulum tamamlandı' + (r && r.eklenen && r.eklenen.length ? ': ' + r.eklenen.join(' ') + ' eklendi' : ''));
}
$('kurulumPerde').addEventListener('click', e => {
  const t = e.target.closest('[data-kr-tarz]'); if (t) { kr.tarz = t.dataset.krTarz; kurulumCiz(); return; }
  const m = e.target.closest('[data-kr-mod]'); if (m) { kr.moderasyon = m.dataset.krMod; kurulumCiz(); return; }
  const b = e.target.closest('[data-kr]'); if (!b) return;
  const n = b.dataset.kr;
  if (n === 'ileri') { kr.adim = Math.min(2, kr.adim + 1); kurulumCiz(); }
  else if (n === 'geri') { kr.adim = Math.max(0, kr.adim - 1); kurulumCiz(); }
  else if (n === 'atla') { if (durum.kurulum && durum.kurulum.tamam) { kurulumKapat(); return; } kr.bekliyor = true; gonder({ t: 'kurulum', islem: 'atla' }); }
  else if (n === 'tamamla') { kr.bekliyor = true; kurulumCiz(); const t2 = KR_TARZ.find(x => x.id === kr.tarz); const sosyal = Object.fromEntries((t2 ? t2.alanlar : []).map(a => [a, kr.sosyal[a] || ''])); gonder({ t: 'kurulum', islem: 'tamamla', tarz: kr.tarz, moderasyon: kr.moderasyon, sosyal }); }
  else if (n === 'kopyala') { const u = $('krUrl').textContent; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => kaydedildiGoster('Link kopyalandı')).catch(() => { const r = document.createRange(); r.selectNodeContents($('krUrl')); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand('copy'); kaydedildiGoster('Link kopyalandı'); }); }
  else if (n === 'obsEkle') { const ob = durum.obsCanli || {}; obsKomut('kaynakEkle', { istek: 'k' + Date.now(), sahne: ob.aktif, tur: 'chatpark', ad: 'Chatpark Overlay' }); b.disabled = true; b.innerHTML = `${ikon('check', 17)}OBS'e eklendi`; }
  else if (n === 'test') {
    const g = (durum.games || []).find(x => x.id === 'uyarilar');
    if (g && !g.enabled) gonder({ t: 'gameEnabled', id: 'uyarilar', enabled: true });
    setTimeout(() => gonder({ t: 'gameAction', id: 'uyarilar', action: 'test', data: 'bagis' }), g && !g.enabled ? 400 : 0);
    kaydedildiGoster('Test bildirimi gönderildi');
  }
});
$('kurulumPerde').addEventListener('input', e => { const a = e.target.dataset.krAlan; if (a) kr.sosyal[a] = e.target.value; });
$('kurulumPerde').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); } });
$('krTekrar').onclick = () => { if (!(durum.kickAuth || {}).loggedIn) { hataGoster('Önce Kick ile giriş yap.'); return; } kurulumAc(); };

// ---------- Yayın sonu özeti ----------
function ozetDugmeCiz() {
  const canli = !!(durum.kanal && durum.kanal.canli);
  const an = $('pnAn'); if (an) an.classList.toggle('gizli', !canli);
}
// sohbet yoğunluğu: dakika başına mesaj, en hareketli anlar işaretli
function yoGrafik(z) {
  const d = Array.isArray(z.dakika) ? z.dakika : [];
  if (d.length < 2 || !d.some(Boolean)) return '';
  const G = 560, Y = 90, en = Math.max(...d, 1), bw = G / d.length;
  const cubuk = d.map((n, i) => n ? `<rect x="${(i * bw).toFixed(2)}" y="${(Y - (n / en) * (Y - 6)).toFixed(1)}" width="${Math.max(1, bw - .6).toFixed(2)}" height="${((n / en) * (Y - 6)).toFixed(1)}" rx="1"><title>${Math.floor(i / 60)}:${String(i % 60).padStart(2, '0')} · ${n} mesaj</title></rect>` : '').join('');
  const isaret = (z.hareketli || []).map((h, k) => `<g class="yo-g-h"><line x1="${((h.dk + 1.5) * bw).toFixed(1)}" x2="${((h.dk + 1.5) * bw).toFixed(1)}" y1="0" y2="${Y}"/><text x="${((h.dk + 1.5) * bw).toFixed(1)}" y="11">${k + 1}</text></g>`).join('');
  const anlar = (z.anlar || []).map(a => `<circle cx="${((a.ms / 60000) * bw).toFixed(1)}" cy="${Y + 6}" r="3"><title>${esc(a.zaman)}${a.not ? ' · ' + esc(a.not) : ''}</title></circle>`).join('');
  const sonSa = Math.floor((d.length - 1) / 60), sonDk = (d.length - 1) % 60;
  return `<div class="yo-blok"><b>Sohbet hareketi</b><svg class="yo-grafik" viewBox="0 0 ${G} ${Y + 12}" preserveAspectRatio="none" role="img" aria-label="Dakika başına mesaj">${cubuk}${isaret}<g class="yo-g-an">${anlar}</g></svg>
    <div class="yo-g-alt"><span>0:00</span><span>${sonSa}:${String(sonDk).padStart(2, '0')}</span></div></div>`;
}
function yayinOzetAc(z) {
  const liste = durum.yayinOzetleri || [];
  z = z || liste[0];
  const ayar = durum.yayinOzetAyar || {}, A = ayar.an || { komut: '!an', rol: 'mod', cevap: true };
  const anAyar = `<details class="yo-an-ayar"><summary>${ikon('map-pin', 14)}An işaretleme ayarları</summary>
    <div class="bp-iki"><div class="bp-kutu"><label for="yoAnKomut">Chat komutu</label><input id="yoAnKomut" value="${esc(A.komut || '!an')}" maxlength="21"><small>"${esc(A.komut || '!an')} güzel kombo" gibi not da eklenebilir.</small></div>
    <div class="bp-kutu"><label for="yoAnRol">Kim kullanabilir</label><select id="yoAnRol">${[['yayinci', 'Sadece ben'], ['mod', 'Moderatörler'], ['vip', "VIP'ler ve moderatörler"], ['herkes', 'Herkes']].map(([v, a]) => `<option value="${v}" ${A.rol === v ? 'selected' : ''}>${a}</option>`).join('')}</select></div></div>
    <label class="bp-onay"><input type="checkbox" id="yoAnCevap" ${A.cevap !== false ? 'checked' : ''}> Bot chat'e "An işaretlendi" yazsın</label>
    <small class="aciklama">Kısayol ya da Stream Deck için: Ayarlar › Kısayollar › "Yayın" › "Anı işaretle".</small></details>`;
  if (!z) {
    pencere('Yayın özetleri', `<div class="yo"><div class="yo-bos">${ikon('chart-column', 26)}<b>Henüz yayın özeti yok</b><span>Bir yayın bitince burada kaç kişi geldiği, kimlerin abone olduğu, hangi oyunların oynandığı ve chat'in en hareketli anları görünür.</span></div>${anAyar}</div>`, null, false, { sinif: 'yo-pencere' });
    yoAnBagla(); return;
  }
  const kutu = (ik, deger, ad) => `<div class="yo-kutu"><span>${ikon(ik, 18)}</span><b>${esc(String(deger))}</b><small>${esc(ad)}</small></div>`;
  const takip = z.takipciFark != null && z.takipciFark > z.takip ? z.takipciFark : z.takip;
  const tarih = t => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const isimler = (baslik, ik, l) => l && l.length ? `<details class="yo-isim"><summary>${ikon(ik, 15)}${esc(baslik)} <em>${l.length}</em></summary><div>${l.map(x => `<span data-cevirme>${esc(typeof x === 'string' ? x : x.ad + (x.adet ? ` ×${x.adet}` : x.izleyici ? ` (${x.izleyici} kişi)` : ''))}</span>`).join('')}</div></details>` : '';
  const anMetni = (z.anlar || []).map(a => `${a.zaman}${a.not ? ' ' + a.not : ''}`).join('\n');
  pencere('Yayın özeti', `<div class="yo">
    ${liste.length > 1 ? `<select id="yoSec" class="yo-sec" aria-label="Yayın seç">${liste.map(x => `<option value="${esc(x.id)}" ${x.id === z.id ? 'selected' : ''}>${esc(tarih(x.basla))} · ${esc(x.sureYazi)}${x.kategori ? ' · ' + esc(x.kategori) : ''}</option>`).join('')}</select>` : ''}
    <div class="yo-bas"><div><b data-cevirme>${esc(z.baslik || 'Yayın')}</b><span>${esc(tarih(z.basla))}${z.kategori ? ' · ' + esc(z.kategori) : ''}</span></div><em>${esc(z.sureYazi)}</em></div>
    <div class="yo-izgara">${kutu('eye', z.tepe, 'en yüksek izleyici')}${z.ortalama != null ? kutu('users', z.ortalama, 'ortalama izleyici') : ''}${kutu('heart', takip, 'yeni takipçi')}${kutu('star', z.abone, 'abone')}${kutu('gift', z.hediye, 'hediye abonelik')}${kutu('message-square', z.mesaj, `mesaj · ${z.sohbetciSayi} kişi`)}${kutu('rocket', z.raid, 'raid')}${z.kicks ? kutu('gem', z.kicks, 'KICKs') : ''}${z.klip ? kutu('clapperboard', z.klip, 'klip') : ''}</div>
    ${yoGrafik(z)}
    <div class="yo-iki">
      ${z.hareketli && z.hareketli.length ? `<div class="yo-blok"><b>En hareketli anlar</b><ol class="yo-sira">${z.hareketli.map(h => `<li><span>${esc(h.zaman)}</span><em>${h.mesaj} mesaj / 3 dk</em></li>`).join('')}</ol></div>` : ''}
      ${z.oyunlar && z.oyunlar.length ? `<div class="yo-blok"><b>Oynanan oyunlar</b><ol class="yo-sira">${z.oyunlar.map(o => `<li><span>${esc(o.ad)}</span><em>${o.dk} dk</em></li>`).join('')}</ol></div>` : ''}
      ${z.enCok && z.enCok.length ? `<div class="yo-blok"><b>En çok yazanlar</b><ol class="yo-sira">${z.enCok.map(x => `<li><span data-cevirme>${esc(x.ad)}</span><em>${x.n}</em></li>`).join('')}</ol></div>` : ''}
    </div>
    ${z.anlar && z.anlar.length ? `<div class="yo-blok"><div class="yo-blok-bas"><b>İşaretlenen anlar</b><button type="button" class="kucuk-buton" id="yoAnKopya" title="YouTube bölümleri gibi zaman damgalı liste">${ikon('copy', 13)}Listeyi kopyala</button></div><ol class="yo-anlar">${z.anlar.map(a => `<li><code>${esc(a.zaman)}</code><span>${a.not ? esc(a.not) : '<i>not yok</i>'}</span><small data-cevirme>${esc(a.kim)}</small></li>`).join('')}</ol></div>` : ''}
    ${isimler('Yeni takipçiler', 'heart', z.takipciler)}${isimler('Abone olanlar', 'star', z.aboneler)}${isimler('Hediye edenler', 'gift', z.hediyeler)}${isimler('Baskın yapanlar', 'rocket', z.raidler)}
    ${anAyar}
    <div class="yo-alt"><label class="yo-otomatik"><span class="anahtar"><input type="checkbox" id="yoOto"${ayar.discord ? ' checked' : ''}><span></span></span>Her yayın sonunda Discord'a gönder</label><button type="button" class="kucuk-buton" id="yoDiscord">${ikon('send', 14)}Discord'a gönder</button></div>
  </div>`, null, false, { sinif: 'yo-pencere' });
  $('yoOto').onchange = e => gonder({ t: 'yayinOzeti', islem: 'ayar', discord: e.target.checked });
  $('yoDiscord').onclick = () => gonder({ t: 'yayinOzeti', islem: 'discord', id: z.id });
  if ($('yoSec')) $('yoSec').onchange = e => { const y = liste.find(x => x.id === e.target.value); if (y) yayinOzetAc(y); };
  if ($('yoAnKopya')) $('yoAnKopya').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(anMetni) : Promise.reject()).then(() => kaydedildiGoster('Liste kopyalandı')).catch(() => hataGoster('Kopyalanamadı')); };
  yoAnBagla();
}
function yoAnBagla() {
  const kaydet = () => { const an = { komut: $('yoAnKomut').value.trim() || '!an', rol: $('yoAnRol').value, cevap: $('yoAnCevap').checked }; durum.yayinOzetAyar = { ...(durum.yayinOzetAyar || {}), an }; gonder({ t: 'yayinOzeti', islem: 'ayar', an }); kaydedildiGoster(); };
  ['yoAnKomut', 'yoAnRol', 'yoAnCevap'].forEach(id => { if ($(id)) $(id).onchange = kaydet; });
}
$('pnOzet').onclick = () => yayinOzetAc();
$('pnAn').onclick = () => gonder({ t: 'anIsaretle' });


function rehberAc() { rehberAdim = 0; $('rehber').classList.remove('gizli'); rehberCiz(); }
function rehberKapat(tamam) {
  $('rehber').classList.add('gizli');
  setTimeout(kurulumKontrol, 300);
  if (tamam) { gonder({ t: 'rehberTamam' }); durum.rehberTamam = true; }
}
function rehberYenile() { if (!$('rehber').classList.contains('gizli') && (rehberAdim === 1 || rehberAdim === 2)) rehberCiz(); }
function rehberIcerik() {
  const k = durum.kickAuth || {};
  const ilk = durum.games[0];
  if (rehberAdim === 0) return `
    <div class="rehber-sahne"><img src="/demo/games/atla/assets/avatar-insan.png" alt=""></div>
    <h2 class="marka-baslik">Chatpark'a hoş geldin</h2>
    <p class="aciklama">Sohbet oyunları, widget'lar, uyarılar, sohbet botu ve moderasyon Kick yayının için tek yerde. Kurulum birkaç adım, iki dakikanı alır.</p>
    <div class="secim rehber-dil" data-cevirme><button data-dil="tr" class="${durum.dil !== 'en' ? 'secili' : ''}">Türkçe</button><button data-dil="en" class="${durum.dil === 'en' ? 'secili' : ''}">English</button></div>`;
  if (rehberAdim === 1) return k.loggedIn ? `
    <div class="basari-isaret">${ikon('check', 28)}</div>
    <h2>Giriş yapıldı</h2>
    <p class="aciklama"><b>${esc(k.user || '')}</b> olarak bağlısın. Kanalının chat'i otomatik dinleniyor; sonuçları Chatpark botu yazacak.</p>` : `
    <h2>Kick hesabınla giriş yap</h2>
    <p class="aciklama">Tarayıcıda Kick'in kendi giriş sayfası açılır. İzin verdiğinde kanalın otomatik bağlanır, başka bir şey ayarlaman gerekmez.</p>
    <button class="kick-buton" id="rehberGiris" ${k.configured ? '' : 'disabled'}>Kick ile giriş yap</button>
    <p class="aciklama kucuk">Giriş yaptıktan sonra bu pencereye geri dön, kendiliğinden güncellenir.</p>`;
  if (rehberAdim === 2) return `
    <h2>OBS'e ekle</h2>
    <div class="obs-adim"><span class="obs-no">1</span><div>OBS'te <b>Kaynak ekle → Tarayıcı</b> seç.</div></div>
    <div class="obs-adim"><span class="obs-no">2</span><div>Aşağıdaki adresi yapıştır. "Yerel dosya" kutusu boş kalsın.</div></div>
    <div class="obs-adim"><span class="obs-no">3</span><div>Genişlik <b>1920</b>, yükseklik <b>1080</b> yap.</div></div>
    <div class="satir" style="margin-top:14px"><input id="rehberUrl" readonly value="${esc(durum.overlayUrl || '')}"><button class="kopyala birincil" data-hedef="rehberUrl">${ikon('copy')}Kopyala</button></div>
    ${(durum.obsCanli || {}).kod === 'bagli' ? `<div class="ent-sonuc tamam rehber-obs">${ikon('plug', 16)}<span>OBS'e bağlısın: önizleme, sahneler ve yayın sağlığı panelde görünecek.</span></div>` : `<div class="rehber-obs-bagla"><div><b>OBS'i Chatpark'a bağla</b><small>Panelde önizleme, sahne geçişi ve yayın sağlığı için. İstersen sonra da yapabilirsin.</small></div><button class="kucuk-buton" data-obs="ayar" type="button">${ikon('plug', 14)}Bağlan</button></div>`}
    <div class="ent-sonuc ${durum.overlaySayi ? 'tamam' : 'bilgi'} rehber-obs">${ikon(durum.overlaySayi ? 'circle-check' : 'loader-circle', 16)}<span>${durum.overlaySayi ? "OBS bağlandı! Chatpark'ın ekranı yayınında." : "OBS'e eklemeni bekliyorum… Eklediğin an burada göreceksin."}</span></div>`;
  if (rehberAdim === 3) {
    const g = id => durum.games.find(x => x.id === id);
    const sec = [['uyarilar', 'bell', 'Uyarılar', 'Takip, abonelik, hediye ve raid gelince ekranda kutlama'], ['chat-kutusu', 'message-square', 'Sohbet kutusu', 'Sohbet mesajları yayın ekranında görünsün'], ['takipci-hedefi', 'users', 'Takipçi hedefi', 'Takipçi sayın hedefe doğru dolan bir çubukla görünsün']].filter(([id]) => g(id));
    return `<h2>Neler açılsın?</h2>
    <p class="aciklama">Yayıncıların en çok kullandıkları. İstediğini şimdi aç; hepsini sonra Widget'lar ve Uyarılar sayfalarından ayarlayabilirsin.</p>
    <div class="rehber-sec">${sec.map(([id, ik, ad, ac]) => `<label class="rehber-sec-k${g(id).enabled ? ' acik' : ''}"><span class="ent-ik" style="--ent:#53fc18;width:40px;height:40px;border-radius:10px">${ikon(ik, 18)}</span><span><b>${esc(ad)}</b><small>${esc(ac)}</small></span><span class="anahtar"><input type="checkbox" data-rehber-ac="${id}" ${g(id).enabled ? 'checked' : ''}><span></span></span></label>`).join('')}</div>`;
  }
  return `
    <h2>Hazırsın</h2>
    <p class="aciklama">Yayın sırasında her şey Yayıncı panelinde: sohbet, önizleme, olaylar ve yayın sağlığı.</p>
    <p class="aciklama">Bir oyun açmak için Oyunlar sayfasından birini seç ve Başlat'a bas.</p>
    <p class="aciklama">Yayındayken panele dönmen gerekmez: moderatörler chat'ten <code>${esc((ilk && ilk.settings.acKomutu) || '!atlaac')}</code> ile açıp <code>${esc((ilk && ilk.settings.kapatKomutu) || '!atlakapat')}</code> ile kapatabilir.</p>
    <div class="rehber-ipucu">${ikon('smartphone', 16)}<span>Yayındayken telefonunu kumanda yapabilirsin: <b>Ayarlar › Telefonla kontrol</b>.</span></div>`;
}
function rehberCiz() {
  const son = rehberAdim === REHBER_ADIM - 1;
  $('rehber').innerHTML = `<div class="rehber" role="dialog" aria-modal="true">
    <div class="rehber-ust">
      <div class="rehber-adimlar">${Array.from({ length: REHBER_ADIM }, (_, i) => `<span class="${i <= rehberAdim ? 'tamam' : ''}"></span>`).join('')}</div>
      <button class="sade kucuk-buton" id="rehberGec">Atla</button>
    </div>
    <div class="rehber-govde"><div class="rehber-adim">${rehberIcerik()}</div></div>
    <div class="rehber-alt">
      <button class="sade" id="rehberGeri" ${rehberAdim ? '' : 'style="visibility:hidden"'}>${ikon('arrow-left', 16)}Geri</button>
      <button class="birincil" id="rehberIleri">${son ? 'Panele git' : rehberAdim === 0 ? 'Başlayalım' : 'Devam'}${son ? '' : ikon('chevron-right', 16)}</button>
    </div></div>`;
}
$('rehber').addEventListener('click', e => {
  const id = e.target.closest('button') && e.target.closest('button').id;
  if (id === 'rehberGec') rehberKapat(true);
  else if (id === 'rehberGeri') { rehberAdim--; rehberCiz(); }
  else if (id === 'rehberGiris') kickGiris();
  else if (id === 'rehberIleri') {
    if (rehberAdim === REHBER_ADIM - 1) { rehberKapat(true); sayfaAc('panel'); }
    else { rehberAdim++; rehberCiz(); }
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('rehber').classList.contains('gizli')) rehberKapat(true); });
$('rehberAc').onclick = rehberAc;

baglan();


// ---------- Kanal puanları ve ses panosu ----------
function puanCiz() {
  const O = durum.oduller; if (!O) return;
  const k = durum.kickAuth || {}, d = O.durum || {};
  $('puanAktif').checked = O.aktif;
  let metin;
  if (!k.loggedIn) metin = 'Kick hesabıyla giriş yapılmamış. Ayarlar sayfasından giriş yap.';
  else if (d.izinYok) metin = 'Kanal puanı izni yok.';
  else if (d.hata) metin = 'Eşitlenemedi: ' + d.hata;
  else if (d.eslendi) metin = d.calisiyor ? 'Ödüller Kick\'te yayında. Yeni kullanımlar birkaç saniyede bir alınır.' : 'Kick\'e eşitlendi. Henüz açık bir ödül yok.';
  else metin = 'Henüz eşitlenmedi.';
  $('puanDurum').textContent = metin;
  $('puanIzin').classList.toggle('gizli', !(k.loggedIn && d.izinYok));
  sesPanosuCiz();
  const ol = $('oyunOdulListe');
  if (!ol.contains(document.activeElement)) {
    ol.innerHTML = O.oyun.length ? O.oyun.map(o => `<div class="odul-satir" data-anahtar="${esc(o.anahtar)}">
      <label class="anahtar"><input type="checkbox" data-alan="acik" ${o.acik ? 'checked' : ''}><span></span></label>
      <div><b>${esc(o.ad)}</b><span class="oyun-ad">${esc(o.oyunAd)}</span>${o.aciklama ? `<span class="oyun-ad odul-aciklama">${esc(o.aciklama)}</span>` : ''}</div>
      <label class="mini-alan">Puan<input type="number" min="1" step="50" data-alan="fiyat" value="${o.fiyat}"></label>
      <button class="kucuk-buton odul-dene" title="Dene">${ikon('play', 13)}</button></div>`).join('')
      : '<p class="bos-not">Oyun ödülü yok.</p>';
  }
}
$('puanAktif').onchange = e => gonder({ t: 'odulAyar', aktif: e.target.checked });
$('puanEsle').onclick = () => gonder({ t: 'odulEsle' });
$('oyunOdulListe').addEventListener('change', e => {
  const s = e.target.closest('.odul-satir'), alan = e.target.dataset.alan; if (!s || !alan) return;
  gonder({ t: 'odulOyun', anahtar: s.dataset.anahtar, [alan]: e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value) });
});
$('oyunOdulListe').addEventListener('click', e => { const s = e.target.closest('.odul-satir'); if (s && e.target.closest('.odul-dene')) gonder({ t: 'odulTest', anahtar: s.dataset.anahtar }); });


// ---------- Ses panosu (Blerp gibi: sesler izleyicinin ses sayfasında, Ses puanıyla çalar) ----------
let onizlemeSes = null, gorselHedef = null, acikSes = null;
const sayfaModu = () => true;   // Ses panosu hep ses sayfası olarak çalışır (aç/kapa yok)
function sesDurumu(x) {
  const O = durum.oduller, k = durum.kickAuth || {}, d = O.durum || {};
  if (sayfaModu()) { const sd = O.sayfa.durum || {}; return x.acik === false ? ['kapali', 'Gizli'] : sd.hata ? ['hata', 'Yayımlanamadı'] : sd.hazir ? ['bagli', 'Sayfada'] : ['baglaniyor', 'Yayımlanıyor…']; }
  return x.acik === false ? ['kapali', 'Kapalı'] : x.kickte ? ['bagli', "Kick'te yayında"] : !k.loggedIn || d.izinYok || d.hata ? ['hata', "Kick'te değil"] : ['baglaniyor', 'Eşitleniyor…'];
}
const sesKapak = x => x.gorselUrl ? `style="background-image:url('${esc(x.gorselUrl)}')"` : `style="background:linear-gradient(135deg, color-mix(in srgb, ${esc(x.renk || '#53fc18')} 45%, #10131c), color-mix(in srgb, ${esc(x.renk || '#53fc18')} 12%, #10131c))"`;
function sesPanosuCiz() {
  const O = durum.oduller; if (!O) return;
  const k = durum.kickAuth || {}, d = O.durum || {};
  const yayinda = O.sesler.filter(x => x.kickte).length;
  const hap = $('sesKickDurum');
  if (!k.loggedIn) { hap.className = 'durum-hap kapali'; hap.textContent = 'Kick hesabı bağlı değil'; }
  else if (d.izinYok) { hap.className = 'durum-hap hata'; hap.textContent = 'Kanal puanı izni yok'; }
  else if (d.hata) { hap.className = 'durum-hap hata'; hap.textContent = 'Eşitlenemedi'; hap.title = d.hata; }
  else if (O.aktif === false) { hap.className = 'durum-hap kapali'; hap.textContent = 'Ödüller kapalı'; }
  else if (d.sigmayan) { hap.className = 'durum-hap hata'; hap.textContent = `Kick marketinde ${yayinda} ses · ${d.sigmayan} sığmadı`; hap.title = `Kick bir kanalda en fazla ${d.sinir || 15} kanal puanı ödülüne izin veriyor. Kullanmadığın sesleri ya da oyun ödüllerini marketten kaldırırsan yer açılır.`; }
  else if (sayfaModu()) { hap.className = 'durum-hap bagli'; hap.textContent = `Kick marketinde ${O.sayfa.miktarlar.length} Ses puanı ödülü`; hap.title = ''; }
  else { hap.className = 'durum-hap ' + (yayinda ? 'bagli' : 'kapali'); hap.textContent = `Kick marketinde ${yayinda} ses`; hap.title = ''; }
  sesSayfaCiz();
  $('sesAciklama').textContent = sayfaModu() ? 'Sesler ses sayfanda listelenir. İzleyici dinler, beğendiğini Ses puanıyla yayında çalar; ekranda simgesi ya da görseli, adı ve kimin çaldığı görünür.' : "Eklediğin her ses Kick'teki kanal puanı marketine kendiliğinden düşer. İzleyici aldığında ses yayında çalar, ekranda simgesi ya da görseli, adı ve kimin aldığı görünür.";
  $('hazirListe').innerHTML = (O.paket || []).map(p => `<div class="hazir-ses${p.ekli ? ' ekli' : ''}" data-paket="${esc(p.id)}">
    <button class="hazir-dinle" title="Dinle"><span class="emoji">${esc(p.ikon)}</span>${ikon('play', 11)}</button><span class="hazir-ad">${esc(p.ad)}</span>
    ${p.ekli ? `<span class="hazir-ekli">${ikon('check', 13)}</span>` : `<button class="hazir-ekle" title="Ekle">${ikon('plus', 14)}</button>`}</div>`).join('');
  $('sesSayi').textContent = `${O.sesler.length} ses`;
  const ara = ($('sesAra').value || '').toLocaleLowerCase('tr').trim();
  const l = O.sesler.filter(x => !ara || x.ad.toLocaleLowerCase('tr').includes(ara) || String(x.kategori || '').toLocaleLowerCase('tr').includes(ara));
  const birim = sayfaModu() ? 'Ses puanı' : 'kanal puanı';
  $('sesIzgara').innerHTML = l.length ? l.map(x => {
    const dd = sesDurumu(x);
    const sec = sesSecim && sesSecim.has(x.id);
    return `<div class="oyun-kart ses-kart${x.acik === false ? ' kapali' : ''}${sesSecim ? ' secim-modu' : ''}${sec ? ' secili' : ''}" data-ses="${esc(x.id)}"${sesSecim ? ` role="checkbox" aria-checked="${sec}" tabindex="0"` : ''}>
      ${sesSecim ? `<span class="ses-isaret">${sec ? ikon('check', 15) : ''}</span>` : ''}
      <div class="rozet ses-rozet ${dd[0]}">${dd[1]}</div>
      <div class="resim" ${sesKapak(x)}>${x.gorselUrl ? '' : `<span class="ses-emoji">${esc(x.ikon)}</span>`}</div>
      <button class="ses-kart-cal" title="Bilgisayarda dinle">${ikon('play', 18)}</button>
      <div class="govde"><div class="ad"${x.paketId ? '' : ' data-cevirme'}>${esc(x.ad)}</div><div class="alt">${x.fiyat} ${birim}${x.bekleme ? ` · ${x.bekleme} sn bekleme` : ''}${sayfaModu() && x.abone ? ' · ⭐ abone' : ''}${sayfaModu() && x.kategori ? ` · ${esc(x.kategori)}` : ''}</div></div>
    </div>`;
  }).join('') : `<p class="bos-not">${ara ? 'Aramaya uyan ses yok.' : 'Henüz ses yok. Yukarıya ses dosyası sürükle ya da hazır seslerden ekle.'}</p>`;
  if (acikSes) sesDetayCiz();
  sesBildirimCiz();
  sesTopluCiz();
}
// ---------- Ses panosu › toplu seçim (sil, fiyat, bekleme, markete ekle/kaldır) ----------
let sesSecim = null;   // null: seçim kapalı · Set: seçili ses kimlikleri
function sesTopluCiz() {
  const O = durum.oduller, bar = $('sesToplu'); if (!O || !bar) return;
  if (sesSecim) for (const id of [...sesSecim]) if (!O.sesler.some(x => x.id === id)) sesSecim.delete(id);   // silinenler seçimden düşer
  bar.classList.toggle('gizli', !sesSecim);
  $('sesSecDugme').classList.toggle('gizli', !!sesSecim || !O.sesler.length);
  if (!sesSecim) return;
  const n = sesSecim.size, hepsi = n && n === O.sesler.length;
  $('sesTopluSayi').textContent = `${n} seçili`;
  bar.querySelector('[data-st="hepsi"]').textContent = hepsi ? 'Seçimi kaldır' : 'Tümünü seç';
  bar.querySelectorAll('[data-st]:not([data-st="hepsi"]):not([data-st="bitti"])').forEach(b => { b.disabled = !n; });
  bar.querySelectorAll('.ss-yalniz').forEach(b => b.classList.toggle('gizli', !sayfaModu()));
  bar.querySelector('.st-ac-ad').textContent = sayfaModu() ? 'Sayfada göster' : 'Markete ekle';
  bar.querySelector('.st-kapat-ad').textContent = sayfaModu() ? 'Sayfada gizle' : 'Marketten kaldır';
  const ab = bar.querySelector('[data-st="abone"]'); if (ab) ab.lastChild.textContent = n && O.sesler.filter(x => sesSecim.has(x.id)).every(x => x.abone) ? 'Herkese aç' : 'Abonelere özel';
}
function sesSecimAc(ilk) { sesSecim = new Set(ilk ? [ilk] : []); sesPanosuCiz(); }
function sesSecimKapat() { sesSecim = null; sesPanosuCiz(); }
function sesTopluGonder(islem, deger) { gonder({ t: 'odulSesToplu', ids: [...sesSecim], islem, deger }); }
$('sesSecDugme').onclick = () => sesSecimAc();
$('sesToplu').addEventListener('click', async e => {
  const b = e.target.closest('[data-st]'); if (!b || b.disabled || !sesSecim) return;
  const O = durum.oduller, n = sesSecim.size, sec = O.sesler.filter(x => sesSecim.has(x.id));
  const st = b.dataset.st;
  if (st === 'bitti') return sesSecimKapat();
  if (st === 'indir') return sesleriIndir(sec);
  if (st === 'hepsi') { sesSecim = n === O.sesler.length ? new Set() : new Set(O.sesler.map(x => x.id)); return sesPanosuCiz(); }
  if (st === 'fiyat' || st === 'bekleme') {
    const fiyat = st === 'fiyat', ilk = sec[0] ? (fiyat ? sec[0].fiyat : sec[0].bekleme || 0) : 0;
    return pencere(fiyat ? `${n} sesin fiyatı` : `${n} sesin bekleme süresi`, `<div class="bp-kutu"><label for="stDeger">${fiyat ? 'Kanal puanı' : 'Bekleme (saniye, 0 = yok)'}</label><input type="number" id="stDeger" min="${fiyat ? 1 : 0}" step="${fiyat ? 50 : 5}" value="${esc(ilk)}"></div>
      <p class="aciklama">${fiyat ? 'Seçili seslerin hepsi bu fiyattan satılır; Kick marketi de güncellenir.' : 'Aynı ses bu süre dolmadan tekrar alınamaz.'}</p>`, () => {
      const v = Number($('stDeger').value);
      if (!Number.isFinite(v) || v < (fiyat ? 1 : 0)) { hataGoster(fiyat ? 'Fiyat en az 1 olmalı.' : 'Bekleme 0 ya da daha büyük olmalı.'); return false; }
      sesTopluGonder(st, Math.round(v));
    });
  }
  if (st === 'kategori') return pencere(`${n} sesin kategorisi`, `<div class="bp-kutu"><label for="stDeger">Kategori</label><input id="stDeger" maxlength="24" list="ssKategoriler" value="${esc(sec[0] && sec[0].kategori || '')}" placeholder="ör. Komik, Müzik, Tepki"><datalist id="ssKategoriler">${sesKategorileri().map(k => `<option value="${esc(k)}">`).join('')}</datalist></div><p class="aciklama">İzleyici ses sayfasında sesleri kategoriye göre süzebilir. Boş bırakırsan kategori kaldırılır.</p>`, () => { sesTopluGonder('kategori', $('stDeger').value.trim()); });
  if (st === 'abone') { const hepsi = sec.every(x => x.abone); sesTopluGonder(hepsi ? 'herkes' : 'abone'); kaydedildiGoster(hepsi ? `${n} ses herkese açıldı` : `${n} ses yalnızca abonelere açık`); return; }
  if (st === 'ac' || st === 'kapat') { sesTopluGonder(st); kaydedildiGoster(sayfaModu() ? (st === 'ac' ? `${n} ses sayfada gösteriliyor` : `${n} ses sayfada gizlendi`) : st === 'ac' ? `${n} ses Kick marketine ekleniyor` : `${n} ses Kick marketinden kaldırılıyor`); return; }
  if (st === 'sil') {
    if (!await onay(sayfaModu() ? `${n} ses silinsin mi? Ses sayfasından da kalkarlar. Bu geri alınamaz.` : `${n} ses silinsin mi? Kick marketinden de kaldırılırlar. Bu geri alınamaz.`)) return;
    sesTopluGonder('sil'); sesSecimKapat(); kaydedildiGoster(`${n} ses silindi`);
  }
});
document.addEventListener('keydown', e => {
  if (!sesSecim || sayfa !== 'sesler' || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || !$('botPerde').classList.contains('gizli')) return;
  if (e.key === 'Escape') { e.preventDefault(); sesSecimKapat(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); sesSecim = new Set(durum.oduller.sesler.map(x => x.id)); sesPanosuCiz(); }
  else if (e.key === 'Delete' && sesSecim.size) { e.preventDefault(); $('sesToplu').querySelector('[data-st="sil"]').click(); }
  else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement && document.activeElement.closest('.ses-kart')) { e.preventDefault(); document.activeElement.click(); }
});
// ---------- Ses panosu › ekranda görünüm: Uyarılar › Ses alımı'ndan ayarlanır ----------
function sesBildirimCiz() {
  const el = $('sesBildirim'); if (!el || !durum.oduller) return;
  const g = (durum.games || []).find(x => x.id === 'uyarilar'), T = (((g || {}).settings || {}).tipler || {}).ses || {};
  const acik = g && g.enabled && T.acik !== false;
  const metin = !g || !g.enabled ? 'Uyarılar kapalı: ses alınınca sadece ses çalar, ekranda bir şey çıkmaz.' : T.acik === false ? 'Ekranda gösterme kapalı: ses alınınca sadece ses çalar.' : 'İzleyici ses alınca ekranda bir uyarı çıkar; diğer uyarıları beklemez.';
  const iz = metin; if (el.dataset.iz === iz) return; el.dataset.iz = iz;
  el.innerHTML = `<span class="sb-ik ${acik ? 'acik' : ''}">${ikon('bell', 16)}</span><div class="sb-metin"><b>Ekranda nasıl görünür?</b><span>${esc(metin)}</span></div><button type="button" class="kucuk-buton" data-sb-git>${ikon('sliders-horizontal', 14)}Uyarılar'da ayarla</button>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-sb-git]')) { uySekme = 'ses'; sayfaAc('uyarilar'); uyarilarCiz(); } });

function sesDetayAc(id) { acikSes = id; $('sesListeGorunum').classList.add('gizli'); $('sesDetay').classList.remove('gizli'); $('sesDetay').innerHTML = ''; sesDetayCiz(); document.querySelector('main').scrollTop = 0; }
function sesDetayKapat() { acikSes = null; $('sesDetay').classList.add('gizli'); $('sesListeGorunum').classList.remove('gizli'); }
function sesDetayCiz() {
  const x = (durum.oduller.sesler || []).find(y => y.id === acikSes);
  if (!x) { sesDetayKapat(); return; }
  const kutu = $('sesDetay');
  if (kutu.contains(document.activeElement) && kutu.innerHTML) return;   // yazarken bozma
  const dd = sesDurumu(x);
  kutu.innerHTML = `<div class="oyun-ust">
      <button class="sade" id="sesGeri">${ikon('arrow-left')}Ses panosu</button>
    </div>
    <div class="ses-detay" data-ses="${esc(x.id)}">
      <div class="sd-sol">
        <div class="sd-kapak" ${sesKapak(x)}>${x.gorselUrl ? '' : `<span class="ses-emoji buyuk">${esc(x.ikon)}</span>`}<span class="rozet ses-rozet ${dd[0]}">${dd[1]}</span></div>
        <h1 class="sd-baslik">${esc(x.ad)}</h1>
        <p class="aciklama">${x.sure ? `${x.sure} sn · ` : ''}${sayfaModu() ? `${x.fiyat} Ses puanı. Ses sayfanda görünür.` : `${x.fiyat} kanal puanı. Kick'teki ödülün adı: <b>${esc((x.ikon || '🔊') + ' ' + x.ad)}</b>`}</p>
        <div class="satir">
          <button class="birincil" data-eylem="dinle">${ikon('play')}Bilgisayarda dinle</button>
          <button data-eylem="dene">${ikon('monitor')}Yayında dene</button>
          <button data-eylem="indir" title="Sesi MP3 olarak bilgisayarına indirir">${ikon('download')}MP3 indir</button>
        </div>
      </div>
      <div class="kart sd-ayarlar">
        <div class="ayar ayar-anahtar"><span class="ad">Ses açık</span><label class="anahtar"><input type="checkbox" data-alan="acik" ${x.acik !== false ? 'checked' : ''}><span></span></label><span class="yardim">${sayfaModu() ? 'Kapalıyken ses sayfasında görünmez.' : 'Kapalıyken Kick marketinde görünmez.'}</span></div>
        <div class="ayar"><span class="ad">Adı</span><input data-alan="ad" value="${esc(x.ad)}" maxlength="40"></div>
        <div class="ayar"><span class="ad">Simge</span><input data-alan="ikon" value="${esc(x.ikon)}" maxlength="4" class="ikon-kutu"><span class="yardim">${sayfaModu() ? 'Ses sayfasında ve ekranda görünen emoji.' : 'Kick marketinde adın başında görünen emoji.'}</span></div>
        <div class="ayar"><span class="ad">${sayfaModu() ? 'Ses puanı fiyatı' : 'Kanal puanı fiyatı'}</span><div class="satir"><input type="number" min="1" step="50" data-alan="fiyat" value="${x.fiyat}" style="max-width:140px"><span class="aciklama" style="margin:0">puan</span></div></div>
        ${sayfaModu() ? `<div class="ayar"><span class="ad">Kategori</span><input data-alan="kategori" value="${esc(x.kategori || '')}" maxlength="24" list="ssKategoriDetay" placeholder="ör. Komik, Müzik, Tepki"><datalist id="ssKategoriDetay">${sesKategorileri().map(k => `<option value="${esc(k)}">`).join('')}</datalist><span class="yardim">İzleyici ses sayfasında kategoriye göre süzebilir.</span></div>
        <div class="ayar ayar-anahtar"><span class="ad">Yalnızca aboneler</span><label class="anahtar"><input type="checkbox" data-alan="abone" ${x.abone ? 'checked' : ''}><span></span></label><span class="yardim">Abone olmayan biri çalarsa Ses puanı iade edilir. Chatpark aboneliği sohbetteki rozetten anlar.</span></div>` : ''}
        <div class="ayar"><span class="ad">Bekleme süresi</span><div class="satir"><input type="number" min="0" step="5" data-alan="bekleme" value="${x.bekleme || 0}" style="max-width:140px"><span class="aciklama" style="margin:0">sn</span></div><span class="yardim">Bu süre dolmadan tekrar alınırsa izleyicinin puanı iade edilir. 0 = bekleme yok.</span></div>
        <div class="ayar"><span class="ad">Ses seviyesi</span><div class="satir"><input type="range" min="0.1" max="1.5" step="0.05" data-alan="ses" value="${x.ses ?? 1}" style="flex:1"><b class="sd-deger">%${Math.round((x.ses ?? 1) * 100)}</b></div></div>
        <div class="ayar"><span class="ad">En uzun çalma süresi</span><div class="satir"><input type="number" min="1" max="30" data-alan="enUzun" value="${x.enUzun ?? 10}" style="max-width:140px"><span class="aciklama" style="margin:0">sn</span></div><span class="yardim">Ses daha uzunsa bu sürede kesilir.</span></div>
        <div class="ayar"><span class="ad">Sırada en fazla</span><div class="satir"><input type="number" min="1" max="20" data-alan="sira" value="${x.sira ?? 3}" style="max-width:140px"><span class="aciklama" style="margin:0">ses</span></div><span class="yardim">Bu ses alındığında sırada bu kadar ses varsa çalınmaz, puan iade edilir.</span></div>
        <div class="ayar"><span class="ad">Görsel / GIF</span><div class="satir">
          <button data-eylem="gorsel">${ikon('image')}${x.gorselUrl ? 'Görseli değiştir' : 'Görsel ya da GIF yükle'}</button>
          ${x.gorselUrl ? `<button class="sade" data-eylem="gorselSil">${ikon('x')}Kaldır</button>` : ''}</div>
          <span class="yardim">Ses çalarken ekranda gösterilir. PNG, JPG, GIF, WEBP · en fazla 8 MB.</span></div>
        <div class="ayar ayar-anahtar"><span class="ad">Görseli ekranda göster</span><label class="anahtar"><input type="checkbox" data-alan="gorselGoster" ${x.gorselGoster !== false ? 'checked' : ''}><span></span></label></div>
        <div class="satir" style="margin-top:14px"><button class="tehlike" data-eylem="sil">${ikon('trash-2')}Sesi sil</button></div>
      </div>
    </div>`;
}
$('sesDetay').addEventListener('change', e => {
  const alan = e.target.dataset.alan; if (!alan || !acikSes) return;
  gonder({ t: 'odulSesGuncelle', id: acikSes, [alan]: e.target.type === 'checkbox' ? e.target.checked : (e.target.type === 'number' || e.target.type === 'range') ? Number(e.target.value) : e.target.value });
});
$('sesDetay').addEventListener('input', e => { if (e.target.dataset.alan === 'ses') { const b = $('sesDetay').querySelector('.sd-deger'); if (b) b.textContent = '%' + Math.round(e.target.value * 100); } });
$('sesDetay').addEventListener('click', async e => {
  if (e.target.closest('#sesGeri')) { sesDetayKapat(); return; }
  const b = e.target.closest('[data-eylem]'); if (!b || !acikSes) return;
  const x = (durum.oduller.sesler || []).find(y => y.id === acikSes); if (!x) return;
  const ey = b.dataset.eylem;
  if (ey === 'dinle') dinle(x.url);
  if (ey === 'dene') gonder({ t: 'odulSesDene', id: x.id });
  if (ey === 'indir') sesleriIndir([x]);
  if (ey === 'gorsel') { gorselHedef = x.id; $('gorselDosya').click(); }
  if (ey === 'gorselSil') gonder({ t: 'odulSesGorselSil', id: x.id });
  if (ey === 'sil' && await onay(sayfaModu() ? `"${x.ad}" silinsin mi? Ses sayfasından da kalkar.` : `"${x.ad}" silinsin mi? Kick'teki ödülü de kaldırılır.`)) { gonder({ t: 'odulSesSil', id: x.id }); sesDetayKapat(); }
});
const sesKategorileri = () => [...new Set(((durum.oduller || {}).sesler || []).map(x => x.kategori).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));

// ---------- Ses panosu › MP3 olarak indir (yedek): MP3 olan aynen, diğerleri (WAV, OGG, M4A, WEBM) MP3'e çevrilip iner ----------
let lameSoz = null;
const lameYukle = () => lameSoz || (lameSoz = new Promise((r, h) => { const sc = document.createElement('script'); sc.src = 'vendor/lame.min.js'; sc.onload = () => r(window.lamejs); sc.onerror = () => { lameSoz = null; h(new Error('MP3 kodlayıcı yüklenemedi')); }; document.head.appendChild(sc); }));
const sesDosyaAdi = x => ((x.ad || 'ses').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ses') + '.mp3';
async function sesMp3(x) {
  const r = await fetch(x.url); if (!r.ok) throw new Error(`"${x.ad}" bu bilgisayarda bulunamadı`);
  const veri = await r.arrayBuffer();
  if (/\.mp3$/i.test(x.dosya || '') || (r.headers.get('content-type') || '').includes('mpeg')) return new Uint8Array(veri);
  const lame = await lameYukle();
  const actx = new OfflineAudioContext(2, 44100, 44100);
  const b = await actx.decodeAudioData(veri.slice(0));
  const kanal = Math.min(2, b.numberOfChannels), hz = b.sampleRate;
  const enk = new lame.Mp3Encoder(kanal, hz, 192), parca = [];
  const pcm = c => { const f = b.getChannelData(c), o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const v = Math.max(-1, Math.min(1, f[i])); o[i] = v < 0 ? v * 0x8000 : v * 0x7fff; } return o; };
  const sol = pcm(0), sag = kanal > 1 ? pcm(1) : null;
  for (let i = 0; i < sol.length; i += 1152) { const p = kanal > 1 ? enk.encodeBuffer(sol.subarray(i, i + 1152), sag.subarray(i, i + 1152)) : enk.encodeBuffer(sol.subarray(i, i + 1152)); if (p.length) parca.push(new Uint8Array(p)); }
  const son = enk.flush(); if (son.length) parca.push(new Uint8Array(son));
  const toplam = parca.reduce((t, p) => t + p.length, 0), cikti = new Uint8Array(toplam); let o = 0; for (const p of parca) { cikti.set(p, o); o += p.length; }
  return cikti;
}
function dosyaIndir(blob, ad) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
async function sesleriIndir(liste) {
  liste = (liste || []).filter(Boolean); if (!liste.length) { hataGoster('İndirilecek ses yok.'); return; }
  const hatalar = [], dosyalar = [], adlar = new Set();
  if (liste.length > 1) kaydedildiGoster(`${liste.length} ses hazırlanıyor…`);
  for (const x of liste) {
    try {
      let ad = sesDosyaAdi(x); for (let i = 2; adlar.has(ad); i++) ad = sesDosyaAdi(x).replace(/\.mp3$/, `-${i}.mp3`); adlar.add(ad);
      dosyalar.push({ ad, veri: await sesMp3(x) });
    } catch (e) { hatalar.push(x.ad); }
  }
  if (dosyalar.length === 1 && liste.length === 1) dosyaIndir(new Blob([dosyalar[0].veri], { type: 'audio/mpeg' }), dosyalar[0].ad);
  else if (dosyalar.length) dosyaIndir(pnlZip(dosyalar), 'chatpark-sesler.zip');
  if (hatalar.length) uyariGoster({ baslik: 'Bazı sesler indirilemedi', metin: `${hatalar.join(', ')}: dosyası bu bilgisayarda yok. Sesleri yüklediğin bilgisayarda Chatpark açılınca buluttan buraya gelir.` });
  else kaydedildiGoster(dosyalar.length > 1 ? `${dosyalar.length} ses indirildi` : 'Ses indirildi');
}
$('sesHepsiniIndir').onclick = () => sesleriIndir((durum.oduller || {}).sesler || []);

// ---------- Ses panosu › yayın sesi: sesler tek yoldan gitsin (OBS ya da hoparlör), iki yol birden yankı yapar ----------
function sesYonlendirPenceresi() {
  const mod = ((durum.oduller || {}).sesAyar || {}).dinleme === 'hoparlor' ? 'hoparlor' : 'obs';
  const obsBagli = (durum.obsCanli || {}).kod === 'bagli';
  pencere('Sesler nasıl duyulsun?', `<div class="sy-secenekler">
      <button type="button" class="sy-secenek${mod === 'obs' ? ' secili' : ''}" data-sy="obs"><span class="sy-ik">${ikon('tv', 20)}</span><span class="sy-metin"><b>OBS üzerinden <small>önerilen</small></b><span>Ses OBS'teki Chatpark kaynağından yayına gider, sen de OBS üzerinden duyarsın. Chatpark bunu OBS'te kendisi ayarlar.</span></span>${mod === 'obs' ? ikon('circle-check', 18) : ''}</button>
      <button type="button" class="sy-secenek${mod === 'hoparlor' ? ' secili' : ''}" data-sy="hoparlor"><span class="sy-ik">${ikon('volume-2', 20)}</span><span class="sy-metin"><b>Bilgisayarın hoparlöründen</b><span>Ses hoparlöründen ya da kulaklığından çalar, OBS'teki Masaüstü sesi yayına verir. Masaüstü sesi kapalıysa yayına gitmez.</span></span>${mod === 'hoparlor' ? ikon('circle-check', 18) : ''}</button>
    </div>
    <p class="sy-not">${ikon('info', 14)}<span><span>${obsBagli ? 'Seçtiğin yol OBS\'teki bütün Chatpark kaynaklarına hemen uygulanır.' : 'OBS bağlanınca seçtiğin yol Chatpark kaynaklarına kendiliğinden uygulanır.'}</span> <span>Sesi hâlâ iki kez duyuyorsan OBS › Ayarlar › Ses › Gelişmiş › İzleme cihazı olarak kulaklığını seç.</span></span></p>`, null, false, { tamam: 'Kapat' });
  $('botPerde').querySelectorAll('[data-sy]').forEach(b => b.onclick = () => { gonder({ t: 'sesDinleme', mod: b.dataset.sy }); durum.oduller.sesAyar.dinleme = b.dataset.sy; kaydedildiGoster('Yayın sesi ayarlandı'); sesYonlendirPenceresi(); });
}
$('sesYonlendir').onclick = sesYonlendirPenceresi;

// ---------- Ses panosu › ses sayfası (Blerp gibi: izleyici sayfada dinler, Ses puanıyla yayında çalar) ----------
let ssSekme = 'takas';
function sesSayfaCiz() {
  const kart = $('sesSayfaKart'), O = durum.oduller; if (!kart || !O || !O.sayfa) { if (kart) kart.classList.add('gizli'); return; }
  kart.classList.remove('gizli');
  const P = O.sayfa, d = P.durum || {}, k = durum.kickAuth || {};
  const engel = !k.loggedIn ? 'Önce Kick ile giriş yap.' : !P.bulutVar ? 'Ses sayfası bulut bağlantısıyla çalışır; bu sürümde bulut kapalı.' : '';
  const acik = !engel;
  const hap = !acik ? '' : d.hata ? `<span class="durum-hap hata" title="${esc(d.hata)}">Yayımlanamadı</span>` : d.hazir ? `<span class="durum-hap bagli">Yayında</span>` : `<span class="durum-hap baglaniyor">Yayımlanıyor…</span>`;
  kart.innerHTML = `<div class="ss-ust">
      <span class="ss-ik">${ikon('globe', 18)}</span>
      <div class="ss-baslik"><div class="ss-baslik-ust"><b>Ses sayfası</b>${hap}</div><span class="ss-alt">İzleyiciler sesleri sayfada dinler, Ses puanıyla yayında çalar. Markette ayrıca görünsün istediğin sesi Sadakat sistemi › Mağaza'dan ekle.</span></div>
    </div>
    ${engel ? `<p class="ss-not">${ikon('info', 14)}<span>${esc(engel)}</span></p>` : d.hata && acik ? `<p class="ss-not hata">${ikon('circle-alert', 14)}<span>${esc(d.hata)}</span></p>` : ''}
    ${acik && P.eksik ? `<p class="ss-not hata">${ikon('circle-alert', 14)}<span>${P.eksik} sesin dosyası bu bilgisayarda yok, bu yüzden sayfada görünmüyor. Sesleri yüklediğin bilgisayarda Chatpark'ı aç: dosyalar buluta yedeklenir, buraya ve sayfaya kendiliğinden gelir.</span></p>` : ''}
    ${acik ? `<div class="ss-link">
        ${P.link ? `<code id="ssUrl" title="${esc(P.link)}">${esc(P.link.replace(/^https:\/\//, ''))}</code>
        <button class="kucuk-buton" id="ssKopyala">${ikon('copy', 14)}Kopyala</button>
        <button class="kucuk-buton" id="ssAc">${ikon('external-link', 14)}Aç</button>
        ${P.qr ? `<button class="kucuk-buton" id="ssQr" title="QR kod">${ikon('qr-code', 14)}QR</button>` : ''}` : '<span class="ss-ipucu" style="margin:0;flex:1">Kick ile giriş yapınca sayfa adresin burada görünür.</span>'}
        <button class="kucuk-buton" id="ssBakiyeler">${ikon('users', 14)}Bakiyeler</button>
        <button class="kucuk-buton" id="ssAyarlar">${ikon('settings', 14)}Ayarlar</button>
      </div>` : ''}`;
  ssAyarCiz();
}
// Ses sayfası › Ayarlar penceresi (sekmeli): Ses puanı alma · Bonuslar · Son çalınanlar
function ssAyarCiz() {
  const kutu = $('ssAyarIc'), P = durum.oduller && durum.oduller.sayfa; if (!kutu || !P) return;
  if (kutu.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;   // yazarken bozma
  const B = P.bonus || {}, T = P.takas || {};
  const sayi = (id, v, birim, o = {}) => `<span class="ss-sayi"><input type="number" id="${id}" min="${o.min ?? 0}" step="${o.step ?? 10}" value="${esc(v ?? 0)}">${birim ? `<span>${esc(birim)}</span>` : ''}</span>`;
  const satir = (ad, alan) => `<div class="ss-satir"><span class="ss-ad">${esc(ad)}</span>${alan}</div>`;
  let panel = '';
  if (ssSekme === 'takas') panel = `
      <p class="ss-ipucu">İzleyici Kick marketindeki ödülü alır, aynı miktarda Ses puanı kazanır (1 kanal puanı = 1 Ses puanı).</p>
      <div class="secim ss-tur" id="ssTur">${[['tek', 'Tek ödül'], ['paket', 'Paketler']].map(([v, a]) => `<button type="button" data-d="${v}" class="${(T.tur || 'tek') === v ? 'secili' : ''}">${a}</button>`).join('')}</div>
      ${(T.tur || 'tek') === 'tek' ? satir('Ödül miktarı', sayi('ssTek', T.tek, 'puan', { min: 1, step: 50 }))
        : [0, 1, 2].map(i => satir(`${i + 1}. paket`, sayi('ssPaket' + i, (T.paketler || [])[i] || 0, 'puan', { step: 50 }))).join('')}
      ${satir('Kişi başı bekleme', sayi('ssKisi', P.kisiBekleme, 'sn', { step: 5 }))}`;
  else if (ssSekme === 'bonus') panel = `
      <p class="ss-ipucu">Sohbete yazan izleyicilere verilir. 0 = kapalı.</p>
      ${satir('Takip', sayi('ssB_takip', B.takip, 'puan'))}
      ${satir('Abonelik', sayi('ssB_abone', B.abone, 'puan'))}
      ${satir('Hediye abonelik (her biri)', sayi('ssB_hediye', B.hediye, 'puan'))}
      ${satir('Raid', sayi('ssB_raid', B.raid, 'puan'))}
      ${satir('KICKs (her KICK)', sayi('ssB_kicks', B.kicks, 'puan', { step: 1 }))}
      ${satir('Sohbette aktiflik', sayi('ssB_aktif', B.aktif, 'puan', { step: 1 }))}
      ${satir('Aktiflik sıklığı', sayi('ssB_aktifDk', B.aktifDk, 'dk', { min: 1, step: 1 }))}`;
  else panel = (P.sonCalinan || []).length ? `<ul class="ss-son">${P.sonCalinan.map(c => `<li class="${c.sonuc === 'iade' ? 'iade' : ''}"><span class="emoji">${esc(c.ikon || '🔊')}</span><span class="ss-son-ad"><b>${esc(c.kim)}</b> · ${esc(c.ses)}</span><span class="ss-son-not">${c.sonuc === 'iade' ? esc({ abone: 'iade · abone değil', sira: 'iade · sıra dolu', gecikti: 'iade · gecikti', ses_yok: 'iade · ses yok' }[c.neden] || 'iade') : esc(c.fiyat + ' puan')} · ${new Date(c.zaman).toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' })}</span></li>`).join('')}</ul>` : '<p class="ss-ipucu">Henüz sayfadan ses çalınmadı.</p>';
  kutu.innerHTML = `<div class="ss-sekmeler" role="tablist">${[['takas', 'Ses puanı alma'], ['bonus', 'Bonuslar'], ['son', 'Son çalınanlar']].map(([v, a]) => `<button type="button" role="tab" data-ss="${v}" class="${ssSekme === v ? 'secili' : ''}" aria-selected="${ssSekme === v}">${a}</button>`).join('')}</div>
    <div class="ss-panel">${panel}</div>`;
}
// Ses sayfası › Afiş: Kick'te "Hakkında" kısmına konacak panel görseli (640×680, renkli, sevimli karakterli)
const AFIS_RENK = {
  yesil: { zemin: ['#58e83a', '#0e9b6b'], govde: '#ffd23f', koyu: '#d18a00', yanak: '#ff8a5c' },
  mor: { zemin: ['#a855f7', '#ec4899'], govde: '#ffd23f', koyu: '#cc8700', yanak: '#ff7a59' },
  sari: { zemin: ['#ffd23f', '#ff7a1a'], govde: '#53e85a', koyu: '#1f9e3a', yanak: '#ff6b6b' },
  mavi: { zemin: ['#38bdf8', '#4f46e5'], govde: '#ff6fa5', koyu: '#c2386f', yanak: '#ffb3c7' }
};
// afiş ayarları bu bilgisayarda saklanır; boş metin = varsayılan
const AFIS_VARS = { renk: 'yesil', dil: null, ust: '', alt1: '', alt2: '', z1: '', z2: '', govde: '', yazi: '#ffffff', karakter: { hoparlor: true, sarkici: true, kulaklik: true }, logo: true, adres: true, kivrim: true, gorsel: '' };
let afisAyar = (() => { try { const v = JSON.parse(localStorage.getItem('cp.afis') || 'null'); return v ? { ...AFIS_VARS, ...v, karakter: { ...AFIS_VARS.karakter, ...(v.karakter || {}) } } : { ...AFIS_VARS, karakter: { ...AFIS_VARS.karakter } }; } catch (e) { return { ...AFIS_VARS, karakter: { ...AFIS_VARS.karakter } }; } })();
const afisSakla = () => { try { localStorage.setItem('cp.afis', JSON.stringify(afisAyar)); } catch (e) { try { localStorage.setItem('cp.afis', JSON.stringify({ ...afisAyar, gorsel: '' })); } catch (e2) { /* */ } } };
let afisGorselImg = null, afisGorselSrc = '';
let afisLogo = null;
function afisGoz(c, x, y, r, bak = 0) {
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2); c.fill();
  c.lineWidth = 4; c.strokeStyle = '#1b1220'; c.stroke();
  c.fillStyle = '#1b1220'; c.beginPath(); c.arc(x + bak, y + 2, r * 0.55, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x + bak - r * 0.2, y - r * 0.18, r * 0.18, 0, Math.PI * 2); c.fill();
}
function afisYanak(c, x, y, renk) { c.fillStyle = renk + 'aa'; c.beginPath(); c.ellipse(x, y, 11, 7, 0, 0, Math.PI * 2); c.fill(); }
function afisGovde(c, yol, R) { c.fillStyle = R.govde; c.strokeStyle = '#1b1220'; c.lineWidth = 5; yol(); c.fill(); c.stroke(); }
// 1) hoparlör: köşeleri yuvarlak kutu, karnında hoparlör, iki yanında ses dalgası
function afisHoparlor(c, x, y, R) {
  c.save(); c.translate(x, y); c.rotate(-0.08);
  afisGovde(c, () => { c.beginPath(); c.roundRect(-58, -70, 116, 140, 34); }, R);
  c.fillStyle = R.koyu; c.beginPath(); c.arc(0, 28, 26, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#1b1220'; c.beginPath(); c.arc(0, 28, 10, 0, Math.PI * 2); c.fill();
  afisGoz(c, -22, -28, 15, 3); afisGoz(c, 22, -28, 15, 3);
  afisYanak(c, -38, -4, R.yanak); afisYanak(c, 38, -4, R.yanak);
  c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round';
  for (const [r, a] of [[78, .9], [96, .55]]) { c.globalAlpha = a; c.beginPath(); c.arc(0, 10, r, -0.5, 0.5); c.stroke(); c.beginPath(); c.arc(0, 10, r, Math.PI - 0.5, Math.PI + 0.5); c.stroke(); }
  c.restore();
}
// 2) şarkı söyleyen damla: kocaman ağız, etrafında notalar
function afisSarkici(c, x, y, R) {
  c.save(); c.translate(x, y);
  afisGovde(c, () => { c.beginPath(); c.moveTo(0, -88); c.bezierCurveTo(52, -60, 78, -8, 70, 32); c.bezierCurveTo(62, 74, 26, 84, 0, 84); c.bezierCurveTo(-26, 84, -62, 74, -70, 32); c.bezierCurveTo(-78, -8, -52, -60, 0, -88); c.closePath(); }, R);
  c.lineWidth = 5; c.strokeStyle = '#1b1220'; c.lineCap = 'round';
  c.beginPath(); c.arc(-24, -6, 11, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  c.beginPath(); c.arc(24, -6, 11, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  c.fillStyle = '#1b1220'; c.beginPath(); c.ellipse(0, 34, 22, 26, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ff5d7a'; c.beginPath(); c.ellipse(0, 46, 13, 9, 0, 0, Math.PI * 2); c.fill();
  afisYanak(c, -44, 18, R.yanak); afisYanak(c, 44, 18, R.yanak);
  c.fillStyle = '#fff'; c.font = '700 38px Inter, sans-serif'; c.textAlign = 'center';
  c.save(); c.rotate(-0.25); c.fillText('♪', -70, -70); c.restore();
  c.save(); c.rotate(0.2); c.fillText('♫', 70, -96); c.restore();
  const k = ['#ffffff', '#1b1220', R.koyu, '#ff5d7a'];
  [[-92, -30, 0.4], [90, -40, -0.6], [-98, 40, 1], [96, 30, 0.2]].forEach(([px, py, a], i) => { c.save(); c.translate(px, py); c.rotate(a); c.fillStyle = k[i % k.length]; c.fillRect(-6, -3, 12, 6); c.restore(); });
  c.restore();
}
// 3) kulaklıklı top: göz kırpıyor
function afisKulaklik(c, x, y, R) {
  c.save(); c.translate(x, y); c.rotate(0.08);
  afisGovde(c, () => { c.beginPath(); c.ellipse(0, 6, 70, 66, 0, 0, Math.PI * 2); }, R);
  c.lineWidth = 9; c.strokeStyle = '#1b1220'; c.beginPath(); c.arc(0, 4, 74, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  for (const sx of [-1, 1]) { c.fillStyle = '#1b1220'; c.beginPath(); c.roundRect(sx * 74 - 15, -14, 30, 46, 12); c.fill(); c.fillStyle = R.koyu; c.beginPath(); c.roundRect(sx * 74 - 9, -8, 18, 34, 8); c.fill(); }
  afisGoz(c, -22, -4, 14, -3);
  c.lineWidth = 5; c.strokeStyle = '#1b1220'; c.lineCap = 'round'; c.beginPath(); c.moveTo(12, -4); c.quadraticCurveTo(24, -14, 36, -4); c.stroke();
  c.beginPath(); c.arc(4, 24, 18, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  afisYanak(c, -42, 20, R.yanak); afisYanak(c, 46, 20, R.yanak);
  c.restore();
}
const afisMetin = en => ({ ust: en ? 'Play sounds with' : 'Sesleri birlikte çalalım', alt1: en ? 'Pick a sound,' : 'Bir ses seç,', alt2: en ? 'play it on stream!' : 'yayında çal!' });
async function afisCiz(cv) {
  const P = durum.oduller.sayfa, A = afisAyar, H0 = AFIS_RENK[A.renk] || AFIS_RENK.yesil;
  const R = { ...H0, zemin: [A.z1 || H0.zemin[0], A.z2 || H0.zemin[1]], govde: A.govde || H0.govde };
  if (A.govde) R.koyu = afisKoyult(A.govde);
  const en = (A.dil || (durum.dil === 'en' ? 'en' : 'tr')) === 'en', M = afisMetin(en);
  const W = 640, H = 680, c = cv.getContext('2d');
  cv.width = W; cv.height = H;
  try { await document.fonts.load('700 40px "Pixelify Sans"'); await document.fonts.load('800 40px Inter'); } catch (e) { /* */ }
  if (!afisLogo) { afisLogo = new Image(); afisLogo.src = 'favicon.png'; await new Promise(r => { afisLogo.onload = r; afisLogo.onerror = r; }); }
  if (A.gorsel && afisGorselSrc !== A.gorsel) { afisGorselSrc = A.gorsel; afisGorselImg = new Image(); afisGorselImg.src = A.gorsel; await new Promise(r => { afisGorselImg.onload = r; afisGorselImg.onerror = r; }); }
  c.save(); c.beginPath(); c.roundRect(0, 0, W, H, 40); c.clip();
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, R.zemin[0]); g.addColorStop(1, R.zemin[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (A.kivrim) { c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); const y0 = 60 + i * 120; c.moveTo(-40, y0); c.bezierCurveTo(160, y0 - 90, 360, y0 + 110, 700, y0 - 30); c.stroke(); } }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const sigdir = (t, boy, agirlik, en2 = 580) => { let b = boy; do { c.font = `${agirlik} ${b}px Inter, sans-serif`; b -= 2; } while (c.measureText(t).width > en2 && b > 16); };
  const ust = A.ust.trim() || M.ust;
  c.fillStyle = A.yazi; sigdir(ust, 40, 600); c.fillText(ust, W / 2, 82);
  // logo
  let ortaUst = 112;
  if (A.logo) {
    c.font = '700 54px "Pixelify Sans", Inter, sans-serif';
    const yaz = 'Chatpark', yw = c.measureText(yaz).width, lw = 64, pw = lw + 18 + yw + 64, px = (W - pw) / 2, py = 112;
    c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(px, py, pw, 96, 24); c.fill();
    if (afisLogo && afisLogo.naturalWidth) { c.imageSmoothingEnabled = false; c.drawImage(afisLogo, px + 32, py + 16, lw, lw); c.imageSmoothingEnabled = true; }
    c.fillStyle = '#14161f'; c.textAlign = 'left'; c.fillText(yaz, px + 32 + lw + 18, py + 68); c.textAlign = 'center';
    ortaUst = 230;
  }
  // orta: kendi görseli ya da karakterler
  const ortaAlt = 470;
  if (A.gorsel && afisGorselImg && afisGorselImg.naturalWidth) {
    const iw = afisGorselImg.naturalWidth, ih = afisGorselImg.naturalHeight, kutuH = ortaAlt - ortaUst - 10, kutuW = 560;
    const o = Math.min(kutuW / iw, kutuH / ih), w = iw * o, h = ih * o;
    c.save(); c.beginPath(); c.roundRect((W - w) / 2, ortaUst + (kutuH - h) / 2, w, h, 18); c.clip();
    c.imageSmoothingEnabled = o < 2;   // küçük piksel çizimler bulanıklaşmasın
    c.drawImage(afisGorselImg, (W - w) / 2, ortaUst + (kutuH - h) / 2, w, h); c.restore();
  } else {
    const l = [['hoparlor', afisHoparlor], ['sarkici', afisSarkici], ['kulaklik', afisKulaklik]].filter(([k]) => A.karakter[k] !== false);
    const xs = { 1: [320], 2: [215, 425], 3: [130, 320, 510] }[l.length] || [];
    const y = ortaUst + (ortaAlt - ortaUst) / 2 + (A.logo ? 15 : 0);
    l.forEach(([k, f], i) => f(c, xs[i], y + (k === 'sarkici' ? -18 : 4), R));
  }
  // alt yazı
  c.fillStyle = A.yazi; c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowOffsetY = 4; c.shadowBlur = 0;
  const alt = [A.alt1.trim() || (A.alt1 === ' ' ? '' : M.alt1), A.alt2.trim() || M.alt2].filter(Boolean);
  const boy = Math.min(...alt.map(t => { let b = 50; c.font = `800 ${b}px Inter, sans-serif`; while (c.measureText(t).width > 590 && b > 22) { b -= 2; c.font = `800 ${b}px Inter, sans-serif`; } return b; }));
  c.font = `800 ${boy}px Inter, sans-serif`;
  alt.forEach((t, i) => c.fillText(t, W / 2, (alt.length === 1 ? 560 : 530) + i * (boy + 10)));
  c.shadowColor = 'transparent';
  if (A.adres) { const adres = (P.link || '').replace(/^https:\/\//, ''); c.globalAlpha = .85; sigdir(adres, 22, 600, 560); c.fillText(adres, W / 2, 640); c.globalAlpha = 1; }
  c.restore();
  c.textAlign = 'left';
}
function afisKoyult(hex) { const n = parseInt(String(hex).slice(1), 16); const k = v => Math.max(0, Math.round(v * 0.72)).toString(16).padStart(2, '0'); return '#' + k(n >> 16 & 255) + k(n >> 8 & 255) + k(n & 255); }
function afisPenceresi() {
  const P = durum.oduller.sayfa; if (!P || !P.link) return;
  const A = afisAyar; if (!A.dil) A.dil = durum.dil === 'en' ? 'en' : 'tr';
  const M = () => afisMetin(A.dil === 'en');
  const H0 = () => AFIS_RENK[A.renk] || AFIS_RENK.yesil;
  const anahtar = (id, ad, acik) => `<label class="afis-tik"><input type="checkbox" id="${id}" ${acik ? 'checked' : ''}><span>${ad}</span></label>`;
  pencere('Kick için afiş', `<div class="afis-duzen">
    <div class="afis-onizle"><canvas id="afisTuval" width="640" height="680"></canvas></div>
    <div class="afis-ayar">
      <div class="afis-grup"><b>Hazır renkler</b><div class="secim" id="afisRenk">${[['yesil', 'Yeşil'], ['mor', 'Mor'], ['sari', 'Turuncu'], ['mavi', 'Mavi']].map(([v, a]) => `<button type="button" data-r="${v}" class="${A.renk === v && !A.z1 && !A.z2 ? 'secili' : ''}"><i class="afis-nokta" style="background:linear-gradient(135deg, ${AFIS_RENK[v].zemin[0]}, ${AFIS_RENK[v].zemin[1]})"></i>${a}</button>`).join('')}</div></div>
      <div class="afis-grup"><b>Renkler</b><div class="afis-renkler">
        <label>Zemin 1<input type="color" id="afisZ1" value="${esc(A.z1 || H0().zemin[0])}"></label>
        <label>Zemin 2<input type="color" id="afisZ2" value="${esc(A.z2 || H0().zemin[1])}"></label>
        <label>Karakter<input type="color" id="afisGovde" value="${esc(A.govde || H0().govde)}"></label>
        <label>Yazı<input type="color" id="afisYazi" value="${esc(A.yazi)}"></label></div></div>
      <div class="afis-grup"><b>Yazılar</b>
        <input id="afisUst" maxlength="40" placeholder="${esc(M().ust)}" value="${esc(A.ust)}" data-cevirme>
        <input id="afisAlt1" maxlength="30" placeholder="${esc(M().alt1)}" value="${esc(A.alt1)}" data-cevirme>
        <input id="afisAlt2" maxlength="30" placeholder="${esc(M().alt2)}" value="${esc(A.alt2)}" data-cevirme>
        <div class="secim" id="afisDil">${[['tr', 'Türkçe'], ['en', 'English']].map(([v, a]) => `<button type="button" data-l="${v}" class="${A.dil === v ? 'secili' : ''}" data-cevirme>${a}</button>`).join('')}</div>
        <span class="afis-not">Boş bırakılan yazı seçili dildeki hazır metni kullanır.</span></div>
      <div class="afis-grup"><b>Ortada ne olsun?</b>
        <div class="afis-tikler">${anahtar('afisK_hoparlor', 'Hoparlör', A.karakter.hoparlor)}${anahtar('afisK_sarkici', 'Şarkıcı', A.karakter.sarkici)}${anahtar('afisK_kulaklik', 'Kulaklıklı', A.karakter.kulaklik)}</div>
        <div class="satir"><button class="kucuk-buton" id="afisGorselSec">${ikon('image', 14)}${A.gorsel ? 'Görseli değiştir' : 'Kendi görselini koy'}</button>${A.gorsel ? `<button class="kucuk-buton" id="afisGorselKaldir">${ikon('x', 14)}Kaldır</button>` : ''}<input type="file" id="afisGorselDosya" accept="image/png,image/jpeg,image/gif,image/webp" class="gizli"></div>
        <span class="afis-not">Görsel koyarsan karakterlerin yerine o çıkar.</span></div>
      <div class="afis-grup"><b>Göster</b><div class="afis-tikler">${anahtar('afisLogo', 'Chatpark logosu', A.logo)}${anahtar('afisAdres', 'Sayfa adresi', A.adres)}${anahtar('afisKivrim', 'Arka plan çizgileri', A.kivrim)}</div></div>
      <button class="sade" id="afisSifirla">${ikon('rotate-ccw', 14)}Varsayılana dön</button>
    </div></div>
    <div class="satir" style="margin-top:14px"><button class="kick-buton" id="afisIndir">${ikon('download', 16)}Afişi indir (PNG)</button><button class="kucuk-buton" id="afisLink">${ikon('copy', 14)}Linki kopyala</button></div>
    <ol class="afis-adim"><li>Kick'te kanalına git, <b>Hakkında</b> sekmesinde <b>Panelleri düzenle</b>'ye tıkla.</li><li>Yeni panelde görsel olarak indirdiğin afişi yükle.</li><li>Panelin bağlantı alanına sayfa linkini yapıştır ("Linki kopyala"). Başlık ve açıklamayı boş bırakabilirsin.</li></ol>`, null, false, { tamam: 'Kapat', sinif: 'genis-pencere' });
  const cv = $('afisTuval');
  let z = null; const ciz = () => { clearTimeout(z); z = setTimeout(() => { afisSakla(); afisCiz(cv); }, 60); };
  afisCiz(cv);
  const kok = $('botPerde');
  kok.querySelector('.afis-ayar').addEventListener('input', e => {
    const id = e.target.id, v = e.target.value;
    if (id === 'afisZ1') A.z1 = v; else if (id === 'afisZ2') A.z2 = v; else if (id === 'afisGovde') A.govde = v; else if (id === 'afisYazi') A.yazi = v;
    else if (id === 'afisUst') A.ust = v; else if (id === 'afisAlt1') A.alt1 = v; else if (id === 'afisAlt2') A.alt2 = v;
    else if (id.startsWith('afisK_')) A.karakter[id.slice(6)] = e.target.checked;
    else if (id === 'afisLogo') A.logo = e.target.checked; else if (id === 'afisAdres') A.adres = e.target.checked; else if (id === 'afisKivrim') A.kivrim = e.target.checked;
    else return;
    if (/^afis(Z1|Z2)$/.test(id)) kok.querySelectorAll('#afisRenk button').forEach(x => x.classList.remove('secili'));
    ciz();
  });
  $('afisRenk').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; A.renk = b.dataset.r; A.z1 = A.z2 = A.govde = ''; const h = AFIS_RENK[A.renk]; $('afisZ1').value = h.zemin[0]; $('afisZ2').value = h.zemin[1]; $('afisGovde').value = h.govde; $('afisRenk').querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); ciz(); };
  $('afisDil').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; A.dil = b.dataset.l; $('afisDil').querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); const m = M(); $('afisUst').placeholder = m.ust; $('afisAlt1').placeholder = m.alt1; $('afisAlt2').placeholder = m.alt2; ciz(); };
  $('afisGorselSec').onclick = () => $('afisGorselDosya').click();
  $('afisGorselDosya').onchange = e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > 8 * 1024 * 1024) { hataGoster('Görsel en fazla 8 MB olabilir.'); return; }
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {   // saklamak için küçültülür
      const o = Math.min(1, 1100 / Math.max(img.width, img.height)), t = document.createElement('canvas');
      t.width = Math.round(img.width * o); t.height = Math.round(img.height * o); t.getContext('2d').drawImage(img, 0, 0, t.width, t.height);
      A.gorsel = t.toDataURL(f.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9); URL.revokeObjectURL(url); afisSakla(); afisPenceresi();
    };
    img.src = url;
  };
  if ($('afisGorselKaldir')) $('afisGorselKaldir').onclick = () => { A.gorsel = ''; afisSakla(); afisPenceresi(); };
  $('afisSifirla').onclick = () => { afisAyar = { ...AFIS_VARS, karakter: { ...AFIS_VARS.karakter }, dil: A.dil }; afisSakla(); afisPenceresi(); };
  $('afisIndir').onclick = () => cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `chatpark-ses-sayfasi-${(P.link.split('/').pop() || 'afis')}.png`; a.click(); kaydedildiGoster('Afiş indirildi'); }, 'image/png');
  $('afisLink').onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(P.link) : Promise.reject()).then(() => kaydedildiGoster('Link kopyalandı')).catch(() => hataGoster('Kopyalanamadı'));
}
function ssAyarPenceresi() {
  pencere('Ses sayfası ayarları', '<div id="ssAyarIc" class="ss-ayar"></div><p class="ss-ipucu" style="margin:12px 0 0">Değişiklikler hemen kaydedilir.</p>', null, false, { tamam: 'Kapat' });
  ssAyarCiz();
  const k = $('ssAyarIc');
  k.addEventListener('change', ssAyarDegisti);
  k.addEventListener('click', e => {
    const sk = e.target.closest('[data-ss]'); if (sk) { ssSekme = sk.dataset.ss; ssAyarCiz(); return; }
    const tur = e.target.closest('#ssTur button'); if (tur) ssGonder({ takas: { tur: tur.dataset.d } });
  });
}
function ssAyarDegisti(e) {
  const id = e.target.id, v = Number(e.target.value) || 0;
  if (id === 'ssTek') return ssGonder({ takas: { tek: Math.max(1, v) } });
  if (/^ssPaket\d$/.test(id)) return ssGonder({ takas: { paketler: [0, 1, 2].map(i => Number($('ssPaket' + i).value) || 0) } });
  if (id.startsWith('ssB_')) return ssGonder({ bonus: { [id.slice(4)]: v } });
  if (id === 'ssKisi') return ssGonder({ kisiBekleme: v });
}
const ssGonder = m => gonder({ t: 'sesSayfaAyar', ...m });
$('sesSayfaKart').addEventListener('click', e => {
  if (e.target.closest('#ssAyarlar')) { ssAyarPenceresi(); return; }
  if (e.target.closest('#ssAfis')) { afisPenceresi(); return; }
  const P = (durum.oduller || {}).sayfa || {};
  if (e.target.closest('#ssKopyala')) { (navigator.clipboard ? navigator.clipboard.writeText(P.link) : Promise.reject()).then(() => kaydedildiGoster('Link kopyalandı')).catch(() => hataGoster('Kopyalanamadı')); return; }
  if (e.target.closest('#ssAc')) { if (P.link) window.open(P.link, '_blank', 'noopener'); return; }
  if (e.target.closest('#ssQr')) { pencere('Ses sayfası', `<div class="ss-qr-buyuk">${P.qr}</div><p class="aciklama" style="text-align:center">${esc(P.link)}</p>`); return; }
  if (e.target.closest('#ssBakiyeler')) bakiyePenceresi();
});
let ssAra = '';
function bakiyePenceresi() {
  ssAra = '';
  pencere('İzleyici bakiyeleri', `<div class="arama" style="margin-bottom:10px"><i data-ik="search"></i><input id="ssBakAra" placeholder="İzleyici ara"></div><div id="ssBakiyeListe" class="ss-bakiye"><p class="aciklama">Yükleniyor…</p></div>`, null, false, { sinif: 'genis' });
  ikonlariYerlestir && ikonlariYerlestir($('botPerde'));
  let z = null;
  $('ssBakAra').oninput = e => { clearTimeout(z); z = setTimeout(() => { ssAra = e.target.value.trim(); gonder({ t: 'sesSayfaBakiye', ara: ssAra }); }, 300); };
  $('ssBakiyeListe').onclick = e => {
    const b = e.target.closest('[data-puan]'); if (!b) return;
    const satir = b.closest('[data-id]'), inp = satir.querySelector('input'), m = Math.round(Number(inp.value) || 0);
    if (!m) { inp.focus(); return; }
    gonder({ t: 'sesSayfaPuan', id: satir.dataset.id, ad: satir.dataset.ad, miktar: b.dataset.puan === '-' ? -m : m, ara: ssAra });
  };
  gonder({ t: 'sesSayfaBakiye' });
}
function bakiyeCiz(l) {
  const el = $('ssBakiyeListe'); if (!el) return;
  el.innerHTML = l.length ? `<div class="ss-bk-bas"><span>İzleyici</span><span>Bakiye</span><span>Kazandığı</span><span>Harcadığı</span><span>Düzelt</span></div>` + l.map(x => `<div class="ss-bk-satir" data-id="${esc(x.izleyici_id)}" data-ad="${esc(x.izleyici_ad || '')}"><b>${esc(x.izleyici_ad || x.izleyici_id)}</b><span class="ss-bk-bakiye">${x.bakiye}</span><span>${x.kazanilan}</span><span>${x.harcanan}</span><span class="satir"><input type="number" min="1" step="10" placeholder="miktar" style="max-width:90px"><button class="kucuk-buton" data-puan="+" title="Ekle">${ikon('plus', 13)}</button><button class="kucuk-buton" data-puan="-" title="Düş">−</button></span></div>`).join('')
    : `<p class="aciklama">${ssAra ? 'Aramaya uyan izleyici yok.' : 'Henüz Ses puanı olan izleyici yok. İzleyiciler Kick marketindeki Ses puanı ödülünü alınca ya da bonus kazanınca burada görünür.'}</p>`;
}
$('sesSustur').onclick = () => { gonder({ t: 'sesSustur' }); kaydedildiGoster('Sesler susturuldu'); };
const dinle = url => { if (onizlemeSes) onizlemeSes.pause(); onizlemeSes = new Audio(url); onizlemeSes.volume = 0.7; onizlemeSes.play().catch(() => {}); };
$('sesEsle').onclick = () => gonder({ t: 'odulEsle' });
$('sesAra').oninput = () => sesPanosuCiz();
// birden fazla ses: sürükle bırak ya da seç
function sesleriYukle(dosyalar) {
  const fiyat = Number($('varsayilanFiyat').value) || 300;
  [...dosyalar].filter(f => /^audio\//.test(f.type) || /\.(mp3|wav|ogg|m4a|webm)$/i.test(f.name)).forEach((f, i) => {
    if (f.size > 4 * 1024 * 1024) { uyariGoster({ baslik: 'Dosya çok büyük', metin: `${f.name}: ${(f.size / 1048576).toFixed(1)} MB. Ses başına en fazla 4 MB olabilir.` }); return; }
    const oku = new FileReader();
    oku.onload = () => {
      const a = new Audio(oku.result); let gitti = false;
      const bir = sure => { if (gitti) return; gitti = true; setTimeout(() => gonder({ t: 'odulSesEkle', dosyaAdi: f.name, veri: String(oku.result).split(',')[1], ad: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 40), ikon: '🔊', fiyat, coin: 0, sure }), i * 150); };
      a.onloadedmetadata = () => bir(isFinite(a.duration) ? Math.round(a.duration * 10) / 10 : 0);
      a.onerror = () => bir(0); setTimeout(() => bir(0), 3000);
    };
    oku.readAsDataURL(f);
  });
}
$('sesDosyalar').onchange = e => { sesleriYukle(e.target.files); e.target.value = ''; };
const birak = $('birakAlan');
['dragenter', 'dragover'].forEach(t => birak.addEventListener(t, e => { e.preventDefault(); birak.classList.add('uzerinde'); }));
['dragleave', 'drop'].forEach(t => birak.addEventListener(t, e => { e.preventDefault(); birak.classList.remove('uzerinde'); }));
birak.addEventListener('drop', e => sesleriYukle(e.dataTransfer.files));
$('birakFiyatSatir').addEventListener('click', e => e.preventDefault(), true);
$('varsayilanFiyat').addEventListener('click', e => { e.stopPropagation(); $('varsayilanFiyat').focus(); });
$('hazirListe').addEventListener('click', e => {
  const h = e.target.closest('.hazir-ses'); if (!h) return;
  const p = (durum.oduller.paket || []).find(x => x.id === h.dataset.paket); if (!p) return;
  if (e.target.closest('.hazir-ekle')) gonder({ t: 'odulHazirSes', id: p.id });
  else if (e.target.closest('.hazir-dinle')) dinle(p.url);
});
$('sesIzgara').addEventListener('click', e => {
  const k = e.target.closest('.ses-kart'); if (!k) return;
  const x = (durum.oduller.sesler || []).find(y => y.id === k.dataset.ses); if (!x) return;
  if (e.target.closest('.ses-kart-cal')) { dinle(x.url); return; }
  if (sesSecim) { if (sesSecim.has(x.id)) sesSecim.delete(x.id); else sesSecim.add(x.id); const id = x.id; sesPanosuCiz(); const yeni = document.querySelector(`.ses-kart[data-ses="${CSS.escape(id)}"]`); if (yeni) yeni.focus(); return; }
  if (e.shiftKey || e.ctrlKey || e.metaKey) { sesSecimAc(x.id); return; }   // Ctrl/Shift+tık: seçime başla
  sesDetayAc(x.id);
});
$('gorselDosya').onchange = e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !gorselHedef) return;
  if (f.size > 8 * 1024 * 1024) { uyariGoster({ baslik: 'Dosya çok büyük', metin: 'Görsel en fazla 8 MB olabilir.' }); return; }
  const oku = new FileReader(), id = gorselHedef;
  oku.onload = () => gonder({ t: 'odulSesGorsel', id, dosyaAdi: f.name, veri: String(oku.result).split(',')[1] });
  oku.readAsDataURL(f);
};

// Kick tarzı sol kenar: daralt / genişlet (tercih hatırlanır)
(() => {
  const d = $('kenarDugme'); if (!d) return;
  const uygula = dar => {
    document.body.classList.toggle('kenar-dar', dar);
    d.setAttribute('aria-expanded', String(!dar));
    document.querySelectorAll('#sekmeler a').forEach(a => { a.title = dar ? a.textContent.trim() : ''; });
  };
  // kayıtlı tercih yoksa dar pencerede (telefonda demo vb.) menü daraltılmış açılır; pencere çok daralınca da daralır
  const darEkran = window.matchMedia ? matchMedia('(max-width: 760px)') : null;
  let dar = false, kayit = null; try { kayit = localStorage.getItem('kenarDar'); } catch (e) {}
  dar = kayit === '1' || (kayit === null && !!(darEkran && darEkran.matches));
  uygula(dar);
  if (darEkran && darEkran.addEventListener) darEkran.addEventListener('change', e => { if (e.matches && !dar) { dar = true; uygula(true); } });
  d.onclick = () => { dar = !dar; uygula(dar); try { localStorage.setItem('kenarDar', dar ? '1' : '0'); } catch (e) {} };
})();

// ---------- Genel arama (Kick ana sayfası gibi üstte ortada) ----------
(() => {
  const gir = $('genelAra'), kutu = $('araSonuc'); if (!gir) return;
  const cv = t => (window.ChatparkCevir ? window.ChatparkCevir(t) : t);
  const sade = t => String(t || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  const SAYFALAR = [
    ['Oyunlar', 'grid-2x2', () => sayfaAc('oyunlar')],
    ['Stüdyo (OBS): sahneler, kaynaklar, ses mikseri, yayın', 'clapperboard', () => sayfaAc('obs'), 'kayıt geçiş efekti mikrofon'],
    ['Widget yerleşimi (OBS)', 'layout-dashboard', () => sayfaAc('obs')],
    ['Temalar', 'palette', () => sayfaAc('ekranlar')], ['Yayın ekranları', 'monitor-play', () => { tmSekme = 'ekranlar'; sayfaAc('ekranlar'); }],
    ['Yayıncı paneli', 'monitor', () => sayfaAc('panel')],
    ["Widget'lar", 'layout-grid', () => sayfaAc('widgetlar')],
    ['Sohbet botu', 'bot', () => sayfaAc('sohbetbotu'), 'küfür argo link spam büyük harf emoji sembol koruma baskın ceza timeout'],
    ['Uyarılar', 'bell', () => sayfaAc('uyarilar')],
    ['Sadakat sistemi', 'crown', () => sayfaAc('sadakat')],
    ['Entegrasyonlar', 'plug', () => sayfaAc('entegrasyonlar')],
    ['Sohbet ve moderasyon', 'shield', () => sayfaAc('moderasyon')],
    ['Yayın başlığı ve kategori', 'pencil', () => yayinBilgisiAc()],
    ['Telefonla kontrol', 'smartphone', () => sayfaAc('ayarlar', 'telefon'), 'kumanda qr mobil'],
    ['Deck', 'grid-3x3', () => sayfaAc('ayarlar', 'deck'), 'stream deck tuş düğme makro uygulama aç oyun aç valorant kısayol'],
    ['Yedekleme ve taşıma', 'history', () => sayfaAc('ayarlar', 'yedek')],
    ['Kurulum sihirbazı', 'sparkles', () => rehberAc()],
    ['Discord bildirimleri', 'webhook', () => sayfaAc('entegrasyonlar')],
    ['Spotify', 'disc-3', () => sayfaAc('entegrasyonlar')],
    ['StreamElements / Streamlabs bağış', 'hand-coins', () => sayfaAc('entegrasyonlar')],
    ['OBS bağlantısı', 'cable', () => sayfaAc('entegrasyonlar')],
    ['Mağaza', 'gift', () => { sdSekme = 'magaza'; sayfaAc('sadakat'); }],
    ['Ses panosu', 'volume-2', () => sayfaAc('sesler'), 'ses yükle mp3 indir ses sayfası'],
    ['Yayın sesi: yankı, sesler iki kez duyuluyor', 'headphones', () => { sayfaAc('sesler'); sesYonlendirPenceresi(); }, 'yanki echo hoparlör kulaklık obs izleme'],
    ['Kanal puanları', 'gem', () => sayfaAc('puanlar'), 'ödül kick puan'],
    ['Hesap ve bot', 'user-round', () => sayfaAc('ayarlar', 'hesap')],
    ['Olay mesajları (abone, takip, raid)', 'zap', () => { botSekme = 'olaylar'; sayfaAc('sohbetbotu'); }],
    ['Kısayollar', 'keyboard', () => sayfaAc('ayarlar', 'kisayol'), 'stream deck klavye slash komut'],
    ['Test modu', 'play', () => sayfaAc('ayarlar', 'test')],
    ['Ayarlar', 'settings', () => sayfaAc('ayarlar', 'genel')],
    ['Görünüm: renk, tema, yazı boyutu, menü', 'palette', () => sayfaAc('ayarlar', 'gorunum')],
    ['Gizlilik: hata raporu, istatistik', 'shield-check', () => sayfaAc('ayarlar', 'gizlilik')],
    ['Güncellemeler ve yardım', 'life-buoy', () => sayfaAc('ayarlar', 'yardim')],
    ['Kayıtlar', 'scroll-text', () => sayfaAc('kayitlar')],
  ];
  let sonuclar = [], sec = 0;
  // birden çok kelime yazılırsa her kelime alanlardan birinde geçmeli; Türkçe harfler olmadan da bulur (kufur → küfür)
  const uyar = (q, ...t) => !q || q.split(/\s+/).every(k => t.some(x => x && (sade(x).includes(k) || sade(cv(x)).includes(k))));
  // sıralama: adı aramayla başlayan en üstte, sonra adında geçen, sonra sadece açıklamada geçen
  const puan = (q, ad) => { if (!q) return 0; const a = sade(ad), c = sade(cv(ad)); return a.startsWith(q) || c.startsWith(q) ? 0 : new RegExp('(^|\\s)' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(a + ' ' + c) ? 1 : a.includes(q) || c.includes(q) ? 2 : 3; };
  function ciz() {
    const q = sade(gir.value.trim());
    const oyunlar = (durum.games || []).filter(g => !g.widget && !g.gizli && uyar(q, g.name, g.tag)).slice(0, 6)
      .map(g => ({ grup: 'Oyunlar', ad: g.name, alt: g.enabled ? 'YAYINDA' : '', resim: g.cover, git: () => sayfaAc('oyun', g.id) }));
    const widgetlar = q ? (durum.games || []).filter(g => g.widget && !g.gizli).concat(WIDGET_BAGLANTI).filter(w => uyar(q, w.name, w.description)).slice(0, 6)
      .map(w => ({ grup: "Widget'lar", ad: w.name, alt: w.enabled ? 'AÇIK' : '', ikon: w.ikon || 'layout-grid', git: () => (w.git ? w.git() : sayfaAc('oyun', w.id)) })) : [];
    const sesler = (durum.oduller?.sesler || []).filter(x => uyar(q, x.ad)).slice(0, q ? 6 : 4)
      .map(x => ({ grup: 'Sesler', ad: x.ad, alt: x.fiyat ? x.fiyat + ' kanal puanı' : '', emoji: x.ikon || '🔊', git: () => { sayfaAc('sesler'); sesDetayAc(x.id); } }));
    const sayfalar = q ? SAYFALAR.filter(s => uyar(q, s[0], s[3])).map(([ad, ik, git]) => ({ grup: 'Ayarlar', ad, ikon: ik, git })) : [];
    // gruplar en iyi eşleşmesine göre sıralanır (eşitlikte önce sayfalar), grup içinde de en iyi eşleşen üstte
    const gruplar = [sayfalar, oyunlar, widgetlar, sesler].map(l => l.map(x => ({ ...x, p: puan(q, x.ad) })).sort((a, b) => a.p - b.p)).filter(l => l.length);
    gruplar.sort((a, b) => a[0].p - b[0].p);
    sonuclar = gruplar.flat(); sec = 0;
    if (!sonuclar.length) { kutu.innerHTML = '<div class="as-bos">Sonuç bulunamadı</div>'; return; }
    let son = '', i = 0;
    kutu.innerHTML = sonuclar.map(r => {
      const bas = r.grup !== son ? `<div class="as-baslik">${r.grup}</div>` : ''; son = r.grup;
      const gorsel = r.resim ? `<span class="as-resim" style="background-image:url('${esc(r.resim)}')"></span>`
        : `<span class="as-resim">${r.emoji ? esc(r.emoji) : ikon(r.ikon, 16)}</span>`;
      return `${bas}<button class="as-satir${i === 0 ? ' secili' : ''}" role="option" data-i="${i++}">${gorsel}<span>${esc(r.ad)}</span>${r.alt ? `<small>${esc(r.alt)}</small>` : ''}</button>`;
    }).join('');
  }
  const ac = () => { ciz(); kutu.classList.remove('gizli'); };
  const kapat = () => kutu.classList.add('gizli');
  const git = i => { const r = sonuclar[i]; if (!r) return; kapat(); gir.value = ''; gir.blur(); r.git(); };
  const isaretle = () => kutu.querySelectorAll('.as-satir').forEach(b => { const s = +b.dataset.i === sec; b.classList.toggle('secili', s); if (s) b.scrollIntoView({ block: 'nearest' }); });
  gir.addEventListener('focus', ac);
  gir.addEventListener('input', ac);
  gir.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sec = Math.min(sec + 1, sonuclar.length - 1); isaretle(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sec = Math.max(sec - 1, 0); isaretle(); }
    else if (e.key === 'Enter') { e.preventDefault(); git(sec); }
    else if (e.key === 'Escape') { kapat(); gir.blur(); }
  });
  kutu.addEventListener('mousedown', e => { const b = e.target.closest('.as-satir'); if (b) { e.preventDefault(); git(+b.dataset.i); } });
  gir.addEventListener('blur', () => setTimeout(kapat, 120));
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); gir.focus(); gir.select(); } });
})();


// ---------- Çark dilimleri düzenleyici (çark önizlemesi + dilim ekleme) ----------
const CARK_RENK = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff8fab', '#4ee6c1', '#ff9f1c', '#b5e48c', '#90dbf4', '#f15bb5', '#fee440'];
const CARK_TUR = [['coin', 'Coin', 'coins'], ['odul', 'Özel ödül', 'trophy'], ['tekrar', 'Tekrar çevir', 'rotate-ccw'], ['bos', 'Boş', 'x']];
let carkListe = [], carkAnahtar = null, carkZaman = null;
function carkDuzelt(v) {
  let l = v;
  if (typeof v === 'string') l = v.split(/\r?\n/).map(x => x.split('|').map(y => y.trim())).filter(p => p[0]).map(p => {
    const ad = p[0], agirlik = Number(p[1]) || 1, c = ad.match(/^(\d+)\s*(?:coin|puan)$/i);
    return c ? { tur: 'coin', miktar: Number(c[1]), agirlik } : /^tekrar/i.test(ad) ? { tur: 'tekrar', ad, agirlik } : /^bo[şs]$/i.test(ad) ? { tur: 'bos', ad, agirlik } : { tur: 'odul', ad, agirlik };
  });
  return (Array.isArray(l) ? l : []).slice(0, 16).map((d, i) => ({
    tur: d.tur || 'odul', ad: d.ad || '', miktar: Number(d.miktar) || 50, agirlik: Number(d.agirlik) >= 0 ? Number(d.agirlik) : 1,
    renk: /^#[0-9a-f]{6}$/i.test(d.renk || '') ? d.renk : CARK_RENK[i % CARK_RENK.length]
  }));
}
const carkAd = d => d.tur === 'coin' ? `${d.miktar} coin` : (d.ad || (CARK_TUR.find(t => t[0] === d.tur) || [])[1] || '');
function carkHtml(g, f, sifirla) {
  carkListe = carkDuzelt(g.settings[f.key]); carkAnahtar = f.key;
  const max = f.enFazla || 16, dolu = carkListe.length >= max;
  return `<div class="cark-duzen">
    <div class="cark-ust"><label class="ad">${esc(f.label)}${sifirla}</label><span class="cark-sayi"><b>${carkListe.length}</b> / ${max} dilim</span></div>
    <div class="cark-ekle">${CARK_TUR.map(([t, ad, ik]) => `<button class="kucuk-buton" data-cark-ekle="${t}" ${dolu ? 'disabled' : ''}>${ikon('plus', 13)}${ikon(ik, 14)}${esc(ad)}</button>`).join('')}</div>
    <div class="cark-govde">
      <div class="cark-onizleme"><canvas id="carkTuval" width="560" height="560" aria-label="Çark önizlemesi" role="img"></canvas><span class="cark-ok" aria-hidden="true"></span></div>
      <div class="cark-liste">
        ${carkListe.map((d, i) => `<div class="cark-satir" data-i="${i}">
          <input type="color" class="cs-renk" value="${d.renk}" aria-label="Dilim rengi" title="Dilim rengi">
          ${d.tur === 'coin'
            ? `<div class="cs-ana cs-coin"><input type="number" class="cs-miktar" min="1" max="1000000" value="${d.miktar}" aria-label="Coin miktarı"><span>coin</span></div>`
            : `<input type="text" class="cs-ana cs-ad" maxlength="40" value="${esc(d.ad)}" placeholder="${d.tur === 'odul' ? 'Ör. Yayıncı şarkı söyler' : esc(carkAd(d))}" aria-label="Ödül adı">`}
          <button class="sade kucuk-buton cs-sil" title="Dilimi sil" aria-label="Dilimi sil" ${carkListe.length <= 2 ? 'disabled' : ''}>${ikon('trash-2', 14)}</button>
          <select class="cs-tur" aria-label="Dilim türü">${CARK_TUR.map(([t, ad]) => `<option value="${t}" ${t === d.tur ? 'selected' : ''}>${esc(ad)}</option>`).join('')}</select>
          <label class="cs-ag"><span>Ağırlık</span><input type="number" class="cs-agirlik" min="0" max="1000" value="${d.agirlik}"></label>
          <span class="cs-sans" title="Çıkma ihtimali"></span>
        </div>`).join('')}
      </div>
    </div>
    <div class="yardim">Ağırlık büyüdükçe dilim daha sık çıkar; yanındaki yüzde, dilimin çıkma ihtimalini gösterir. Coin dilimi coin'i otomatik verir, "Tekrar çevir" bedava bir tur daha verir, "Boş" hiçbir şey vermez. Özel ödülleri sen yerine getirirsin. En az 2, en fazla ${max} dilim.</div>
  </div>`;
}
function carkGuncelle() {
  const tv = $('carkTuval'); if (!tv) return;
  const top = carkListe.reduce((a, d) => a + (d.agirlik > 0 ? d.agirlik : 0), 0) || 1;
  document.querySelectorAll('.cark-satir').forEach(r => { const d = carkListe[+r.dataset.i]; r.querySelector('.cs-sans').textContent = d.agirlik > 0 ? '%' + (d.agirlik / top * 100).toFixed(d.agirlik / top < 0.1 ? 1 : 0) : '—'; });
  const l = carkListe.filter(d => d.agirlik > 0);
  const ctx = tv.getContext('2d'), W = tv.width, r = W / 2 - 14, c = W / 2;
  ctx.clearRect(0, 0, W, W);
  if (!l.length) return;
  const dil = Math.PI * 2 / l.length;
  l.forEach((d, i) => {
    const a = -Math.PI / 2 + i * dil;
    ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, r, a, a + dil); ctx.closePath();
    ctx.fillStyle = d.renk; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 3; ctx.stroke();
    const orta = a + dil / 2, ters = Math.cos(orta) < -0.01;
    ctx.save(); ctx.translate(c, c); ctx.rotate(ters ? orta + Math.PI : orta);
    ctx.font = `800 ${l.length > 12 ? 20 : 24}px Inter, sans-serif`; ctx.textAlign = ters ? 'left' : 'right'; ctx.textBaseline = 'middle';
    let t = (window.ChatparkCevir || (x => x))(carkAd(d)); const enFazla = r * 0.66, x = ters ? -(r - 20) : r - 20;
    while (t.length > 3 && ctx.measureText(t).width > enFazla) t = t.slice(0, -2).trimEnd() + '…';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(t, x, 0);
    ctx.fillStyle = '#fff'; ctx.fillText(t, x, 0); ctx.restore();
  });
  ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.lineWidth = 10; ctx.strokeStyle = '#11131a'; ctx.stroke();
  ctx.beginPath(); ctx.arc(c, c, 34, 0, Math.PI * 2); ctx.fillStyle = '#11131a'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffcc3d'; ctx.stroke();
}
function carkKaydet(yeniden) {
  clearTimeout(carkZaman);
  const gonderil = () => ayarGonder({ [carkAnahtar]: carkListe.map(d => d.tur === 'coin' ? { tur: 'coin', miktar: d.miktar, agirlik: d.agirlik, renk: d.renk } : { tur: d.tur, ad: d.ad || carkAd(d), agirlik: d.agirlik, renk: d.renk }) }, yeniden);
  if (yeniden) gonderil(); else carkZaman = setTimeout(gonderil, 400);
}
$('oyunAyarlar').addEventListener('click', e => {
  const ek = e.target.closest('[data-cark-ekle]');
  if (ek && carkListe.length < 16) {
    const t = ek.dataset.carkEkle, kullanilan = new Set(carkListe.map(d => d.renk));
    const renk = CARK_RENK.find(x => !kullanilan.has(x)) || CARK_RENK[carkListe.length % CARK_RENK.length];
    carkListe.push({ tur: t, ad: t === 'tekrar' ? 'Tekrar çevir' : t === 'bos' ? 'Boş' : t === 'odul' ? 'Yeni ödül' : '', miktar: 50, agirlik: 5, renk });
    carkKaydet(true);
    setTimeout(() => { const s = document.querySelector('.cark-satir:last-child .cs-ad, .cark-satir:last-child .cs-miktar'); if (s) { s.focus(); s.select && s.select(); } }, 30);
    return;
  }
  const sil = e.target.closest('.cs-sil');
  if (sil && carkListe.length > 2) { carkListe.splice(+sil.closest('.cark-satir').dataset.i, 1); carkKaydet(true); }
});
$('oyunAyarlar').addEventListener('input', e => {
  const r = e.target.closest('.cark-satir'); if (!r) return;
  const d = carkListe[+r.dataset.i]; if (!d) return;
  if (e.target.classList.contains('cs-renk')) d.renk = e.target.value;
  else if (e.target.classList.contains('cs-ad')) d.ad = e.target.value;
  else if (e.target.classList.contains('cs-miktar')) d.miktar = Math.max(1, Math.round(Number(e.target.value) || 1));
  else if (e.target.classList.contains('cs-agirlik')) d.agirlik = Math.max(0, Number(e.target.value) || 0);
  else return;
  carkGuncelle(); carkKaydet(false);
});
$('oyunAyarlar').addEventListener('change', e => {
  if (!e.target.classList.contains('cs-tur')) return;
  const d = carkListe[+e.target.closest('.cark-satir').dataset.i]; if (!d) return;
  d.tur = e.target.value;
  if (d.tur === 'tekrar') d.ad = 'Tekrar çevir'; else if (d.tur === 'bos') d.ad = 'Boş'; else if (d.tur === 'odul' && /^(Tekrar çevir|Boş)$/.test(d.ad)) d.ad = '';
  carkKaydet(true);
});


// ---------- Widget galerisi ----------
const WIDGET_BAGLANTI = [
  { id: '_cark', name: 'Şans Çarkı', description: 'İzleyiciler bir komutla çarkı çevirsin; ödüller ve dilimler tamamen senin elinde.', ikon: 'refresh-cw', git: () => sayfaAc('oyun', 'cark') },
  { id: '_odul', name: 'Sadakat Ödülleri', description: 'İzleyiciler kanal puanlarıyla ses, oyun ödülleri ve daha fazlasını alsın.', ikon: 'gem', git: () => sayfaAc('puanlar') }
];
let widgetFiltre = 'hepsi';
function widgetGaleriCiz() {
  const q = String($('widgetAra').value || '').toLocaleLowerCase('tr');
  const cv = t => (window.ChatparkCevir ? window.ChatparkCevir(t) : t);
  const uyar = w => !q || [w.name, w.description].some(t => String(t).toLocaleLowerCase('tr').includes(q) || String(cv(t)).toLocaleLowerCase('tr').includes(q));
  const liste = durum.games.filter(g => g.widget && !g.gizli).concat(WIDGET_BAGLANTI)
    .filter(w => widgetFiltre === 'hepsi' || w.enabled).filter(uyar)
    .sort((a, b) => cv(a.name).localeCompare(cv(b.name), window.CHATPARK_DIL === 'en' ? 'en' : 'tr'));
  $('widgetIzgara').innerHTML = liste.length ? liste.map(w => `
    <button class="widget-kart${w.enabled ? ' acik' : ''}" data-widget="${w.id}">
      ${w.enabled ? '<span class="widget-rozet">AÇIK</span>' : ''}
      <span class="widget-simge">${ikon(w.ikon || 'layout-grid', 22)}</span>
      <b>${esc(w.name)}</b>
      <span class="widget-aciklama">${esc(w.description || '')}</span>
      ${w.beta ? '<span class="widget-beta">BETA</span>' : ''}
    </button>`).join('') : '<p class="aciklama">Aramana uyan widget yok.</p>';
}
$('widgetAra').addEventListener('input', widgetGaleriCiz);
$('widgetFiltre').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; widgetFiltre = b.dataset.f; $('widgetFiltre').querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); widgetGaleriCiz(); };
$('widgetIzgara').onclick = e => {
  const k = e.target.closest('[data-widget]'); if (!k) return;
  const ozel = WIDGET_BAGLANTI.find(x => x.id === k.dataset.widget);
  if (ozel) ozel.git(); else sayfaAc('oyun', k.dataset.widget);
};
$('oyunSkor').addEventListener('click', e => {
  const b = e.target.closest('[data-panel-aksiyon]'); if (!b) return;
  let veri = null; try { veri = JSON.parse(b.dataset.panelVeri); } catch (_) {}
  gonder({ t: 'gameAction', id: seciliOyun, action: b.dataset.panelAksiyon, data: veri });
});

$('widgetTest').onclick = e => {
  const b = e.target.closest('[data-olay]'); if (!b) return;
  const adlar = ['deniz', 'elif', 'kaan', 'zeynep', 'mert', 'ayse', 'burak', 'selin'], ad = adlar[Math.floor(Math.random() * adlar.length)] + Math.floor(Math.random() * 90 + 10);
  const o = b.dataset.olay;
  if (o === 'takip') gonder({ t: 'kickOlayTest', tip: 'takip', ev: { name: ad } });
  if (o === 'abone') gonder({ t: 'kickOlayTest', tip: 'sub', ev: { names: [ad], gifter: null, adet: 1 } });
  if (o === 'hediye') gonder({ t: 'kickOlayTest', tip: 'sub', ev: { names: ['a1', 'a2', 'a3', 'a4', 'a5'], gifter: ad, adet: 5 } });
  if (o === 'raid') gonder({ t: 'kickOlayTest', tip: 'raid', ev: { name: ad, izleyici: 25 + Math.floor(Math.random() * 80) } });
  if (o === 'chat') gonder({ t: 'testChat', name: ad, text: ['Selam herkese 👋', 'Bu yayın efsane 🔥🔥', 'GG [emote:37226:KEKW]', 'Hahaha 😂😂'][Math.floor(Math.random() * 4)] });
};

// ---------- Sohbet botu (BotRix benzeri) ----------
const BOT_FILTRE = [
  { id: 'buyukHarf', ad: 'Büyük harf koruması', aciklama: 'İzleyicilerin büyük harf spamı göndermesini sınırla', esik: 'Mesaj başına izin verilen büyük harf' },
  { id: 'link', ad: 'Link koruması', aciklama: 'Link içeren mesajları sil' },
  { id: 'emoji', ad: 'Emoji koruması', aciklama: 'Aşırı emoji içeren mesajları sil', esik: 'Mesaj başına izin verilen emote' },
  { id: 'sembol', ad: 'Sembol koruması', aciklama: 'Aşırı sembol içeren mesajları sil', esik: 'Mesaj başına izin verilen sembol' },
  { id: 'kufur', ad: 'Küfür/argo koruması', aciklama: 'Hazır Türkçe liste ve kendi kelimelerin; kaçış yazımları (s.i.k, s1k) da yakalanır', anahtarsiz: true },
  { id: 'spam', ad: 'Spam koruması', aciklama: 'Aynı mesajı kısa sürede tekrar tekrar yazanları durdur' }
];
const BOT_CEZA = [['uyari', 'Sadece uyarı mesajı'], ['sil', 'Mesajı sil'], ['silUyari', 'Sil + uyarı mesajı'], ['timeout', 'Timeout'], ['timeoutUyari', 'Timeout + uyarı mesajı'], ['ban', 'Ban']];
const BOT_SURE = [[1, '1 dk'], [5, '5 dk'], [10, '10 dk'], [30, '30 dk'], [60, '1 sa'], [360, '6 sa'], [1440, '1 gün'], [10080, '1 hafta']];
let botSekme = 'moderasyon';
const bot = () => durum.sohbetBotu || { acik: false, moderasyon: {} };
function botGonder(yol, deger) { gonder({ t: 'sohbetBotu', yol, deger }); }

function sohbetBotuCiz() {
  const B = bot();
  $('botAcik').checked = !!B.acik;
  const eksik = B.izinEksik || [];
  $('botIzin').classList.toggle('gizli', !eksik.length);
  if (eksik.length) $('botIzin').innerHTML = `${ikon('triangle-alert', 16)}<span>Mesaj silme ve timeout için Kick'ten yeni izin gerekiyor. Hesap menüsünden <b>çıkış yapıp tekrar giriş yap</b>. O zamana kadar bot sadece uyarı mesajı yazabilir.</span>`;
  document.querySelectorAll('#botSekmeler [data-bot-sekme]').forEach(b => b.classList.toggle('secili', b.dataset.botSekme === botSekme));
  const olaySek = botSekme === 'olaylar';
  $('botOlaylar').classList.toggle('gizli', !olaySek); $('botIcerik').classList.toggle('gizli', olaySek);
  if (olaySek) return;
  if (botSekme === 'komutlar') return komutlarCiz();
  if (botSekme === 'zamanlayicilar') return zamanlarCiz();
  if (botSekme === 'ekstralar') return ekstralarCiz();
  if (botSekme === 'isim') return isimCiz();
  $('botIcerik').innerHTML = `<div class="bot-liste${B.acik ? '' : ' kapali'}">` + BOT_FILTRE.map(f => {
    const F = (B.moderasyon || {})[f.id] || {}, acik = f.anahtarsiz ? true : !!F.acik;
    return `<div class="bot-satir">
      <div><b>${esc(f.ad)}</b><span>${esc(f.aciklama)}</span></div>
      <button class="bot-ayarla" data-bot-ayarla="${f.id}" ${acik ? '' : 'disabled'}>Ayarla</button>
      ${f.anahtarsiz ? '' : `<label class="anahtar"><input type="checkbox" data-bot-filtre="${f.id}" ${F.acik ? 'checked' : ''}><span></span></label>`}
    </div>`;
  }).join('') + `<div class="bot-satir bot-kademe"><div><b>Kademeli ceza</b><span>${(B.kademeli || {}).acik ? esc(((B.kademeli || {}).adimlar || []).map((a, i) => `${i + 1}. ${kademeAd(a)}`).join(' → ')) + ` · ${(B.kademeli || {}).pencere || 30} dk içinde` : 'Kapalı: her filtre kendi cezasını uygular'}</span></div>
      <button class="bot-ayarla" data-bot-kademe>Ayarla</button><label class="anahtar"><input type="checkbox" data-bot-kademe-ac ${(B.kademeli || {}).acik ? 'checked' : ''}><span></span></label></div>` + '</div>' + baskinKart(B);
}
// Baskın koruması: sohbet botunun ana anahtarından bağımsız çalışır
function baskinKart(B) {
  const K = B.baskin || {}, k = B.koruma;
  const kalan = k ? Math.max(1, Math.ceil((k.bitis - Date.now()) / 60000)) : 0;
  return `<div class="bot-liste baskin-kart${k ? ' koruma-acik' : ''}"><div class="bot-satir">
    <div><b>${ikon('shield-check', 16)} Baskın koruması</b><span>${k ? `Şu an açık: ${esc(k.neden)} · ${k.silinen} mesaj silindi · ${kalan} dk kaldı` : K.acik ? `Kısa sürede ${K.yeniKisi} yeni hesap ya da aynı mesajı yazan ${K.ayniMesaj} kişi gelirse ${K.sure} dakika boyunca yeni gelenlerin mesajları silinir.` : 'Kapalı. Açınca ani hesap baskınlarında chat kendini korur. Sohbet botu kapalıyken de çalışır.'}</span></div>
    ${k ? `<button class="bot-ayarla" data-baskin-islem="bitir">Şimdi kapat</button>` : `<button class="bot-ayarla" data-baskin-islem="baslat" title="Korumayı hemen başlat">Şimdi başlat</button>`}
    <button class="bot-ayarla" data-baskin-ayar>Ayarla</button><label class="anahtar"><input type="checkbox" data-baskin-ac ${K.acik ? 'checked' : ''}><span></span></label></div></div>`;
}
function baskinAyarAc() {
  const K = { ...(bot().baskin || {}) };
  const sec = (id, l, v, birim) => `<select id="${id}">${l.map(n => `<option value="${n}" ${n === Number(v) ? 'selected' : ''}>${n} ${birim}</option>`).join('')}</select>`;
  pencere('Baskın koruması', `<p class="aciklama">Kısa sürede çok sayıda yeni hesap gelir ya da birçok kişi aynı mesajı yazarsa koruma kendiliğinden açılır. Açıkken o sırada ilk kez yazan hesapların ve toplu aynı mesajların yazdıkları silinir. Moderatörler, VIP'ler, aboneler ve daha önce sohbete yazmış izleyiciler etkilenmez.</p>
    <div class="bp-iki"><div class="bp-kutu"><label for="bkYeni">Yeni hesap sayısı</label>${sec('bkYeni', [4, 6, 8, 10, 15, 20, 30], K.yeniKisi, 'kişi')}</div>
    <div class="bp-kutu"><label for="bkPencere">Bu süre içinde</label>${sec('bkPencere', [10, 20, 30, 60], K.pencere, 'sn')}</div></div>
    <div class="bp-iki"><div class="bp-kutu"><label for="bkAyni">Aynı mesajı yazan</label>${sec('bkAyni', [3, 4, 5, 8, 10], K.ayniMesaj, 'kişi')}</div>
    <div class="bp-kutu"><label for="bkSure">Koruma süresi</label>${sec('bkSure', [2, 5, 10, 15, 30], K.sure, 'dakika')}</div></div>
    <div class="bp-kutu"><label for="bkCeza">Ne yapılsın</label><select id="bkCeza"><option value="sil" ${K.ceza !== 'timeout' ? 'selected' : ''}>Mesajı sil</option><option value="timeout" ${K.ceza === 'timeout' ? 'selected' : ''}>Mesajı sil ve kısa süre sustur</option></select></div>
    <div class="bp-kutu"><label for="bkTimeout">Susturma süresi</label>${sec('bkTimeout', [1, 5, 10, 30], K.timeoutDk, 'dakika')}</div>
    <label class="bp-onay"><input type="checkbox" id="bkMesaj" ${K.mesaj !== false ? 'checked' : ''}> Koruma açılınca ve kapanınca bot chat'e yazsın</label>`, () => {
    botGonder('baskin', { acik: true, yeniKisi: Number($('bkYeni').value), pencere: Number($('bkPencere').value), ayniMesaj: Number($('bkAyni').value), sure: Number($('bkSure').value), ceza: $('bkCeza').value, timeoutDk: Number($('bkTimeout').value), mesaj: $('bkMesaj').checked });
  });
}
const kademeAd = a => { const c = (BOT_CEZA.find(x => x[0] === a.ceza) || [])[1] || a.ceza; return /timeout/i.test(a.ceza) ? `${c.replace(' + uyarı mesajı', '')} ${(BOT_SURE.find(x => x[0] === Number(a.sure)) || [0, a.sure + ' dk'])[1]}` : c; };
function kademeAc() {
  const K = JSON.parse(JSON.stringify(bot().kademeli || { acik: true, pencere: 30, adimlar: [] }));
  const satir = (a, i) => `<div class="bp-iki" data-kademe="${i}"><div class="bp-kutu"><label>${i + 1}. ihlal</label><select data-k="ceza">${BOT_CEZA.map(([v, ad]) => `<option value="${v}" ${v === a.ceza ? 'selected' : ''}>${esc(ad)}</option>`).join('')}</select></div>
    <div class="bp-kutu"><label>Süre</label><select data-k="sure">${BOT_SURE.map(([v, ad]) => `<option value="${v}" ${v === Number(a.sure) ? 'selected' : ''}>${esc(ad)}</option>`).join('')}</select></div></div>`;
  while (K.adimlar.length < 3) K.adimlar.push({ ceza: 'timeoutUyari', sure: 10 });
  pencere('Kademeli ceza', `<p class="aciklama">Açıkken bir izleyici kurallara takıldıkça ceza artar. Sayaç, son ihlalden belirli bir süre sonra sıfırlanır. Modlar ve sen her zaman muafsınız.</p>
    ${K.adimlar.slice(0, 3).map(satir).join('')}
    <div class="bp-kutu"><label for="kdPencere">Sayaç kaç dakika içinde sayılsın</label><select id="kdPencere">${[10, 30, 60, 120, 360, 1440].map(n => `<option value="${n}" ${n === Number(K.pencere) ? 'selected' : ''}>${n < 60 ? n + ' dk' : n / 60 + ' sa'}</option>`).join('')}</select></div>`, () => {
    const adimlar = [...$('botPerde').querySelectorAll('[data-kademe]')].map(r => ({ ceza: r.querySelector('[data-k="ceza"]').value, sure: Number(r.querySelector('[data-k="sure"]').value) }));
    botGonder('kademeli', { acik: true, adimlar, pencere: Number($('kdPencere').value) });
  });
}
$('botAcik').onchange = e => botGonder('acik', e.target.checked);
$('botSekmeler').onclick = e => { const b = e.target.closest('[data-bot-sekme]'); if (!b) return; botSekme = b.dataset.botSekme; sohbetBotuCiz(); };
$('botIcerik').addEventListener('change', e => { const c = e.target.closest('[data-bot-filtre]'); if (c) botGonder('moderasyon.' + c.dataset.botFiltre, { acik: c.checked }); if (e.target.matches('[data-bot-kademe-ac]')) botGonder('kademeli', { acik: e.target.checked }); if (e.target.matches('[data-baskin-ac]')) botGonder('baskin', { acik: e.target.checked }); });
$('botIcerik').addEventListener('click', e => { const b = e.target.closest('[data-bot-ayarla]'); if (b) botAyarAc(b.dataset.botAyarla); if (e.target.closest('[data-bot-kademe]')) kademeAc(); if (e.target.closest('[data-baskin-ayar]')) baskinAyarAc(); const bi = e.target.closest('[data-baskin-islem]'); if (bi) botGonder('baskin', { islem: bi.dataset.baskinIslem }); });

function botAyarAc(id) {
  const f = BOT_FILTRE.find(x => x.id === id), F = JSON.parse(JSON.stringify((bot().moderasyon || {})[id] || {}));
  F.muaf = F.muaf || {};
  const timeoutlu = c => c === 'timeout' || c === 'timeoutUyari';
  const varsayilanMesaj = (bot().varsayilanMesaj || {})[id] || '';
  const esikSecenek = Array.from({ length: 50 }, (_, i) => i + 1);
  $('botPerde').innerHTML = `<div class="rehber bot-pencere" role="dialog" aria-modal="true" aria-label="${esc(f.ad)}">
    <div class="bp-bas"><h2>${id === 'kufur' ? 'Küfür/argo kelimelerini engelle' : 'Gelişmiş moderasyon - ' + esc(f.ad)}</h2><button class="sade" id="bpKapat" aria-label="Kapat">${ikon('x', 18)}</button></div>
    <div class="bp-govde">
      ${id === 'kufur' ? `<div class="bp-bilgi">${ikon('shield-check', 16)}<span>Uygunsuz kelime koruması, sohbeti güvenli tutmak için tasarlanmıştır. Gelen mesajlarda kelimeler aranır ve eşleşme bulunursa gerekli işlem yapılır.</span></div>
        <div class="bp-kutu"><label for="bpKelime">Yasaklı kelimeler:</label><textarea id="bpKelime" rows="4" placeholder="Her satıra bir kelime ya da ifade">${esc((F.kelimeler || []).join('\n'))}</textarea><small>Büyük/küçük harf ve Türkçe karakter farkı gözetilmez.</small></div>` : ''}
      <div class="bp-iki">
        <div class="bp-kutu"><label for="bpCeza">İhlal durumunda <span title="Timeout: kişi belirlediğin süre boyunca yazamaz. Ban: kalıcı olarak engellenir. Silme ve timeout'ta ihlal eden mesaj da silinir.">${ikon('info', 14)}</span></label>
          <select id="bpCeza">${BOT_CEZA.map(([v, a]) => `<option value="${v}" ${v === F.ceza ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
        <div class="bp-kutu"><label for="bpSure">Timeout süresi</label>
          <select id="bpSure" ${timeoutlu(F.ceza) ? '' : 'disabled'}>${BOT_SURE.map(([v, a]) => `<option value="${v}" ${v === Number(F.sure) ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
      </div>
      <div class="bp-kutu"><label class="bp-onay"><input type="checkbox" id="bpOzel" ${F.ozelMesaj ? 'checked' : ''}> Özel mesaj</label>
        <div id="bpMesajAlan" class="${F.ozelMesaj ? '' : 'gizli'}"><textarea id="bpMesaj" rows="2" maxlength="300" placeholder="${esc(varsayilanMesaj)}">${esc(F.mesaj || '')}</textarea><small>{isim} ve {sure} kullanabilirsin. Boş bırakırsan: ${esc(varsayilanMesaj)}</small></div></div>
      ${id === 'kufur' ? `<div class="bp-iki"><div class="bp-kutu"><label for="bpHazir">Hazır Türkçe liste</label><select id="bpHazir">${[['yok', 'Kullanma'], ['agir', 'Sadece ağır küfürler'], ['genis', 'Ağır küfür + yaygın hakaret']].map(([v, a]) => `<option value="${v}" ${v === (F.hazir || 'yok') ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
        <div class="bp-kutu"><label class="bp-onay" style="margin-top:22px"><input type="checkbox" id="bpKacis" ${F.kacis ? 'checked' : ''}> Kaçış yazımlarını da yakala (s.i.k, s1k, siiik)</label></div></div>` : ''}
      ${id === 'spam' ? `<div class="bp-iki"><div class="bp-kutu"><label for="bpTekrar">Aynı mesaj kaç kez</label><select id="bpTekrar">${[2, 3, 4, 5].map(n => `<option ${n === Number(F.tekrar) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="bp-kutu"><label for="bpSaniye">Kaç saniye içinde</label><select id="bpSaniye">${[15, 30, 60, 120].map(n => `<option value="${n}" ${n === Number(F.saniye) ? 'selected' : ''}>${n} sn</option>`).join('')}</select></div></div>` : ''}
      ${f.esik ? `<div class="bp-kutu"><label for="bpEsik">${esc(f.esik)}</label><select id="bpEsik">${esikSecenek.map(n => `<option ${n === Number(F.esik) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : ''}
      ${id === 'link' ? `<div class="bp-kutu"><label for="bpAlan">İzin verilen alan adları</label><small>Örnek: tiktok.com, youtube.com (maks. 5).</small><input id="bpAlan" value="${esc((F.izinli || []).join(', '))}"></div>` : ''}
      <div class="bp-kutu"><label>Filtreden muaf roller</label>
        <div class="bp-roller"><button class="secili" disabled>${ikon('check', 14)}Moderatör</button>${[['og', 'OG'], ['vip', 'VIP'], ['abone', 'Abone']].map(([r, a]) => `<button data-rol="${r}" class="${F.muaf[r] ? 'secili' : ''}">${F.muaf[r] ? ikon('check', 14) : '<i class="bp-kare"></i>'}${a}</button>`).join('')}</div>
        <small class="bp-not">Moderatörler bu filtreden her zaman muaftır.</small></div>
    </div>
    <div class="bp-alt"><button class="kick-buton" id="bpOnayla">Onayla</button></div>
  </div>`;
  $('botPerde').classList.remove('gizli');
  const kapat = () => $('botPerde').classList.add('gizli');
  $('bpKapat').onclick = kapat;
  $('bpCeza').onchange = e => { $('bpSure').disabled = !timeoutlu(e.target.value); };
  $('bpOzel').onchange = e => $('bpMesajAlan').classList.toggle('gizli', !e.target.checked);
  $('botPerde').querySelector('.bp-roller').onclick = e => {
    const b = e.target.closest('[data-rol]'); if (!b) return;
    F.muaf[b.dataset.rol] = !F.muaf[b.dataset.rol];
    b.classList.toggle('secili', F.muaf[b.dataset.rol]);
    b.innerHTML = (F.muaf[b.dataset.rol] ? ikon('check', 14) : '<i class="bp-kare"></i>') + b.textContent;
  };
  $('bpOnayla').onclick = () => {
    const d = { ceza: $('bpCeza').value, sure: Number($('bpSure').value), ozelMesaj: $('bpOzel').checked, mesaj: $('bpMesaj').value, muaf: F.muaf };
    if ($('bpEsik')) d.esik = Number($('bpEsik').value);
    if ($('bpAlan')) d.izinli = $('bpAlan').value.split(/[,\s]+/).map(x => x.trim()).filter(Boolean).slice(0, 5);
    if ($('bpKelime')) d.kelimeler = $('bpKelime').value.split(/\n|,/).map(x => x.trim()).filter(Boolean);
    if ($('bpHazir')) { d.hazir = $('bpHazir').value; d.kacis = $('bpKacis').checked; }
    if ($('bpTekrar')) { d.tekrar = Number($('bpTekrar').value); d.saniye = Number($('bpSaniye').value); }
    botGonder('moderasyon.' + id, d); kapat(); kaydedildiGoster();
  };
}
$('botPerde').addEventListener('click', e => { if (e.target.id === 'botPerde') $('botPerde').classList.add('gizli'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('botPerde').classList.add('gizli'); });


// ---------- Sohbet botu › Komutlar ----------
const BOT_ROL = [['herkes', 'Herkes'], ['vip', 'VIP'], ['abone', 'Abone'], ['mod', 'Moderatör'], ['sahip', 'Sahip']];
const BOT_ERISIM = [['her', 'Her zaman'], ['canli', 'Sadece yayındayken'], ['kapali', 'Sadece yayın kapalıyken']];
const BOT_BEKLEME = [0, 3, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600];
const rolAd = r => (BOT_ROL.find(x => x[0] === r) || BOT_ROL[0])[1];
const saniyeAd = n => n === 0 ? 'Yok' : n < 60 ? n + ' sn' : n < 3600 ? n / 60 + ' dk' : n / 3600 + ' sa';
const degiskenVurgu = t => esc(t).replace(/\$\((\w+(?:\s+-?\d+\s*-\s*-?\d+)?)\)/g, '<span class="bot-degisken">$($1)</span>');
let komutAlt = 'benim', komutAra = '';
function islemGonder(m) { gonder({ t: 'sohbetBotuIslem', ...m }); }

function komutlarCiz() {
  const B = bot(), q = komutAra.toLocaleLowerCase('tr');
  const ust = `<div class="bot-alt-sekme"><button data-komut-alt="benim" class="${komutAlt === 'benim' ? 'secili' : ''}">Komutlarım</button><button data-komut-alt="varsayilan" class="${komutAlt === 'varsayilan' ? 'secili' : ''}">Varsayılan</button></div>
    <div class="bot-arac"><input type="search" id="komutAra" placeholder="Ara..." value="${esc(komutAra)}" aria-label="Komut ara">${komutAlt === 'benim' ? `<span class="bot-bos"></span><button class="kick-buton" id="komutEkle">${ikon('plus', 16)}Ekle</button>` : ''}</div>`;
  if (komutAlt === 'varsayilan') {
    const l = (B.varsayilan || []).filter(k => !q || (k.komut + ' ' + k.mesaj).toLocaleLowerCase('tr').includes(q));
    $('botIcerik').innerHTML = ust + `<table class="bot-tablo"><thead><tr><th>Komut</th><th>Mesaj</th><th>Rol</th><th>Etkin</th><th>Ayarlar</th></tr></thead><tbody>` +
      l.map(k => `<tr><td class="bt-komut">${esc(k.komut)}</td><td>${degiskenVurgu(k.mesaj)}${k.ikiMesaj ? `<br>${degiskenVurgu(k.mesaj2)}` : ''}<small>${esc(k.aciklama)}</small></td><td>${esc(rolAd(k.rol))}</td>
        <td><label class="anahtar"><input type="checkbox" data-varsayilan-acik="${k.id}" ${k.acik ? 'checked' : ''}><span></span></label></td>
        <td><button class="sade kucuk-buton" data-varsayilan-duzenle="${k.id}" aria-label="Düzenle">${ikon('pencil', 15)}</button></td></tr>`).join('') + '</tbody></table>';
  } else {
    const l = (B.komutlar || []).filter(k => !q || (k.komut + ' ' + k.mesaj).toLocaleLowerCase('tr').includes(q));
    $('botIcerik').innerHTML = ust + (l.length ? `<table class="bot-tablo"><thead><tr><th>Komut</th><th>Mesaj</th><th>Puanlar</th><th>Erişim</th><th>İzin verilen roller</th><th>Ayarlar</th></tr></thead><tbody>` +
      l.map(k => `<tr><td class="bt-komut" data-cevirme>${esc(k.komut)}${(k.takma || []).length ? `<small>${esc(k.takma.join(', '))}</small>` : ''}</td><td data-cevirme>${degiskenVurgu(k.mesaj)}</td><td>${k.fiyat || 0}</td><td>${esc((BOT_ERISIM.find(x => x[0] === k.erisim) || BOT_ERISIM[0])[1])}${k.tetik === 'kelime' ? '<small>anahtar kelime</small>' : ''}</td>
        <td>${ikon('users', 14)} ${esc(rolAd(k.rol))}</td><td class="bt-ayar"><button class="sade kucuk-buton" data-komut-duzenle="${k.id}" aria-label="Düzenle">${ikon('pencil', 15)}</button><button class="sade kucuk-buton tehlike-yazi" data-komut-sil="${k.id}" aria-label="Sil">${ikon('trash-2', 15)}</button></td></tr>`).join('') + '</tbody></table>'
      : `<div class="bot-yakinda">${ikon('message-square', 22)}<b>${q ? 'Aramana uyan komut yok' : 'Henüz komutun yok'}</b><span>"Ekle"ye basıp !discord, !instagram gibi kendi komutlarını oluştur. Mod'lar sohbetten !addcom ile de ekleyebilir.</span></div>`);
  }
  const ara = $('komutAra'); ara.oninput = () => { komutAra = ara.value; const pos = ara.selectionStart; komutlarCiz(); const y = $('komutAra'); y.focus(); y.setSelectionRange(pos, pos); };
  if ($('komutEkle')) $('komutEkle').onclick = () => komutPenceresi(null);
}
$('botIcerik').addEventListener('click', async e => {
  const alt = e.target.closest('[data-komut-alt]'); if (alt) { komutAlt = alt.dataset.komutAlt; komutAra = ''; komutlarCiz(); return; }
  const d = e.target.closest('[data-komut-duzenle]'); if (d) return komutPenceresi((bot().komutlar || []).find(k => k.id === d.dataset.komutDuzenle));
  const sl = e.target.closest('[data-komut-sil]'); if (sl) { const k = (bot().komutlar || []).find(x => x.id === sl.dataset.komutSil); if (k && await onay(`${k.komut} komutu silinsin mi?`)) islemGonder({ islem: 'komutSil', id: k.id }); return; }
  const vd = e.target.closest('[data-varsayilan-duzenle]'); if (vd) return varsayilanPenceresi((bot().varsayilan || []).find(k => k.id === vd.dataset.varsayilanDuzenle));
  const zd = e.target.closest('[data-zaman-duzenle]'); if (zd) return zamanPenceresi((bot().zamanlayicilar || []).find(z => z.id === zd.dataset.zamanDuzenle));
  const zs = e.target.closest('[data-zaman-sil]'); if (zs) { if (await onay('Bu zamanlayıcı silinsin mi?')) islemGonder({ islem: 'zamanSil', id: zs.dataset.zamanSil }); return; }
  const ek = e.target.closest('[data-ekstra]'); if (ek) return ekstraPenceresi(ek.dataset.ekstra);
});
$('botIcerik').addEventListener('change', e => {
  const v = e.target.closest('[data-varsayilan-acik]'); if (v) islemGonder({ islem: 'varsayilan', id: v.dataset.varsayilanAcik, veri: { acik: v.checked } });
  const z = e.target.closest('[data-zaman-acik]'); if (z) islemGonder({ islem: 'zamanKaydet', id: z.dataset.zamanAcik, veri: { acik: z.checked } });
  const x = e.target.closest('[data-ekstra-acik]'); if (x) ekstraAnahtar(x.dataset.ekstraAcik, x.checked);
});

// Tarayıcının gri "Tamam / İptal" kutusu yerine panelin kendi görünümünde onay penceresi.
// onay('"Abone" silinsin mi? Ses sayfasından da kalkar.') → Promise<boolean>
// İlk soru işaretine kadarı başlık, kalanı açıklama olur; silme / kaldırma gibi işlemlerde düğme kırmızıdır.
let onayAcik = null;
function onay(mesaj, o = {}) {
  if (onayAcik) onayAcik(false);
  // soru cümlesi başlık olur, diğer cümleler açıklama: "Bu ... silinecek. Geri alınamaz. Sıfırlansın mı?" → başlık "Sıfırlansın mı?"
  // Tür, düğme ve simge Türkçe asıl metinden seçilir; ekranda gösterilen metin seçili dile çevrilir.
  const bol = t => { const c = t.match(/[^.?!]+[.?!]*/g) || [t], q = c.findIndex(x => x.includes('?')); return { bas: (q >= 0 ? c[q] : t).trim(), ack: q >= 0 ? c.filter((_, k) => k !== q).join('').trim() : '' }; };
  const ham = String(mesaj || ''), cev = window.ChatparkCevir || (t => t), gor = bol(String(cev(ham))), asil = bol(ham);
  const baslik = o.baslik || gor.bas, aciklama = o.aciklama != null ? o.aciklama : gor.ack;
  const tur = /silin|silecek|kaldırıl|banlan|sıfırlan|geri alınamaz|çıkış yapıl|reddedil|kapatıl/.test(ham.toLocaleLowerCase('tr')) ? 'tehlike' : 'normal';
  // düğme ve simge önce sorunun kendisine göre seçilir ("…silinecek… Sıfırlansın mı?" → Sıfırla)
  const ESLES = [[/silin|silecek/, 'Sil', 'trash-2'], [/kaldırıl/, 'Kaldır', 'trash-2'], [/banlan/, 'Banla', 'ban'], [/sıfırlan|varsayılana dön/, 'Sıfırla', 'rotate-ccw'], [/çıkış yapıl/, 'Çıkış yap', 'log-out'], [/reddedil/, 'Reddet', 'x'], [/kapatıl/, 'Kapat', 'power'], [/yenilen|oluşturul/, 'Yenile', 'rotate-ccw'], [/kurul|güncellen/, 'Güncelle', 'download']];
  const bul = t => ESLES.find(([r]) => r.test(t.toLocaleLowerCase('tr')));
  const es = bul(asil.bas) || bul(ham);
  const etiket = cev(o.tamam || (es ? es[1] : 'Evet')), iptalYazi = cev(o.iptal || 'Vazgeç');
  const simge = o.ikon || (es ? es[2] : tur === 'tehlike' ? 'triangle-alert' : 'circle-help');
  let kok = document.getElementById('onayPerde');
  if (!kok) { kok = document.createElement('div'); kok.id = 'onayPerde'; kok.className = 'rehber-perde gizli'; document.body.appendChild(kok); }
  const once = document.activeElement;
  kok.innerHTML = `<div class="onay-kutu ${tur}" role="alertdialog" aria-modal="true" aria-labelledby="onayBaslik" aria-describedby="onayAciklama">
    <div class="onay-simge">${ikon(simge, 22)}</div>
    <h2 id="onayBaslik">${esc(baslik)}</h2>
    ${aciklama ? `<p id="onayAciklama">${esc(aciklama)}</p>` : ''}
    <div class="onay-alt"><button type="button" id="onayHayir">${esc(iptalYazi)}</button><button type="button" id="onayEvet" class="${tur === 'tehlike' ? 'onay-tehlike' : 'kick-buton'}">${esc(etiket)}</button></div>
  </div>`;
  kok.classList.remove('gizli');
  return new Promise(coz => {
    const bitir = sonuc => { if (!onayAcik) return; onayAcik = null; kok.classList.add('gizli'); kok.innerHTML = ''; document.removeEventListener('keydown', tus, true); try { if (once && once.focus) once.focus(); } catch (e) { /* */ } coz(sonuc); };
    const tus = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); bitir(false); }
      else if (e.key === 'Enter' && document.activeElement && document.activeElement.id !== 'onayHayir') { e.preventDefault(); e.stopPropagation(); bitir(true); }
      else if (e.key === 'Tab') { const a = $('onayHayir'), b = $('onayEvet'); e.preventDefault(); (document.activeElement === a ? b : a).focus(); }
    };
    onayAcik = bitir;
    $('onayHayir').onclick = () => bitir(false);
    $('onayEvet').onclick = () => bitir(true);
    kok.onmousedown = e => { if (e.target === kok) bitir(false); };
    document.addEventListener('keydown', tus, true);
    // geri alınamaz işlemlerde imleç "Vazgeç"te başlar, yanlışlıkla Enter'a basınca bir şey silinmesin
    setTimeout(() => { const d = tur === 'tehlike' ? $('onayHayir') : $('onayEvet'); if (d) d.focus(); }, 20);
  });
}

function pencere(baslik, govde, kaydet, bildir = true, o = {}) {
  const tek = typeof kaydet !== 'function';   // bilgi / seçim penceresi: tek "Tamam" düğmesi
  $('botPerde').innerHTML = `<div class="rehber bot-pencere${o.sinif ? ' ' + o.sinif : ''}" role="dialog" aria-modal="true" aria-label="${esc(baslik)}">
    <div class="bp-bas"><h2>${esc(baslik)}</h2><button class="sade" id="bpKapat" aria-label="Kapat">${ikon('x', 18)}</button></div>
    <div class="bp-govde">${govde}</div>
    <div class="bp-alt"><button class="kick-buton" id="bpOnayla">${ikon('check', 16)}${esc(o.tamam || (tek ? 'Tamam' : 'Onayla'))}</button>${tek ? '' : `<button id="bpIptal">${ikon('x', 16)}İptal</button>`}</div></div>`;
  $('botPerde').classList.remove('gizli');
  const kapat = () => { $('botPerde').classList.add('gizli'); if (o.kapaninca) o.kapaninca(); };
  $('bpKapat').onclick = kapat; if ($('bpIptal')) $('bpIptal').onclick = kapat;
  $('bpOnayla').onclick = async () => { if (tek) { kapat(); return; } if (await kaydet() !== false) { kapat(); if (bildir) kaydedildiGoster(); } };
  // tek metin alanlı pencerelerde Enter onaylar, Esc kapatır; ilk alana odaklan
  const alanlar = $('botPerde').querySelectorAll('.bp-govde input:not([type=checkbox]):not([type=radio]):not([type=hidden]), .bp-govde select, .bp-govde textarea');
  $('botPerde').onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); kapat(); }
    else if (e.key === 'Enter' && alanlar.length === 1 && e.target === alanlar[0] && e.target.tagName === 'INPUT') { e.preventDefault(); $('bpOnayla').click(); }
  };
  if (alanlar.length === 1 && alanlar[0].tagName === 'INPUT') setTimeout(() => { if (!$('botPerde').classList.contains('gizli')) alanlar[0].focus(); }, 30);
  $('botPerde').querySelectorAll('.bp-secim').forEach(g => g.onclick = e => { const b = e.target.closest('button[data-d]'); if (!b) return; g.querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); g.dataset.deger = b.dataset.d; });
}
const secimGrup = (id, l, v) => `<div class="secim bp-secim" id="${id}" data-deger="${esc(v)}">${l.map(([d, a]) => `<button type="button" data-d="${d}" class="${d === v ? 'secili' : ''}">${esc(a)}</button>`).join('')}</div>`;
const DEGISKEN_YARDIM = 'Değişkenler: $(sender) yazan kişi · $(user) yazanın etiketlediği kişi (yoksa yazan) · $(args) komuttan sonra yazılanlar · $(count) kaç kez kullanıldı · $(points) puan · $(level) seviye · $(watchtime) izleme süresi · $(uptime) yayın süresi · $(viewers) izleyici · $(title) yayın başlığı · $(game) kategori · $(channel) kanal adı · $(random 1-100) rastgele sayı';

function komutPenceresi(k) {
  const K = k || { komut: '!', mesaj: '', erisim: 'her', tetik: 'komut', bekleme: 3, beklemeModu: 'kullanici', takma: [], fiyat: 0, rol: 'herkes' };
  pencere(k ? 'Komutu düzenle' : 'Komut ekle', `
    <div class="bp-bilgi">${ikon('info', 16)}<span>${esc(DEGISKEN_YARDIM)}</span></div>
    <div class="bp-kutu"><label for="kmAd">Komut</label><input id="kmAd" value="${esc(K.komut)}" maxlength="40" data-cevirme></div>
    <div class="bp-iki">
      <div class="bp-kutu"><label for="kmErisim">Erişim <span title="Komutun ne zaman çalışacağı">${ikon('info', 14)}</span></label><select id="kmErisim">${BOT_ERISIM.map(([v, a]) => `<option value="${v}" ${v === K.erisim ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
      <div class="bp-kutu"><label>Etkinleştirme <span title="Sadece komut: mesaj komutla başlamalı. Sohbet anahtar kelimesi: kelime mesajın herhangi bir yerinde geçince çalışır.">${ikon('info', 14)}</span></label>${secimGrup('kmTetik', [['komut', 'Sadece komut'], ['kelime', 'Sohbet anahtar kelimesi']], K.tetik)}</div>
    </div>
    <div class="bp-kutu"><label for="kmMesaj">Mesaj</label><textarea id="kmMesaj" rows="3" maxlength="500" data-cevirme>${esc(K.mesaj)}</textarea></div>
    <div class="bp-iki">
      <div class="bp-kutu"><label for="kmBekleme">Bekleme süresi</label><select id="kmBekleme">${BOT_BEKLEME.map(n => `<option value="${n}" ${n === Number(K.bekleme) ? 'selected' : ''}>${esc(saniyeAd(n))}</option>`).join('')}</select></div>
      <div class="bp-kutu"><label>Bekleme modu</label>${secimGrup('kmMod', [['genel', 'Genel'], ['kullanici', 'Kullanıcı başına']], K.beklemeModu)}</div>
    </div>
    <div class="bp-iki">
      <div class="bp-kutu"><label for="kmTakma">Takma ad <span title="Aynı komutu çalıştıran başka adlar, virgülle ayır (ör. !discord, !dc)">${ikon('info', 14)}</span></label><input id="kmTakma" value="${esc((K.takma || []).join(', '))}" data-cevirme></div>
      <input id="kmFiyat" type="hidden" value="0">
    </div>
    <div class="bp-kutu"><label for="kmRol">İzin verilen roller</label><select id="kmRol">${BOT_ROL.map(([v, a]) => `<option value="${v}" ${v === K.rol ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select><small>Seçtiğin rol ve üstündekiler kullanabilir (Moderatör seçersen moderatörler ve sen).</small></div>`,
  () => {
    if (!$('kmMesaj').value.trim()) { hataGoster('Mesaj boş olamaz.'); return false; }
    islemGonder({ islem: 'komutKaydet', id: k && k.id, veri: { komut: $('kmAd').value, erisim: $('kmErisim').value, tetik: $('kmTetik').dataset.deger, mesaj: $('kmMesaj').value, bekleme: Number($('kmBekleme').value), beklemeModu: $('kmMod').dataset.deger, takma: $('kmTakma').value, fiyat: Number($('kmFiyat').value), rol: $('kmRol').value } });
  });
}
function varsayilanPenceresi(k) {
  if (!k) return;
  pencere(`${k.komut} komutunu düzenle`, `
    <div class="bp-bilgi">${ikon('info', 16)}<span>${esc(k.aciklama)}. ${esc(DEGISKEN_YARDIM)}</span></div>
    <div class="bp-kutu"><label for="vkMesaj">${k.ikiMesaj ? 'Mesaj (bulunduğunda)' : 'Mesaj'}</label><textarea id="vkMesaj" rows="2" maxlength="500">${esc(k.mesaj)}</textarea></div>
    ${k.ikiMesaj ? `<div class="bp-kutu"><label for="vkMesaj2">Mesaj (bulunamadığında)</label><textarea id="vkMesaj2" rows="2" maxlength="500">${esc(k.mesaj2)}</textarea></div>` : ''}
    <div class="bp-kutu"><label for="vkRol">Rol</label><select id="vkRol">${BOT_ROL.map(([v, a]) => `<option value="${v}" ${v === k.rol ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div>`,
  () => islemGonder({ islem: 'varsayilan', id: k.id, veri: { mesaj: $('vkMesaj').value, mesaj2: $('vkMesaj2') ? $('vkMesaj2').value : undefined, rol: $('vkRol').value } }));
}

// ---------- Sohbet botu › Zamanlayıcılar ----------
const ZAMAN_ARALIK = [1, 2, 5, 10, 15, 20, 30, 45, 60, 90, 120];
function zamanlarCiz() {
  const l = bot().zamanlayicilar || [];
  $('botIcerik').innerHTML = `<div class="bot-arac"><span class="bot-bos"></span><button class="kick-buton" id="zamanEkle">${ikon('plus', 16)}Ekle</button></div>` + (l.length
    ? `<table class="bot-tablo"><thead><tr><th>Mesaj</th><th>Sıklık</th><th>Erişim</th><th>Etkin</th><th>Ayarlar</th></tr></thead><tbody>` + l.map(z => `<tr><td data-cevirme>${degiskenVurgu(z.mesaj)}</td><td>${z.aralik} dk · ${z.enAzMesaj} mesaj</td><td>${esc((BOT_ERISIM.find(x => x[0] === z.erisim) || BOT_ERISIM[0])[1])}</td>
      <td><label class="anahtar"><input type="checkbox" data-zaman-acik="${z.id}" ${z.acik ? 'checked' : ''}><span></span></label></td>
      <td class="bt-ayar"><button class="sade kucuk-buton" data-zaman-duzenle="${z.id}" aria-label="Düzenle">${ikon('pencil', 15)}</button><button class="sade kucuk-buton tehlike-yazi" data-zaman-sil="${z.id}" aria-label="Sil">${ikon('trash-2', 15)}</button></td></tr>`).join('') + '</tbody></table>'
    : `<div class="bot-yakinda">${ikon('clock', 22)}<b>Henüz zamanlayıcın yok</b><span>Belirli aralıklarla chat'e otomatik giden mesajlar: Discord linki, sosyal medya, kurallar…</span></div>`);
  $('zamanEkle').onclick = () => zamanPenceresi(null);
}
function zamanPenceresi(z) {
  const Z = z || { mesaj: '', aralik: 10, enAzMesaj: 1, erisim: 'her' };
  pencere(z ? 'Zamanlayıcıyı düzenle' : 'Zamanlayıcı ekle', `
    <div class="bp-kutu"><label for="zmMesaj">Mesaj</label><textarea id="zmMesaj" rows="4" maxlength="500" data-cevirme>${esc(Z.mesaj)}</textarea></div>
    <div class="bp-iki">
      <div class="bp-kutu"><label for="zmAralik">Aralık <span title="Mesaj en fazla bu sıklıkla gönderilir">${ikon('info', 14)}</span></label><select id="zmAralik">${ZAMAN_ARALIK.map(n => `<option value="${n}" ${n === Number(Z.aralik) ? 'selected' : ''}>${n < 60 ? n + ' dk' : n / 60 + ' sa'}</option>`).join('')}</select></div>
      <div class="bp-kutu"><label for="zmMesajlar">Mesajlar <span title="Son gönderimden beri chat'te en az bu kadar mesaj yazılmış olmalı (boş chat'e mesaj yağmasın diye)">${ikon('info', 14)}</span></label><select id="zmMesajlar">${[0, 1, 2, 5, 10, 15, 20, 30, 50, 100].map(n => `<option value="${n}" ${n === Number(Z.enAzMesaj) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    </div>
    <div class="bp-kutu"><label for="zmErisim">Erişim <span title="Zamanlayıcının ne zaman çalışacağı">${ikon('info', 14)}</span></label><select id="zmErisim">${BOT_ERISIM.map(([v, a]) => `<option value="${v}" ${v === Z.erisim ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div>`,
  () => {
    if (!$('zmMesaj').value.trim()) { hataGoster('Mesaj boş olamaz.'); return false; }
    islemGonder({ islem: 'zamanKaydet', id: z && z.id, veri: { mesaj: $('zmMesaj').value, aralik: Number($('zmAralik').value), enAzMesaj: Number($('zmMesajlar').value), erisim: $('zmErisim').value } });
  });
}

// ---------- Sohbet botu › Ekstralar ----------
function ekstralarCiz() {
  const E = bot().ekstra || {}, A = durum.kickOlay || {};
  const kart = (id, ad, aciklama, sag) => `<div class="bot-satir"><div><b>${esc(ad)}</b><span>${aciklama}</span></div>${sag}</div>`;
  const anahtar = (id, acik) => `<label class="anahtar"><input type="checkbox" data-ekstra-acik="${id}" ${acik ? 'checked' : ''}><span></span></label>`;
  $('botIcerik').innerHTML = `<div class="bot-liste">` +
    kart('uyarilar', 'Sohbet uyarıları', esc('Bir mesaj gönder sohbette her etkileşim olduğunda; örn. karşılama veya takip.'), `<button class="bot-ayarla" data-ekstra="uyarilar" ${A.uyarilarAcik !== false ? '' : 'disabled'}>Ayarla</button>${anahtar('uyarilar', A.uyarilarAcik !== false)}`) +
    kart('seviye', 'Seviye sistemi', esc('Sohbette etkileşim kuran takipçileri seviye vererek ödüllendir.'), `<button class="bot-ayarla" data-ekstra="seviye" ${E.seviye && E.seviye.acik ? '' : 'disabled'}>Ayarla</button>${anahtar('seviye', E.seviye && E.seviye.acik)}`) +
    kart('puan', 'İzleme süresi', esc('Yayın açıkken sohbete yazan izleyicilerin izleme süresini say; Sıralama\'da görünür.'), anahtar('puan', E.puan && E.puan.acik)) +
    kart('sirala', 'Sıralamalar', 'Kanal sıralamasını sıfırla; şunları sıfırlamayı seçebilirsin: <b>puanlar</b>, <b>seviyeler</b> veya <b>her ikisi</b>.', `<button class="bot-ayarla" data-ekstra="sifirla">Sıfırla</button>`) +
    kart('yedek', 'İçe / dışa aktar', esc('Komutlarını ve zamanlayıcılarını dosyaya kaydet ya da başka bir bilgisayardan içe aktar.'), `<button class="bot-ayarla" data-ekstra="disa">Dışa aktar</button><button class="bot-ayarla" data-ekstra="ice">İçe aktar</button>`) +
    `</div><input type="file" id="botYedek" accept=".json,application/json" hidden>`;
  $('botYedek').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { let d; try { d = JSON.parse(t); } catch (_) { hataGoster('Dosya okunamadı.'); return; } islemGonder({ islem: 'ice', veri: d }); kaydedildiGoster(); });
  };
}
function olayKaydet(ayar) { durum.kickOlay = Object.assign({}, durum.kickOlay || {}, ayar); gonder({ t: 'kickOlayAyar', ayar }); olayAyarCiz(durum.kickOlay); }
function ekstraAnahtar(id, acik) {
  const E = bot().ekstra || {};
  if (id === 'uyarilar') { olayKaydet({ uyarilarAcik: acik }); ekstralarCiz(); return; }
  if (id === 'seviye') islemGonder({ islem: 'ekstra', veri: { seviye: { ...E.seviye, acik } } });
  if (id === 'puan') islemGonder({ islem: 'ekstra', veri: { puan: { ...E.puan, acik } } });
}
function ekstraPenceresi(id) {
  const E = bot().ekstra || {}, A = durum.kickOlay || {}, U = E.uyarilar || {};
  if (id === 'disa') {
    const B = bot(), veri = { chatpark: 'sohbet-botu', komutlar: B.komutlar, zamanlayicilar: B.zamanlayicilar };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(veri, null, 2)], { type: 'application/json' })); a.download = 'chatpark-sohbet-botu.json'; a.click(); return;
  }
  if (id === 'ice') return $('botYedek').click();
  if (id === 'sifirla') return pencere('Sıralamaları sıfırla', `
    <div class="bot-uyari">${ikon('triangle-alert', 16)}<span>Bu işlem geri alınamaz. Seçtiğin değerler bütün izleyiciler için sıfırlanır.</span></div>
    <div class="bp-kutu"><label>Neyi sıfırlayalım?</label>${secimGrup('srTur', [['coin', 'Coinler'], ['puan', 'İzleme süreleri'], ['seviye', 'Seviyeler'], ['hepsi', 'Hepsi']], 'hepsi')}<small>Seviyeler: XP. Kick kanal puanlarına dokunulmaz.</small></div>`,
    async () => { const t = $('srTur').dataset.deger; if (!await onay('Emin misin? Geri alınamaz.')) return false; islemGonder({ islem: 'sifirla', coin: t === 'coin' || t === 'hepsi', puan: t === 'puan' || t === 'hepsi', seviye: t === 'seviye' || t === 'hepsi' }); });
  if (id === 'seviye') return pencere('Seviye sistemi', `
    <div class="bp-bilgi">${ikon('info', 16)}<span>İzleyiciler dakikada en fazla bir kez, yazdıkları mesajla 15-25 XP kazanır. !level ve !xp komutlarıyla seviyelerini görürler.</span></div>
    <div class="bp-kutu"><label class="bp-onay"><input type="checkbox" id="svDuyuru" ${E.seviye && E.seviye.duyuru ? 'checked' : ''}> Seviye atlayınca chat'e yaz</label><input id="svMesaj" value="${esc((E.seviye && E.seviye.mesaj) || '')}"><small>{isim} ve {seviye} kullanabilirsin.</small></div>`,
    () => islemGonder({ islem: 'ekstra', veri: { seviye: { ...E.seviye, duyuru: $('svDuyuru').checked, mesaj: $('svMesaj').value } } }));
  if (id === 'puan') return pencere('Watchtime ve puan sistemi', `
    <div class="bp-bilgi">${ikon('info', 16)}<span>Kick izleyici listesini vermediği için yayın açıkken son 10 dakikada sohbete yazmış herkes izliyor sayılır. Puanlar, oyunlarda kullanılan puanlarla aynıdır.</span></div>
    <div class="bp-iki">
      <div class="bp-kutu"><label for="pnMiktar">Kazanılan puan</label><input id="pnMiktar" type="number" min="0" value="${Number(E.puan && E.puan.miktar) || 0}"></div>
      <div class="bp-kutu"><label for="pnAralik">Her</label><select id="pnAralik">${[1, 2, 5, 10, 15, 30, 60].map(n => `<option value="${n}" ${n === Number(E.puan && E.puan.aralik) ? 'selected' : ''}>${n} dk</option>`).join('')}</select></div>
    </div>
    <div class="bp-kutu"><label for="pnAbone">Abonelere kat</label><select id="pnAbone">${[1, 1.5, 2, 3, 5].map(n => `<option value="${n}" ${n === Number(E.puan && E.puan.aboneKat) ? 'selected' : ''}>${n}×</option>`).join('')}</select></div>`,
    () => islemGonder({ islem: 'ekstra', veri: { puan: { ...E.puan, miktar: Number($('pnMiktar').value), aralik: Number($('pnAralik').value), aboneKat: Number($('pnAbone').value) } } }));
  if (id === 'uyarilar') {
    const coinKutu = (k, etiket, yardim) => `<div class="bp-kutu bp-ic"><label for="uy_${k}">${esc(etiket)}</label><input id="uy_${k}" type="number" min="0" max="100000" value="${Number(A[k]) || 0}"><small>${esc(yardim)}</small></div>`;
    const olay = (anahtar, mesajAnahtar, ad, ik, ipucu, ek = '') => `<div class="bp-kutu bp-olay"><label class="bp-olay-bas">${ikon(ik, 18)}<span>${esc(ad)}</span><span class="anahtar"><input type="checkbox" id="uy_${anahtar}" ${A[anahtar] !== false ? 'checked' : ''}><span></span></span></label>
      <textarea id="uy_${mesajAnahtar}" rows="2" maxlength="300">${esc(A[mesajAnahtar] || '')}</textarea><small>${esc(ipucu)}</small>${ek}</div>`;
    return pencere('Metin uyarıları', `
      ${olay('takipAcik', 'takipMesaji', 'Takip', 'user-plus', '{isim} ve {coin}. Kalabalık yayında chat dolmasın diye boş bırakabilirsin.', coinKutu('takipCoin', 'Takip edene coin', 'Oyunlarda harcanır. 0 = coin verilmez.'))}
      ${olay('aboneAcik', 'aboneMesaji', 'Abonelik', 'star', '{isim} ve {coin}', coinKutu('aboneCoin', 'Abone olana coin', 'Yeni ve yenilenen aboneliklerde, hediye alanlara da verilir.'))}
      ${olay('yenidenAcik', 'yenidenMesaji', 'Yeniden abonelik', 'refresh-cw', '{isim}, {ay} ve {coin}')}
      ${olay('hediyeAcik', 'hediyeMesaji', 'Hediye abonelik', 'gift', '{isim}, {adet} ve {coin}', coinKutu('hediyeCoin', 'Hediye edene, abonelik başına coin', 'Örn. 5 abonelik hediye eden 5 katını alır.'))}
      ${olay('raidAcik', 'raidMesaji', 'Baskın', 'users', '{isim} ve {izleyici}', `<div class="bp-kutu bp-ic"><label for="uy_raidMin">Minimum izleyici</label><input id="uy_raidMin" type="number" min="0" value="${Number(A.raidMin) || 0}"><small>Uyarı yalnızca baskın bu kadar izleyiciyle gelirse gönderilir.</small></div>${coinKutu('raidCoin', 'Baskın yapana coin', '0 = coin verilmez.')}`)}
      <div class="bp-kutu bp-olay"><label class="bp-olay-bas">${ikon('user-round', 18)}<span>Karşılama</span><span class="anahtar"><input type="checkbox" id="uy_karsilama" ${U.karsilamaAcik ? 'checked' : ''}><span></span></span></label>
        <textarea id="uy_karsilamaMesaji" rows="2" maxlength="300">${esc(U.karsilamaMesaji || '')}</textarea><small>Yayın açıkken her izleyicinin o yayındaki ilk mesajına yazılır. {isim} kullanabilirsin.</small></div>`,
    () => {
      const ayar = {}; for (const [a, m] of [['takipAcik', 'takipMesaji'], ['aboneAcik', 'aboneMesaji'], ['yenidenAcik', 'yenidenMesaji'], ['hediyeAcik', 'hediyeMesaji'], ['raidAcik', 'raidMesaji']]) { ayar[a] = $('uy_' + a).checked; ayar[m] = $('uy_' + m).value; }
      ayar.raidMin = Number($('uy_raidMin').value) || 0;
      for (const k of ['takipCoin', 'aboneCoin', 'hediyeCoin', 'raidCoin']) ayar[k] = Math.max(0, Math.round(Number($('uy_' + k).value) || 0));
      olayKaydet(ayar);
      islemGonder({ islem: 'ekstra', veri: { uyarilar: { karsilamaAcik: $('uy_karsilama').checked, karsilamaMesaji: $('uy_karsilamaMesaji').value } } });
    });
  }
}


// ---------- Sohbet botu › İsim (kendi seçtiğin adla bot hesabı) ----------
function isimCiz() {
  const H = (durum.kickAuth || {}).botHesap;
  $('botIcerik').innerHTML = H ? `<div class="bot-satir bot-isim">
      <span class="hesap-resim buyuk">${H.resim ? `<img src="${esc(H.resim)}" alt="">` : `<b>${esc((H.ad || '?')[0].toUpperCase())}</b>`}</span>
      <div><b data-cevirme>${esc(H.ad)}</b><span>Bot mesajları chat'e bu adla düşüyor: komutlar, zamanlayıcılar, uyarılar ve oyun mesajları.</span>${H.hata ? `<span class="bot-hata">Son gönderim başarısız oldu, mesaj Chatpark botuyla gitti: ${esc(H.hata)}</span>` : ''}</div>
      <button class="bot-ayarla" id="botHesapDegis">Değiştir</button><button class="bot-ayarla tehlike-yazi" id="botHesapKaldir">Kaldır</button></div>
      <div class="bot-ipucu">${ikon('info', 16)}<span>Bot yavaş mod ya da takipçi modunda takılmasın diye kendi chat'ine <code>/mod ${esc(H.ad)}</code> yazmanı öneririz.</span></div>`
    : `<div class="bot-isim-bos">
      <div class="bot-isim-bas">${ikon('bot', 26)}<div><b>Botun chat'te senin seçtiğin adla görünsün</b><span>Şu an bot mesajları Chatpark botu olarak gidiyor. Kick botlara ayrı ad verilmesine izin vermediği için bunun yolu, seçtiğin adla ayrı bir Kick hesabı açıp onu buraya bağlamak. Ücretsiz.</span></div></div>
      <ol class="bot-adimlar">
        <li><b>Kick'te yeni bir hesap aç.</b> Kullanıcı adı botun chat'teki adı olur (ör. <code>${esc(((durum.kickAuth || {}).user || 'kanal'))}Bot</code>).</li>
        <li><b>Tarayıcında Kick'ten çıkış yap</b> ve o yeni hesapla giriş yap. Sonra aşağıdaki butona bas, açılan sayfada izin ver.</li>
        <li><b>Kendi chat'ine</b> <code>/mod BotAdı</code> yaz; bot yavaş mod ya da takipçi modunda takılmaz.</li>
      </ol>
      <button class="kick-buton" id="botHesapBagla">${ikon('bot', 16)}Bot hesabıyla giriş yap</button>
      <small>Bağladıktan sonra tarayıcıda tekrar kendi hesabına dönebilirsin; Chatpark iki hesabı ayrı hatırlar.</small></div>`;
  const bagla = () => gonder({ t: 'kickBotLogin' });
  if ($('botHesapBagla')) $('botHesapBagla').onclick = bagla;
  if ($('botHesapDegis')) $('botHesapDegis').onclick = bagla;
  if ($('botHesapKaldir')) $('botHesapKaldir').onclick = async () => { if (await onay('Bot hesabı kaldırılsın mı? Mesajlar yeniden Chatpark botu olarak gider.')) gonder({ t: 'kickBotCikis' }); };
}

// ---------- Uyarılar (BotRix benzeri) ----------
const UY_TURLER = [['abone', 'Abonelik'], ['hediye', 'Hediye abonelik'], ['takip', 'Takipçiler'], ['raid', 'Raid'], ['bagis', 'Bağış'], ['kicks', 'KICKs'], ['ses', 'Ses alımı']];
const UY_TEST = [['abone', 'Abonelik'], ['bagis', 'Bağış'], ['takip', 'Takipçiler'], ['raid', 'Raid'], ['kicks', 'KICKs'], ['hediye', 'Hediye abonelik'], ['ses', 'Ses alımı']];
const UY_ANIM = [['zoomIn', 'Zoom'], ['zoomInLeft', 'Zoom Left'], ['zoomInRight', 'Zoom Right'], ['zoomInUp', 'Zoom Up'], ['zoomInDown', 'Zoom Down'], ['backInDown', 'Back Down'], ['backInUp', 'Back Up'], ['backInLeft', 'Back Left'], ['backInRight', 'Back Right'], ['bounceIn', 'Bounce'], ['fadeIn', 'Fade'], ['slideInUp', 'Slide Up'], ['slideInDown', 'Slide Down'], ['slideInLeft', 'Slide Left'], ['slideInRight', 'Slide Right'], ['flipInX', 'Flip'], ['lightSpeedInRight', 'Light Speed'], ['rollIn', 'Roll'], ['jackInTheBox', 'Jack in the Box'], ['rotateIn', 'Rotate']];
const UY_METIN_ANIM = [['yok', 'Yok'], ['shine', 'Shine'], ['elastic', 'Elastic'], ['wiggle', 'Wiggle'], ['skew', 'Skew'], ['wave', 'Wave'], ['bounce', 'Bounce'], ['pulse', 'Pulse'], ['tada', 'Tada'], ['jello', 'Jello'], ['swing', 'Swing']];
const UY_FONT = ['Roboto Condensed', 'Inter', 'Montserrat', 'Poppins', 'Oswald', 'Bebas Neue', 'Anton', 'Bangers', 'Luckiest Guy', 'Lilita One', 'Rubik', 'Nunito', 'Press Start 2P', 'Pixelify Sans', 'Permanent Marker'];
const UY_MIN = { hediye: 'Minimum hediye abonelik', raid: 'Minimum izleyici sayısı', bagis: 'Minimum bağış tutarı', kicks: 'Minimum KICKs' };
const UY_TTS = ['abone', 'bagis', 'kicks'];
let uySekme = 'abone', uyTaslak = null, uyKirli = false, uyDosyaHedef = null, uySesler = null, uyDinleSes = null;
const uyOyun = () => durum.games.find(g => g.id === 'uyarilar');
function uyTaslakAl() {
  const g = uyOyun(); if (!g) return null;
  if (!uyTaslak) { const s = g.settings || {}, d = g.defaults || {}; uyTaslak = JSON.parse(JSON.stringify({ tipler: Object.fromEntries(UY_TURLER.map(([t]) => [t, Object.assign({}, (d.tipler || {})[t], (s.tipler || {})[t] || {})])), aralik: s.aralik ?? 1, genelSes: s.genelSes ?? 1, kuyrukSinir: s.kuyrukSinir ?? 30 })); }
  return uyTaslak;
}
function uyKirliYap() { uyKirli = true; $('uyBekleyen').classList.remove('gizli'); }

const UY_IKON = { abone: 'star', hediye: 'gift', takip: 'heart', raid: 'users', bagis: 'hand-coins', kicks: 'gem', ses: 'volume-2' };
// önizlemede kullanılan örnek olaylar (sunucudaki test verisiyle aynı)
const UY_ORNEK = {
  abone: { isim: 'deniz', miktar: 3, ay: 3, mesaj: 'Yayınlar çok güzel, devam!' }, hediye: { isim: 'cömert_can', miktar: 5 }, takip: { isim: 'yeni_izleyici' },
  raid: { isim: 'arkadas_kanal', miktar: 42 }, bagis: { isim: 'elif', miktar: 50, para: '₺', mesaj: 'Kahve benden ☕' }, kicks: { isim: 'kaan', miktar: 100, mesaj: 'Helal olsun!' }
};
let uyArka = 'dama', uySesli = false;
function uyarilarCiz() {
  const g = uyOyun(); if (!g) return;
  const D = uyTaslakAl();
  $('uyAcik').checked = !!g.enabled;
  $('uyDurum').textContent = g.enabled ? 'Açık' : 'Kapalı: şu an sadece basit kutlama kartı çıkar';
  uyTurlerCiz();
  const src = '/demo/overlay/uyarilar?onizleme=1';
  if ($('uyCerceve').getAttribute('src') !== src) $('uyCerceve').src = src;
  $('uyOnizleme').dataset.arka = uyArka;
  document.querySelectorAll('[data-uy-arka]').forEach(b => b.classList.toggle('secili', b.dataset.uyArka === uyArka));
  $('uySesli').innerHTML = ikon(uySesli ? 'volume-2' : 'volume-x', 16); $('uySesli').setAttribute('aria-pressed', String(uySesli)); $('uySesli').classList.toggle('acik', uySesli);
  uyOlcek();
  uyFormCiz(D.tipler[uySekme]);
}
// soldaki tür listesi: seçmek için satıra, açıp kapatmak için anahtara, OBS'te denemek için oynat düğmesine
function uyTurlerCiz() {
  const D = uyTaslakAl(); if (!D) return;
  $('uyTurler').innerHTML = UY_TURLER.map(([t, a]) => { const T = D.tipler[t] || {}; return `<div class="uy-tur${t === uySekme ? ' secili' : ''}" data-uy-sekme="${t}" role="button" tabindex="0" aria-current="${t === uySekme}">
      <span class="uy-tur-ik">${ikon(UY_IKON[t] || 'bell', 16)}</span><b>${esc(a)}</b>
      <label class="anahtar kucuk" title="${T.acik ? 'Bu uyarıyı kapat' : 'Bu uyarıyı aç'}" data-uy-tur-anahtar><input type="checkbox" data-uy-tur-acik="${t}" ${T.acik ? 'checked' : ''}><span></span></label>
    </div>`; }).join('');
}
function uyOlcek() { const k = $('uyOnizleme'); if (k && k.clientWidth) $('uyCerceve').style.transform = `scale(${k.clientWidth / 1920})`; }
addEventListener('resize', uyOlcek);

const UY_SES_KONUM = [['ust-sol', 'Sol üst'], ['ust', 'Üst orta'], ['ust-sag', 'Sağ üst'], ['sol', 'Sol orta'], ['orta', 'Orta'], ['sag', 'Sağ orta'], ['alt-sol', 'Sol alt'], ['alt', 'Alt orta'], ['sag-alt', 'Sağ alt']];
const uyDosyaAdi = u => { const s = String(u || '').split(/[?#]/)[0]; try { return decodeURIComponent(s.split('/').pop()) || s; } catch (e) { return s.split('/').pop() || s; } };
function uyFormCiz(T) {
  const t = uySekme, sesT = t === 'ses', satir = (etiket, ic, id) => `<div class="uy-satir"><label${id ? ` for="${id}"` : ''}>${etiket}</label><div>${ic}</div></div>`;
  const aralik = (k, min, max, adim, birim, carp = 1) => `<div class="uy-aralik"><input type="range" data-uy="${k}" min="${min}" max="${max}" step="${adim}" value="${T[k] * carp}" data-carp="${carp}"><output>${+(T[k] * carp).toFixed(2)} ${birim}</output></div>`;
  const sec = (k, l) => `<select data-uy="${k}">${l.map(([v, a]) => `<option value="${esc(v)}" ${String(T[k]) === String(v) ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>`;
  const renk = k => `<div class="uy-renk"><input type="color" data-uy="${k}" value="${esc(T[k])}"><code>${esc(T[k])}</code></div>`;
  // seçili dosya: küçük resmi / simgesiyle bir satır; yanında yükle, kütüphane, dinle, bağlantı, kaldır
  const dosya = (k, tur) => {
    const v = T[k] || '', resim = tur !== 'ses' && v && !/\.(webm|mp4)(\?|$)/i.test(v);
    const bos = tur === 'ses' ? 'Chatpark\'ın kendi sesi' : sesT ? 'Sesin görseli ya da simgesi' : 'Chatpark\'ın varsayılan görseli';
    return `<div class="uy-dosya-s${v ? '' : ' bos'}">
      <span class="uy-dosya-on">${resim ? `<img src="${esc(v)}" alt="">` : ikon(tur === 'ses' ? 'music' : v ? 'film' : 'image', 16)}</span>
      <span class="uy-dosya-ad"${v ? ` title="${esc(v)}" data-cevirme` : ''}>${v ? esc(uyDosyaAdi(v)) : esc(bos)}</span>
      ${tur === 'ses' && v ? `<button type="button" class="uy-d" data-uy-dinle="${k}" title="Dinle" aria-label="Dinle">${ikon('play', 14)}</button>` : ''}
      <button type="button" class="uy-d" data-uy-yukle="${k}" data-tur="${tur}" title="Bilgisayarından yükle" aria-label="Yükle">${ikon('upload', 14)}</button>
      ${tur === 'ses' ? `<button type="button" class="uy-d" data-uy-kutuphane="${k}" title="Hazır seslerden seç" aria-label="Hazır sesler">${ikon('library', 14)}</button>` : ''}
      <button type="button" class="uy-d" data-uy-baglanti="${k}" title="Bağlantı yapıştır" aria-label="Bağlantı yapıştır">${ikon('link', 14)}</button>
      ${v ? `<button type="button" class="uy-d" data-uy-bosalt="${k}" title="Varsayılana dön" aria-label="Varsayılana dön">${ikon('x', 14)}</button>` : ''}</div>`;
  };
  const kart = (baslik, ic, ek = '') => `<section class="uy-kart"${ek}><h2>${baslik}</h2>${ic}</section>`;
  const acilir = (baslik, ic, acik) => `<details class="uy-kart uy-acilir"${acik ? ' open' : ''}><summary><h2>${baslik}</h2>${ikon('chevron-down', 16)}</summary>${ic}</details>`;
  const sure = Number(T.sure) || 6;
  const ttsSecenek = [['', 'Kapalı (sesli okuma yok)'], ['varsayilan', 'Bilgisayarın varsayılan sesi']].concat(((durum.games.find(x => x.id === 'tts') || {}).overlay || {}).sesler ? (durum.games.find(x => x.id === 'tts').overlay.sesler || []).filter(s => s.value).map(s => [s.value, s.label]) : []);
  const degiskenler = `${sesT ? '{isim}, {ses}' : '{isim}, {miktar}'}${t === 'abone' ? ', {ay}' : ''}${t === 'bagis' ? ', {para}' : ''}${UY_TTS.includes(t) ? ', {mesaj}' : ''}`;
  $('uyForm').innerHTML =
    (t === 'bagis' ? `<div class="bot-uyari">${ikon('triangle-alert', 16)}<span>Bağış uyarıları için Entegrasyonlar sayfasından StreamElements ya da Streamlabs hesabını bağla.</span><button class="kucuk-buton" onclick="sayfaAc('entegrasyonlar')">Entegrasyonlar</button></div>` : '') +
    (sesT ? `<div class="bot-uyari uy-bilgi-not">${ikon('info', 16)}<span>İzleyici Ses panosundan kanal puanıyla bir ses alınca çıkar. Diğer uyarıları beklemez, kendi köşesinde hemen görünür. Kapalıyken ses yine çalar, ekranda bir şey çıkmaz.</span></div>` : '') +
    kart('Görünüm',
      satir('Stil', sec('stil', [['modern', 'Modern (kart, süre çubuğu)'], ['kompakt', 'Sade (sadece görsel ve metin)'], ['kart', 'Kart (koyu kutu)'], ['neon', 'Neon (parlayan çerçeve)'], ...(sesT ? [['ses-esitleyici', 'Ekolayzır (zıplayan çubuklar)'], ['ses-plak', 'Dönen plak'], ['ses-hoparlor', 'Titreyen hoparlör'], ['ses-balon', 'Konuşma balonu'], ['ses-dalga', 'Ses dalgası şeridi'], ['ses-radyo', 'Eski radyo']] : [['zarf', 'Zarf (açılan mektup)'], ['sandik', 'Hazine sandığı'], ['slot', 'Slot makinesi'], ['balon', 'Balonlar']])])) +
      satir('Yerleşim', `<div class="uy-yerlesim">${[['ust', 'Görsel üstte'], ['yan', 'Görsel solda'], ['arka', 'Metin görselin üstünde']].map(([v, a]) => `<button type="button" data-uy-yerlesim="${v}" class="${T.yerlesim === v ? 'secili' : ''}" title="${esc(a)}" aria-label="${esc(a)}"><span class="yr yr-${v}"><i></i><b>TEXT</b></span></button>`).join('')}</div>`) +
      satir('Görsel', dosya('gorsel', 'gorsel')) +
      satir('Metin', `<input data-uy="metin" value="${esc(T.metin)}" class="uy-metin" data-cevirme><small>Kullanabileceklerin: ${degiskenler}</small>`) +
      satir(sesT ? 'En az ekranda kalma' : 'Uyarı süresi', aralik('sure', 1, 30, 0.1, 'saniye')) +
      (UY_MIN[t] ? satir(UY_MIN[t], `<input type="number" data-uy="min" min="0" value="${Number(T.min) || 0}" class="uy-kisa">`) : '') +
      (sesT ? satir('Ekrandaki yeri', `<div class="uy-ses-konum">${UY_SES_KONUM.map(([v, a]) => `<button type="button" data-uy-konum="${v}" class="${(T.konum || 'sag-alt') === v ? 'secili' : ''}" title="${a}" aria-label="${a}"><i></i></button>`).join('')}</div>`)
        + satir('Boyut', aralik('olcek', 30, 200, 5, '%'))
        + satir('Sesin rengi', `<label class="uy-onay-s"><input type="checkbox" class="uy-onay" data-uy="sesRenk" ${T.sesRenk !== false ? 'checked' : ''}>Vurgu rengi sesin kendi rengi olsun</label>`)
        + satir('Sesin görseli', `<label class="uy-onay-s"><input type="checkbox" class="uy-onay" data-uy="sesGorsel" ${T.sesGorsel !== false ? 'checked' : ''}>Sesin kendi görseli varsa onu göster</label>`) : '')) +
    (sesT ? '' : kart('Ses',
      satir('Ses', dosya('ses', 'ses')) + satir('Ses düzeyi', aralik('sesSeviye', 0, 100, 1, '%', 100)) +
      (UY_TTS.includes(t) ? satir('Sesli okuma', sec('tts', ttsSecenek) + `<small>İzleyicinin mesajını uyarı sesinden sonra okur.</small>`) : ''))) +
    kart('Animasyon',
      satir('Giriş', sec('animasyon', UY_ANIM)) +
      satir('Metin animasyonu', sec('metinAnim', UY_METIN_ANIM)) +
      (sesT ? '' : satir('Metin görünümü', `<div class="uy-iki-aralik"><input type="range" data-uy="gorunumBas" min="0" max="${sure * 1000}" step="50" value="${Math.min(T.gorunumBas, sure * 1000)}"><input type="range" data-uy="gorunumSon" min="0" max="${sure * 1000}" step="50" value="${Math.min(T.gorunumSon, sure * 1000)}"><output>${Math.min(T.gorunumBas, sure * 1000)} ms - ${Math.min(T.gorunumSon, sure * 1000)} ms</output></div>`))) +
    acilir('Yazı tipi ve renkler',
      satir('Yazı tipi', `<select data-uy="font">${UY_FONT.map(f => `<option ${f === T.font ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select>`) +
      satir('Yazı boyutu', aralik('boy', 12, 120, 1, 'px')) +
      satir('Üst metin rengi', renk('ustRenk')) + satir('Alt metin rengi', renk('altRenk')) +
      satir('Metin gölgesi', aralik('golge', 0, 100, 1, '%')) +
      satir('Dikey konum', aralik('dikey', -400, 400, 1, 'px')) + satir('Yatay konum', aralik('yatay', -800, 800, 1, 'px')) +
      (sesT ? '' : satir('İzleyici mesajı', `<label class="uy-onay-s"><input type="checkbox" class="uy-onay" data-uy="mesajGizle" ${T.mesajGizle ? 'checked' : ''}>Gizle</label>`))) +
    (sesT ? '' : acilir(`Varyantlar${(T.varyantlar || []).length ? ` <small>${T.varyantlar.length}</small>` : ''}`, `<p class="aciklama">Miktar belirli bir sayıya ulaşınca farklı görsel, ses ya da metin kullan (ör. 10+ hediye abonelikte daha büyük uyarı). Boş bıraktığın alanlar ana uyarıdan gelir.</p>
      ${(T.varyantlar || []).map((v, i) => `<div class="uy-v-kart" data-i="${i}">
        <div class="uy-v-bas"><label>Miktar en az <input type="number" min="1" data-uyv="min" value="${Number(v.min) || 1}" class="uy-kisa"></label><button class="sade tehlike-yazi" data-uyv-sil="${i}" aria-label="Varyantı sil">${ikon('trash-2', 15)}</button></div>
        <label>Metin<input data-uyv="metin" value="${esc(v.metin || '')}" placeholder="${esc(T.metin)}" data-cevirme></label>
        <label>Görsel<input data-uyv="gorsel" value="${esc(v.gorsel || '')}" placeholder="Ana uyarının görseli" data-cevirme></label>
        <label>Ses<input data-uyv="ses" value="${esc(v.ses || '')}" placeholder="Ana uyarının sesi" data-cevirme></label>
        <label>Uyarı süresi (sn)<input type="number" min="1" max="30" step="0.5" data-uyv="sure" value="${v.sure || ''}" placeholder="${sure}" class="uy-kisa"></label>
      </div>`).join('')}
      <button data-uyv-ekle>${ikon('plus', 15)}Varyant ekle</button>`, (T.varyantlar || []).length > 0)) +
    acilir(`Özel kod${T.ozelKod ? ' <small>Açık</small>' : ''}`,
      satir('Özel kod kullan', `<label class="anahtar"><input type="checkbox" data-uy="ozelKod" ${T.ozelKod ? 'checked' : ''}><span></span></label>`) +
      (T.ozelKod ? `<div class="uy-kod"><label>CSS<textarea data-uy="css" rows="5" spellcheck="false" placeholder=".uy-m { letter-spacing: 2px; }">${esc(T.css || '')}</textarea></label>
        <label>HTML <small>(boş bırakırsan standart görünüm kullanılır; {isim}, {miktar}, {ay}, {mesaj})</small><textarea data-uy="html" rows="5" spellcheck="false" placeholder="<div class='benim'>{isim} geldi!</div>">${esc(T.html || '')}</textarea></label></div>` : ''), !!T.ozelKod) +
    `<div class="uy-disa"><button class="kucuk-buton" data-uy-disa>${ikon('download', 14)}Bu uyarıyı dışa aktar</button></div>`;
}
// önizleme: kaydedilmemiş ayarlarla, yalnızca sayfadaki önizlemede oynar (OBS'e gitmez)
function uyOnizle() {
  const f = $('uyCerceve'); if (!f || !f.contentWindow) return;
  const T = JSON.parse(JSON.stringify(uyTaslakAl().tipler[uySekme])), D = uyTaslakAl();
  const u = uySekme === 'ses'
    ? { tur: 'ses', isim: 'izleyici_adi', ses: 'Hava korna', ikon: '📯', renk: '#53fc18', sesUrl: '/demo/overlay-files/sesler/hava-korna.ogg', sesSeviye: 0.8, enUzun: 4, ayar: T }
    : Object.assign({ tur: uySekme, test: true, id: 'on' + Date.now().toString(36) }, UY_ORNEK[uySekme] || {});
  if (u.tur !== 'ses' && T.mesajGizle) u.mesaj = '';
  f.contentWindow.postMessage({ chatpark: 'uyariOnizle', u, taslak: T, sesli: uySesli, genelSes: D.genelSes }, location.origin);
}
// form değişiklikleri → taslak
$('uyForm').addEventListener('input', e => {
  const el = e.target, T = uyTaslakAl().tipler[uySekme];
  if (el.dataset.uy) {
    const k = el.dataset.uy; let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'range' || el.type === 'number') v = Number(v) / (Number(el.dataset.carp) || 1);
    T[k] = v; uyKirliYap();
    const out = el.parentElement.querySelector('output');
    if (out && el.type === 'range') out.textContent = el.closest('.uy-iki-aralik') ? `${T.gorunumBas} ms - ${T.gorunumSon} ms` : `${+Number(el.value).toFixed(2)} ${out.textContent.split(' ').slice(1).join(' ')}`;
    if (el.type === 'color') el.nextElementSibling.textContent = v;
    if (k === 'ozelKod' || k === 'sure') { if (k === 'sure') { T.gorunumSon = Math.min(Math.max(T.gorunumSon, 0), v * 1000); } if (k === 'ozelKod') uyFormCiz(T); }
  }
  if (el.dataset.uyv) { const i = +el.closest('.uy-v-kart').dataset.i, v = T.varyantlar[i]; v[el.dataset.uyv] = el.type === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value; uyKirliYap(); }
});
$('uyForm').addEventListener('change', e => { if (e.target.dataset.uy === 'sure') uyFormCiz(uyTaslakAl().tipler[uySekme]); });
$('uyForm').addEventListener('click', e => {
  const T = uyTaslakAl().tipler[uySekme];
  const y = e.target.closest('[data-uy-yerlesim]'); if (y) { T.yerlesim = y.dataset.uyYerlesim; uyKirliYap(); uyFormCiz(T); return; }
  const kn = e.target.closest('[data-uy-konum]'); if (kn) { T.konum = kn.dataset.uyKonum; uyKirliYap(); uyFormCiz(T); return; }
  const yk = e.target.closest('[data-uy-yukle]'); if (yk) { uyDosyaHedef = yk.dataset.uyYukle; $('uyDosya').accept = yk.dataset.tur === 'ses' ? 'audio/*,.mp3,.wav,.ogg,.m4a' : 'image/*,video/webm,video/mp4,.gif,.webm,.mp4'; $('uyDosya').value = ''; $('uyDosya').click(); return; }
  const bs = e.target.closest('[data-uy-bosalt]'); if (bs) { T[bs.dataset.uyBosalt] = ''; uyKirliYap(); uyFormCiz(T); return; }
  const dn = e.target.closest('[data-uy-dinle]'); if (dn) { try { uyDinleSes && uyDinleSes.pause(); } catch (_) { /* */ } uyDinleSes = new Audio(T[dn.dataset.uyDinle]); uyDinleSes.volume = Math.max(0, Math.min(1, Number(T.sesSeviye) || .6)); uyDinleSes.play().catch(() => {}); return; }
  const bg = e.target.closest('[data-uy-baglanti]'); if (bg) {
    const k = bg.dataset.uyBaglanti;
    pencere('Bağlantı yapıştır', `<div class="bp-kutu"><label for="uyBagUrl">${k === 'ses' ? 'Ses dosyasının adresi' : 'Görselin ya da videonun adresi'}</label><input id="uyBagUrl" value="${esc(T[k] || '')}" placeholder="https://…" autocomplete="off" data-cevirme><small>${k === 'ses' ? 'mp3, wav, ogg' : 'png, jpg, gif, webp, webm, mp4'} bağlantısı.</small></div>`,
      () => { const v = $('uyBagUrl').value.trim(); if (v && !/^(https?:\/\/|\/)/i.test(v)) { hataGoster('Bağlantı http:// ya da https:// ile başlamalı.'); return false; } T[k] = v; uyKirliYap(); uyFormCiz(T); }, false);
    setTimeout(() => $('uyBagUrl') && $('uyBagUrl').focus(), 40);
    return;
  }
  const kt = e.target.closest('[data-uy-kutuphane]'); if (kt) return uyKutuphane(kt.dataset.uyKutuphane);
  if (e.target.closest('[data-uyv-ekle]')) { (T.varyantlar = T.varyantlar || []).push({ min: 10, metin: '', gorsel: '', ses: '', sure: '' }); uyKirliYap(); uyFormCiz(T); return; }
  const vs = e.target.closest('[data-uyv-sil]'); if (vs) { T.varyantlar.splice(+vs.dataset.uyvSil, 1); uyKirliYap(); uyFormCiz(T); return; }
  if (e.target.closest('[data-uy-disa]')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ chatpark: 'uyari', tur: uySekme, uyari: T }, null, 2)], { type: 'application/json' })); a.download = `chatpark-uyari-${uySekme}.json`; a.click(); }
});
$('uyDosya').onchange = e => {
  const f = e.target.files[0]; if (!f || !uyDosyaHedef) return;
  const mg = uyDosyaHedef.startsWith('mg:'), alan = mg ? uyDosyaHedef.slice(3) : uyDosyaHedef;
  const tur = alan === 'ses' ? 'ses' : 'gorsel', sinir = tur === 'ses' ? 5 : 20;
  if (f.size > sinir * 1048576) return uyariGoster({ baslik: 'Dosya çok büyük', metin: `Bu dosya ${(f.size / 1048576).toFixed(1)} MB. En fazla ${sinir} MB olabilir.` });
  const r = new FileReader(); const istek = mg ? 'mg:' + alan + ':' + Date.now() : uySekme + ':' + uyDosyaHedef + ':' + Date.now();
  r.onload = () => gonder({ t: 'uyariDosya', tur, ad: f.name, veri: String(r.result).split(',')[1], istek });
  r.readAsDataURL(f);
};
function uyDosyaGeldi(m) {
  if (m.hata) return uyariGoster({ baslik: 'Dosya yüklenemedi', metin: m.hata });
  const [tur, alan] = String(m.istek || '').split(':'); const T = uyTaslakAl() && uyTaslak.tipler[tur]; if (!T || !alan) return;
  T[alan] = m.url; uyKirliYap(); if (tur === uySekme) uyFormCiz(T);
}
async function uyKutuphane(alan) {
  if (!uySesler) { try { uySesler = await (await fetch('/demo/overlay-files/sesler/paket.json')).json(); } catch (e) { uySesler = []; } }
  const T = uyTaslakAl().tipler[uySekme];
  $('botPerde').innerHTML = `<div class="rehber bot-pencere" role="dialog" aria-modal="true"><div class="bp-bas"><h2>Hazır sesler</h2><button class="sade" id="bpKapat" aria-label="Kapat">${ikon('x', 18)}</button></div>
    <div class="bp-govde uy-kut">${uySesler.map(s => `<div class="uy-kut-s"><span>${esc(s.ikon || '🔊')}</span><b>${esc(s.ad)}</b><button class="sade" data-dinle="${s.id}" aria-label="Dinle">${ikon('play', 15)}</button><button class="kick-buton" data-sec="${s.id}">Seç</button></div>`).join('')}</div></div>`;
  $('botPerde').classList.remove('gizli');
  const kapat = () => $('botPerde').classList.add('gizli'); $('bpKapat').onclick = kapat;
  let a = null;
  $('botPerde').querySelector('.uy-kut').onclick = e => {
    const d = e.target.closest('[data-dinle]'); if (d) { if (a) a.pause(); a = new Audio(`/demo/overlay-files/sesler/${d.dataset.dinle}.ogg`); a.volume = .5; a.play().catch(() => {}); }
    const s = e.target.closest('[data-sec]'); if (s) { if (a) a.pause(); T[alan] = `/demo/overlay-files/sesler/${s.dataset.sec}.ogg`; uyKirliYap(); uyFormCiz(T); kapat(); }
  };
}
function uyKaydet() {
  const D = uyTaslakAl(); if (!D) return;
  gonder({ t: 'gameSettings', id: 'uyarilar', settings: JSON.parse(JSON.stringify(D)) });
  const g = uyOyun(); if (g) Object.assign(g.settings, JSON.parse(JSON.stringify(D)));
  uyKirli = false; $('uyBekleyen').classList.add('gizli'); kaydedildiGoster();
}
$('uyKaydet').onclick = uyKaydet;
$('uyTurler').addEventListener('click', e => {
  const an = e.target.closest('[data-uy-tur-anahtar]');
  if (an) { const c = an.querySelector('input'); if (e.target !== c) return; const T = uyTaslakAl().tipler[c.dataset.uyTurAcik]; T.acik = c.checked; uyKirliYap(); an.title = c.checked ? 'Bu uyarıyı kapat' : 'Bu uyarıyı aç'; return; }
  const b = e.target.closest('[data-uy-sekme]'); if (!b || b.dataset.uySekme === uySekme) return;
  uySekme = b.dataset.uySekme; uyTurlerCiz(); uyFormCiz(uyTaslakAl().tipler[uySekme]); $('uyForm').scrollTop = 0;
});
$('uyTurler').addEventListener('keydown', e => { const b = e.target.closest('[data-uy-sekme]'); if (b && (e.key === 'Enter' || e.key === ' ') && e.target === b) { e.preventDefault(); b.click(); } });
$('uyOnizle').onclick = uyOnizle;
$('uyYayinda').onclick = () => { if (uyKirli) uyKaydet(); setTimeout(() => gonder({ t: 'gameAction', id: 'uyarilar', action: 'test', data: uySekme }), 150); };
$('uySesli').onclick = () => { uySesli = !uySesli; uyarilarCizArac(); };
$('uyArka').addEventListener('click', e => { const b = e.target.closest('[data-uy-arka]'); if (!b) return; uyArka = b.dataset.uyArka; uyarilarCizArac(); });
function uyarilarCizArac() {
  $('uyOnizleme').dataset.arka = uyArka;
  document.querySelectorAll('[data-uy-arka]').forEach(b => b.classList.toggle('secili', b.dataset.uyArka === uyArka));
  $('uySesli').innerHTML = ikon(uySesli ? 'volume-2' : 'volume-x', 16); $('uySesli').setAttribute('aria-pressed', String(uySesli)); $('uySesli').classList.toggle('acik', uySesli);
  $('uySesli').title = uySesli ? 'Önizlemede ses açık' : 'Önizlemede sesi çal';
}
$('uyAyri').onclick = () => {
  const url = durum.overlayUrl + '/uyarilar';
  pencere('Uyarıları ayrı kaynak olarak ekle', `<p class="aciklama">Bu adresi OBS'te 1920×1080 tarayıcı kaynağı olarak ekle. Ana Chatpark overlay'i zaten ekliyse gerek yok, uyarılar iki kez görünür.</p>
    <div class="satir"><input id="uyUrl" readonly value="${esc(url)}" aria-label="Uyarılar adresi"><button class="kick-buton" id="uyKopyala">${ikon('copy', 15)}Kopyala</button></div>`, null, false, { tek: true });
  $('uyKopyala').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(url); kaydedildiGoster('Kopyalandı'); };
};
$('uyAcik').onchange = e => gonder({ t: 'gameEnabled', id: 'uyarilar', enabled: e.target.checked });
$('uyIce').onclick = () => { $('uyIceDosya').value = ''; $('uyIceDosya').click(); };
$('uyIceDosya').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(t => {
    let d; try { d = JSON.parse(t); } catch (_) { return uyariGoster({ baslik: 'Dosya okunamadı', metin: 'Chatpark\'tan dışa aktarılmış bir uyarı dosyası seç.' }); }
    const D = uyTaslakAl();
    if (d.uyari && d.tur && D.tipler[d.tur]) Object.assign(D.tipler[d.tur], d.uyari);
    else if (d.tipler) for (const [k, v] of Object.entries(d.tipler)) if (D.tipler[k]) Object.assign(D.tipler[k], v);
    uyKirliYap(); uyarilarCiz();
  });
};
$('uyGelismis').onclick = () => {
  const D = uyTaslakAl();
  pencere('Gelişmiş ayarlar', `
    <div class="bp-iki"><div class="bp-kutu"><label for="ugAralik">Uyarılar arası bekleme</label><select id="ugAralik">${[0, 0.5, 1, 2, 3, 5, 10].map(n => `<option value="${n}" ${n === Number(D.aralik) ? 'selected' : ''}>${n} sn</option>`).join('')}</select></div>
    <div class="bp-kutu"><label for="ugSes">Genel ses düzeyi</label><input type="range" id="ugSes" min="0" max="100" value="${Math.round((Number(D.genelSes) || 1) * 100)}"></div></div>
    <div class="bp-kutu"><label for="ugSinir">Sırada en fazla uyarı</label><select id="ugSinir">${[10, 20, 30, 50, 100].map(n => `<option ${n === Number(D.kuyrukSinir) ? 'selected' : ''}>${n}</option>`).join('')}</select><small>Çok fazla olay arka arkaya gelirse en eskiler atlanır.</small></div>
    <div class="bp-kutu"><label>Sıradaki uyarılar</label><div class="satir"><button id="ugAtla">${ikon('skip-forward', 15)}Şu ankini atla</button><button id="ugTemizle">${ikon('eraser', 15)}Sırayı temizle</button></div></div>`,
    () => { D.aralik = Number($('ugAralik').value); D.genelSes = Number($('ugSes').value) / 100; D.kuyrukSinir = Number($('ugSinir').value); uyKaydet(); });
  $('ugAtla').onclick = () => gonder({ t: 'gameAction', id: 'uyarilar', action: 'atla' });
  $('ugTemizle').onclick = () => gonder({ t: 'gameAction', id: 'uyarilar', action: 'temizle' });
};

// ---------- Sadakat sistemi: Sıralama · Mağaza · Satış kayıtları ----------
let sdSekme = 'siralama', sdListe = null, sdAra = '', sdAdet = 10, sdSayfa = 1, sdOlcut = 'seviye';
const mgOyun = () => durum.games.find(g => g.id === 'magaza');
const sureYazi = dk => { dk = Math.round(dk || 0); const s = Math.floor(dk / 60), d = dk % 60; return s ? `${s}sa ${d}dk` : `${d} dk`; };
function sadakatCiz() {
  document.querySelectorAll('#sdSekmeler [data-sd-sekme]').forEach(b => b.classList.toggle('secili', b.dataset.sdSekme === sdSekme));
  if (sdSekme === 'siralama') return siralamaCiz();
  if (sdSekme === 'magaza') return magazaCiz();
  return satisCiz();
}
$('sdSekmeler').onclick = e => { const b = e.target.closest('[data-sd-sekme]'); if (!b) return; sdSekme = b.dataset.sdSekme; sadakatCiz(); };
function siralamaIste() { gonder({ t: 'sadakatListe', ara: sdAra, adet: sdAdet, sayfa: sdSayfa, olcut: sdOlcut }); }

function siralamaCiz() {
  const L = sdListe;
  const bas = (k, a) => `<th>${k ? `<button class="sd-sirala${sdOlcut === k ? ' secili' : ''}" data-sd-olcut="${k}">${esc(a)}${ikon('chevron-down', 13)}</button>` : esc(a)}</th>`;
  const sayfaSay = L ? Math.max(1, Math.ceil(L.toplam / L.adet)) : 1;
  const sayfalar = []; for (let i = Math.max(1, sdSayfa - 2); i <= Math.min(sayfaSay, sdSayfa + 2); i++) sayfalar.push(i);
  $('sdIcerik').innerHTML = `<div class="sd-arac">
      <div class="sd-ara"><input type="search" id="sdAra" placeholder="Ara..." value="${esc(sdAra)}" aria-label="İzleyici ara"><button class="kick-buton" id="sdAraBtn" aria-label="Ara">${ikon('search', 16)}</button></div>
      <label class="sd-goster">Göster: <select id="sdAdet">${[10, 25, 50, 100].map(n => `<option ${n === sdAdet ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="sd-ayarla"><button id="sdMenuAc">${ikon('settings', 16)}Ayarla${ikon('chevron-down', 16)}</button>
        <div class="sd-menu gizli" id="sdMenu"><button data-sd-menu="csv">${ikon('download', 15)}CSV olarak indir</button><button data-sd-menu="sifirla" class="tehlike-yazi">${ikon('rotate-ccw', 15)}Sıralamayı sıfırla</button></div></div>
    </div>
    <table class="bot-tablo sd-tablo"><thead><tr><th>Sıra</th><th>İsim</th>${bas('seviye', 'Seviye')}${bas('coin', 'Coin')}${bas('izleme', 'İzleme süresi')}<th>İşlemler</th></tr></thead><tbody>${!L ? '<tr><td colspan="7" class="aciklama">Yükleniyor…</td></tr>' : L.satirlar.length ? L.satirlar.map(v => `<tr>
      <td>${v.sira}</td><td class="bt-komut" data-cevirme>${esc(v.ad)}</td><td>${v.seviye}</td><td>${(v.puan || 0).toLocaleString('tr-TR')}</td><td>${esc(sureYazi(v.izleme))}</td>
      <td class="bt-ayar"><button class="sade kucuk-buton" data-sd-duzenle="${esc(v.k)}" aria-label="Düzenle">${ikon('pencil', 15)}</button><button class="sade kucuk-buton tehlike-yazi" data-sd-sil="${esc(v.k)}" aria-label="Sil">${ikon('trash-2', 15)}</button></td></tr>`).join('')
      : `<tr><td colspan="6"><div class="bot-yakinda">${ikon('crown', 22)}<b>${sdAra ? 'Aramana uyan izleyici yok' : 'Kanalında henüz veri yok'}</b><span>İzleyiciler sohbet ettikçe, oyun oynadıkça ve yayın izledikçe burada sıralanır.</span></div></td></tr>`}</tbody></table>
    ${L && sayfaSay > 1 ? `<div class="sd-sayfalar"><button data-sd-sayfa="1" ${sdSayfa === 1 ? 'disabled' : ''} aria-label="İlk sayfa">«</button><button data-sd-sayfa="${sdSayfa - 1}" ${sdSayfa === 1 ? 'disabled' : ''} aria-label="Önceki">‹</button>${sayfalar.map(i => `<button data-sd-sayfa="${i}" class="${i === sdSayfa ? 'secili' : ''}">${i}</button>`).join('')}<button data-sd-sayfa="${sdSayfa + 1}" ${sdSayfa === sayfaSay ? 'disabled' : ''} aria-label="Sonraki">›</button><button data-sd-sayfa="${sayfaSay}" ${sdSayfa === sayfaSay ? 'disabled' : ''} aria-label="Son sayfa">»</button></div>` : ''}`;
  const ara = () => { sdAra = $('sdAra').value.trim(); sdSayfa = 1; siralamaIste(); };
  $('sdAraBtn').onclick = ara; $('sdAra').onkeydown = e => { if (e.key === 'Enter') ara(); };
  $('sdAdet').onchange = e => { sdAdet = Number(e.target.value); sdSayfa = 1; siralamaIste(); };
  $('sdMenuAc').onclick = e => { e.stopPropagation(); $('sdMenu').classList.toggle('gizli'); };
}
document.addEventListener('click', () => { const m = $('sdMenu'); if (m) m.classList.add('gizli'); });
$('sdIcerik').addEventListener('click', async e => {
  const o = e.target.closest('[data-sd-olcut]'); if (o) { sdOlcut = o.dataset.sdOlcut; sdSayfa = 1; return siralamaIste(); }
  const p = e.target.closest('[data-sd-sayfa]'); if (p && !p.disabled) { sdSayfa = Number(p.dataset.sdSayfa); return siralamaIste(); }
  const d = e.target.closest('[data-sd-duzenle]'); if (d) { const v = sdListe.satirlar.find(x => x.k === d.dataset.sdDuzenle); if (v) return pencere(`${v.ad} düzenle`, `
      <div class="bp-kutu"><label for="sdCoin">Coin</label><input id="sdCoin" type="number" min="0" value="${v.puan || 0}"><small>Oyunlarda kazanılır ve harcanır (Düello, Piyango, Tahmin, Çark).</small></div>
      <div class="bp-kutu"><label for="sdIzleme">İzleme süresi (dakika)</label><input id="sdIzleme" type="number" min="0" value="${Math.round(v.izleme)}"></div>
      <div class="bp-kutu"><label for="sdXp">XP</label><input id="sdXp" type="number" min="0" value="${v.xp}"><small>Şu an ${v.seviye}. seviye. Seviye XP'den hesaplanır.</small></div>`,
      () => { gonder({ t: 'sadakatDuzenle', k: v.k, coin: Number($('sdCoin').value), izleme: Number($('sdIzleme').value), xp: Number($('sdXp').value) }); setTimeout(siralamaIste, 200); }); }
  const s = e.target.closest('[data-sd-sil]'); if (s) { if (await onay('Bu izleyici sıralamadan silinsin mi? Puanı, seviyesi ve izleme süresi sıfırlanır.')) { gonder({ t: 'sadakatSil', k: s.dataset.sdSil }); setTimeout(siralamaIste, 200); } return; }
  const m = e.target.closest('[data-sd-menu]'); if (m) {
    if (m.dataset.sdMenu === 'sifirla') { ekstraPenceresi('sifirla'); const onay = $('bpOnayla'); const eski = onay.onclick; onay.onclick = () => { eski(); setTimeout(siralamaIste, 300); }; }
    if (m.dataset.sdMenu === 'csv') { gonder({ t: 'sadakatListe', ara: '', adet: 100000, sayfa: 1, olcut: sdOlcut, csv: true }); }
  }
});
function sadakatListeGeldi(m) {
  if (m.csv) {
    const satir = v => [v.sira, v.ad, v.seviye, v.puan || 0, Math.round(v.izleme)].map(x => `"${String(x).replace(/"/g, '""')}"`).join(',');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿Sıra,İsim,Seviye,Coin,İzleme (dk)\n' + m.satirlar.map(satir).join('\n')], { type: 'text/csv' })); a.download = 'chatpark-siralama.csv'; a.click(); return;
  }
  sdListe = m; if (sayfa === 'sadakat' && sdSekme === 'siralama') siralamaCiz();
}

// ---------- Mağaza ----------
function magazaCiz() {
  const g = mgOyun(); if (!g) return;
  const l = (g.settings.oduller || []);
  $('sdIcerik').innerHTML = `<div class="sd-kart">
      <div class="sd-kart-bas"><span class="sd-ik">${ikon('link', 16)}</span><b>OBS Widget'ı</b><label class="anahtar" title="Mağazayı aç/kapat"><input type="checkbox" id="mgAcik" ${g.enabled ? 'checked' : ''}><span></span></label><span class="uy-durum">${g.enabled ? "Mağaza açık: ödüller Kick'in kanal puanı menüsünde" : 'Mağaza kapalı'}</span></div>
      <div class="sd-kart-govde"><label>Widget URL'si:</label><div class="satir"><input id="mgUrl" readonly value="${esc(durum.overlayUrl + '/magaza')}"><button class="kick-buton" id="mgKopyala">Kopyala</button></div>
      <small>Ana Chatpark kaynağı OBS'te ekliyse satın alınan ödüller zaten orada görünür.</small></div></div>
    ${l.length ? `<div class="mg-arac"><span>${mgKickDurum()}</span><button class="kick-buton" id="mgEkle">${ikon('plus', 16)}Ödül ekle</button></div>
      <div class="mg-liste">${l.map((o, i) => `<div class="mg-odul${o.acik ? '' : ' kapali'}">
        <span class="mg-no">${i + 1}</span>
        <div class="mg-bilgi"><b data-cevirme>${esc(o.ad)}</b><span data-cevirme>${esc(o.aciklama || '')}</span>
          <div class="mg-etiket">${o.ses ? `<i>${ikon('music', 12)}Ses</i>` : ''}${o.gorsel ? `<i>${ikon('image', 12)}Görsel</i>` : ''}${o.mesaj ? `<i>${ikon('message-square', 12)}Sohbet mesajı</i>` : ''}${o.tts ? `<i>${ikon('audio-lines', 12)}Sesli okuma</i>` : ''}${o.onay ? `<i>${ikon('check', 12)}Onaylı</i>` : ''}${o.spotify ? `<i>${ikon('disc-3', 12)}Spotify</i>` : ''}${o.obs && o.obs.tur ? `<i>${ikon('clapperboard', 12)}OBS</i>` : ''}${o.stok ? `<i>Stok: ${Math.max(0, o.stok - (o.satildi || 0))}/${o.stok}</i>` : ''}</div></div>
        <span class="mg-fiyat">${(o.fiyat || 0).toLocaleString('tr-TR')} <small>kanal puanı</small></span>${o.kickId ? `<span class="mg-kick" title="Kick'te ödül olarak duruyor">${ikon('circle-check', 14)}Kick'te</span>` : ''}
        <button class="sade kucuk-buton" data-mg-dene="${o.id}" title="Dene" aria-label="Dene">${ikon('play', 15)}</button>
        <button class="sade kucuk-buton" data-mg-duzenle="${o.id}" aria-label="Düzenle">${ikon('pencil', 15)}</button>
        <button class="sade kucuk-buton tehlike-yazi" data-mg-sil="${o.id}" aria-label="Sil">${ikon('trash-2', 15)}</button>
        <label class="anahtar"><input type="checkbox" data-mg-acik="${o.id}" ${o.acik ? 'checked' : ''}><span></span></label></div>`).join('')}</div>`
    : `<div class="sd-bos"><span class="sd-bos-ik">${ikon('gift', 26)}</span><b>Mağazanda henüz ödül yok</b><span>Ödüller Kick'te kanal puanı ödülü olarak açılır; izleyicilerin Kick kanal puanlarıyla alır, Chatpark yerine getirir: bir ses, yayında bir görsel, sohbette bir mesaj ve çok daha fazlası.</span><button class="kick-buton" id="mgEkle">${ikon('plus', 16)}İlk ödülümü oluştur</button></div>`}`;
  $('mgAcik').onchange = e => gonder({ t: 'gameEnabled', id: 'magaza', enabled: e.target.checked });
  $('mgKopyala').onclick = () => { navigator.clipboard && navigator.clipboard.writeText($('mgUrl').value); kaydedildiGoster(); };
  $('mgEkle').onclick = () => odulPenceresi(null);
}
const mgAksiyon = (action, data) => gonder({ t: 'gameAction', id: 'magaza', action, data });
$('sdIcerik').addEventListener('change', e => { const a = e.target.closest('[data-mg-acik]'); if (a) mgAksiyon('odulKaydet', { id: a.dataset.mgAcik, acik: a.checked }); });
$('sdIcerik').addEventListener('click', async e => {
  const l = (mgOyun() || { settings: {} }).settings.oduller || [];
  const d = e.target.closest('[data-mg-duzenle]'); if (d) return odulPenceresi(l.find(o => o.id === d.dataset.mgDuzenle));
  const s = e.target.closest('[data-mg-sil]'); if (s) { const o = l.find(x => x.id === s.dataset.mgSil); if (o && await onay(`"${o.ad}" ödülü silinsin mi?`)) mgAksiyon('odulSil', o.id); return; }
  const t = e.target.closest('[data-mg-dene]'); if (t) { mgAksiyon('odulDene', t.dataset.mgDene); kaydedildiGoster(); return; }
  const on = e.target.closest('[data-satis-onayla]'); if (on) return mgAksiyon('onayla', on.dataset.satisOnayla);
  const rd = e.target.closest('[data-satis-reddet]'); if (rd) { if (await onay('Bu istek reddedilsin mi? Puanı iade edilir.')) mgAksiyon('reddet', rd.dataset.satisReddet); return; }
  if (e.target.closest('#satisTemizle')) { if (await onay('Bütün satış kayıtları silinsin mi?')) mgAksiyon('kayitTemizle'); }
});
$('botPerde').addEventListener('click', e => {
  const yk = e.target.closest('[data-mg-yukle]'); if (yk) { uyDosyaHedef = 'mg:' + yk.dataset.mgYukle; $('uyDosya').accept = yk.dataset.mgYukle === 'ses' ? 'audio/*,.mp3,.wav,.ogg,.m4a' : 'image/*,video/webm,video/mp4,.gif,.webm,.mp4'; $('uyDosya').value = ''; $('uyDosya').click(); }
});
let mgTaslak = null;
const ODUL_SABLON = {
  ses: { ad: 'Ses çal', aciklama: 'Yayında bir ses çalar', fiyat: 300, ses: '/demo/overlay-files/sesler/hava-korna.ogg' },
  gorsel: { ad: 'Ekranda görsel', aciklama: 'Yayında bir görsel ya da GIF gösterir', fiyat: 500 },
  mesaj: { ad: 'Selam ver', aciklama: 'Bot sohbette sana özel bir mesaj yazar', fiyat: 100, mesaj: '👋 {isim} herkese selam gönderdi!' },
  tts: { ad: 'Sesli mesaj', aciklama: 'Yazdığın mesaj yayında sesli okunur', fiyat: 800, tts: true, girdi: true },
  istek: { ad: 'Şarkı seçtir', aciklama: 'Yayıncı istediğin şarkıyı açar', fiyat: 1000, girdi: true, onay: true },
  spotify: { ad: 'Şarkı iste', aciklama: "İstediğin şarkı Spotify'da sıraya eklenir", fiyat: 500, spotify: true, girdi: true },
  obs: { ad: 'Sahne değiştir', aciklama: 'Yayın 30 saniyeliğine başka sahneye geçer', fiyat: 1000, obs: { tur: 'sahne', sahne: '', islem: 'goster', sure: 30 } }
};
function odulPenceresi(o, sablon) {
  if (!o && !sablon) {
    pencere('Ne tür bir ödül?', `<div class="mg-sablon">${[['ses', 'music', 'Bir ses', 'Yayında ses çalar'], ['gorsel', 'image', 'Yayında bir görsel', 'Resim, GIF ya da video gösterir'], ['mesaj', 'message-square', 'Sohbette bir mesaj', 'Bot sohbete özel bir mesaj yazar'], ['tts', 'audio-lines', 'Sesli mesaj', 'İzleyicinin yazdığını sesli okur'], ['istek', 'check', 'Yayıncıya istek', 'Sen onaylayınca gerçekleşir (şarkı, oyun…)'], ['spotify', 'disc-3', 'Spotify şarkı isteği', 'İzleyicinin yazdığı şarkı sıraya eklenir'], ['obs', 'clapperboard', "OBS'te sahne / kaynak", 'Sahne değiştirir ya da bir kaynağı gösterir']].map(([k, ik, a, d]) => `<button data-sablon="${k}">${ikon(ik, 22)}<b>${esc(a)}</b><span>${esc(d)}</span></button>`).join('')}</div>`, () => false);
    $('bpOnayla').classList.add('gizli');
    $('botPerde').querySelector('.mg-sablon').onclick = e => { const b = e.target.closest('[data-sablon]'); if (b) odulPenceresi(null, b.dataset.sablon); };
    return;
  }
  mgTaslak = Object.assign({ ad: '', aciklama: '', fiyat: 500, gorsel: '', ses: '', sesSeviye: .6, sure: 6, mesaj: '', tts: false, girdi: false, onay: false, stok: 0, bekleme: 0, sadeceAbone: false, acik: true }, sablon ? ODUL_SABLON[sablon] : {}, o || {});
  const T = mgTaslak, kutu = (id, etiket, ic, not) => `<div class="bp-kutu"><label for="${id}">${etiket}</label>${ic}${not ? `<small>${not}</small>` : ''}</div>`;
  const onay = (id, etiket, v) => `<label class="bp-onay"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}> ${etiket}</label>`;
  pencere(o ? 'Ödülü düzenle' : 'Ödül oluştur', `
    <div class="bp-iki">${kutu('mgAd', 'Ödülün adı', `<input id="mgAd" maxlength="60" value="${esc(T.ad)}" data-cevirme>`)}${kutu('mgFiyat', 'Fiyat (Kick kanal puanı)', `<input id="mgFiyat" type="number" min="0" value="${T.fiyat}">`)}</div>
    ${kutu('mgAciklama', 'Açıklama', `<input id="mgAciklama" maxlength="200" value="${esc(T.aciklama)}" data-cevirme>`)}
    ${kutu('mgGorsel', 'Görsel (isteğe bağlı)', `<div class="uy-dosya"><input id="mgGorsel" value="${esc(T.gorsel)}" placeholder="Resim, GIF ya da video adresi" data-cevirme><button class="kick-buton" data-mg-yukle="gorsel" aria-label="Yükle">${ikon('upload', 16)}</button></div>`)}
    ${kutu('mgSes', 'Ses (isteğe bağlı)', `<div class="uy-dosya"><input id="mgSes" value="${esc(T.ses)}" placeholder="Ses dosyası adresi" data-cevirme><button class="kick-buton" data-mg-yukle="ses" aria-label="Yükle">${ikon('upload', 16)}</button><button class="kick-buton" id="mgPano" aria-label="Ses panosundan seç" title="Ses panosundan seç">${ikon('volume-2', 16)}</button><button class="kick-buton" id="mgKut" aria-label="Hazır sesler" title="Hazır sesler">${ikon('library', 16)}</button></div>`)}
    <div class="bp-iki">${kutu('mgSure', 'Ekranda kalma (sn)', `<input id="mgSure" type="number" min="1" max="60" value="${T.sure}">`)}${kutu('mgSesSeviye', 'Ses düzeyi', `<input id="mgSesSeviye" type="range" min="0" max="100" value="${Math.round(T.sesSeviye * 100)}">`)}</div>
    ${kutu('mgMesaj', 'Sohbet mesajı (isteğe bağlı)', `<input id="mgMesaj" maxlength="400" value="${esc(T.mesaj)}" data-cevirme>`, 'Satın alınınca bot bunu yazar. {isim}, {odul} ve {girdi} kullanabilirsin.')}
    <div class="bp-kutu">${onay('mgGirdi', 'İzleyiciden mesaj iste (ör. şarkı adı)', T.girdi)}${onay('mgTts', 'İzleyicinin mesajını sesli oku', T.tts)}${onay('mgOnay', 'Gerçekleşmeden önce benim onayım gereksin (reddedersem Kick kanal puanı iade edilir)', T.onay)}</div>
    <h3 class="ent-h3">Entegrasyonlar</h3>
    <div class="bp-kutu">${onay('mgSpotify', "Spotify'da sıraya ekle (izleyicinin yazdığı şarkı adı ya da linki)", T.spotify)}<small id="mgSpNot">${ent && ent.spotify && ent.spotify.bagli ? 'Şarkı eklenemezse (Spotify kapalı, Premium yok…) puan otomatik iade edilir.' : 'Spotify bağlı değil. Entegrasyonlar › Spotify bölümünden bağla.'}</small></div>
    <div class="bp-kutu"><label for="mgObsTur">OBS'te</label><select id="mgObsTur"><option value="">Hiçbir şey yapma</option><option value="sahne" ${T.obs && T.obs.tur === 'sahne' ? 'selected' : ''}>Sahne değiştir</option><option value="kaynak" ${T.obs && T.obs.tur === 'kaynak' ? 'selected' : ''}>Bir kaynağı göster / gizle</option></select>
      <div id="mgObsAlan" class="mg-obs">
        <input id="mgObsSahne" list="mgSahneList" placeholder="Sahne adı" value="${esc((T.obs && T.obs.sahne) || '')}" data-cevirme><datalist id="mgSahneList"></datalist>
        <input id="mgObsKaynak" list="mgKaynakList" placeholder="Kaynak adı" value="${esc((T.obs && T.obs.kaynak) || '')}" data-cevirme><datalist id="mgKaynakList"></datalist>
        <select id="mgObsIslem"><option value="goster">Göster</option><option value="gizle" ${T.obs && T.obs.islem === 'gizle' ? 'selected' : ''}>Gizle</option><option value="degistir" ${T.obs && T.obs.islem === 'degistir' ? 'selected' : ''}>Aç/kapa</option></select>
        <label class="mg-obs-sure"><input id="mgObsSure" type="number" min="0" max="600" value="${(T.obs && T.obs.sure) || 0}"> sn sonra geri al</label>
      </div><small id="mgObsNot">${ent && ent.obs && ent.obs.bagli ? '0 sn = kalıcı. Sahne ve kaynak adları OBS\'teki gibi olmalı.' : 'OBS bağlı değil. Entegrasyonlar › OBS Studio bölümünden bağla.'}</small></div>
    <div class="bp-iki">${kutu('mgStok', 'Stok', `<input id="mgStok" type="number" min="0" value="${T.stok}">`, '0 = sınırsız')}${kutu('mgBekleme', 'Kişi başı bekleme (sn)', `<input id="mgBekleme" type="number" min="0" value="${T.bekleme}">`)}</div>`,
  () => {
    const d = { id: o && o.id, ad: $('mgAd').value.trim(), aciklama: $('mgAciklama').value, fiyat: Number($('mgFiyat').value), gorsel: $('mgGorsel').value.trim(), ses: $('mgSes').value.trim(), sure: Number($('mgSure').value), sesSeviye: Number($('mgSesSeviye').value) / 100, mesaj: $('mgMesaj').value, girdi: $('mgGirdi').checked, tts: $('mgTts').checked, onay: $('mgOnay').checked,  spotify: $('mgSpotify').checked, obs: $('mgObsTur').value ? { tur: $('mgObsTur').value, sahne: $('mgObsSahne').value.trim(), kaynak: $('mgObsKaynak').value.trim(), islem: $('mgObsIslem').value, sure: Number($('mgObsSure').value) } : null, stok: Number($('mgStok').value), bekleme: Number($('mgBekleme').value), acik: T.acik };
    if (!d.ad) { hataGoster('Ödülün adını yaz.'); return false; }
    if (d.obs && !d.obs.sahne) { hataGoster("OBS için sahne adını yaz."); return false; }
    if (d.obs && d.obs.tur === 'kaynak' && !d.obs.kaynak) { hataGoster('OBS için kaynak adını yaz.'); return false; }
    mgAksiyon('odulKaydet', d);
  });
  const obsGoster = () => { const t = $('mgObsTur').value; $('mgObsAlan').classList.toggle('gizli', !t); $('mgObsKaynak').classList.toggle('gizli', t !== 'kaynak'); $('mgObsIslem').classList.toggle('gizli', t !== 'kaynak'); };
  $('mgObsTur').onchange = obsGoster; obsGoster();
  $('mgObsSahne').oninput = obsListeGeldi;
  if (!ent) gonder({ t: 'entegrasyon' });
  if (ent && ent.obs && ent.obs.bagli) entIslem('obsListe', 'obs'); else obsListeGeldi();
  // ses seçme listesi: hazır sesler ya da Ses panosundaki sesler
  let ilkAd = T.ad;
  const sesListesi = (tur, liste) => {
    const eski = $('botPerde').querySelector('.mg-kut-liste'); if (eski) { const ayni = eski.dataset.tur === tur; eski.remove(); if (ayni) return; }
    const kutu2 = document.createElement('div'); kutu2.className = 'mg-kut-liste'; kutu2.dataset.tur = tur;
    kutu2.innerHTML = liste.length ? liste.map((x, i) => `<button data-i="${i}">${esc(x.ikon || '')} ${esc(x.ad)}</button>`).join('') : `<small>${tur === 'pano' ? 'Ses panosunda henüz ses yok.' : 'Hazır ses bulunamadı.'}</small>`;
    $('mgSes').closest('.bp-kutu').appendChild(kutu2);
    kutu2.onclick = e => {
      const b = e.target.closest('[data-i]'); if (!b) return; const x = liste[b.dataset.i];
      $('mgSes').value = x.url;
      if (!$('mgAd').value.trim() || (!o && $('mgAd').value.trim() === ilkAd)) { $('mgAd').value = x.ad; ilkAd = x.ad; }   // şablonun adı seçilen sesin adıyla değişir
      if (x.gorselUrl && !$('mgGorsel').value.trim()) $('mgGorsel').value = x.gorselUrl;
      kutu2.querySelectorAll('.secili').forEach(y => y.classList.remove('secili')); b.classList.add('secili');
      const a = new Audio(x.url); a.volume = .5; a.play().catch(() => {});
    };
  };
  $('mgPano').onclick = () => sesListesi('pano', ((durum.oduller && durum.oduller.sesler) || []).map(x => ({ ad: x.ad, ikon: x.ikon || '🔊', url: x.url, gorselUrl: x.gorselGoster !== false ? x.gorselUrl : null })));
  $('mgKut').onclick = async () => {
    if (!uySesler) { try { uySesler = await (await fetch('/demo/overlay-files/sesler/paket.json')).json(); } catch (e) { uySesler = []; } }
    sesListesi('hazir', uySesler.map(s => ({ ad: s.ad, ikon: s.ikon, url: `/demo/overlay-files/sesler/${s.id}.ogg` })));
  };
}
function mgDosyaGeldi(alan, url) { const el = $(alan === 'ses' ? 'mgSes' : 'mgGorsel'); if (el) el.value = url; }

// ---------- Satış kayıtları ----------
function satisCiz() {
  const g = mgOyun(); const l = (g && g.overlay && g.overlay.satislar) || [];
  const DURUM = { bekliyor: ['Bekliyor', 'bekliyor'], tamam: ['Tamamlandı', 'tamam'], iade: ['İade edildi', 'iade'] };
  $('sdIcerik').innerHTML = l.length ? `<div class="mg-arac"><span>${l.filter(s => s.durum === 'bekliyor').length} istek onay bekliyor</span><button id="satisTemizle">${ikon('eraser', 15)}Kayıtları temizle</button></div>
    <table class="bot-tablo"><thead><tr><th>Zaman</th><th>İzleyici</th><th>Ödül</th><th>Mesaj</th><th>Kanal puanı</th><th>Durum</th><th></th></tr></thead><tbody>${l.map(s => `<tr>
      <td>${new Date(s.zaman).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td class="bt-komut" data-cevirme>${esc(s.kim)}</td><td data-cevirme>${esc(s.odulAd)}</td><td data-cevirme>${esc(s.girdi || '—')}</td><td>${s.fiyat}</td>
      <td><span class="sd-durum ${DURUM[s.durum][1]}">${esc(DURUM[s.durum][0])}</span></td>
      <td class="bt-ayar">${s.durum === 'bekliyor' ? `<button class="kick-buton kucuk" data-satis-onayla="${s.id}">${ikon('check', 14)}Onayla</button> <button class="kucuk-buton tehlike-yazi" data-satis-reddet="${s.id}">Reddet</button>` : ''}</td></tr>`).join('')}</tbody></table>`
    : `<div class="sd-bos-sade">Kanalında henüz veri yok.</div>`;
}

// ---------- Entegrasyonlar: Discord bildirimleri, bağışlar, Spotify, OBS ----------
let ent = null, obsSahneler = null, entPencere = null;
const ENT_DISCORD = [
  ['twitch', 'tv', '#9146ff', 'Twitch', "Twitch'te yayına başladığında Discord sunucuna mesaj gönder.", 'Twitch kullanıcı adı', 'kanaladi'],
  ['ytLive', 'radio', '#ff3b3b', 'YouTube Live', "YouTube'da canlı yayına başladığında Discord sunucuna mesaj gönder.", 'YouTube kanalı', '@kanaladi ya da kanal adresi'],
  ['ytVideo', 'monitor-play', '#ff3b3b', 'YouTube videoları', "YouTube'da video veya Shorts yayınladığında Discord sunucuna mesaj gönder.", 'YouTube kanalı', '@kanaladi ya da kanal adresi'],
  ['tiktok', 'music-2', '#fe2c55', 'TikTok', "TikTok'a video yüklediğinde Discord sunucuna mesaj gönder.", 'TikTok kullanıcı adı', '@kullaniciadi'],
  ['kick', 'zap', '#53fc18', 'Kick', "Kick'te yayına başladığında Discord sunucuna mesaj gönder.", '', '']
];
function entDurumYazi(d, acik) {
  if (!acik) return '<span class="ent-rozet"><i></i>Kapalı</span>';
  if (d && d.hata) return `<span class="ent-rozet hata" title="${esc(d.hata)}"><i></i>Sorun var</span>`;
  return `<span class="ent-rozet acik"><i></i>Açık</span>`;
}
function entKart(id, ik, renk, ad, acik, aciklama, rozet) {
  return `<button class="ent-kart${acik ? ' acik' : ''}" data-ent="${id}" style="--ent:${renk}"><span class="ent-ust"><span class="ent-ik">${ikon(ik, 22)}</span><span class="ent-ok">${ikon('chevron-right', 18)}</span></span><b>${esc(ad)}</b><span class="ent-ac">${esc(aciklama)}</span>${rozet}</button>`;
}
function entegrasyonlarCiz() {
  if (!ent) { $('entIcerik').innerHTML = '<p class="aciklama">Yükleniyor…</p>'; return; }
  const D = ent.discord, sp = ent.spotify;
  $('entIcerik').innerHTML = `
    <h2 class="ent-baslik">${ikon('webhook', 18)}Discord bildirimleri</h2>
    <p class="aciklama ent-alt">Yayına girdiğinde veya içerik paylaştığında Discord topluluğuna otomatik haber ver.</p>
    <div class="ent-izgara">${ENT_DISCORD.map(([id, ik, renk, ad, ac]) => entKart('discord.' + id, ik, renk, ad, D[id].acik, ac, entDurumYazi(D[id].durum, D[id].acik))).join('')}</div>
    <h2 class="ent-baslik">${ikon('hand-coins', 18)}Bağışlar</h2>
    <p class="aciklama ent-alt">Bağış sayfanı bağla: gelen her bağış Uyarılar'da gösterilir ve Bağış Hedefi widget'ını doldurur.</p>
    <div class="ent-izgara">
      ${entKart('se', 'heart-handshake', '#4aa3ff', 'StreamElements', ent.se.acik, 'StreamElements bağış sayfana gelen bağışları al.', entDurumYazi(ent.se.durum, ent.se.acik))}
      ${entKart('sl', 'hand-coins', '#80f5d2', 'Streamlabs', ent.sl.acik, 'Streamlabs bağış sayfana gelen bağışları anında al.', entDurumYazi(ent.sl.durum, ent.sl.acik))}
      ${entKart('bagis', 'settings', '#ffb547', 'Bağış ayarları', true, 'Sohbete teşekkür mesajı ve deneme bağışı.', `<span class="ent-rozet">${ent.bagis.mesajAcik ? 'Teşekkür mesajı açık' : 'Teşekkür mesajı kapalı'}</span>`)}
    </div>
    <h2 class="ent-baslik">${ikon('music', 18)}Müzik ve yayın yazılımı</h2>
    <p class="aciklama ent-alt">Çalan şarkıyı yayında göster, izleyiciler şarkı istesin; mağaza ödülleriyle OBS'te sahne değişsin.</p>
    <div class="ent-izgara">
      ${entKart('spotify', 'disc-3', '#1ed760', 'Spotify', sp.bagli, sp.bagli ? `Bağlı: ${sp.kullanici}. ${sp.calan ? 'Şu an: ' + sp.calan.ad : ''}` : 'Şu an çalan şarkı widget\'ı ve !sr ile şarkı isteği.', sp.bagli ? (sp.hata ? `<span class="ent-rozet hata" title="${esc(sp.hata)}">${ikon('circle-alert', 13)}Sorun var</span>` : `<span class="ent-rozet acik">${ikon('circle-check', 13)}Bağlı</span>`) : '<span class="ent-rozet">Bağlı değil</span>')}
      ${entKart('obs', 'clapperboard', '#c7c9d1', 'OBS Studio', ent.obs.acik, 'Mağaza ödülleriyle sahne değiştir ya da bir kaynağı göster.', !ent.obs.acik ? '<span class="ent-rozet">Kapalı</span>' : ent.obs.bagli ? `<span class="ent-rozet acik">${ikon('circle-check', 13)}Bağlı</span>` : `<span class="ent-rozet hata" title="${esc(ent.obs.hata || '')}">${ikon('circle-alert', 13)}Bağlı değil</span>`)}
    </div>`;
}
$('entIcerik').addEventListener('click', e => { const k = e.target.closest('[data-ent]'); if (k) entPenceresi(k.dataset.ent); });
const entIslem = (islem, bolum, veri) => gonder({ t: 'entegrasyonIslem', islem, bolum, veri });
function entSonucGeldi(m) {
  const el = $('entSonuc');
  if (el && !$('botPerde').classList.contains('gizli')) { el.className = 'ent-sonuc ' + (m.ok ? 'tamam' : 'hata'); el.innerHTML = ikon(m.ok ? 'circle-check' : 'circle-alert', 16) + `<span>${esc(m.mesaj)}</span>`; return; }
  if (m.bolum === 'obs' && m.ok && /WebSocket/.test(m.mesaj || '')) { obsWsAcildi = true; bildirimGoster(m.mesaj); obsCiz(); return; }
  if (!m.ok) hataGoster(m.mesaj);
}
let obsWsAcildi = false;
// OBS'e kendiliğinden bağlanma durumu (OBS ayarı bu bilgisayardaki OBS klasöründen okunur)
function obsOtoHtml() {
  const e = (typeof ent !== 'undefined' && ent && ent.obs) || {}, o = e.oto; if (!o || e.bagli) return '';
  if (!o.bulundu) return `<div class="obs-kurulum-bant bilgi">${ikon('info', 16)}<span><b>Bu bilgisayarda OBS bulunamadı</b><small>OBS Studio'yu kurup bir kez açınca Chatpark ona kendiliğinden bağlanır.</small></span></div>`;
  if (!o.etkin && !obsWsAcildi && !o.yeniBaslat) return `<div class="obs-kurulum-bant">${ikon('plug', 16)}<span><b>OBS'te WebSocket kapalı</b><small>Chatpark'ın OBS'e bağlanabilmesi için açık olmalı. Senin yerine açabilirim; şifreyi de kendim ayarlarım.</small></span><div class="obs-kurulum-arac"><button class="kick-buton kucuk" type="button" data-obs-ws-ac>${ikon('plug', 15)}WebSocket'i aç</button></div></div>`;
  if (obsWsAcildi || o.yeniBaslat) return `<div class="obs-kurulum-bant">${ikon('rotate-ccw', 16)}<span><b>OBS'i kapatıp yeniden aç</b><small>WebSocket açıldı. OBS yeniden açılınca Chatpark kendiliğinden bağlanır, sahnelerin de kurulur.</small></span></div>`;
  return `<div class="obs-kurulum-bant bilgi">${ikon('loader-circle', 16)}<span><b>OBS'e bağlanılıyor</b><small>Şifre bu bilgisayardaki OBS'ten okundu; OBS açık değilse açınca bağlanır.</small></span></div>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-obs-ws-ac]')) entIslem('obsWebsocketAc', 'obs'); });
// Discord bildirim penceresi: mesajın Discord'da nasıl görüneceği (sunucudaki kartla aynı düzen)
const DC_RENK = { kick: '#53fc18', twitch: '#9146ff', ytLive: '#ff0000', ytVideo: '#ff0000', tiktok: '#fe2c55' };
const DC_PLATFORM = { kick: 'Kick', twitch: 'Twitch', ytLive: 'YouTube', ytVideo: 'YouTube', tiktok: 'TikTok' };
// Discord önizlemesi: penceredeki ayarların hepsini (renk, şablonlar, görsel, alanlar, buton, gönderen) yansıtır
function dcDeger(id, A, k) { const el = $(id); if (!el) return A[k]; return el.type === 'checkbox' ? el.checked : el.dataset && el.dataset.deger !== undefined && el.classList.contains('bp-secim') ? el.dataset.deger : el.value; }
function dcOnizlemeCiz(alt, bittiGoster) {
  const k = $('enOnizleme'); if (!k) return;
  const kn = durum.kanal || {}, A = ent.discord[alt] || {};
  const g = id => dcDeger(id, A, DC_ALAN[id]);
  const kanalAdi = alt === 'kick' ? ((durum.connection || {}).channel || (durum.kickAuth && durum.kickAuth.user && durum.kickAuth.user.slug) || 'kanaladi') : (String(A.kanal || '').replace(/^@/, '') || 'kanaladi');
  const canli = alt === 'kick' || alt === 'twitch' || alt === 'ytLive', bitti = !!bittiGoster && canli;
  const v = { kanal: alt === 'tiktok' ? '@' + kanalAdi : kanalAdi, baslik: alt === 'kick' ? (kn.baslik || 'Yayın başlığı') : alt === 'ytVideo' ? 'Yeni video başlığı' : alt === 'tiktok' ? '' : 'Yayın başlığı',
    kategori: alt === 'kick' ? (kn.kategori || 'Just Chatting') : alt === 'twitch' ? 'Just Chatting' : '', tur: 'video', platform: DC_PLATFORM[alt], izleyici: kn.izleyici || 128, sure: '3 sa 14 dk',
    link: { kick: 'https://kick.com/', twitch: 'https://twitch.tv/', ytLive: 'https://youtu.be/…', ytVideo: 'https://youtu.be/…', tiktok: 'https://tiktok.com/@' }[alt] + (alt.startsWith('yt') ? '' : kanalAdi) };
  const sab = t => String(t || '').replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/@(everyone|here)/g, '<span class="dc-etiket">@$1</span>').replace(/&lt;@&amp;\d+&gt;/g, '<span class="dc-etiket">@rol</span>').replace(/(https?:\/\/[^\s<]+)/g, '<span class="dc-link">$1</span>').replace(/\n/g, '<br>');
  const metin = sab(g('enMesaj'));
  const renk = bitti ? '#4f545c' : (g('enRenkAcik') ? g('enRenk') : DC_RENK[alt]);
  const gorsel = g('enGorsel'), kucuk = g('enKucuk'), kimlik = g('enKimlik'), buton = g('enButon');
  const profil = `<span class="dc-avatar-k"></span>`;
  const gorselYazi = { otomatik: 'OBS ekranı (yoksa yayın kapağı)', obs: 'OBS\'teki yayın ekranı', platform: canli ? 'Yayın kapağı' : 'Video kapağı', ozel: 'Özel görsel', kategori: 'Kategori görseli' }[gorsel];
  const ozelUrl = gorsel === 'ozel' && A.ozelResimOn ? A.ozelResimOn : (gorsel === 'ozel' && /^\/ozel-ses\/|^https:/.test(g('enOzelResim') || '') ? g('enOzelResim') : '');
  const resim = gorsel === 'yok' ? '' : ozelUrl ? `<img class="dc-resim-img" src="${esc(ozelUrl)}" alt="">` : gorsel === 'obs' || gorsel === 'otomatik' ? (obsOnizlemeSon ? `<img class="dc-resim-img" src="${obsOnizlemeSon}" alt="">` : `<div class="dc-resim">${ikon('monitor', 26)}<span>${esc(gorselYazi)}</span></div>`) : `<div class="dc-resim">${ikon('image', 26)}<span>${esc(gorselYazi || '')}</span></div>`;
  const alanlar = [g('enAlKat') && v.kategori ? ['Kategori', v.kategori] : null, canli && !bitti && g('enAlIzl') ? ['İzleyici', v.izleyici] : null, canli && g('enAlBas') ? [bitti ? 'Süre' : 'Başladı', bitti ? v.sure : '12 dakika önce'] : null, g('enAlPlat') ? ['Platform', v.platform] : null].filter(Boolean);
  const aciklama = bitti ? sab(g('enBitisMetin')) : sab(g('enAciklama'));
  const kart = g('enEmbed') ? `<div class="dc-kart${kucuk !== 'yok' ? ' kucuklu' : ''}" style="--dc:${renk}">
      <div class="dc-kart-ust"><div class="dc-kart-ic">
      <div class="dc-yazar">${profil}${esc(v.kanal)}</div>
      <div class="dc-baslik">${esc(sab(g('enBaslik')) || (canli ? v.kanal + ' yayında' : v.platform))}</div>
      ${aciklama || !buton ? `<div class="dc-ac">${md(aciklama)}${!buton ? `${aciklama ? '<br><br>' : ''}<span class="dc-link">${bitti ? 'Kanala git' : canli ? 'Yayını izle' : 'İzle'} ↗</span>` : ''}</div>` : ''}
      ${alanlar.length ? `<div class="dc-alanlar">${alanlar.map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>` : ''}
      </div>${kucuk !== 'yok' ? `<div class="dc-kucuk">${kucuk === 'profil' ? ikon('user', 22) : ikon('gamepad-2', 22)}</div>` : ''}</div>
      ${resim}
      <div class="dc-alt"><img src="/demo/admin/favicon.png" alt="">${esc(sab(g('enAltYazi')) || 'Chatpark')} · Bugün</div>
    </div>` : '';
  const butonHtml = buton ? `<div class="dc-butonlar"><span class="dc-buton">${esc(bitti ? 'Kanala git' : sab(g('enButonYazi')) || 'Yayını izle')} ${ikon('external-link', 13)}</span></div>` : '';
  const gonderen = kimlik === 'kanal' ? v.kanal : kimlik === 'ozel' ? (g('enOzelAd') || 'Chatpark') : 'Chatpark';
  const avatar = kimlik === 'ozel' && /^https:\/\//.test(g('enOzelAvatar') || '') ? esc(g('enOzelAvatar')) : '/demo/admin/favicon.png';
  k.innerHTML = `<div class="dc-satir">${kimlik === 'kanal' ? '<span class="dc-avatar dc-avatar-k"></span>' : `<img class="dc-avatar" src="${avatar}" alt="">`}<div class="dc-govde"><div class="dc-ad"><b>${esc(gonderen)}</b><span class="dc-bot">UYGULAMA</span><span class="dc-saat">Bugün</span></div><div class="dc-metin">${md(metin) || '<i class="dc-bos">Mesaj boş</i>'}</div>${kart}${butonHtml}</div></div>`;
}
const DC_ALAN = { enMesaj: 'mesaj', enEmbed: 'embed', enRenk: 'renk', enRenkAcik: '_renk', enBaslik: 'baslikSablon', enAciklama: 'aciklamaSablon', enGorsel: 'gorsel', enOzelResim: 'ozelResim', enKucuk: 'kucukResim', enAlKat: 'alanKategori', enAlIzl: 'alanIzleyici', enAlBas: 'alanBaslangic', enAlPlat: 'alanPlatform', enButon: 'buton', enButonYazi: 'butonYazi', enAltYazi: 'altYazi', enKimlik: 'kimlik', enOzelAd: 'ozelAd', enOzelAvatar: 'ozelAvatar', enBitisMetin: 'bitisMetin' };
let obsOnizlemeSon = null;
function entDurumSatiri(d) {
  if (!d) return '';
  return `<div class="ent-sonuc ${d.hata ? 'hata' : 'bilgi'}">${ikon(d.hata ? 'circle-alert' : 'circle-check', 16)}<span>${esc(d.hata || d.bilgi || '')}</span></div>`;
}
const entAdimlar = l => `<ol class="ent-adim">${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
const entOnay = (id, etiket, v) => `<label class="bp-onay"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}> ${etiket}</label>`;
const entKutu = (id, etiket, ic, not) => `<div class="bp-kutu"><label for="${id}">${etiket}</label>${ic}${not ? `<small>${not}</small>` : ''}</div>`;
function entPenceresi(bolum) {
  const [ana, alt] = bolum.split('.');
  if (ana === 'discord') return discordPenceresi(alt);
  if (ana === 'se' || ana === 'sl') {
    const A = ent[ana], se = ana === 'se';
    pencere(se ? 'StreamElements' : 'Streamlabs', `
      ${entAdimlar(se ? ['<a href="https://streamelements.com/dashboard/account/channels" target="_blank">streamelements.com › Hesap › Kanallar</a> sayfasını aç.', '"Gizli bilgileri göster" düğmesine bas ve <b>JWT Token</b> kutusundaki kodu kopyala.', 'Aşağıya yapıştırıp kaydet. Gelen bağışlar 10 saniye içinde Chatpark\'a düşer.']
        : ['<a href="https://streamlabs.com/dashboard#/settings/api-settings" target="_blank">streamlabs.com › Ayarlar › API Ayarları</a> sayfasını aç.', '<b>API Token\'ları</b> sekmesindeki <b>Socket API Token</b>\'ı kopyala.', 'Aşağıya yapıştırıp kaydet. Bağışlar anında Chatpark\'a düşer.'])}
      <div class="bot-uyari">${ikon('lock', 16)}<span>Bu kod hesabına erişim sağlar; kimseyle paylaşma, yayında gösterme. Chatpark onu sadece bu bilgisayarda saklar.</span></div>
      ${entKutu('enToken', se ? 'JWT Token' : 'Socket API Token', `<input id="enToken" type="password" autocomplete="off" placeholder="${A.tokenVar ? esc(A.token) + ' (kayıtlı, değiştirmek için yenisini yapıştır)' : 'Buraya yapıştır'}">`)}
      <div class="bp-kutu">${entOnay('enAcik', '<b>Bağışları al</b>', A.acik)}</div>
      ${entDurumSatiri(A.durum)}
      <div class="ent-arac">${se ? `<button class="kucuk-buton" id="enTest">${ikon('refresh-cw', 15)}Bağlantıyı dene</button>` : ''}${A.tokenVar ? `<button class="kucuk-buton tehlike-yazi" id="enSil">${ikon('trash-2', 15)}Token'ı sil</button>` : ''}</div><div id="entSonuc"></div>`,
      () => entIslem('kaydet', ana, { acik: $('enAcik').checked, ...($('enToken').value.trim() ? { token: $('enToken').value.trim() } : {}) }));
    if ($('enTest')) $('enTest').onclick = () => { entIslem('kaydet', ana, { acik: true, ...($('enToken').value.trim() ? { token: $('enToken').value.trim() } : {}) }); $('enAcik').checked = true; setTimeout(() => entIslem('test', ana), 300); };
    if ($('enSil')) $('enSil').onclick = async () => { if (await onay('Token silinsin mi? Bağışlar artık gelmez.')) { entIslem('kaydet', ana, { acik: false, tokenSil: true }); $('botPerde').classList.add('gizli'); } };
    return;
  }
  if (ana === 'bagis') {
    const B = ent.bagis;
    pencere('Bağış ayarları', `
      <div class="bp-kutu">${entOnay('enMesajAcik', 'Sohbete teşekkür mesajı yaz', B.mesajAcik)}<textarea id="enMesaj" rows="2" maxlength="400" data-cevirme>${esc(B.mesaj)}</textarea><small>Değişkenler: {isim} {miktar} {para} {mesaj}</small></div>
      <p class="aciklama">Ekrandaki bağış uyarısının görünümünü <a href="#" id="enUyari">Uyarılar › Bağış</a> bölümünden, hedef çubuğunu <b>Bağış Hedefi</b> widget'ından ayarlayabilirsin.</p>
      <div class="ent-arac"><button class="kucuk-buton" id="enTest">${ikon('play', 15)}Deneme bağışı gönder</button></div><div id="entSonuc"></div>`,
      () => entIslem('kaydet', 'bagis', { mesajAcik: $('enMesajAcik').checked, mesaj: $('enMesaj').value }));
    $('enTest').onclick = () => { entIslem('kaydet', 'bagis', { mesajAcik: $('enMesajAcik').checked, mesaj: $('enMesaj').value }); entIslem('test', 'bagis'); };
    $('enUyari').onclick = e => { e.preventDefault(); $('botPerde').classList.add('gizli'); sayfaAc('uyarilar'); };
    return;
  }
  if (ana === 'spotify') return spotifyPenceresi();
  if (ana === 'obs') {
    const A = ent.obs;
    pencere('OBS Studio', `
      ${entAdimlar(['OBS\'te <b>Araçlar › WebSocket Sunucu Ayarları</b>\'nı aç (OBS 28 ve sonrası).', '<b>WebSocket sunucusunu etkinleştir</b> kutusunu işaretle.', '<b>Bağlantı bilgilerini göster</b>\'e bas; port ve şifreyi aşağıya yaz.'])}
      <div class="bp-iki">${entKutu('enAdres', 'Adres', `<input id="enAdres" value="${esc(A.adres)}" data-cevirme>`, 'OBS bu bilgisayardaysa değiştirme.')}${entKutu('enSifre', 'Şifre', `<input id="enSifre" type="password" autocomplete="off" placeholder="${A.sifreVar ? '•••••••• (kayıtlı)' : 'OBS şifresi'}">`)}</div>
      <div class="bp-kutu">${entOnay('enAcik', '<b>OBS\'e bağlan</b>', A.acik)}</div>
      ${A.acik ? entDurumSatiri(A.bagli ? { bilgi: 'OBS\'e bağlı' } : { hata: A.hata || 'Bağlanılıyor…' }) : ''}
      <p class="aciklama">Bağlandıktan sonra Sadakat sistemi › Mağaza'da ödül oluştururken "OBS'te" bölümünden sahne ya da kaynak seçebilirsin.</p>
      <div class="ent-arac"><button class="kucuk-buton" id="enTest">${ikon('refresh-cw', 15)}Bağlantıyı dene</button></div><div id="entSonuc"></div><div id="enKurulum">${obsKurulumHtml(A.bagli ? 'studyo' : 'form')}</div><div class="obs-oto-yer">${obsOtoHtml()}</div>`,
      () => entIslem('kaydet', 'obs', { acik: $('enAcik').checked, adres: $('enAdres').value, ...($('enSifre').value ? { sifre: $('enSifre').value } : {}) }));
    $('enTest').onclick = () => { $('enAcik').checked = true; entIslem('kaydet', 'obs', { acik: true, adres: $('enAdres').value, ...($('enSifre').value ? { sifre: $('enSifre').value } : {}) }); $('entSonuc').className = 'ent-sonuc bilgi'; $('entSonuc').textContent = 'Bağlanılıyor…'; setTimeout(() => entIslem('test', 'obs'), 1500); };
  }
}
function discordPenceresi(alt) {
  const bolum = 'discord.' + alt;
  const [, , , ad, , kanalEt, kanalYer] = ENT_DISCORD.find(x => x[0] === alt), A = ent.discord[alt];
  entPencere = { bolum, webhook: A.webhook };
  const oauthVar = ent.discordGiris, bagliOauth = A.oauth && A.webhook;
  const canli = alt === 'kick' || alt === 'twitch' || alt === 'ytLive', kick = alt === 'kick';
  const sec = (id, l, v) => `<select id="${id}">${l.map(([d, a]) => `<option value="${d}"${d === v ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select>`;
  const GORSEL = kick ? [['otomatik', 'Otomatik (önerilen)'], ['obs', 'OBS\'teki yayın ekranı'], ['platform', 'Kick yayın kapağı'], ['ozel', 'Kendi görselim'], ['kategori', 'Kategori görseli'], ['yok', 'Görsel yok']]
    : [['platform', canli ? 'Yayın kapağı' : 'Video kapağı'], ['obs', 'OBS\'teki yayın ekranı'], ['ozel', 'Kendi görselim'], ['yok', 'Görsel yok']];
  const deg = `{kanal} {baslik} ${canli ? '{kategori} {izleyici} ' : ''}{link}${alt === 'ytVideo' ? ' {tur}' : ''}`;
  const topla = () => {
    const v = { acik: $('enAcik').checked, mesaj: $('enMesaj').value, embed: $('enEmbed').checked,
      renk: $('enRenkAcik').checked ? $('enRenk').value : '', baslikSablon: $('enBaslik').value, aciklamaSablon: $('enAciklama').value,
      gorsel: $('enGorsel').value, ozelResim: $('enOzelResim').value.trim(), kucukResim: $('enKucuk').value,
      alanKategori: $('enAlKat').checked, alanPlatform: $('enAlPlat').checked, alanIzleyici: $('enAlIzl') ? $('enAlIzl').checked : A.alanIzleyici, alanBaslangic: $('enAlBas') ? $('enAlBas').checked : A.alanBaslangic,
      buton: $('enButon').checked, butonYazi: $('enButonYazi').value, altYazi: $('enAltYazi').value,
      kimlik: $('enKimlik').value, ozelAd: $('enOzelAd').value, ozelAvatar: $('enOzelAvatar').value.trim(),
      ...(kanalEt ? { kanal: $('enKanal').value.trim() } : {}), ...(alt === 'ytVideo' ? { shorts: $('enShorts').checked } : {}) };
    if (kick) Object.assign(v, { gecikme: Number($('enGecikme').value), canliGuncelle: $('enCanliG').checked, bitince: $('enBitince').value, bitisMetin: $('enBitisMetin').value, tekrarDk: Number($('enTekrar').value) });
    const w = $('enWebhook').value.trim();
    if (A.oauth ? w : w !== A.webhook) v.webhook = w;
    return v;
  };
  pencere(`${ad} · Discord bildirimi`, `
    <div class="bp-kutu">${entOnay('enAcik', `<b>Bildirimi aç</b>`, A.acik)}</div>
    ${oauthVar ? `<div class="ent-dc">${bagliOauth ? `<div class="ent-dc-bagli">${ikon('circle-check', 18)}<span><b>Discord'a bağlı</b><small>Bildirimler Discord'da seçtiğin kanala gidiyor.</small></span></div><div class="ent-arac"><button class="kucuk-buton" id="enDcBagla">${ikon('refresh-cw', 15)}Başka kanal seç</button><button class="kucuk-buton tehlike-yazi" id="enDcKaldir">${ikon('trash-2', 15)}Bağlantıyı kaldır</button></div>`
      : `<button class="ent-dc-dugme" id="enDcBagla">${ikon('webhook', 18)}Discord ile bağla</button><small>Discord açılır; sunucunu ve kanalını seçip Yetkilendir'e basarsın. Gerisini Chatpark halleder.</small>`}</div>` : ''}
    ${oauthVar ? `<details class="ent-elle"${A.webhook && !A.oauth ? ' open' : ''}><summary>Webhook adresini elle gir</summary>` : ''}
    ${entKutu('enWebhook', 'Discord webhook adresi', `<input id="enWebhook" value="${esc(A.oauth ? '' : A.webhook)}" placeholder="https://discord.com/api/webhooks/…" data-cevirme>`, "Discord'da mesajın gideceği kanalın ayarları › Entegrasyonlar › Webhook'lar › Yeni Webhook › Webhook URL'sini Kopyala.")}
    ${oauthVar ? '</details>' : ''}
    ${kanalEt ? entKutu('enKanal', kanalEt, `<input id="enKanal" value="${esc(A.kanal)}" placeholder="${esc(kanalYer)}" data-cevirme>`, alt === 'tiktok' ? 'Hesabın herkese açık olmalı. Yeni videolar 5 dakikada bir kontrol edilir.' : alt === 'twitch' ? 'Yayın her dakika kontrol edilir.' : alt === 'ytLive' ? 'Canlı yayın 1,5 dakikada bir kontrol edilir.' : 'Yeni videolar 5 dakikada bir kontrol edilir (YouTube listeyi birkaç dakika geç güncelleyebilir).') : `<p class="aciklama">Giriş yaptığın Kick kanalı (${esc((durum.kickAuth && durum.kickAuth.user && durum.kickAuth.user.slug) || '—')}) yayına başlayınca bildirim gider. Chatpark açık olmalı.</p>`}

    <div class="dc-duzen">
      <div class="dc-ayarlar">
        <h3 class="bp-alt-baslik">${ikon('message-square', 16)}Mesaj</h3>
        ${entKutu('enMesaj', 'Mesaj metni', `<textarea id="enMesaj" rows="3" maxlength="1500" data-cevirme>${esc(A.mesaj)}</textarea>`, `Değişkenler: ${deg}. Herkesi etiketlemek için @everyone, bir rolü etiketlemek için &lt;@&amp;rolID&gt; yaz.`)}
        <div class="bp-kutu"><label>Gönderen</label>${sec('enKimlik', [['webhook', 'Webhook\'un adı ve resmi'], ['kanal', 'Kanalımın adı ve profil resmi'], ['ozel', 'Özel ad ve resim']], A.kimlik)}
          <div class="bp-iki dc-ozel-kimlik"${A.kimlik === 'ozel' ? '' : ' hidden'}><input id="enOzelAd" maxlength="80" placeholder="Görünen ad" value="${esc(A.ozelAd)}" data-cevirme><input id="enOzelAvatar" placeholder="Resim adresi (https://…)" value="${esc(A.ozelAvatar)}" data-cevirme></div></div>

        <h3 class="bp-alt-baslik">${ikon('panels-top-left', 16)}Kart</h3>
        <div class="bp-kutu">${entOnay('enEmbed', 'Kartlı mesaj (başlık, görsel, bilgiler)', A.embed)}${alt === 'ytVideo' ? entOnay('enShorts', 'Shorts videolarını da bildir', A.shorts) : ''}</div>
        <div class="dc-kart-ayar"${A.embed ? '' : ' hidden'}>
          <div class="bp-kutu"><label>Kart rengi</label><div class="satir">${entOnay('enRenkAcik', 'Kendi rengim', !!A.renk)}<input type="color" id="enRenk" value="${esc(A.renk || DC_RENK[alt])}"></div></div>
          ${entKutu('enBaslik', 'Başlık', `<input id="enBaslik" maxlength="256" value="${esc(A.baslikSablon)}" data-cevirme>`, 'Boş bırakırsan "kanal yayında" yazar.')}
          ${entKutu('enAciklama', 'Açıklama', `<textarea id="enAciklama" rows="2" maxlength="1500" data-cevirme>${esc(A.aciklamaSablon)}</textarea>`, '**kalın**, *eğik*, __altı çizili__ kullanılabilir.')}
          <div class="bp-kutu"><label>Büyük görsel</label>${sec('enGorsel', GORSEL, A.gorsel)}
            <small id="enGorselNot"></small>
            <div class="dc-ozel-resim"${A.gorsel === 'ozel' ? '' : ' hidden'}><div class="satir"><input id="enOzelResim" placeholder="Resim adresi ya da dosya yükle" value="${esc(A.ozelResim)}" data-cevirme><button class="kucuk-buton" id="enResimSec">${ikon('upload', 14)}Dosya seç</button><input type="file" id="enResimDosya" accept="image/png,image/jpeg,image/gif,image/webp" hidden></div></div></div>
          <div class="bp-kutu"><label>Sağ üstteki küçük resim</label>${sec('enKucuk', kick ? [['profil', 'Profil resmim'], ['kategori', 'Kategori görseli'], ['yok', 'Yok']] : [['profil', 'Profil resmi'], ['yok', 'Yok']], A.kucukResim)}</div>
          <div class="bp-kutu"><label>Karttaki bilgiler</label><div class="dc-onaylar">${entOnay('enAlKat', 'Kategori', A.alanKategori)}${canli ? entOnay('enAlIzl', 'İzleyici sayısı', A.alanIzleyici) + entOnay('enAlBas', 'Başlama zamanı', A.alanBaslangic) : ''}${entOnay('enAlPlat', 'Platform', A.alanPlatform)}</div></div>
          ${entKutu('enAltYazi', 'Alt yazı', `<input id="enAltYazi" maxlength="200" value="${esc(A.altYazi)}" data-cevirme>`)}
        </div>
        <div class="bp-kutu">${entOnay('enButon', 'Altında buton', A.buton)}<input id="enButonYazi" maxlength="80" value="${esc(A.butonYazi)}" placeholder="Yayını izle" data-cevirme${A.buton ? '' : ' hidden'}></div>

        ${kick ? `<h3 class="bp-alt-baslik">${ikon('radio', 16)}Yayın sırasında ve sonrasında</h3>
        <div class="bp-kutu"><label for="enGecikme">Bildirimi geciktir <b id="enGecikmeY">${A.gecikme ? A.gecikme + ' sn' : 'Hemen'}</b></label><input type="range" id="enGecikme" min="0" max="300" step="15" value="${A.gecikme}"><small>Yayın açılışında "başlıyor" ekranı varsa, bildirim asıl görüntü gelince gitsin.</small></div>
        <div class="bp-kutu">${entOnay('enCanliG', 'Yayın sürerken kartı güncelle', A.canliGuncelle)}<small>Görsel, izleyici sayısı, başlık ve kategori 2, 6, 15 dakikada sonra da 30 dakikada bir yenilenir.</small></div>
        <div class="bp-kutu"><label>Yayın bitince</label>${sec('enBitince', [['guncelle', 'Kartı "yayın sona erdi" yap'], ['sil', 'Bildirimi sil'], ['birak', 'Olduğu gibi bırak']], A.bitince)}
          <textarea id="enBitisMetin" rows="2" maxlength="600" data-cevirme${A.bitince === 'guncelle' ? '' : ' hidden'}>${esc(A.bitisMetin)}</textarea><small class="dc-bitis-not"${A.bitince === 'guncelle' ? '' : ' hidden'}>{sure} yayın süresini yazar.</small></div>
        <div class="bp-kutu"><label for="enTekrar">Yayın kopup geri gelirse <b id="enTekrarY">${A.tekrarDk ? A.tekrarDk + ' dk içinde yeni bildirim atma' : 'Her açılışta bildirim at'}</b></label><input type="range" id="enTekrar" min="0" max="60" step="5" value="${A.tekrarDk}"></div>` : ''}
      </div>
      <div class="dc-sag">
        <div class="dc-on-bas">${ikon('eye', 15)}Discord'da böyle görünecek${canli ? `<div class="secim dc-on-sec"><button type="button" class="secili" data-b="0">Yayında</button><button type="button" data-b="1">Bitince</button></div>` : ''}</div>
        <div class="dc-on" id="enOnizleme"></div>
        ${entDurumSatiri(A.durum)}
        <div class="ent-arac"><button class="kucuk-buton" id="enTest">${ikon('send', 15)}Test mesajı gönder</button>${canli ? `<button class="kucuk-buton" id="enTestBitti">${ikon('square', 15)}Bitmiş halini gönder</button>` : ''}</div><div id="entSonuc"></div>
      </div>
    </div>`,
    () => entIslem('kaydet', bolum, topla()));
  $('botPerde').querySelector('.bot-pencere').classList.add('genis-pencere');
  let bittiOn = false;
  const onizle = () => {
    $('botPerde').querySelector('.dc-kart-ayar').hidden = !$('enEmbed').checked;
    $('botPerde').querySelector('.dc-ozel-kimlik').hidden = $('enKimlik').value !== 'ozel';
    $('botPerde').querySelector('.dc-ozel-resim').hidden = $('enGorsel').value !== 'ozel';
    $('enButonYazi').hidden = !$('enButon').checked;
    $('enGorselNot').textContent = { otomatik: 'Bildirim anında OBS\'teki yayın görüntüsü çekilir. OBS bağlı değilse Kick kapağı, o da yoksa kendi görselin ya da kategori görseli kullanılır.', obs: 'OBS bağlı olmalı (Entegrasyonlar › OBS).', platform: kick ? 'Kick kapağı yayın başladıktan birkaç dakika sonra oluşur; yoksa kendi görselin kullanılır.' : '', ozel: 'Her bildirimde aynı görsel gider.', kategori: '', yok: '' }[$('enGorsel').value] || '';
    if (kick) {
      $('enBitisMetin').hidden = $('enBitince').value !== 'guncelle'; $('botPerde').querySelector('.dc-bitis-not').hidden = $('enBitince').value !== 'guncelle';
      $('enGecikmeY').textContent = +$('enGecikme').value ? $('enGecikme').value + ' sn' : 'Hemen';
      $('enTekrarY').textContent = +$('enTekrar').value ? $('enTekrar').value + ' dk içinde yeni bildirim atma' : 'Her açılışta bildirim at';
    }
    dcOnizlemeCiz(alt, bittiOn);
  };
  $('botPerde').querySelector('.dc-duzen').addEventListener('input', onizle);
  $('botPerde').querySelector('.dc-duzen').addEventListener('change', onizle);
  const os = $('botPerde').querySelector('.dc-on-sec');
  if (os) os.onclick = e => { const b = e.target.closest('button'); if (!b) return; bittiOn = b.dataset.b === '1'; os.querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); onizle(); };
  $('enResimSec').onclick = () => $('enResimDosya').click();
  $('enResimDosya').onchange = () => {
    const f = $('enResimDosya').files[0]; if (!f) return;
    if (f.size > 7 * 1024 * 1024) { uyariGoster({ baslik: 'Dosya çok büyük', metin: 'Görsel en fazla 7 MB olabilir.' }); return; }
    const r = new FileReader();
    r.onload = () => { gonder({ t: 'uyariDosya', tur: 'gorsel', ad: f.name, veri: String(r.result).split(',')[1], istek: 'dc:' + Date.now() }); $('enOzelResim').value = 'Yükleniyor…'; };
    r.readAsDataURL(f);
  };
  if ($('enDcBagla')) $('enDcBagla').onclick = () => { const v = topla(); delete v.webhook; delete v.acik; entIslem('kaydet', bolum, v); setTimeout(() => entIslem('discordGiris', bolum), 200); $('entSonuc').className = 'ent-sonuc bilgi'; $('entSonuc').textContent = "Tarayıcıda Discord açıldı. Kanalını seçip Yetkilendir'e bas…"; };
  if ($('enDcKaldir')) $('enDcKaldir').onclick = async () => { if (await onay('Discord bağlantısı kaldırılsın mı? Chatpark\'ın oluşturduğu webhook da silinir.')) { entIslem('discordKaldir', bolum); $('botPerde').classList.add('gizli'); } };
  const test = bitti => { entIslem('kaydet', bolum, topla()); entIslem('test', bolum, bitti ? { bitti: true } : undefined); $('entSonuc').className = 'ent-sonuc bilgi'; $('entSonuc').textContent = 'Gönderiliyor…'; };
  $('enTest').onclick = () => test(false);
  if ($('enTestBitti')) $('enTestBitti').onclick = () => test(true);
  if ((A.gorsel === 'obs' || A.gorsel === 'otomatik') && ent.obs && ent.obs.bagli) gonder({ t: 'obsKomut', islem: 'onizleme' });
  onizle();
}
function dcDosyaGeldi(m) {
  const el = $('enOzelResim'); if (!el) return;
  if (m.hata) { el.value = ''; uyariGoster({ baslik: 'Görsel yüklenemedi', metin: m.hata }); return; }
  el.value = m.url; el.dispatchEvent(new Event('input', { bubbles: true }));
}
function spotifyPenceresi() {
  const A = ent.spotify, I = A.istek;
  const istekTopla = () => ({ sarkiKomut: $('spSarki').value, atlaKomut: $('spAtla').value, istek: { acik: $('spIstek').checked, komut: $('spKomut').value, maxDk: Number($('spMax').value), bekleme: Number($('spBekleme').value), sadeceAbone: $('spAbone').checked } });
  pencere('Spotify', `
    ${A.bagli ? `<div class="ent-bagli">${ikon('disc-3', 22)}<div><b>${esc(A.kullanici)}</b><span>${A.premium ? 'Spotify Premium' : 'Ücretsiz hesap: şarkı isteği için Premium gerekir'}</span></div><button class="kucuk-buton tehlike-yazi" id="spCikis">${ikon('log-out', 15)}Bağlantıyı kaldır</button></div>`
    : `${entAdimlar([`<a href="https://developer.spotify.com/dashboard" target="_blank">developer.spotify.com/dashboard</a>'a Spotify hesabınla gir ve <b>Create app</b>'e bas (ücretsiz).`, `Ad olarak "Chatpark" yaz. <b>Redirect URI</b> kutusuna şunu ekle: <span class="ent-kopya"><code id="spYon" data-cevirme>${esc(A.yonlendirme)}</code><button class="kucuk-buton" id="spKopya">Kopyala</button></span>`, '<b>Web API</b>\'yi işaretle ve kaydet. Uygulamanın <b>Settings</b> sayfasındaki <b>Client ID</b>\'yi kopyala.', 'Aşağıya yapıştır ve <b>Spotify ile bağlan</b>\'a bas.'])}
      ${entKutu('spClient', 'Client ID', `<div class="satir"><input id="spClient" value="${esc(A.clientId)}" placeholder="32 karakterlik kod" data-cevirme><button class="kick-buton" id="spBaglan">${ikon('log-in', 15)}Spotify ile bağlan</button></div>`)}`}
    ${A.hata ? entDurumSatiri({ hata: A.hata }) : ''}
    <h3 class="ent-h3">Şarkı isteği</h3>
    <div class="bp-kutu">${entOnay('spIstek', 'İzleyiciler sohbetten şarkı isteyebilsin', I.acik)}</div>
    <div class="bp-iki">${entKutu('spKomut', 'Komut', `<input id="spKomut" value="${esc(I.komut)}" data-cevirme>`, 'Ör. !sr şarkı adı ya da Spotify linki')}</div>
    <div class="bp-iki">${entKutu('spMax', 'En uzun şarkı (dakika)', `<input id="spMax" type="number" min="0" max="60" value="${I.maxDk}">`, '0 = sınırsız')}${entKutu('spBekleme', 'Kişi başı bekleme (sn)', `<input id="spBekleme" type="number" min="0" value="${I.bekleme}">`)}</div>
    <div class="bp-kutu">${entOnay('spAbone', 'Sadece aboneler isteyebilsin', I.sadeceAbone)}</div>
    <h3 class="ent-h3">Diğer komutlar</h3>
    <div class="bp-iki">${entKutu('spSarki', 'Çalan şarkıyı söyle', `<input id="spSarki" value="${esc(A.sarkiKomut)}" data-cevirme>`, 'Boş bırakırsan kapanır')}${entKutu('spAtla', 'Şarkıyı geç (yayıncı ve modlar)', `<input id="spAtla" value="${esc(A.atlaKomut)}" data-cevirme>`)}</div>
    <p class="aciklama">Çalan şarkıyı yayında göstermek için Widget'lar sayfasından <b>Şu An Çalan</b>'ı aç. Kick kanal puanıyla şarkı istetmek için mağazada "Spotify şarkı isteği" ödülü oluştur.</p>
    <div class="ent-arac">${A.bagli ? `<button class="kucuk-buton" id="enTest">${ikon('music', 15)}Çalan şarkıyı göster</button>` : ''}</div><div id="entSonuc"></div>`,
    () => entIslem('kaydet', 'spotify', { ...istekTopla(), ...($('spClient') ? { clientId: $('spClient').value.trim() } : {}) }));
  if ($('spKopya')) $('spKopya').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(A.yonlendirme); kaydedildiGoster(); };
  if ($('spBaglan')) $('spBaglan').onclick = () => { entIslem('kaydet', 'spotify', { clientId: $('spClient').value.trim(), ...istekTopla() }); setTimeout(() => entIslem('spotifyGiris', 'spotify'), 250); };
  if ($('spCikis')) $('spCikis').onclick = async () => { if (await onay('Spotify bağlantısı kaldırılsın mı?')) { entIslem('spotifyCikis', 'spotify'); $('botPerde').classList.add('gizli'); } };
  if ($('enTest')) $('enTest').onclick = () => entIslem('test', 'spotify');
}
function entegrasyonGeldi(m) {
  ent = m.entegrasyon;
  if (sayfa === 'panel') obsSahneCiz();
  if (typeof obsKurulumCiz === 'function') obsKurulumCiz();
  // Discord ile bağlanınca açık pencereyi yeni durumla yeniden çiz
  if (entPencere && !$('botPerde').classList.contains('gizli')) {
    const [, alt] = entPencere.bolum.split('.'), A = ent.discord && ent.discord[alt];
    if (A && A.oauth && A.webhook && A.webhook !== entPencere.webhook) { entPenceresi(entPencere.bolum); const el = $('entSonuc'); if (el) { el.className = 'ent-sonuc tamam'; el.innerHTML = ikon('circle-check', 16) + '<span>Discord bağlandı, bildirim açıldı. İstersen test mesajı gönder.</span>'; } }
  }
  if (sayfa === 'entegrasyonlar') entegrasyonlarCiz();
}

function obsListeGeldi() {
  const sl = $('mgSahneList'), kl = $('mgKaynakList'); if (!sl || !obsSahneler) return;
  sl.innerHTML = obsSahneler.map(x => `<option value="${esc(x.ad)}">`).join('');
  const sec = obsSahneler.find(x => x.ad === $('mgObsSahne').value);
  kl.innerHTML = [...new Set((sec ? [sec] : obsSahneler).flatMap(x => x.kaynaklar))].map(k => `<option value="${esc(k)}">`).join('');
}

// ---------- Yayın başlığı ve kategorisi ----------
let ybKategori = null, ybAraZaman = null;
function yayinBilgisiAc() {
  if (girisKilitli()) { girisUyarisi(); return; }
  ybKategori = null;
  pencere('Yayın bilgisi', `
    <div class="bp-kutu"><label for="ybBaslik">Yayın başlığı</label><input id="ybBaslik" maxlength="140" placeholder="Yükleniyor…" data-cevirme><small id="ybSayac">0 / 140</small></div>
    <div class="bp-kutu"><label for="ybAra">Kategori</label>
      <div class="yb-secili" id="ybSecili"></div>
      <input id="ybAra" type="search" placeholder="Kategori ara (ör. Just Chatting, Valorant)" autocomplete="off">
      <div class="yb-liste" id="ybListe"></div>
      <div class="yb-son" id="ybSon"></div>
    </div>
    <div id="ybSonuc"></div>`,
    () => { gonder({ t: 'yayinGuncelle', baslik: $('ybBaslik').value, kategori: ybKategori }); const e = $('ybSonuc'); e.className = 'ent-sonuc bilgi'; e.textContent = 'Kaydediliyor…'; return false; });
  $('ybBaslik').oninput = () => { $('ybSayac').textContent = `${$('ybBaslik').value.length} / 140`; };
  $('ybAra').oninput = () => { clearTimeout(ybAraZaman); const q = $('ybAra').value.trim(); if (q.length < 2) { $('ybListe').innerHTML = ''; return; } ybAraZaman = setTimeout(() => gonder({ t: 'kategoriAra', q }), 300); };
  gonder({ t: 'yayinBilgi' });
}
function ybSeciliCiz() {
  const k = ybKategori, el = $('ybSecili'); if (!el) return;
  el.innerHTML = k ? `${k.resim ? `<img src="${esc(k.resim)}" alt="">` : `<span class="yb-bos-resim">${ikon('gamepad-2', 18)}</span>`}<div><b data-cevirme>${esc(k.ad)}</b><small>Seçili kategori</small></div>` : '<small class="aciklama">Kategori seçilmedi</small>';
}
const ybKart = k => `<button class="yb-kat" data-kat='${esc(JSON.stringify(k))}'>${k.resim ? `<img src="${esc(k.resim)}" alt="" loading="lazy">` : `<span class="yb-bos-resim">${ikon('gamepad-2', 18)}</span>`}<span data-cevirme>${esc(k.ad)}</span></button>`;
function yayinBilgiGeldi(m) {
  if (!$('ybBaslik')) return;
  if (m.bilgi) { $('ybBaslik').value = m.bilgi.baslik || ''; $('ybBaslik').placeholder = 'Yayın başlığı'; $('ybBaslik').oninput(); ybKategori = m.bilgi.kategori; ybSeciliCiz(); }
  else { $('ybBaslik').placeholder = 'Yayın başlığı'; ybSeciliCiz(); }
  $('ybSon').innerHTML = m.son && m.son.length ? `<small>Son kullanılanlar</small><div class="yb-liste">${m.son.map(ybKart).join('')}</div>` : '';
  if (m.hata) { const e = $('ybSonuc'); e.className = 'ent-sonuc hata'; e.innerHTML = ikon('circle-alert', 16) + `<span>${esc(m.hata)}</span>`; }
  else if (!m.izin) { const e = $('ybSonuc'); e.className = 'ent-sonuc hata'; e.innerHTML = ikon('circle-alert', 16) + "<span>Başlık ve kategoriyi değiştirmek için Kick'ten yeni bir izin gerekiyor. Hesap menüsünden çıkış yapıp Kick ile yeniden giriş yap.</span>"; }
}
function kategoriSonucGeldi(m) {
  const el = $('ybListe'); if (!el || !$('ybAra') || m.q !== $('ybAra').value.trim()) return;
  el.innerHTML = m.liste.length ? m.liste.map(ybKart).join('') : `<small class="aciklama">${m.hata ? esc(m.hata) : 'Sonuç yok'}</small>`;
}
document.addEventListener('click', e => {
  const k = e.target.closest('.yb-kat'); if (k) { try { ybKategori = JSON.parse(k.dataset.kat); } catch (x) { return; } ybSeciliCiz(); $('ybListe').innerHTML = ''; $('ybAra').value = ''; return; }
  if (e.target.closest('#yayinHap')) { hesapMenuKapat(); yayinBilgisiAc(); }
});

// ---------- Sohbet ve moderasyon ----------
let shAkis = [], shKart = null, shAltta = true, shKartKonum = null;
const shSaat = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
function shRozet(u) {
  return (u.yayinci ? `<span class="sh-r yayinci" title="Yayıncı">${ikon('radio', 12)}</span>` : '') + (u.mod && !u.yayinci ? `<span class="sh-r mod" title="Moderatör">${ikon('shield', 12)}</span>` : '') + (u.abone ? `<span class="sh-r abone" title="Abone">${ikon('star', 12)}</span>` : '');
}
// Kick emote'ları sohbette [emote:ID:ad] olarak gelir: resim olarak göster
function emoteliMetin(t) {
  const re = /\[emote:(\d+):([^\]]*)\]/g; let son = 0, out = '', m;
  t = String(t || '');
  while ((m = re.exec(t))) {
    out += esc(t.slice(son, m.index)) + `<img class="sh-emote" src="https://files.kick.com/emotes/${m[1]}/fullsize" alt="${esc(m[2])}" title="${esc(m[2])}" loading="lazy" onerror="this.replaceWith(document.createTextNode(this.alt))">`;
    son = re.lastIndex;
  }
  return out + esc(t.slice(son));
}
function shSatir(m) {
  const u = m.kullanici, test = m.platform === 'test';
  return `<div class="sh-m${m.silindi ? ' silindi' : ''}" data-mid="${esc(m.id || '')}">
    <span class="sh-z">${shSaat(m.zaman)}</span>
    <div class="sh-g">${shRozet(u)}${u.ilk ? `<span class="sh-ilk" title="Kanalında ilk kez yazıyor">Yeni</span>` : ''}<button class="sh-ad" data-sh-kisi="${esc(u.ad)}" style="color:${esc(u.renk || '#53fc18')}" data-cevirme>${esc(u.ad)}</button><span class="sh-t" data-cevirme>${emoteliMetin(m.metin)}</span>${m.silindi ? `<em>${esc(m.neden && m.neden !== 'elle' ? 'Sohbet botu sildi: ' + m.neden : 'Silindi')}</em>` : ''}</div>
    ${u.yayinci ? '' : `<div class="sh-islem">
      ${m.silindi ? '' : `<button data-sh="sil" title="Mesajı sil" aria-label="Mesajı sil">${ikon('trash-2', 14)}</button>`}
      ${test ? '' : `<button data-sh="timeout" data-dk="1" title="1 dk sustur">1dk</button><button data-sh="timeout" data-dk="10" title="10 dk sustur">10dk</button><button data-sh="ban" title="Banla" aria-label="Banla" class="tehlike-yazi">${ikon('ban', 14)}</button>`}
    </div>`}</div>`;
}
function shGorunur() {
  const q = ($('shAra') && $('shAra').value.trim().toLocaleLowerCase('tr')) || '', sil = !$('shSilinen') || $('shSilinen').checked;
  return shAkis.filter(m => (sil || !m.silindi) && (!q || m.metin.toLocaleLowerCase('tr').includes(q) || m.kullanici.ad.toLocaleLowerCase('tr').includes(q)));
}
function shCiz(asagi) {
  if (sayfa === 'panel') return pnSohbetCiz(asagi);
  if (sayfa === 'moderasyon') return mdCiz(asagi);
  if (sayfa !== 'sohbet') return;
  const el = $('shAkis'), l = shGorunur();
  el.innerHTML = l.length ? l.map(shSatir).join('') : `<div class="sd-bos-sade">${shAkis.length ? 'Aramana uyan mesaj yok.' : "Henüz mesaj yok. Kanalına gelen mesajlar burada canlı akar."}</div>`;
  if (asagi || shAltta) el.scrollTop = el.scrollHeight;
}
function shEkle(m) {
  shAkis.push(m); if (shAkis.length > 300) shAkis.shift();
  if (sayfa === 'panel') return pnSohbetEkle(m);
  if (sayfa === 'moderasyon') { mdEkle(m); if (shKart && m.kullanici.ad.toLowerCase() === shKart.ad.toLowerCase()) { shKart.mesajlar = [m, ...(shKart.mesajlar || [])].slice(0, 20); shKartCiz(); } return; }
  if (sayfa !== 'sohbet') return;
  const el = $('shAkis');
  if ($('shAra').value.trim()) return shCiz();
  if (el.querySelector('.sd-bos-sade')) el.innerHTML = '';
  el.insertAdjacentHTML('beforeend', shSatir(m));
  while (el.children.length > 300) el.firstElementChild.remove();
  if (shAltta) el.scrollTop = el.scrollHeight; else $('shAsagi').classList.remove('gizli');
  if (shKart && m.kullanici.ad.toLowerCase() === shKart.ad.toLowerCase()) { shKart.mesajlar = [m, ...(shKart.mesajlar || [])].slice(0, 20); shKartCiz(); }
}
// Sohbet akışlarının alta yapışması: yeni mesaj gelince en alta kayar; yalnız kullanıcı kendisi yukarı kaydırınca durur.
// (Emote/görsel geç yüklenip yüksekliği artırınca ya da kaydırma olayı gecikince akış takılı kalmasın.)
function akisIzle(el, al, ver, alttaOl) {
  let son = el.scrollTop;
  el.addEventListener('scroll', () => {
    const fark = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (fark < 40) { ver(true); if (alttaOl) alttaOl(); }
    else if (el.scrollTop < son - 4) ver(false);
    son = el.scrollTop;
  }, { passive: true });
  el.addEventListener('load', () => { if (al()) el.scrollTop = el.scrollHeight; }, true);
  if (window.ResizeObserver) new ResizeObserver(() => { if (al()) el.scrollTop = el.scrollHeight; }).observe(el);
}
akisIzle($('shAkis'), () => shAltta, v => { shAltta = v; }, () => $('shAsagi').classList.add('gizli'));
$('shAsagi').onclick = () => { shAltta = true; shCiz(true); $('shAsagi').classList.add('gizli'); };
$('shAra').oninput = () => shCiz(true);
$('shSilinen').onchange = () => shCiz(true);
$('shYaz').onsubmit = e => { e.preventDefault(); const v = $('shMetin').value.trim(); if (!v) return; gonder({ t: 'sohbetIslem', islem: 'yaz', metin: v }); $('shMetin').value = ''; };
// ---------- Moderasyon sayfası ----------
let mdSuz = 'hepsi', mdAltta = true, mdCizZaman = null;
const MD_SUZ = {
  hepsi: () => true,
  komut: m => /^[!/]/.test(m.metin.trim()),
  abone: m => m.kullanici.abone,
  mod: m => m.kullanici.mod || m.kullanici.yayinci,
  ilk: m => m.kullanici.ilk,
  silinen: m => m.silindi
};
function mdMesajlar() {
  const q = (($('mdAra') || {}).value || '').trim().toLocaleLowerCase('tr'), f = MD_SUZ[mdSuz] || MD_SUZ.hepsi;
  return shAkis.filter(m => f(m) && (!q || m.metin.toLocaleLowerCase('tr').includes(q) || m.kullanici.ad.toLocaleLowerCase('tr').includes(q)));
}
// sohbettekiler: son mesajlardan kişi başına özet (son yazan en üstte)
function mdKisiler() {
  const h = new Map();
  for (const m of shAkis) {
    const u = m.kullanici, k = u.ad.toLowerCase();
    const x = h.get(k) || { ad: u.ad, renk: u.renk, adet: 0, son: 0, mod: false, abone: false, yayinci: false, ilk: false, seviye: 0, silinen: 0 };
    x.adet++; x.son = Math.max(x.son, m.zaman); x.mod = x.mod || u.mod; x.abone = x.abone || u.abone; x.yayinci = x.yayinci || u.yayinci; x.ilk = x.ilk || !!u.ilk; x.seviye = u.seviye || x.seviye; if (m.silindi) x.silinen++;
    h.set(k, x);
  }
  return [...h.values()].sort((a, b) => b.son - a.son);
}
function mdKisiCiz() {
  const el = $('mdKisiler'); if (!el) return;
  const q = (($('mdKisiAra') || {}).value || '').trim().toLocaleLowerCase('tr');
  const tum = mdKisiler(), l = tum.filter(x => !q || x.ad.toLocaleLowerCase('tr').includes(q)), simdi = Date.now();
  $('mdKisiSay').textContent = tum.length ? String(tum.length) : '';
  const secili = shKart && shKart.ad ? shKart.ad.toLowerCase() : '';
  el.innerHTML = l.length ? l.map(x => `<button type="button" class="md-kisi${secili === x.ad.toLowerCase() ? ' secili' : ''}" data-sh-kisi="${esc(x.ad)}">
      <i class="md-nokta${simdi - x.son < 600000 ? ' aktif' : ''}" title="${simdi - x.son < 600000 ? 'Son 10 dakikada yazdı' : ''}"></i>
      <span class="md-ad" style="color:${esc(x.renk || '#53fc18')}" data-cevirme>${esc(x.ad)}</span>
      ${x.ilk ? '<span class="sh-ilk">Yeni</span>' : ''}${x.yayinci ? ikon('radio', 13) : x.mod ? ikon('shield', 13) : x.abone ? ikon('star', 13) : ''}
      <small>${x.adet} mesaj${x.silinen ? ` · ${x.silinen} silindi` : ''}</small></button>`).join('')
    : `<div class="sd-bos-sade">${tum.length ? 'Bu isimde kimse yok.' : 'Sohbette yazan oldukça burada listelenir.'}</div>`;
}
function mdCiz(asagi) {
  const el = $('mdAkis'); if (!el) return;
  const l = mdMesajlar();
  el.innerHTML = l.length ? l.map(shSatir).join('') : `<div class="sd-bos-sade">${shAkis.length ? 'Bu süzgece uyan mesaj yok.' : 'Henüz mesaj yok. Kanalına gelen mesajlar burada canlı akar.'}</div>`;
  if (asagi || mdAltta) el.scrollTop = el.scrollHeight;
  mdKisiCiz();
}
function mdEkle(m) {
  // akış hızlıyken saniyede birkaç kez yeniden çizmek yerine kısa aralıklarla topla
  clearTimeout(mdCizZaman); mdCizZaman = setTimeout(() => mdCiz(), 120);
}
akisIzle($('mdAkis'), () => mdAltta, v => { mdAltta = v; });
$('mdAkis').addEventListener('click', e => shTikla(e));
$('mdKisiler').addEventListener('click', e => shTikla(e));
$('mdAra').oninput = () => mdCiz(true);
$('mdKisiAra').oninput = () => mdKisiCiz();
$('mdSuzgec').addEventListener('click', e => {
  const b = e.target.closest('[data-md-suz]'); if (!b) return;
  mdSuz = b.dataset.mdSuz;
  document.querySelectorAll('[data-md-suz]').forEach(x => { x.classList.toggle('secili', x === b); x.setAttribute('aria-selected', String(x === b)); });
  mdCiz(true);
});

async function shTikla(e) {
  const ad = e.target.closest('[data-sh-kisi]');
  if (ad) { shKartKonum = ad.getBoundingClientRect(); shKart = { ad: ad.dataset.shKisi, yukleniyor: true }; shKartCiz(); if (sayfa === 'moderasyon') mdKisiCiz(); gonder({ t: 'sohbetIslem', islem: 'kart', kullanici: { ad: ad.dataset.shKisi } }); return; }
  const b = e.target.closest('[data-sh]'); if (!b) return;
  const satir = b.closest('.sh-m'), m = shAkis.find(x => x.id && x.id === satir.dataset.mid) || shAkis.find(x => !x.id && satir.dataset.mid === '');
  if (!m) return;
  const k = { id: m.kullanici.id, ad: m.kullanici.ad };
  if (b.dataset.sh === 'sil') gonder({ t: 'sohbetIslem', islem: 'sil', id: m.id, kullanici: k });
  if (b.dataset.sh === 'timeout') gonder({ t: 'sohbetIslem', islem: 'timeout', sure: Number(b.dataset.dk), kullanici: k });
  if (b.dataset.sh === 'ban' && await onay(`${k.ad} kanalından banlansın mı?`)) gonder({ t: 'sohbetIslem', islem: 'ban', kullanici: k });
}
$('shAkis').addEventListener('click', shTikla);
const SH_ISLEM_AD = { sil: 'Mesaj silindi', timeout: 'Susturuldu', ban: 'Banlandı', kaldir: 'Ban kaldırıldı', puan: 'Puan', uyari: 'Uyarıldı', uyar: 'Uyarıldı', silUyari: 'Silindi + uyarı', timeoutUyari: 'Susturuldu + uyarı' };
// izleyici kartı: tıklanan ismin hemen yanında küçük pencere olarak açılır, ekrandan taşmaz
function shKartYerlestir(el) {
  const r = shKartKonum; if (!r) { el.style.left = el.style.top = ''; return; }
  const g = el.offsetWidth || 340, y = el.offsetHeight || 200, bosluk = 10;
  let x = r.right + 8; if (x + g > innerWidth - bosluk) x = Math.max(bosluk, r.left - g - 8);
  let t = r.top - 8; if (t + y > innerHeight - bosluk) t = Math.max(bosluk, innerHeight - y - bosluk);
  el.style.left = x + 'px'; el.style.top = t + 'px'; el.style.right = 'auto';
}
document.addEventListener('mousedown', e => {
  const k = $('pnKart'); if (!k || k.classList.contains('gizli') || !shKart) return;
  if (k.contains(e.target) || e.target.closest('[data-sh-kisi]') || e.target.closest('#onayPerde, .rehber-perde')) return;
  shKart = null; shKartCiz();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && shKart && !onayAcik && $('pnKart') && !$('pnKart').classList.contains('gizli')) { shKart = null; shKartCiz(); } });
function shKartCiz() {
  const pn = sayfa === 'panel', el = $(pn ? 'pnKart' : sayfa === 'moderasyon' ? 'mdKart' : 'shKart'); if (!el) return;
  const K = shKart;
  if (pn) el.classList.toggle('gizli', !K);
  if (pn && !K) { el.innerHTML = ''; return; }
  if (!K) { el.innerHTML = `<div class="sh-kart-bos">${ikon('user-round', 24)}<b>Bir izleyici seç</b><span>Geçmişi, cezaları ve alımları burada görünür.</span></div>`; return; }
  if (K.yukleniyor) { el.innerHTML = `<div class="sh-kart-bos"><b data-cevirme>${esc(K.ad)}</b><span>Yükleniyor…</span></div>`; if (pn) shKartYerlestir(el); return; }
  const son = K.mesajlar && K.mesajlar[0], uid = son && son.kullanici && son.kullanici.id, k = { id: uid, ad: K.ad };
  // kanal sahibinin kendi kartında ceza düğmeleri anlamsız
  const cz = K.ceza || null;
  const sahip = (son && son.kullanici && son.kullanici.yayinci) || String(K.ad || '').toLowerCase() === String((durum.connection || {}).channel || '').toLowerCase();
  const dk = n => n >= 60 ? `${Math.floor(n / 60)} sa ${Math.round(n % 60)} dk` : `${Math.round(n)} dk`;
  el.innerHTML = `
    <div class="sh-kb"><span class="sh-av" style="background:${esc(K.renk || '#53fc18')}">${esc((K.ad || '?')[0].toUpperCase())}</span><div><b data-cevirme style="color:${esc(K.renk || 'inherit')}">${esc(K.ad)}</b><small>${K.ilk ? 'İlk görülme: ' + new Date(K.ilk).toLocaleDateString('tr-TR') : 'Kayıt yok'}</small></div><button class="sade kucuk-buton" id="shKartKapat" aria-label="Kapat">${ikon('x', 16)}</button></div>
    <div class="sh-ist"><div><b>${K.seviye}</b><small>Seviye${K.sira ? ` · ${K.sira}.` : ''}</small></div><div><b>${esc(dk(K.izleme || 0))}</b><small>İzleme</small></div></div>
    <div class="sh-kd">
      <div class="ent-arac">
        ${sahip ? '' : `<button class="kucuk-buton" data-shk="uyar">${ikon('message-square', 14)}Uyar</button>`}
        ${sahip ? '' : cz && cz.tur === 'ban'
          ? `<button class="kucuk-buton" data-shk="kaldir">${ikon('shield-check', 14)}Banı aç</button>`
          : `${cz && cz.tur === 'timeout' ? `<button class="kucuk-buton" data-shk="kaldir">${ikon('shield-check', 14)}Susturmayı kaldır</button>` : uid ? `<button class="kucuk-buton" data-shk="timeout" data-dk="10">${ikon('timer', 14)}10 dk sustur</button><button class="kucuk-buton" data-shk="timeout" data-dk="60">1 sa</button><button class="kucuk-buton" data-shk="ozel">${ikon('timer', 14)}Özel süre</button>` : ''}<button class="kucuk-buton tehlike-yazi" data-shk="ban">${ikon('ban', 14)}Banla</button>`}
      </div>
      ${sahip ? '<small class="aciklama">Bu kanalın sahibi; ceza işlemleri uygulanmaz.</small>' : cz && cz.tur === 'ban' ? '<small class="aciklama tehlike-yazi">Bu kişi kanalında banlı.</small>' : cz && cz.tur === 'timeout' ? `<small class="aciklama">Susturuldu · ${new Date(cz.bitis).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}'e kadar</small>` : uid ? '' : '<small class="aciklama">Susturmak için bu kişinin bu oturumda bir mesajı olmalı.</small>'}
    </div>
    <h3 class="ent-h3">Son mesajları</h3>
    <div class="sh-kl">${(K.mesajlar || []).length ? K.mesajlar.slice(0, 10).map(m => `<div class="${m.silindi ? 'silindi' : ''}"><span class="sh-z">${shSaat(m.zaman)}</span><span data-cevirme>${emoteliMetin(m.metin)}</span></div>`).join('') : '<small class="aciklama">Bu oturumda mesajı yok.</small>'}</div>
    <h3 class="ent-h3">Moderasyon geçmişi</h3>
    <div class="sh-kl">${K.kayit.length ? K.kayit.slice(0, 10).map(x => `<div><span class="sh-z">${new Date(x.zaman).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })}</span><span><b>${esc(SH_ISLEM_AD[x.islem] || x.islem)}</b> ${esc(x.neden)} <small class="aciklama">· ${esc(x.kim)}</small></span></div>`).join('') : '<small class="aciklama">Temiz sicil.</small>'}</div>
    ${K.alimlar.length ? `<h3 class="ent-h3">Mağaza alımları</h3><div class="sh-kl">${K.alimlar.map(a => `<div><span class="sh-z">${new Date(a.zaman).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })}</span><span data-cevirme>${esc(a.odulAd)} · ${a.fiyat} kanal puanı</span></div>`).join('')}</div>` : ''}`;
  el.querySelector('#shKartKapat').onclick = () => { shKart = null; shKartCiz(); };
  if (pn) shKartYerlestir(el);
  el.onclick = async e => {
    const b = e.target.closest('[data-shk]'); if (!b) return;
    const t = b.dataset.shk;
    if (t === 'puan+' || t === 'puan-') { const n = Math.abs(Math.round(Number($('shPuan').value) || 0)); if (n) gonder({ t: 'sohbetIslem', islem: 'puan', miktar: t === 'puan+' ? n : -n, kullanici: k }); }
    if (t === 'uyar') pencere(`${k.ad} · Uyarı`, `<div class="bp-kutu"><label for="uyMetin">Bot sohbete şunu yazar: @${esc(k.ad)} …</label><input id="uyMetin" maxlength="300" value="lütfen sohbet kurallarına uy."></div>`, () => { const metin = $('uyMetin').value.trim(); if (!metin) return false; gonder({ t: 'sohbetIslem', islem: 'uyar', metin, kullanici: k }); }, false);
    if (t === 'timeout') gonder({ t: 'sohbetIslem', islem: 'timeout', sure: Number(b.dataset.dk), kullanici: k });
    if (t === 'ozel') ozelSusturAc(k);
    if (t === 'ban' && await onay(`${k.ad} kanalından banlansın mı?`)) gonder({ t: 'sohbetIslem', islem: 'ban', kullanici: k });
    if (t === 'kaldir') gonder({ t: 'sohbetIslem', islem: 'kaldir', kullanici: k });
  };
}

// ---------- Telefonla kontrol ----------
let telefonDurum = null;
// QR ve adres içinde gizli anahtar var: yayında yanlışlıkla görünmesin diye bulanık durur, tıklayınca 60 sn açılır
let tfQrAcik = false, tfQrZaman = null;
function tfQrGoster(ac) {
  tfQrAcik = ac; clearTimeout(tfQrZaman);
  if (ac) tfQrZaman = setTimeout(() => tfQrGoster(false), 60000);
  const k = document.querySelector('.tf-duzen'); if (k) k.classList.toggle('acik', ac);
  const d = $('tfQrDugme'); if (d) { d.setAttribute('aria-pressed', String(ac)); d.innerHTML = `${ikon(ac ? 'eye-off' : 'eye', 14)}${ac ? 'QR\'ı gizle' : 'QR\'ı göster'}`; }
}
function telefonCiz() {
  const T = telefonDurum, el = $('telefonKart'); if (!el) return;
  el.innerHTML = `<h2>Telefonla kontrol</h2>
    <p class="aciklama">Telefonunu kumanda gibi kullan: Stream Deck gibi kendi tuşlarını kur (bir tuşla sahne değiştir, mikrofonu kapat, mola ekranına geç), oyunları aç/kapat, tahmin ve anket düğmelerine bas, ses panosundan ses çal ya da yeni ses ekle, OBS sahnelerini ve kaynaklarını yönet, sohbete bot olarak yaz, / komutlarıyla moderasyon yap. Sadece aynı Wi-Fi'daki telefon bağlanabilir; internete hiçbir şey açılmaz.</p>
    <label class="anahtar"><input type="checkbox" id="tfAcik" ${T && T.acik ? 'checked' : ''}><span></span>Telefonla kontrolü aç</label>
    ${!T ? '<p class="aciklama">Yükleniyor…</p>' : !T.acik ? '' : T.hata ? `<div class="ent-sonuc hata">${ikon('circle-alert', 16)}<span>${esc(T.hata)}</span></div>` : !T.url ? `<div class="ent-sonuc hata">${ikon('circle-alert', 16)}<span>Bilgisayarın bir ev ağına (Wi-Fi ya da kablo) bağlı görünmüyor.</span></div>` : `
      <div class="tf-duzen${tfQrAcik ? ' acik' : ''}">
        <div class="tf-qr-kap">
          <div class="tf-qr" aria-hidden="${tfQrAcik ? 'false' : 'true'}">${T.qr}</div>
          <button type="button" class="tf-qr-ort" id="tfQrOrt" aria-label="QR'ı göster">${ikon('eye', 22)}<b>Göstermek için tıkla</b><small>Yayında görünmesin diye gizli</small></button>
        </div>
        <div class="tf-adim">
          <ol class="ent-adim"><li>Telefonun bu bilgisayarla <b>aynı Wi-Fi'a</b> bağlı olsun.</li><li>Telefonun kamerasıyla QR'ı okut ve açılan sayfaya git.</li><li>Windows "ağ erişimi" sorarsa <b>Özel ağlar</b>'a izin ver.</li></ol>
          <div class="ent-sonuc ${T.bagli ? 'tamam' : 'bilgi'}">${ikon(T.bagli ? 'circle-check' : 'smartphone', 16)}<span>${T.bagli ? `${T.bagli} telefon bağlı` : 'Henüz bağlı telefon yok'}</span></div>
          <details class="ent-elle"><summary>Adres ve diğer ağlar</summary>${T.adresler.map(a => `<div class="satir"><input readonly value="${esc(a.url)}" data-cevirme></div><small class="aciklama">${esc(a.ad)}</small>`).join('')}</details>
          <div class="ent-arac"><button class="kucuk-buton" id="tfQrDugme" aria-pressed="${tfQrAcik}">${ikon(tfQrAcik ? 'eye-off' : 'eye', 14)}${tfQrAcik ? 'QR\'ı gizle' : 'QR\'ı göster'}</button><button class="kucuk-buton" id="tfYenile">${ikon('refresh-cw', 14)}Yeni QR (eski telefonların bağlantısı kesilir)</button></div>
        </div>
      </div>`}`;
  $('tfAcik').onchange = e => gonder({ t: 'telefonAyar', acik: e.target.checked });
  if ($('tfQrOrt')) $('tfQrOrt').onclick = () => tfQrGoster(true);
  if ($('tfQrDugme')) $('tfQrDugme').onclick = () => tfQrGoster(!tfQrAcik);
  if ($('tfYenile')) $('tfYenile').onclick = async () => { if (await onay('Yeni bir QR oluşturulsun mu? Bağlı telefonlar yeniden okutmak zorunda kalır.')) gonder({ t: 'telefonAyar', anahtarYenile: true }); };
}

// ---------- Yedekleme ve taşıma ----------
function yedekCiz() {
  $('yedekKart').innerHTML = `<h2>Yedekleme ve taşıma</h2>
    <p class="aciklama">Bütün ayarlarını tek dosyaya kaydet, başka bilgisayardaki Chatpark'ta içe aktar. Hesap girişleri, token'lar ve şifreler dosyaya hiç yazılmaz; yeni bilgisayarda Kick'e ve entegrasyonlara yeniden bağlanırsın.</p>
    <div class="bp-kutu">
      <label class="bp-onay"><input type="checkbox" id="ydIzleyici" checked> İzleyici puanları, seviyeleri ve moderasyon geçmişi</label>
      <label class="bp-onay"><input type="checkbox" id="ydDosya" checked> Yüklediğim sesler ve görseller</label>
    </div>
    <div class="ent-arac"><button class="kick-buton" id="ydAl">${ikon('download', 15)}Yedek dosyasını indir</button><button class="kucuk-buton" id="ydYukle">${ikon('upload', 15)}Yedekten geri yükle</button></div>
    <input type="file" id="ydDosyaSec" accept=".json,application/json" class="gizli">
    <div id="ydSonuc"></div>
    <div class="yd-sifirla">
      <div><b>Bu hesabın ayarlarını sıfırla</b><span>${esc(((durum.kickAuth || {}).user) || 'Bu hesap')} için oyun, widget, bot, mağaza ayarları, izleyici puanları ve yüklenen sesler silinir; buluttaki kopyası da sıfırlanır. Chatpark'ın Kick'te oluşturduğu kanal puanı ödülleri kaldırılır. Ardından Kick hesabından çıkış yapılır; yeniden giriş yapman gerekir. Diğer Kick hesaplarının ayarlarına dokunulmaz.</span></div>
      <button class="kucuk-buton tehlike" id="ydSifirla">${ikon('rotate-ccw', 15)}Sıfırla</button>
    </div>`;
  $('ydSifirla').onclick = async () => {
    if (girisKilitli()) { girisUyarisi(); return; }
    if (!await onay('Bu hesabın bütün Chatpark ayarları, izleyici puanları ve yüklediğin sesler silinecek, ardından Kick hesabından çıkış yapılacak. Bu geri alınamaz. Sıfırlansın mı?')) return;
    $('ydSonuc').className = 'ent-sonuc bilgi'; $('ydSonuc').textContent = 'Sıfırlanıyor…';
    gonder({ t: 'hesapSifirla' });
  };
  $('ydAl').onclick = () => { $('ydSonuc').className = 'ent-sonuc bilgi'; $('ydSonuc').textContent = 'Hazırlanıyor…'; gonder({ t: 'yedekAl', izleyiciler: $('ydIzleyici').checked, dosyaEkle: $('ydDosya').checked }); };
  $('ydYukle').onclick = () => { $('ydDosyaSec').value = ''; $('ydDosyaSec').click(); };
  $('ydDosyaSec').onchange = async () => {
    const f = $('ydDosyaSec').files[0]; if (!f) return;
    if (!await onay('Bu bilgisayardaki Chatpark ayarlarının yerine yedektekiler gelecek. Kick girişin ve entegrasyon bağlantıların korunur. Devam edilsin mi?')) return;
    const r = new FileReader();
    r.onload = () => { $('ydSonuc').className = 'ent-sonuc bilgi'; $('ydSonuc').textContent = 'Yükleniyor…'; gonder({ t: 'yedekYukle', metin: r.result }); };
    r.readAsText(f);
  };
}
function yedekGeldi(m) {
  const el = $('ydSonuc');
  if (m.hata) { if (el) { el.className = 'ent-sonuc hata'; el.innerHTML = ikon('circle-alert', 16) + `<span>${esc(m.hata)}</span>`; } return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([m.json], { type: 'application/json' }));
  a.download = `chatpark-yedek-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  if (el) { el.className = 'ent-sonuc tamam'; el.innerHTML = ikon('circle-check', 16) + `<span>Yedek indirildi${m.izleyici ? ` · ${m.izleyici} izleyici` : ''}${m.dosya ? ` · ${m.dosya} dosya` : ''}.${m.atlanan ? ` ${m.atlanan} dosya çok büyük olduğu için eklenmedi.` : ''}</span>`; }
}
function yedekYuklendi(m) {
  const el = $('ydSonuc');
  if (!m.ok) { if (el) { el.className = 'ent-sonuc hata'; el.innerHTML = ikon('circle-alert', 16) + `<span>${esc(m.hata)}</span>`; } return; }
  if (el) { el.className = 'ent-sonuc tamam'; el.innerHTML = ikon('circle-check', 16) + `<span>Yedek yüklendi${m.izleyici ? ` · ${m.izleyici} izleyici` : ''}${m.dosya ? ` · ${m.dosya} dosya` : ''}. ${m.yeniden ? 'Chatpark birkaç saniye içinde yeniden başlıyor…' : 'Değişikliklerin geçmesi için Chatpark\'ı yeniden başlat.'}</span>`; }
}

document.addEventListener('change', e => {
  const c = e.target.closest('[data-rehber-ac]'); if (!c) return;
  if (c.checked && girisKilitli()) { c.checked = false; girisUyarisi(); return; }
  gonder({ t: 'gameEnabled', id: c.dataset.rehberAc, enabled: c.checked });
  c.closest('.rehber-sec-k').classList.toggle('acik', c.checked);
});

// mağaza ödüllerinin Kick'teki durumu (kanal puanı ödülleri ses panosuyla aynı eşitlemeden geçer)
function mgKickDurum() {
  const o = durum.oduller, d = o && o.durum;
  const g = mgOyun(), l = ((g && g.settings.oduller) || []).filter(x => x && x.acik !== false);
  if (!g || !g.enabled) return 'Mağazayı açınca ödüller Kick\'in kanal puanı menüsüne eklenir.';
  if (!d) return 'Kick ile eşitleniyor…';
  if (d.izinYok) return `${ikon('circle-alert', 14)} Kick kanal puanı izni yok: çıkış yapıp Kick ile yeniden giriş yap.`;
  if (d.hata) return `${ikon('circle-alert', 14)} ${esc(d.hata)}`;
  const kickte = l.filter(x => x.kickId).length;
  return `${ikon('circle-check', 14)} ${kickte} / ${l.length} ödül Kick'in kanal puanı menüsünde. İzleyiciler oradan alır, Chatpark yerine getirir.`;
}

// ---------- Yayıncı paneli ----------
// Kick'in yayıncı paneline benzer: önizleme, sohbet, yayın bilgisi, etkinlik akışı, denetim eylemleri.
// Düzen (hangi kutu hangi sütunda, hangileri gizli) bu bilgisayarda saklanır.
const PN_MODUL = {
  ekran: { ad: 'Yayın ekranları', ik: 'monitor-play' },
  obs: { ad: 'Canlı yayın', ik: 'tv' },
  durum: { ad: 'Yayın durumu', ik: 'radio' },
  sohbet: { ad: 'Sohbet', ik: 'message-square-text' },
  bilgi: { ad: 'Yayın bilgisi', ik: 'info' },
  olaylar: { ad: 'Etkinlik akışı', ik: 'heart' },
  denetim: { ad: 'Denetim eylemleri', ik: 'shield' },
  istek: { ad: 'Video istekleri', ik: 'square-play' }
};
// Kick'in yayıncı paneli gibi: solda durum + büyük önizleme + altta yan yana iki kutu, ortada boydan boya sohbet, sağda kontroller
// ses mikseri yalnız Stüdyo'da (panelde yer kaplamasın)
const PN_VARSAYILAN = { sutunlar: [['durum', 'obs', 'olaylar', 'denetim'], ['sohbet'], ['bilgi', 'ekran']], gizli: ['istek'] };
const PN_YARIM = new Set(['olaylar', 'denetim', 'istek', 'bilgi', 'ekran']);   // geniş sütunda ikişer yan yana dizilebilenler
const PN_ANAHTAR = 'cp.panelDuzen2';   // yeni düzen: eski kayıtlı yerleşim bir kez bu varsayılana döner
let pnOlaylar = [], pnDenetim = [], pnDuzenMod = false, pnOnizlemeSlug = null;
function pnDuzenOku() {
  let d; try { d = JSON.parse(localStorage.getItem(PN_ANAHTAR) || 'null'); } catch (e) { d = null; }
  if (!d || !Array.isArray(d.sutunlar) || d.sutunlar.length !== 3) d = JSON.parse(JSON.stringify(PN_VARSAYILAN));
  const gorulen = new Set();
  d.sutunlar = d.sutunlar.map(s => (Array.isArray(s) ? s : []).filter(id => PN_MODUL[id] && !gorulen.has(id) && gorulen.add(id)));
  d.gizli = (d.gizli || []).filter(id => PN_MODUL[id] && !gorulen.has(id) && gorulen.add(id));
  // sonradan eklenen kutular: Yayın ekranlarının hemen altına (yoksa sağ sütunun başına) gelir
  let sonra = 'ekran';
  for (const id of Object.keys(PN_MODUL)) {
    if (gorulen.has(id)) { if (id === 'obs' || id === 'ses') sonra = id; continue; }
    const s = d.sutunlar.find(l => l.includes(sonra));
    if (s) s.splice(s.indexOf(sonra) + 1, 0, id); else d.sutunlar[2].unshift(id);
    gorulen.add(id); sonra = id;
  }
  return d;
}
function pnDuzenYaz(d) { try { localStorage.setItem(PN_ANAHTAR, JSON.stringify(d)); } catch (e) { /* saklanamadı: bu oturumda geçerli */ } }
let pnDuzen = pnDuzenOku();

function pnCiz() {
  const iz = $('pnIzgara'); if (!iz) return;
  kpKapat();
  const tek = AYRI && PN_MODUL[AYRI] ? AYRI : null;
  if (tek) pnDuzenMod = false;
  const duzen = tek ? { sutunlar: [[tek], [], []] } : pnDuzen;
  iz.classList.toggle('tek', !!tek);
  document.querySelector('#sayfa-panel .pn-bas h1').textContent = tek ? PN_MODUL[tek].ad : 'Yayıncı paneli';
  iz.querySelectorAll('.pn-sutun').forEach((el, i) => {
    el.innerHTML = duzen.sutunlar[i].map(id => `<section class="pn-mod pn-m-${id}" data-mod="${id}" ${pnDuzenMod ? 'draggable="true"' : ''}>
      <header class="pn-mod-bas"${!pnDuzenMod && !tek ? ' draggable="true" title="Pencerenin dışına sürükle: ayrı pencerede açılır"' : ''}>${pnDuzenMod ? `<span class="pn-tutamak">${ikon('menu', 15)}</span>` : ''}${ikon(PN_MODUL[id].ik, 16)}<h2>${esc(PN_MODUL[id].ad)}</h2>${pnModulArac(id)}</header>
      ${id === 'obs' ? `<div class="pn-mod-govde" id="pn-obs"><div class="kp" id="pnKick"></div><div class="pn-obs-kaynak" data-obs-kok="sahne"></div></div>` : `<div class="pn-mod-govde" id="pn-${id}"></div>`}</section>`).join('');
    el.classList.toggle('bos', !duzen.sutunlar[i].length);
    // geniş (ilk) sütun: art arda gelen iki "yarım" kutu yan yana durur, son satır kalan boşluğu doldurur
    el.style.gridTemplateRows = '';
    if (i === 0 && !tek) {
      // satır boyları: önizleme ve son satır kalan yüksekliği paylaşır, diğerleri içeriği kadar; sütun kaymaz, kutuların içi kayar
      const l = duzen.sutunlar[0], satirlar = [];
      for (let k = 0; k < l.length; k++) {
        const m = el.querySelector(`[data-mod="${l[k]}"]`);
        let ikili = false;
        if (PN_YARIM.has(l[k]) && PN_YARIM.has(l[k + 1])) { m.classList.add('yarim'); el.querySelector(`[data-mod="${l[k + 1]}"]`).classList.add('yarim'); ikili = true; }
        satirlar.push(l[k] === 'obs' ? 'obs' : ikili || k + 1 >= l.length ? 'esnek' : 'icerik');
        if (ikili) k++;
      }
      const son = satirlar.length - 1;
      if (satirlar.length) el.style.gridTemplateRows = satirlar.map((t, i) => t === 'obs' ? 'minmax(170px, 1.55fr)' : (t === 'esnek' || i === son) ? 'minmax(150px, 1fr)' : 'max-content').join(' ');
    }
  });
  pnSeritCiz(tek);
  iz.classList.toggle('duzen', pnDuzenMod);
  $('pnRay').classList.toggle('gizli', !pnDuzenMod);
  $('pnDuzenle').classList.toggle('gizli', pnDuzenMod || !!tek);
  $('pnAyir').classList.toggle('gizli', !!AYRI);
  $('pnBitti').classList.toggle('gizli', !pnDuzenMod);
  if (pnDuzenMod) pnRayCiz();
  pnKanalCiz(); pnSohbetHazirla(); pnListeCiz('olaylar'); pnListeCiz('denetim'); pnEkranCiz(); obsCiz(); kpAc(); pnIstekCiz();
}
// ---------- Yayıncı paneli › Video istekleri (Medya İsteği widget'ının sırası) ----------
let istekGorulen = null;   // onay bekleyen isteklerin kimlikleri (yeni gelince bildirim)
function istekBekleyenler(g) {
  return ((g && g.overlay && g.overlay.panel && g.overlay.panel.satirlar) || []).filter(r => (r.dugmeler || []).some(d => d.id === 'onayla')).map(r => r.dugmeler.find(d => d.id === 'onayla').veri);
}
function istekBildir(g) {
  const l = istekBekleyenler(g), yeni = istekGorulen ? l.filter(x => !istekGorulen.has(x)) : [];
  istekGorulen = new Set(l);
  if (yeni.length) {
    const r = g.overlay.panel.satirlar.find(x => (x.dugmeler || []).some(d => d.veri === yeni[yeni.length - 1]));
    kaydedildiGoster(`🎬 Yeni video isteği: ${r ? r.alt.split(' · ')[0] : ''}${sayfa === 'panel' ? '' : ' · Yayıncı panelinden onayla'}`);
  }
}
function pnIstekCiz() {
  const el = $('pn-istek'); if (!el) return;
  const g = (durum.games || []).find(x => x.id === 'medya-istegi');
  const sayi = $('pnIstekSayi'), bek = istekBekleyenler(g).length;
  if (sayi) { sayi.textContent = bek; sayi.classList.toggle('gizli', !bek); sayi.title = `${bek} istek onay bekliyor`; }
  if (istekGorulen === null && g) istekGorulen = new Set(istekBekleyenler(g));
  if (!g || !g.enabled) {
    el.innerHTML = `<div class="pn-istek-bos"><span class="aciklama">Medya İsteği kapalı</span><button type="button" class="kucuk-buton" data-pn-istek-ac title="İzleyiciler !istek ile YouTube videosu ister, buradan onaylarsın">${ikon('power', 13)}Aç</button></div>`;
    return;
  }
  const P = (g.overlay && g.overlay.panel) || {}, l = P.satirlar || [];
  const durdu = /⏸/.test(P.baslik || '');
  el.innerHTML = `<div class="pn-istek-ust"><span>${durdu ? `${ikon('pause', 13)}Sıra durduruldu` : `${ikon('list', 13)}${l.length} öğe`}</span><button type="button" class="kucuk-buton" data-pn-istek="durdur">${ikon(durdu ? 'play' : 'pause', 13)}${durdu ? 'Sürdür' : 'Durdur'}</button></div>
    ${l.length ? `<ul class="pn-istek-liste">${l.map(r => `<li class="${(r.dugmeler || []).some(d => d.id === 'onayla') ? 'bekliyor' : r.renk ? 'caliyor' : ''}">
      <div class="pn-istek-metin"><b data-cevirme title="${esc(r.metin)}">${esc(r.metin)}</b><small data-cevirme>${esc(r.alt || '')}</small></div>
      <div class="pn-istek-dugmeler">${(r.dugmeler || []).map(d => `<button type="button" class="pn-istek-d${d.birincil ? ' birincil' : d.tehlike ? ' tehlike' : ''}" data-pn-istek="${esc(d.id)}" data-veri="${esc(JSON.stringify(d.veri ?? null))}" title="${esc(d.etiket)}" aria-label="${esc(d.etiket)}">${ikon(d.ikon || 'check', 14)}${d.birincil || d.id === 'atla' ? `<span>${esc(d.etiket)}</span>` : ''}</button>`).join('')}</div></li>`).join('')}</ul>`
      : `<p class="pn-istek-yok">${esc(P.bos || 'Sırada istek yok.')}</p>`}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pn-istek]');
  if (b) { let v = null; try { v = JSON.parse(b.dataset.veri || 'null'); } catch (er) { /* */ } gonder({ t: 'gameAction', id: 'medya-istegi', action: b.dataset.pnIstek, data: v }); return; }
  if (e.target.closest('[data-pn-istek-ac]')) { gonder({ t: 'gameEnabled', id: 'medya-istegi', enabled: true }); return; }
  if (e.target.closest('[data-pn-istek-ayar]')) sayfaAc('oyun', 'medya-istegi');
});

function pnModulArac(id) {
  if (pnDuzenMod) return `<button class="pn-mod-dugme" data-pn-gizle="${id}" title="Kaldır" aria-label="Kaldır">${ikon('x', 15)}</button>`;
  if (id === 'obs' && !AYRI) return `<button class="pn-mod-dugme" data-git="obs" title="Stüdyo'da aç" aria-label="Stüdyo'da aç">${ikon('arrow-right', 15)}</button>`;
  if (id === 'sohbet') return `<button class="pn-mod-dugme${pnShAraAcik ? ' acik' : ''}" data-pn-sh="ara" title="Sohbette ara" aria-label="Sohbette ara" aria-pressed="${pnShAraAcik}">${ikon('search', 15)}</button><button class="pn-mod-dugme${pnShSilinenGizle ? '' : ' acik'}" data-pn-sh="silinen" title="${pnShSilinenGizle ? 'Silinen mesajları göster' : 'Silinen mesajları gizle'}" aria-label="Silinen mesajlar" aria-pressed="${!pnShSilinenGizle}">${ikon(pnShSilinenGizle ? 'eye-off' : 'eye', 15)}</button>`;
  if (id === 'istek') return `<span class="pn-istek-sayi gizli" id="pnIstekSayi"></span>${AYRI ? '' : `<button class="pn-mod-dugme" data-pn-istek-ayar title="Medya İsteği ayarları" aria-label="Medya İsteği ayarları">${ikon('settings', 15)}</button>`}`;
  return '';
}
// sağdaki ikon şeridi: her kutuyu tek tıkla aç / kapat (Kick'in panelindeki gibi)
function pnSeritCiz(tek) {
  const r = $('pnSerit'); if (!r) return;
  r.classList.toggle('gizli', !!tek);
  r.innerHTML = ['durum', 'obs', 'olaylar', 'denetim', 'sohbet', 'bilgi', 'ekran', 'istek'].filter(id => PN_MODUL[id]).map(id => { const acik = !pnDuzen.gizli.includes(id); return `<button type="button" class="pn-serit-d${acik ? ' acik' : ''}" data-pn-ac="${id}" title="${esc(PN_MODUL[id].ad)}${acik ? ' · gizle' : ' · göster'}" aria-label="${esc(PN_MODUL[id].ad)}" aria-pressed="${acik}">${ikon(PN_MODUL[id].ik, 17)}</button>`; }).join('')
    + `<span class="pn-serit-ara"></span><button type="button" class="pn-serit-d" id="pnSeritDuzen" title="Düzeni değiştir" aria-label="Düzeni değiştir">${ikon('pencil', 16)}</button>`;
  const d = $('pnSeritDuzen'); if (d) d.onclick = () => $('pnDuzenle').click();
}
function pnRayCiz() {
  const r = $('pnRay');
  const tum = Object.keys(PN_MODUL);
  r.innerHTML = `<h3>Panelde görünenler</h3><p>Kutuları sürükleyerek yerini değiştir; göz simgesiyle aç ya da kapat.</p><p>İpucu: Düzenle kapalıyken bir kutuyu başlığından tutup Chatpark penceresinin dışına sürüklersen ayrı pencerede açılır (ör. ikinci ekrana).</p>
    ${tum.map(id => { const acik = !pnDuzen.gizli.includes(id); return `<button class="pn-ray-oge${acik ? ' acik' : ''}" data-pn-ac="${id}">${ikon(PN_MODUL[id].ik, 16)}<span>${esc(PN_MODUL[id].ad)}</span>${ikon(acik ? 'eye' : 'eye-off', 16)}</button>`; }).join('')}
    <button class="kucuk-buton pn-sifirla" data-pn="sifirla">${ikon('rotate-ccw', 15)}Varsayılan düzen</button>`;
}

// Kick'teki sohbet modları (yavaş mod, takipçiye / aboneye özel, sadece emote): Kick'in resmî API'si değiştirmeye izin vermiyor, burada yalnızca görünür
function pnSohbetModu(m) {
  if (!m) return '';
  const satir = (ad, acik, ek) => `<div class="pn-mod-satir"><span>${ad}</span><b class="${acik ? 'acik' : ''}">${acik ? (ek || 'Açık') : 'Kapalı'}</b></div>`;
  return `<div class="pn-sohbet-modu" title="Bu ayarlar Kick'teki sohbetin ayarlarından değiştirilir">
    <div class="pn-ekran-bolum"><span>${ikon('message-square', 13)}Sohbet modu</span></div>
    ${satir('Yavaş mod', m.yavas, m.yavasSn ? m.yavasSn + ' sn' : '')}
    ${satir('Takipçilere özel', m.takipci, m.takipciDk ? m.takipciDk + ' dk takip' : '')}
    ${satir('Abonelere özel', m.abone)}
    ${satir('Sadece emote', m.emote)}</div>`;
}
// yayın durumu, önizleme ve yayın bilgisi: kanal bilgisinden
function pnKanalCiz() {
  const k = durum.kanal, d = $('pn-durum'), b = $('pn-bilgi');
  if (d) {
    const sure = k && k.canli && k.basladi ? Math.max(0, Date.now() - new Date(k.basladi).getTime()) : null;
    const sayi = n => (n == null || n === '' ? '—' : Number(n).toLocaleString('tr-TR'));
    const hucre = (deger, etiket, sinif = '') => `<div class="pn-hucre ${sinif}"><b>${deger}</b><span>${etiket}</span></div>`;
    d.innerHTML = !k ? `<div class="sd-bos-sade">${pnKanalBos()}</div>` : `<div class="pn-durum-izgara">
      ${hucre(k.canli ? 'CANLI' : 'ÇEVRİM DIŞI', 'Yayın', k.canli ? 'canli' : 'kapali')}
      ${hucre(k.canli ? sayi(k.izleyici) : '—', 'İzleyici')}
      ${hucre(sure != null ? `<span id="pnSure">${pnSureYazi(sure)}</span>` : '—', 'Süre')}
      ${hucre(sayi(k.takipci), 'Takipçi')}
      ${hucre(sayi(k.abone), 'Abone')}</div>`;
    d.insertAdjacentHTML('beforeend', `<div class="pn-saglik" id="pnSaglik" aria-live="polite"></div>`);
    saglikCiz();
  }
  // aynı bilgi tekrar gelince kutuyu yeniden çizme (kategori görseli yanıp sönmesin)
  const imza = k ? [k.baslik, k.kategori, k.kategoriResim, k.sonBilinen ? 1 : 0, JSON.stringify(k.sohbetModu || null)].join('|') : pnKanalBos();
  if (b && b.dataset.imza !== imza) {
    b.dataset.imza = imza;
    b.innerHTML = !k ? `<div class="sd-bos-sade">${pnKanalBos()}</div>` : `<div class="pn-bilgi">
      <div class="pn-bilgi-baslik" data-cevirme>${esc(k.baslik || 'Başlık yok')}</div>
      <div class="pn-bilgi-kat">${k.kategoriResim ? `<img src="${esc(k.kategoriResim)}" alt="">` : ikon('gamepad-2', 15)}<span data-cevirme>${esc(k.kategori || 'Kategori seçilmedi')}</span></div>
      <button class="kucuk-buton" data-pn="bilgiDuzenle">${ikon('pencil', 15)}Başlığı ve kategoriyi değiştir</button></div>${pnSohbetModu(k.sohbetModu)}`;
  }
  kpKanalDegisti();
}
function pnKanalBos() { return !(durum.kickAuth || {}).loggedIn ? 'Kick ile giriş yapınca kanal bilgilerin burada görünür.' : 'Kanal bilgisi yükleniyor…'; }
function pnSureYazi(ms) { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} sa ${m} dk` : `${m} dk`; }
setInterval(() => { const e = $('pnSure'), k = durum.kanal; if (e && k && k.basladi) e.textContent = pnSureYazi(Date.now() - new Date(k.basladi).getTime()); }, 30000);
// ---------- Yayıncı paneli › Kick oynatıcısı ----------
// İzleyicinin Kick'te gördüğü yayın (HLS). Durdur/oynat, ses, kalite, canlıya dön, tam ekran.
// Kick yayın adresini veremezse Kick'in kendi gömülü oynatıcısı açılır.
let kpYenidenSay = 0, kpHls = null, kpUrl = null, kpSlug = '', kpZaman = null, kpHataSay = 0, kpGizleZaman = null, kpYedek = false, kpDurduruldu = 0, kpSonCanli = null;
const kpAyar = (() => { let a = {}; try { a = JSON.parse(localStorage.getItem('cp.kickOynatici') || '{}') || {}; } catch (e) { /* */ } return { ses: a.ses ?? 0.6, sessiz: a.sessiz ?? true, kalite: a.kalite ?? -1 }; })();
function kpAyarYaz() { try { localStorage.setItem('cp.kickOynatici', JSON.stringify(kpAyar)); } catch (e) { /* */ } }
function kpKok() { const k = $('pnKick'); return k && k.isConnected ? k : null; }
function kpAc() {
  const k = kpKok(); if (!k) return;
  if (k.dataset.kurulu !== '1') {
    k.dataset.kurulu = '1';
    k.innerHTML = `<video class="kp-video" playsinline muted></video><div class="kp-yedek"></div>
      <div class="kp-perde"><div class="kp-perde-ic"></div></div>
      <div class="kp-alt" role="toolbar" aria-label="Oynatıcı">
        <button type="button" class="kp-d" data-kp="oynat" title="Durdur (Boşluk)" aria-label="Durdur">${ikon('pause', 18)}</button>
        <button type="button" class="kp-d" data-kp="ses" title="Sesi aç (M)" aria-label="Sesi aç">${ikon('volume-x', 18)}</button>
        <input type="range" class="kp-ses" min="0" max="100" step="1" aria-label="Ses düzeyi">
        <button type="button" class="kp-canli" data-kp="canli" title="Canlıya dön"><i></i><span>CANLI</span></button>
        <span class="kp-bosluk"></span>
        <button type="button" class="kp-d kp-kalite" data-kp="kalite" title="Kalite" aria-label="Kalite">${ikon('settings', 16)}<span>Otomatik</span></button>
        <button type="button" class="kp-d" data-kp="kick" title="Kick'te aç" aria-label="Kick'te aç">${ikon('external-link', 16)}</button>
        <button type="button" class="kp-d" data-kp="tam" title="Tam ekran (F)" aria-label="Tam ekran">${ikon('maximize', 16)}</button>
      </div>`;
    const v = k.querySelector('video');
    v.volume = kpAyar.ses; v.muted = kpAyar.sessiz;
    k.querySelector('.kp-ses').value = Math.round((kpAyar.sessiz ? 0 : kpAyar.ses) * 100);
    v.addEventListener('play', kpDugmeCiz); v.addEventListener('pause', kpDugmeCiz); v.addEventListener('volumechange', kpDugmeCiz);
    v.addEventListener('waiting', () => k.classList.add('bekliyor')); v.addEventListener('playing', () => k.classList.remove('bekliyor'));
    v.addEventListener('click', () => kpOynat()); v.addEventListener('dblclick', kpTamEkran);
    k.addEventListener('pointermove', kpUyan); k.addEventListener('pointerleave', () => { if (!v.paused) k.classList.add('sakin'); });
    k.tabIndex = 0;
  }
  kpDurumCiz('yukleniyor');
  kpIste();
}
function kpKapat() {
  clearTimeout(kpZaman); kpZaman = null;
  if (kpHls) { try { kpHls.destroy(); } catch (e) { /* */ } kpHls = null; }
  kpUrl = null; kpYedek = false;
  const k = $('pnKick'); if (k) { const v = k.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } const y = k.querySelector('.kp-yedek'); if (y) y.innerHTML = ''; }
}
function kpIste(zorla) { clearTimeout(kpZaman); kpZaman = null; if (kpKok()) gonder({ t: 'kickOynatici', zorla: !!zorla }); }
// yayın kapalıyken ara ara yokla; canlıya geçince hemen açılsın
function kpYokla(ms) { clearTimeout(kpZaman); kpZaman = setTimeout(() => { if (sayfa === 'panel' && kpKok() && !document.hidden) kpIste(); else kpYokla(ms); }, ms); }
function kpKanalDegisti() { const c = !!(durum.kanal && durum.kanal.canli); if (kpSonCanli !== null && c !== kpSonCanli && kpKok()) kpIste(true); kpSonCanli = c; }
function kpGeldi(m) {
  const k = kpKok(); if (!k) return;
  kpSlug = m.slug || '';
  if (m.url) {
    if (m.url !== kpUrl || (!kpHls && !kpYedek)) kpBaslat(m.url);
    return;
  }
  // adres yok: yayın kapalı, giriş yok ya da Kick adresi vermedi
  if (m.hata === 'yok' && kpSlug) { kpYedekAc(); return; }   // (geliştirme ortamı) Kick'in gömülü oynatıcısı
  kpKapat();
  kpDurumCiz(!kpSlug ? 'girissiz' : 'kapali');
  kpYokla(kpSlug ? 30000 : 60000);
}
function kpBaslat(url) {
  const k = kpKok(); if (!k) return;
  if (!window.Hls || !Hls.isSupported()) { kpYedekAc(); return; }
  if (kpHls) { try { kpHls.destroy(); } catch (e) { /* */ } }
  kpUrl = url; kpYedek = false; k.querySelector('.kp-yedek').innerHTML = ''; k.classList.remove('yedek');
  const v = k.querySelector('video');
  kpDurumCiz('yukleniyor');
  const h = kpHls = new Hls({ lowLatencyMode: true, liveSyncDurationCount: 3, backBufferLength: 20, maxBufferLength: 20, capLevelToPlayerSize: false, startLevel: kpAyar.kalite });
  h.on(Hls.Events.MANIFEST_PARSED, () => {
    kpHataSay = 0; kpYenidenSay = 0;
    if (kpAyar.kalite >= 0 && kpAyar.kalite < h.levels.length) h.currentLevel = kpAyar.kalite; else kpAyar.kalite = -1;
    kpDurumCiz('oynuyor'); kpDugmeCiz();
    v.play().catch(() => { v.muted = true; v.play().catch(() => kpDurumCiz('durdu')); });
  });
  h.on(Hls.Events.LEVEL_SWITCHED, kpDugmeCiz);
  h.on(Hls.Events.ERROR, (e, d) => {
    if (!d.fatal) return;
    if (d.type === Hls.ErrorTypes.MEDIA_ERROR && kpHataSay++ < 3) { h.recoverMediaError(); return; }
    if (d.type === Hls.ErrorTypes.NETWORK_ERROR && kpHataSay++ < 3) { setTimeout(() => { if (kpHls === h) h.startLoad(); }, 1500); return; }
    // yayın bitti ya da adresin süresi doldu: adresi yeniden iste
    try { h.destroy(); } catch (er) { /* */ } if (kpHls === h) kpHls = null;
    kpUrl = null; kpHataSay = 0;
    // yayın adresi hiç açılamıyorsa (ör. ağ engeli) Kick'in kendi oynatıcısına geç
    if (++kpYenidenSay >= 3 && d.details === Hls.ErrorDetails.MANIFEST_LOAD_ERROR) { kpYenidenSay = 0; kpYedekAc(); return; }
    kpDurumCiz('yukleniyor'); setTimeout(() => kpIste(true), 2000);
  });
  h.loadSource(url); h.attachMedia(v);
}
function kpYedekAc() {
  const k = kpKok(); if (!k || !kpSlug) return;
  if (kpHls) { try { kpHls.destroy(); } catch (e) { /* */ } kpHls = null; }
  kpYedek = true; k.classList.add('yedek');
  const y = k.querySelector('.kp-yedek');
  if (!y.querySelector('iframe')) y.innerHTML = `<iframe src="https://player.kick.com/${encodeURIComponent(kpSlug)}?muted=${kpAyar.sessiz ? 'true' : 'false'}&autoplay=true" allow="autoplay; fullscreen" allowfullscreen title="Kick yayını"></iframe>`;
  kpDurumCiz('oynuyor');
}
function kpDurumCiz(d) {
  const k = kpKok(); if (!k) return;
  k.dataset.durum = d;
  const p = k.querySelector('.kp-perde-ic');
  const metin = {
    yukleniyor: `<span class="kp-don"></span><span>Kick yayını açılıyor…</span>`,
    kapali: `${ikon('tv', 26)}<b>Yayın kapalı</b><span>Yayına başlayınca Kick'te izleyicilerin gördüğü görüntü burada kendiliğinden açılır.</span>${kpSlug ? `<button type="button" class="kucuk-buton" data-kp="kick">${ikon('external-link', 14)}kick.com/${esc(kpSlug)}</button>` : ''}`,
    girissiz: `${ikon('tv', 26)}<b>Kanal bağlı değil</b><span>Kick ile giriş yapınca yayının burada görünür.</span>`,
    durdu: `<button type="button" class="kp-buyuk" data-kp="oynat" aria-label="Oynat">${ikon('play', 30)}</button>`
  }[d] || '';
  if (p.dataset.d !== d) { p.dataset.d = d; p.innerHTML = metin; }
}
function kpDugmeCiz() {
  const k = kpKok(); if (!k) return; const v = k.querySelector('video');
  const oynat = k.querySelector('[data-kp="oynat"]'), ses = k.querySelector('.kp-alt [data-kp="ses"]');
  if (oynat) { oynat.innerHTML = ikon(v.paused ? 'play' : 'pause', 18); oynat.title = v.paused ? 'Oynat (Boşluk)' : 'Durdur (Boşluk)'; oynat.setAttribute('aria-label', v.paused ? 'Oynat' : 'Durdur'); }
  const kapali = v.muted || v.volume === 0;
  if (ses) { ses.innerHTML = ikon(kapali ? 'volume-x' : v.volume < .5 ? 'volume-1' : 'volume-2', 18); ses.title = kapali ? 'Sesi aç (M)' : 'Sesi kapat (M)'; }
  const r = k.querySelector('.kp-ses'); if (r && document.activeElement !== r) r.value = Math.round((kapali ? 0 : v.volume) * 100);
  if (r) r.style.setProperty('--d', r.value + '%');
  if (kpHls && kpHls.levels && kpHls.levels.length) {
    const l = kpHls.levels[kpHls.currentLevel >= 0 ? kpHls.currentLevel : kpHls.loadLevel] || {};
    k.querySelector('.kp-kalite span').textContent = (kpHls.autoLevelEnabled ? 'Otomatik' : '') + (l.height ? (kpHls.autoLevelEnabled ? ' · ' : '') + kpKaliteAd(l) : '');
  }
  if (v.paused && k.dataset.durum === 'oynuyor') kpDurumCiz('durdu');
  else if (!v.paused && k.dataset.durum === 'durdu') kpDurumCiz('oynuyor');
  k.classList.toggle('sakin', false);
}
const kpKaliteAd = l => `${l.height}p${l.frameRate && l.frameRate > 31 ? Math.round(l.frameRate) : ''}`;
function kpOynat() {
  const k = kpKok(); if (!k) return; const v = k.querySelector('video');
  if (kpYedek) return;
  if (v.paused) {
    // uzun durduysa canlıya atla (izleyici neyi görüyorsa onu göstersin)
    if (kpHls && kpHls.liveSyncPosition && Date.now() - kpDurduruldu > 5000) v.currentTime = kpHls.liveSyncPosition;
    if (!kpHls && kpUrl) kpBaslat(kpUrl);
    v.play().catch(() => {});
  } else { v.pause(); kpDurduruldu = Date.now(); }
}
function kpSesAyarla(deger) {
  const v = (kpKok() || document).querySelector('.kp video'); if (!v) return;
  if (deger === 'degistir') { if (v.muted || v.volume === 0) { v.muted = false; if (v.volume === 0) v.volume = kpAyar.ses || .6; } else v.muted = true; }
  else { const d = Math.max(0, Math.min(1, deger)); v.volume = d; v.muted = d === 0; if (d > 0) kpAyar.ses = d; }
  kpAyar.sessiz = v.muted; kpAyarYaz(); kpDugmeCiz();
}
function kpTamEkran() { const k = kpKok(); if (!k) return; if (document.fullscreenElement) document.exitFullscreen(); else k.requestFullscreen && k.requestFullscreen().catch(() => {}); }
function kpUyan() { const k = kpKok(); if (!k) return; k.classList.remove('sakin'); clearTimeout(kpGizleZaman); kpGizleZaman = setTimeout(() => { const v = k.querySelector('video'); if (v && !v.paused && !k.matches(':hover .kp-alt, .kp-alt:hover')) k.classList.add('sakin'); }, 2500); }
function kpKaliteMenu(x, y) {
  if (!kpHls || !kpHls.levels || !kpHls.levels.length) { hataGoster('Kalite seçenekleri yayın açılınca gelir.'); return; }
  const l = kpHls.levels.map((v, i) => ({ v, i })).sort((a, b) => (b.v.height - a.v.height) || ((b.v.frameRate || 0) - (a.v.frameRate || 0)));
  const sec = i => { kpAyar.kalite = i; kpAyarYaz(); kpHls.currentLevel = i; if (i === -1) kpHls.nextLevel = -1; setTimeout(kpDugmeCiz, 50); };
  baglamMenu(x, y, [{ baslik: 'Kalite' }, { ad: 'Otomatik', ik: kpHls.autoLevelEnabled ? 'check' : null, is: () => sec(-1) },
    ...l.map(({ v, i }) => ({ ad: kpKaliteAd(v) + (v.height >= 1080 ? '  (Kaynak)' : ''), ik: !kpHls.autoLevelEnabled && kpHls.currentLevel === i ? 'check' : null, is: () => sec(i) }))]);
  if (bmEl) { const r = bmEl.getBoundingClientRect(); bmEl.style.top = Math.max(8, y - r.height - 8) + 'px'; }
}
document.addEventListener('click', e => {
  const b = e.target.closest('.kp [data-kp]'); if (!b) return;
  const n = b.dataset.kp;
  if (n === 'oynat') kpOynat();
  else if (n === 'ses') kpSesAyarla('degistir');
  else if (n === 'canli') { const v = kpKok() && kpKok().querySelector('video'); if (v && kpHls && kpHls.liveSyncPosition) { v.currentTime = kpHls.liveSyncPosition; v.play().catch(() => {}); } }
  else if (n === 'tam') kpTamEkran();
  else if (n === 'kick') { if (kpSlug) window.open('https://kick.com/' + encodeURIComponent(kpSlug), '_blank', 'noopener'); }
  else if (n === 'kalite') { const r = b.getBoundingClientRect(); kpKaliteMenu(r.left, r.top); }
});
document.addEventListener('input', e => { if (e.target.matches('.kp-ses')) kpSesAyarla(Number(e.target.value) / 100); });
document.addEventListener('keydown', e => {
  const k = kpKok(); if (!k || sayfa !== 'panel' || !k.contains(document.activeElement) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === ' ' || e.key === 'k') { e.preventDefault(); kpOynat(); }
  else if (e.key === 'm') kpSesAyarla('degistir');
  else if (e.key === 'f') kpTamEkran();
});
// canlıdan ne kadar geride: CANLI rozeti kırmızı ya da "canlıya dön"
setInterval(() => {
  const k = kpKok(); if (!k || !kpHls) return; const v = k.querySelector('video');
  const geri = kpHls.liveSyncPosition ? kpHls.liveSyncPosition - v.currentTime : 0;
  if (!v.currentTime && !v.paused) return;
  const c = k.querySelector('.kp-canli'); if (!c) return;
  const geride = v.paused || geri > 6;
  c.classList.toggle('geride', geride); c.querySelector('span').textContent = geride ? 'Canlıya dön' : 'CANLI';
}, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && sayfa === 'panel' && kpKok() && !kpHls && !kpYedek) kpIste(); });

// sohbet: Sohbet sayfasıyla aynı akış ve aynı tek tık işlemler
let pnAltta = true;
function pnSohbetHazirla() {
  const g = $('pn-sohbet'); if (!g) return;
  g.innerHTML = `<div class="pn-sh-ara${pnShAraAcik ? '' : ' gizli'}"><input id="pnShAra" type="search" placeholder="İsim ya da mesaj ara" autocomplete="off" value="${esc(pnShSorgu)}"></div><div class="sh-akis pn-akis" id="pnAkis" aria-live="polite"></div><button class="sh-asagi gizli" id="pnAsagi">${ikon('chevron-down', 16)}Yeni mesajlar</button>
    <form class="sh-yaz" id="pnYaz"><input id="pnMetin" maxlength="500" placeholder="Bot olarak sohbete yaz…" autocomplete="off"><button class="kick-buton" aria-label="Gönder">${ikon('send', 16)}</button></form>`;
  const a = $('pnAkis');
  $('pnShAra').oninput = e => { pnShSorgu = e.target.value; pnSohbetCiz(true); };
  $('pnShAra').onkeydown = e => { if (e.key === 'Escape') { pnShSorgu = ''; e.target.value = ''; pnShAraAcik = false; pnShAracYenile(); } };
  a.addEventListener('click', shTikla);
  akisIzle(a, () => pnAltta, v => { pnAltta = v; }, () => $('pnAsagi') && $('pnAsagi').classList.add('gizli'));
  $('pnAsagi').onclick = () => { pnAltta = true; a.scrollTop = a.scrollHeight; $('pnAsagi').classList.add('gizli'); };
  $('pnYaz').onsubmit = e => { e.preventDefault(); const v = $('pnMetin').value.trim(); if (!v) return; gonder({ t: 'sohbetIslem', islem: 'yaz', metin: v }); $('pnMetin').value = ''; };
  pnSohbetCiz(true);
}
// paneldeki sohbetin araması ve "silinenler" süzgeci (eski Sohbet sayfasındaki seçenekler)
let pnShSorgu = '', pnShAraAcik = false, pnShSilinenGizle = false;
function pnShGorunur() {
  const q = pnShAraAcik ? pnShSorgu.trim().toLocaleLowerCase('tr') : '';
  return shAkis.filter(m => (!pnShSilinenGizle || !m.silindi) && (!q || m.metin.toLocaleLowerCase('tr').includes(q) || m.kullanici.ad.toLocaleLowerCase('tr').includes(q)));
}
function pnSohbetCiz(asagi) {
  const el = $('pnAkis'); if (!el) return;
  const l = pnShGorunur();
  el.innerHTML = l.length ? l.map(shSatir).join('') : `<div class="sd-bos-sade">${shAkis.length ? 'Aramana uyan mesaj yok.' : 'Henüz mesaj yok. Kanalına gelen mesajlar burada canlı akar.'}</div>`;
  if (asagi || pnAltta) el.scrollTop = el.scrollHeight;
}
function pnSohbetEkle(m) {
  const el = $('pnAkis'); if (!el) return;
  if ((pnShAraAcik && pnShSorgu.trim()) || (pnShSilinenGizle && m.silindi)) return pnSohbetCiz();
  if (el.querySelector('.sd-bos-sade')) el.innerHTML = '';
  el.insertAdjacentHTML('beforeend', shSatir(m));
  while (el.children.length > 300) el.firstElementChild.remove();
  if (pnAltta) el.scrollTop = el.scrollHeight; else if ($('pnAsagi')) $('pnAsagi').classList.remove('gizli');
  if (shKart && m.kullanici.ad.toLowerCase() === shKart.ad.toLowerCase()) { shKart.mesajlar = [m, ...(shKart.mesajlar || [])].slice(0, 20); shKartCiz(); }
}

// etkinlik akışı ve denetim eylemleri
const PN_OLAY_IK = { takip: 'heart', sub: 'star', raid: 'users', kicks: 'coins', bagis: 'hand-coins' };
function pnZaman(t) {
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return 'şimdi'; if (s < 3600) return `${Math.floor(s / 60)} dk önce`; if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  return `${Math.floor(s / 86400)} gün önce`;
}
function pnListeCiz(tur) {
  const el = $('pn-' + tur); if (!el) return;
  const l = tur === 'olaylar' ? pnOlaylar : pnDenetim;
  if (!l.length) {
    el.innerHTML = `<div class="sd-bos-sade">${tur === 'olaylar' ? 'Takip, abone, hediye, raid ve bağışlar burada görünür.' : 'Silinen mesajlar, susturmalar ve banlar burada görünür.'}</div>`;
    return;
  }
  el.innerHTML = `<div class="pn-liste">${l.map(o => tur === 'olaylar'
    ? `<div class="pn-satir"><span class="pn-satir-ik olay-${esc(o.tip)}">${ikon(PN_OLAY_IK[o.tip] || 'bell', 15)}</span><div><b data-cevirme>${esc(o.ad)}</b><span>${esc(o.metin)}${o.test ? ' · test' : ''}</span></div><time>${pnZaman(o.zaman)}</time></div>`
    : `<div class="pn-satir"><span class="pn-satir-ik denetim-${esc(o.islem)}">${ikon(o.islem === 'ban' ? 'ban' : o.islem === 'kaldir' ? 'shield-check' : o.islem === 'timeout' ? 'volume-x' : o.islem === 'sil' ? 'trash-2' : 'shield', 15)}</span><div><b data-cevirme>${esc(o.ad)}</b><span><span>${esc(SH_ISLEM_AD[o.islem] || o.islem)}</span>${o.neden ? ' · <span>' + esc(o.neden) + '</span>' : ''} · <span>${esc(o.kim || '')}</span></span></div><time>${pnZaman(o.zaman)}</time></div>`).join('')}</div>`;
}
setInterval(() => { if (sayfa === 'panel') { pnListeCiz('olaylar'); pnListeCiz('denetim'); } }, 60000);

document.addEventListener('click', e => {
  const b = e.target.closest('[data-pn-sh]'); if (!b) return;
  if (b.dataset.pnSh === 'ara') { pnShAraAcik = !pnShAraAcik; if (!pnShAraAcik) { pnShSorgu = ''; if ($('pnShAra')) $('pnShAra').value = ''; } }
  if (b.dataset.pnSh === 'silinen') pnShSilinenGizle = !pnShSilinenGizle;
  pnShAracYenile();
  if (b.dataset.pnSh === 'ara' && pnShAraAcik) setTimeout(() => $('pnShAra') && $('pnShAra').focus(), 30);
});
// önizlemeyi yeniden yüklememek için yalnızca sohbet kutusunun başlık düğmeleri ve arama satırı güncellenir
function pnShAracYenile() {
  const bas = document.querySelector('.pn-m-sohbet .pn-mod-bas'); if (!bas) return;
  bas.querySelectorAll('[data-pn-sh]').forEach(x => x.remove());
  bas.insertAdjacentHTML('beforeend', pnModulArac('sohbet'));
  const ara = document.querySelector('.pn-m-sohbet .pn-sh-ara'); if (ara) ara.classList.toggle('gizli', !pnShAraAcik);
  pnSohbetCiz(true);
}
// düzenleme modu: kutuları sürükle, gizle, geri aç
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pn],[data-pn-gizle],[data-pn-ac]'); if (!b || !b.closest('#sayfa-panel')) return;
  if (b.dataset.pn === 'bilgiDuzenle') return yayinBilgisiAc();
  if (b.dataset.pn === 'sifirla') { pnDuzen = JSON.parse(JSON.stringify(PN_VARSAYILAN)); pnDuzenYaz(pnDuzen); return pnCiz(); }
  const id = b.dataset.pnGizle || b.dataset.pnAc;
  if (b.dataset.pnGizle || (b.dataset.pnAc && !pnDuzen.gizli.includes(id))) {
    pnDuzen.sutunlar = pnDuzen.sutunlar.map(s => s.filter(x => x !== id)); pnDuzen.gizli.push(id);
  } else if (b.dataset.pnAc) {
    pnDuzen.gizli = pnDuzen.gizli.filter(x => x !== id);
    // açılan kutu: varsayılan düzendeki sütununa (yoksa sağ sütuna) eklenir
    const ev = PN_VARSAYILAN.sutunlar.findIndex(s => s.includes(id));
    const hedef = id === 'istek' ? 0 : ev >= 0 ? ev : 2;
    pnDuzen.sutunlar[hedef].push(id);
  }
  pnDuzenYaz(pnDuzen); pnCiz();
});
$('pnDuzenle').onclick = () => { pnDuzenMod = true; shKart = null; shKartCiz(); pnCiz(); };
$('pnBitti').onclick = () => { pnDuzenMod = false; pnDuzenYaz(pnDuzen); pnCiz(); kaydedildiGoster('Panel düzeni kaydedildi'); };
let pnSurukle = null;
$('pnIzgara').addEventListener('dragstart', e => {
  const m = e.target.closest('.pn-mod'); if (!m || !pnDuzenMod) return;
  pnSurukle = m.dataset.mod; m.classList.add('suruklen'); e.dataTransfer.effectAllowed = 'move';
  try { e.dataTransfer.setData('text/plain', pnSurukle); } catch (x) { /* bazı tarayıcılar ister */ }
});
$('pnIzgara').addEventListener('dragend', () => { pnSurukle = null; document.querySelectorAll('.pn-mod.suruklen,.pn-sutun.hedef').forEach(x => x.classList.remove('suruklen', 'hedef')); });
$('pnIzgara').addEventListener('dragover', e => {
  const s = e.target.closest('.pn-sutun'); if (!s || !pnSurukle) return;
  e.preventDefault();
  document.querySelectorAll('.pn-sutun.hedef').forEach(x => x !== s && x.classList.remove('hedef')); s.classList.add('hedef');
});
$('pnIzgara').addEventListener('drop', e => {
  const s = e.target.closest('.pn-sutun'); if (!s || !pnSurukle) return;
  e.preventDefault();
  const hedefMod = e.target.closest('.pn-mod'), i = Number(s.dataset.sutun);
  pnDuzen.sutunlar = pnDuzen.sutunlar.map(l => l.filter(x => x !== pnSurukle));
  const l = pnDuzen.sutunlar[i];
  let yer = l.length;
  if (hedefMod && hedefMod.dataset.mod !== pnSurukle) {
    const r = hedefMod.getBoundingClientRect(), j = l.indexOf(hedefMod.dataset.mod);
    yer = e.clientY > r.top + r.height / 2 ? j + 1 : j;
  }
  l.splice(yer, 0, pnSurukle);
  pnSurukle = null; pnDuzenYaz(pnDuzen); pnCiz();
});
// panel açıkken Kick'te yapılan değişiklikler (başlık, kategori, izleyici) daha çabuk görünsün
setInterval(() => { if (sayfa === 'panel' && document.visibilityState === 'visible') gonder({ t: 'kanalYenile' }); }, 10000);

// ---------- Ayrı pencere (sürükle-bırak ile ikinci ekrana) ----------
function ayriPencereAc(ne, x, y) {
  const tek = ne !== 'panel', w = tek ? (ne === 'sohbet' ? 420 : 520) : 1280, h = tek ? (ne === 'sohbet' ? 760 : 420) : 820;
  const sol = Math.round((x ?? window.screenX + 60) - (tek ? 60 : 200)), ust = Math.round((y ?? window.screenY + 60) - 20);
  const p = window.open(`/demo/admin/?ayri=${encodeURIComponent(ne)}`, 'chatpark-' + ne, `left=${sol},top=${ust},width=${w},height=${h}`);
  if (!p) hataGoster('Ayrı pencere açılamadı.');
}
// sürükleme pencerenin dışında bırakıldı mı? (bırakılan yer bir hedef değilse ve ekran koordinatı pencere dışındaysa)
function disariBirakildi(e) {
  if (e.dataTransfer && e.dataTransfer.dropEffect && e.dataTransfer.dropEffect !== 'none') return false;
  const x = e.screenX, y = e.screenY; if (!x && !y) return false;
  return x < window.screenX || y < window.screenY || x > window.screenX + window.outerWidth || y > window.screenY + window.outerHeight;
}
// yayıncı paneli kutusu: başlıktan tutup dışarı sürükle
$('pnIzgara').addEventListener('dragstart', e => {
  const bas = e.target.closest && e.target.closest('.pn-mod-bas[draggable="true"]'); if (!bas || pnDuzenMod) return;
  const m = bas.closest('.pn-mod'); e.dataTransfer.effectAllowed = 'move';
  try { e.dataTransfer.setData('text/plain', 'chatpark:' + m.dataset.mod); e.dataTransfer.setDragImage(m, 40, 20); } catch (x) { /* */ }
  m.dataset.disari = '1';
});
$('pnIzgara').addEventListener('dragend', e => {
  const m = e.target.closest && e.target.closest('.pn-mod'); if (!m || !m.dataset.disari) return;
  delete m.dataset.disari;
  if (disariBirakildi(e)) ayriPencereAc(m.dataset.mod, e.screenX, e.screenY);
});
// sol menüdeki "Yayıncı paneli": dışarı sürüklenirse bütün panel ayrı pencerede açılır
(() => {
  const a = document.querySelector('#sekmeler a[data-sayfa="panel"]'); if (!a) return;
  a.draggable = true; a.title = 'Ayrı pencerede açmak için pencerenin dışına sürükle';
  a.addEventListener('dragstart', e => { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'chatpark:panel'); } catch (x) { /* */ } });
  a.addEventListener('dragend', e => { if (disariBirakildi(e)) ayriPencereAc('panel', e.screenX, e.screenY); });
})();
$('pnAyir').onclick = () => ayriPencereAc('panel');

// özel süreli susturma: süre saniye olarak girilir
function snYazi(sn) {
  if (!(sn > 0)) return '';
  if (sn < 60) return `${sn} saniye`;
  const g = Math.floor(sn / 86400), sa = Math.floor(sn % 86400 / 3600), d = Math.floor(sn % 3600 / 60), s = sn % 60;
  return [g && `${g} gün`, sa && `${sa} saat`, d && `${d} dakika`, s && `${s} saniye`].filter(Boolean).join(' ');
}
function ozelSusturAc(k) {
  pencere(`${k.ad} · Özel susturma`, `
    <div class="bp-kutu"><label for="osSn">Süre (saniye)</label>
      <input id="osSn" type="number" min="1" max="604800" step="1" value="30" inputmode="numeric">
      <small id="osYazi" class="aciklama"></small>
      <div class="ent-arac os-hazir">${[[30, '30 sn'], [120, '2 dk'], [300, '5 dk'], [1800, '30 dk'], [86400, '1 gün']].map(([v, a]) => `<button type="button" class="kucuk-buton" data-os="${v}">${a}</button>`).join('')}</div>
    </div>
    <div class="bp-kutu"><label for="osNeden">Sebep (isteğe bağlı)</label><input id="osNeden" maxlength="100" placeholder="ör. spam"></div>
    <small class="aciklama">En fazla 7 gün (604800 sn).</small>`, () => {
    const sn = Math.round(Number($('osSn').value));
    if (!(sn >= 1 && sn <= 604800)) { hataGoster('Süre 1 ile 604800 saniye arasında olmalı.'); return false; }
    gonder({ t: 'sohbetIslem', islem: 'timeout', saniye: sn, neden: $('osNeden').value.trim(), kullanici: k });
  }, false);
  const yaz = () => { $('osYazi').textContent = snYazi(Math.round(Number($('osSn').value))) || 'Geçerli bir süre gir.'; };
  $('osSn').oninput = yaz; yaz();
  document.querySelector('.os-hazir').onclick = e => { const b = e.target.closest('[data-os]'); if (!b) return; $('osSn').value = b.dataset.os; yaz(); };
  $('osSn').focus(); $('osSn').select();
}

// ---------- Oyun ayarlarında dosya alanı (ör. yayın ekranı logosu / arka planı) ----------
let medyaHedef = null;
const medyaGirdi = document.createElement('input'); medyaGirdi.type = 'file'; medyaGirdi.hidden = true;
medyaGirdi.accept = 'image/*,video/webm,video/mp4,.gif,.webm,.mp4'; document.body.appendChild(medyaGirdi);
$('oyunAyarlar').addEventListener('click', e => {
  const y = e.target.closest('[data-medya-yukle]'); if (y) { medyaHedef = { oyun: seciliOyun, alan: y.dataset.medyaYukle }; medyaGirdi.value = ''; medyaGirdi.click(); return; }
  const b = e.target.closest('[data-medya-bosalt]'); if (b) { ayarGonder({ [b.dataset.medyaBosalt]: '' }, true); }
});
medyaGirdi.onchange = () => {
  const f = medyaGirdi.files[0]; if (!f || !medyaHedef) return;
  if (f.size > 20 * 1048576) return hataGoster(`Bu dosya ${(f.size / 1048576).toFixed(1)} MB. En fazla 20 MB olabilir.`);
  const r = new FileReader();
  r.onload = () => gonder({ t: 'uyariDosya', tur: 'gorsel', ad: f.name, veri: String(r.result).split(',')[1], istek: `gm:${medyaHedef.oyun}:${medyaHedef.alan}:${Date.now()}` });
  r.readAsDataURL(f);
};
function medyaGeldi(m) {
  if (m.hata) return hataGoster(m.hata);
  const [, oyunId, alan] = String(m.istek).split(':');
  gonder({ t: 'gameSettings', id: oyunId, settings: { [alan]: m.url } });
  const g = durum.games.find(x => x.id === oyunId); if (g) g.settings[alan] = m.url;
  if (oyunId === 'yayin-ekrani' && sayfa === 'ekranlar') { if (yeSecili === 'temalar') yeTemaCiz(); else { yeAcikHatirla(); yeAyarCiz(); } }
  kaydedildiGoster('Dosya yüklendi');
}

// ---------- Yayıncı paneli › Yayın ekranları ----------
function pnEkranCiz() {
  const el = $('pn-ekran'); if (!el) return;
  const g = durum.games.find(x => x.id === 'yayin-ekrani');
  if (!g) { el.innerHTML = '<div class="sd-bos-sade">Yayın ekranları yükleniyor…</div>'; return; }
  const o = g.overlay || {}, a = o.aktif;
  const ekranlar = (g.actions || []).filter(x => !['kapat', 'sure5', 'obsKur'].includes(x.id));
  const kalan = a && a.bitis ? Math.max(0, Math.ceil((a.bitis - Date.now()) / 1000)) : null;
  // OBS'teki tüm sahneler (Chatpark'ın kurduğu ekran sahneleri hariç; onlar aşağıda)
  const ob = durum.obsCanli || {}, bagli = ob.kod === 'bagli';
  const sahneler = bagli ? (ob.sahneler || []).filter(x => !x.startsWith('Chatpark · ')) : [];
  const imza = JSON.stringify([bagli, sahneler, ob.aktif, a && [a.ekran, !!a.bitis], ekranlar.map(x => [x.id, x.label]), o.obsKurulu]);
  if (el.dataset.imza === imza && el.firstElementChild) return;
  el.dataset.imza = imza;
  el.innerHTML = `<div class="pn-ekran">
    <div class="pn-ekran-bolum"><span>${ikon('clapperboard', 13)}Sahneler</span>${bagli ? `<small>${sahneler.length}</small>` : `<button type="button" class="pn-bolum-d" data-obs="ayar" title="Sahneleri görmek için OBS'e bağlan">${ikon('plug', 13)}Bağlan</button>`}</div>
    ${bagli ? `<div class="pn-sahne-izgara">${sahneler.map(x => `<button type="button" class="pn-sahne-dugme${x === ob.aktif && !(a && o.obsKurulu) ? ' acik' : ''}" data-pn-sahne="${esc(x)}" title="${esc(x)} sahnesine geç · sağ tık: diğer işlemler"><span data-cevirme>${esc(x)}</span>${x === ob.aktif ? '<i class="pn-canli" title="Ekranda"></i>' : ''}</button>`).join('')}
      <button type="button" class="pn-sahne-dugme pn-sahne-yeni" data-obs="sahneEkle" title="OBS'te yeni sahne oluştur">${ikon('plus', 14)}<span>Yeni sahne</span></button></div>`
    : ''}
    <div class="pn-ekran-bolum"><span>${ikon('monitor-play', 13)}Chatpark ekranları</span>${o.obsKurulu ? `<button type="button" class="pn-bolum-d" data-pn-ekran="obsKur" title="OBS sahnelerini yenile" aria-label="OBS sahnelerini yenile">${ikon('layers', 13)}</button>` : ''}<button type="button" class="pn-bolum-d" data-git="ekranlar" title="Ekranları düzenle" aria-label="Ekranları düzenle">${ikon('pencil', 13)}</button></div>
    <div class="pn-ekran-izgara">${ekranlar.map(x => `<button class="pn-ekran-dugme${a && a.ekran === x.id ? ' acik' : ''}" data-pn-ekran="${x.id}" title="${o.obsKurulu ? 'OBS bu sahneye geçer' : 'OBS\'teki Chatpark kaynağında tam ekran açılır'}">${ikon(x.ikon || 'monitor', 18)}<span>${esc(x.label)}</span></button>`).join('')}</div>
    ${a ? `<div class="pn-ekran-alt"><span class="pn-ekran-durum"><i></i>${esc((ekranlar.find(x => x.id === a.ekran) || {}).label || '')}${kalan != null ? ` · <b id="pnEkranSayac">${kalan > 0 ? ekranSure(kalan) : 'süre doldu'}</b>` : ''}</span>
        ${a.bitis ? `<button class="kucuk-buton" data-pn-ekran="sure5">${ikon('plus', 14)}5 dk</button>` : ''}
        <button class="kick-buton" data-pn-ekran="kapat">${ikon('radio', 15)}Yayına dön</button></div>` : ''}
    </div>`;
}
function ekranSure(sn) { const d = Math.floor(sn / 60), s = sn % 60; return `${String(d).padStart(2, '0')}:${String(s).padStart(2, '0')}`; }
setInterval(() => { const e = $('pnEkranSayac'); if (!e) return; const g = durum.games.find(x => x.id === 'yayin-ekrani'), a = g && g.overlay && g.overlay.aktif; if (a && a.bitis) { const k = Math.max(0, Math.ceil((a.bitis - Date.now()) / 1000)); e.textContent = k > 0 ? ekranSure(k) : 'süre doldu'; } }, 1000);
document.addEventListener('click', e => {
  const sh = e.target.closest('[data-pn-sahne]'); if (sh) {
    const g = durum.games.find(x => x.id === 'yayin-ekrani'), a = g && g.overlay && g.overlay.aktif;
    // açık bir Chatpark ekranı varsa önce kapanır, sonra seçilen sahneye geçilir
    if (a) { gonder({ t: 'gameAction', id: 'yayin-ekrani', action: 'kapat' }); setTimeout(() => obsKomut('sahne', { sahne: sh.dataset.pnSahne }), 250); }
    else obsKomut('sahne', { sahne: sh.dataset.pnSahne });
    return;
  }
  const b = e.target.closest('[data-pn-ekran]'); if (b) { gonder({ t: 'gameAction', id: 'yayin-ekrani', action: b.dataset.pnEkran }); return; }
  const g = e.target.closest('[data-git-oyun]'); if (g) sayfaAc('oyun', g.dataset.gitOyun);
});

// ---------- Slash komutları: sohbet kutusunda "/" ile başlayan yazılar ----------
// Yerleşik komutlar (ban, timeout, unban) ve yayıncının kendi kısayolları; sonuç sadece burada görünen bir sistem satırı.
function slashListe() {
  const y = Object.entries(durum.slashYerlesik || {}).map(([ad, v]) => ({ ad, kullanim: v.kullanim, ne: v.ne }));
  const o = (durum.slashKomutlar || []).map(k => ({ ad: k.ad, kullanim: '/' + k.ad, ne: k.aciklama || (k.tur === 'obs' ? `OBS: ${k.deger}` : k.tur === 'ekran' ? `Yayın ekranı: ${k.deger}` : k.deger), ozel: true }));
  return o.concat(y);
}
function shSistemSatir(m) {
  return `<div class="sh-sistem${m.ok ? '' : ' hata'}" role="status"><span class="sh-z">${shSaat(m.zaman || Date.now())}</span>${ikon(m.ok ? 'check' : 'info', 14)}<span>${esc(m.metin)}${m.link ? ` <a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(m.linkYazi || 'Aç')}</a>` : ''}</span><small>Sadece sen görüyorsun</small></div>`;
}
function shSistemGeldi(m) {
  for (const id of ['shAkis', 'pnAkis']) {
    const el = $(id); if (!el) continue;
    if (el.querySelector('.sd-bos-sade')) el.innerHTML = '';
    el.insertAdjacentHTML('beforeend', shSistemSatir(m));
    el.scrollTop = el.scrollHeight;
  }
  if (!$('shAkis') && !$('pnAkis')) (m.ok ? kaydedildiGoster : hataGoster)(m.metin);
}
// "/" yazınca öneri listesi; ok tuşları ve Tab ile seçilir
function slashOneri(girdi) {
  let kutu = girdi.parentElement.querySelector('.sh-oneri');
  const v = girdi.value;
  if (!v.startsWith('/') || /\s/.test(v)) { if (kutu) kutu.remove(); return; }
  const q = v.slice(1).toLocaleLowerCase('tr'), l = slashListe().filter(k => k.ad.startsWith(q)).slice(0, 8);
  if (!l.length) { if (kutu) kutu.remove(); return; }
  if (!kutu) { kutu = document.createElement('div'); kutu.className = 'sh-oneri'; kutu.setAttribute('role', 'listbox'); girdi.parentElement.appendChild(kutu); kutu.dataset.sec = '0'; }
  const sec = Math.min(Number(kutu.dataset.sec) || 0, l.length - 1);
  kutu.innerHTML = l.map((k, i) => `<button type="button" role="option" aria-selected="${i === sec}" class="${i === sec ? 'secili' : ''}" data-slash="${esc(k.ad)}"><b>${esc(k.kullanim)}</b><span>${esc(k.ne || '')}</span>${k.ozel ? '<i>kısayol</i>' : ''}</button>`).join('');
}
function slashTamamla(girdi, ad) { girdi.value = '/' + ad + ' '; const k = girdi.parentElement.querySelector('.sh-oneri'); if (k) k.remove(); girdi.focus(); }
document.addEventListener('input', e => { if (e.target.matches('#shMetin, #pnMetin')) { const k = e.target.parentElement.querySelector('.sh-oneri'); if (k) k.dataset.sec = '0'; slashOneri(e.target); } });
document.addEventListener('keydown', e => {
  if (!e.target.matches('#shMetin, #pnMetin')) return;
  const k = e.target.parentElement.querySelector('.sh-oneri'); if (!k) return;
  const n = k.children.length, s = Number(k.dataset.sec) || 0;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); k.dataset.sec = String((s + (e.key === 'ArrowDown' ? 1 : n - 1)) % n); slashOneri(e.target); }
  else if (e.key === 'Tab') { e.preventDefault(); slashTamamla(e.target, k.children[s].dataset.slash); }
  else if (e.key === 'Escape') k.remove();
});
document.addEventListener('mousedown', e => { const b = e.target.closest('[data-slash]'); if (b) { e.preventDefault(); slashTamamla(b.closest('form').querySelector('input'), b.dataset.slash); } });
document.addEventListener('submit', e => { const k = e.target.querySelector && e.target.querySelector('.sh-oneri'); if (k) k.remove(); }, true);

// Ayarlar › Kısayollar › Sohbet kısayolları (/oc gibi)
const SLASH_TUR = [['mesaj', 'Sohbete yaz'], ['obs', 'OBS sahnesine geç'], ['ekran', 'Yayın ekranı aç']];
let slashTaslak = null;
function slashAyarCiz() {
  const el = $('slashListe'); if (!el) return;
  if (!slashTaslak) slashTaslak = JSON.parse(JSON.stringify(durum.slashKomutlar || []));
  const ph = { mesaj: "Ör. Discord: discord.gg/kanalim · /timeout $1 5m · $(args)", obs: 'OBS sahne adı, ör. Oyun', ekran: 'basliyor, ara, bitti, sohbet, teknik ya da kapat' };
  el.innerHTML = slashTaslak.length ? slashTaslak.map((k, i) => `<div class="slash-satir" data-i="${i}">
      <div class="slash-ad"><span>/</span><input data-sl="ad" value="${esc(k.ad)}" maxlength="20" placeholder="oc" aria-label="Komut adı" spellcheck="false"></div>
      <select data-sl="tur" aria-label="Ne yapsın">${SLASH_TUR.map(([v, a]) => `<option value="${v}" ${k.tur === v ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
      <input data-sl="deger" value="${esc(k.deger)}" maxlength="500" placeholder="${esc(ph[k.tur] || ph.mesaj)}" aria-label="Değer" data-cevirme>
      <button class="sade" data-sl-sil="${i}" title="Sil" aria-label="Kısayolu sil">${ikon('trash-2', 15)}</button></div>`).join('')
    : '<div class="sd-bos-sade">Henüz kısayol yok. Ör. <b>/oc</b> yazınca sohbete hazır bir mesaj gitsin ya da OBS sahnesi değişsin.</div>';
}
$('slashListe').addEventListener('input', e => {
  const s = e.target.closest('.slash-satir'), k = e.target.dataset.sl; if (!s || !k) return;
  slashTaslak[+s.dataset.i][k] = e.target.value;
  if (k === 'tur') slashAyarCiz();
});
$('slashListe').addEventListener('change', e => { if (e.target.dataset.sl === 'tur') { const s = e.target.closest('.slash-satir'); slashTaslak[+s.dataset.i].tur = e.target.value; slashAyarCiz(); } });
$('slashListe').addEventListener('click', e => { const b = e.target.closest('[data-sl-sil]'); if (b) { slashTaslak.splice(+b.dataset.slSil, 1); slashAyarCiz(); } });
$('slashEkle').onclick = () => { if (!slashTaslak) slashTaslak = []; slashTaslak.push({ ad: '', tur: 'mesaj', deger: '' }); slashAyarCiz(); const l = $('slashListe').querySelectorAll('[data-sl="ad"]'); if (l.length) l[l.length - 1].focus(); };
$('slashKaydet').onclick = () => {
  const yerlesik = Object.keys(durum.slashYerlesik || {}).concat(['yardim', 'help', 'mod', 'unmod', 'vip', 'unvip', 'clear']);
  for (const k of slashTaslak || []) {
    k.ad = String(k.ad || '').trim().replace(/^\//, '').toLocaleLowerCase('tr');
    if (!/^[a-z0-9_çğıöşü]{1,20}$/.test(k.ad)) return hataGoster(`"/${k.ad}" geçerli bir komut adı değil. Harf, rakam ve _ kullan (en fazla 20).`);
    if (yerlesik.includes(k.ad)) return hataGoster(`/${k.ad} Chatpark'ın kendi komutu; başka bir ad seç.`);
  }
  gonder({ t: 'slashKomutlar', liste: slashTaslak || [] }); kaydedildiGoster('Sohbet kısayolları kaydedildi');
};

// ---------- Yayıncı paneli › OBS (sahneler, kaynaklar, ses mikseri, yayın/kayıt çubuğu) ----------
// OBS'te yapılan her değişiklik çekirdekten olay olarak gelir; buradan verilen komutlar OBS'e anında gider.
let obsFark = 0;                     // çekirdek saati ile bu pencerenin saati arasındaki fark (süre sayaçları için)
let obsAyarAcik = false, obsGizliGoster = false, obsSurukle = null, obsSonSeviye = 0;
const obsKomut = (islem, veri) => gonder({ t: 'obsKomut', islem, ...veri });
const OBS_DURUM = { bagli: ['Bağlı', 'ok'], baglaniyor: ['Bağlanıyor…', 'bekle'], kapali: ['OBS kapalı', 'kapali'], sifre: ['Şifre hatalı', 'hata'], kapatildi: ['Bağlı değil', 'kapali'], hata: ['Bağlanamadı', 'hata'] };
const OBS_TUR_IK = { browser_source: 'globe', game_capture: 'gamepad-2', window_capture: 'app-window', monitor_capture: 'monitor', screen_capture: 'monitor', display_capture: 'monitor', dshow_input: 'camera', av_capture_input: 'camera', v4l2_input: 'camera', image_source: 'image', slideshow: 'image', ffmpeg_source: 'film', vlc_source: 'film', text_gdiplus: 'type', text_ft2_source: 'type', color_source: 'square', scene: 'clapperboard', group: 'folder', wasapi_input_capture: 'mic', wasapi_output_capture: 'volume-2', wasapi_process_output_capture: 'volume-2', coreaudio_input_capture: 'mic', coreaudio_output_capture: 'volume-2', pulse_input_capture: 'mic', pulse_output_capture: 'volume-2' };
const obsMikrofon = t => /input_capture$/.test(t || '');
function obsGeldi(o) { if (!o) return; durum.obsCanli = o; if (o.simdi) obsFark = Date.now() - o.simdi; obsCiz(); if (!obsKur && !obsKurIstendi) { obsKurIstendi = true; obsKomut('kurulumDurum'); } }
// ---------- OBS kurulumu hesapta: sahneler ve kaynaklar her bilgisayarda aynı ----------
let obsKur = null, obsKurIstendi = false, obsKurulumMesgul = false;
const zamanOnce = t => { const dk = Math.round((Date.now() - t) / 60000); return dk < 1 ? 'az önce' : dk < 60 ? `${dk} dk önce` : dk < 1440 ? `${Math.round(dk / 60)} sa önce` : `${Math.round(dk / 1440)} gün önce`; };
function obsKurulumHtml(yer) {
  const d = obsKur; if (!d || !d.var) return '';
  const sayi = `${d.sahne} sahne, ${d.kaynak} kaynak`;
  const kim = d.buBilgisayar ? 'Bu bilgisayarda kaydedildi' : `${d.bilgisayar || ''} bilgisayarında kaydedildi`;
  const mesgul = obsKurulumMesgul || d.calisiyor;
  const kurBtn = `<button class="kick-buton kucuk" type="button" data-obs-kurulum="kur"${mesgul ? ' disabled' : ''}>${ikon(mesgul ? 'loader-circle' : 'download', 15)}${mesgul ? 'Kuruluyor…' : 'OBS\'e kur'}</button>`;
  const kaydetBtn = `<button class="kucuk-buton" type="button" data-obs-kurulum="kaydet"${mesgul ? ' disabled' : ''}>${ikon('upload', 14)}Bu OBS'tekini kaydet</button>`;
  const bant = (cls, ik, baslik, satirlar, arac) => `<div class="obs-kurulum-bant${cls ? ' ' + cls : ''}">${ikon(ik, 16)}<span><b>${baslik}</b>${satirlar.map(x => `<small>${x}</small>`).join('')}</span>${arac ? `<div class="obs-kurulum-arac">${arac}</div>` : ''}</div>`;
  if (!d.bagli) return yer === 'form' ? bant('bilgi', 'cloud', 'Hesabında kayıtlı OBS kurulumu var', [`<span>${esc(sayi)}</span> · <span>${esc(kim)}</span>`, 'Bağlandıktan sonra "OBS\'e kur" ile bu bilgisayardaki OBS\'e kurabilirsin.']) : '';
  if (d.senkron) return yer === 'baslik' ? `<span class="obs-kurulum-ok" title="OBS'te yaptığın değişiklikler birkaç saniye içinde hesabına kaydedilir; başka bilgisayarda aynısı kurulur">${ikon('circle-check', 14)}<span>Sahneler hesabında</span>${d.zaman ? `<span> · ${zamanOnce(d.zaman)}</span>` : ''}</span>` : '';
  if (yer === 'baslik') return '';
  if (d.buyukDegisim) return bant('dikkat', 'triangle-alert', 'Bu OBS\'teki sahneler hesabındakinden çok farklı', ['OBS\'te sahne koleksiyonu değişmiş olabilir. Hangisi geçerli olsun?', `<span>Hesabında:</span> <span>${esc(sayi)}</span>`], kurBtn + kaydetBtn);
  return bant('', 'cloud', 'Hesabındaki OBS kurulumu bu OBS\'te kurulu değil', [`<span>${esc(sayi)}</span> · <span>${esc(kim)}</span>`, '"OBS\'e kur" deyince sahneler, kaynaklar, yerleri, filtreler ve ses ayarları buraya kurulur. Buradaki hiçbir şey silinmez.'], kurBtn + kaydetBtn);
}
function obsKurulumCiz() {
  const b = $('obsKurulumBant'); if (b) b.innerHTML = obsKurulumHtml('studyo');
  const h = $('obsKurulumBaslik'); if (h) h.innerHTML = obsKurulumHtml('baslik');
  const e = $('enKurulum'); if (e) e.innerHTML = obsKurulumHtml('form');
  document.querySelectorAll('.obs-kurulum-form').forEach(x => { x.innerHTML = obsKurulumHtml('form'); });
  document.querySelectorAll('.obs-oto-yer').forEach(x => { x.innerHTML = obsOtoHtml(); });
}
function obsKurulumBitti(m) {
  obsKurulumMesgul = false; obsKurulumCiz();
  const r = m.rapor || {}, eksik = r.eksik || [];
  if (m.birlesti) { bildirimGoster('Bu bilgisayardaki OBS sahneleri hesabındakilerle birleştirildi; ikisi de artık aynı'); if (!eksik.length) return; }
  else if (m.otomatik) { bildirimGoster(eksik.length ? `Başka bilgisayardaki değişiklikler OBS'e kuruldu (${eksik.length} uyarı)` : 'Başka bilgisayardaki değişiklikler OBS\'e kuruldu'); if (!eksik.length) return; }
  pencere('OBS\'e kuruldu', `<p class="aciklama">${(obsKur || {}).sahne || 0} sahne ve ${(obsKur || {}).kaynak || 0} kaynak OBS'e kuruldu. Bundan sonra OBS'te yaptığın değişiklikler de hesabına kaydedilir.</p>
    ${eksik.length ? `<p class="aciklama"><b>Elle bakman gerekenler:</b></p><ul class="obs-kurulum-eksik">${eksik.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-obs-kurulum]'); if (!b || b.disabled) return;
  if (b.dataset.obsKurulum === 'kur') { obsKurulumMesgul = true; obsKurulumCiz(); obsKomut('kurulumKur'); return; }
  if (b.dataset.obsKurulum === 'kaydet') {
    if (obsKur && obsKur.var && !await onay('Hesabındaki OBS kurulumu bu OBS\'teki sahnelerle değiştirilsin mi? Öbür bilgisayarlarda da bundan sonra bu kurulum geçerli olur.')) return;
    obsKurulumMesgul = true; obsKurulumCiz(); obsKomut('kurulumKaydet');
  }
});
function obsIstatGeldi(m) {
  const o = durum.obsCanli; if (!o) return;
  o.istat = m.istat; o.yayin = m.yayin; o.kayit = m.kayit; o.hedefFps = m.hedefFps; if (m.simdi) obsFark = Date.now() - m.simdi;
  obsBarCiz();
  obsDurumCiz();
  saglikGuncelle(m);
}

// ---------- Yayın sağlığı: OBS istatistiklerinden son 1 dakikanın özeti (Kick'teki "Sorunsuz / Stabil" gibi) ----------
let saglikOrnek = [], saglikSon = null, saglikUyariZaman = 0;
function saglikGuncelle(m) {
  const s = m.istat; if (!s) return;
  const simdi = Date.now();
  saglikOrnek.push({ z: simdi, render: s.render, cikti: s.cikti, ag: s.ag });
  saglikOrnek = saglikOrnek.filter(x => simdi - x.z <= 62000);
  const ilk = saglikOrnek[0], son = saglikOrnek[saglikOrnek.length - 1];
  const oran = (a, b) => { if (!a || !b) return 0; const t = b.toplam - a.toplam, d = b.atlanan - a.atlanan; return t > 0 && d > 0 ? d / t * 100 : 0; };
  const yayinda = !!(m.yayin && m.yayin.aktif);
  const ag = yayinda && ilk.ag && son.ag ? oran(ilk.ag, son.ag) : 0;
  const kodlayici = oran(ilk.cikti, son.cikti), cizim = oran(ilk.render, son.render);
  // bit hızı: son iki örnek arasındaki gönderilen bayt
  let kbps = null;
  const once = saglikOrnek.length > 1 ? saglikOrnek[saglikOrnek.length - 2] : null;
  if (yayinda && once && once.ag && son.ag && son.ag.zaman > once.ag.zaman && son.ag.bayt >= once.ag.bayt) kbps = Math.round((son.ag.bayt - once.ag.bayt) * 8 / (son.ag.zaman - once.ag.zaman));
  const hedef = m.hedefFps || 0, fpsDusuk = hedef && s.fps < hedef * 0.9;
  const sorunlar = [], yz = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  if (m.yayin && m.yayin.yenidenBaglaniyor) sorunlar.push(['kotu', 'Yayın yeniden bağlanıyor: internet bağlantısı koptu']);
  if (ag >= 5) sorunlar.push(['kotu', `Ağ: kayıp kare %${yz(ag)}. İnternet yetmiyor, bit hızını düşür`]);
  else if (ag >= 1) sorunlar.push(['dikkat', `Ağ: kayıp kare %${yz(ag)}`]);
  if (kodlayici >= 5) sorunlar.push(['kotu', `Kodlayıcı yetişemiyor: atlanan kare %${yz(kodlayici)}. Çözünürlüğü ya da ön ayarı düşür`]);
  else if (kodlayici >= 1) sorunlar.push(['dikkat', `Kodlayıcı zorlanıyor: atlanan kare %${yz(kodlayici)}`]);
  if (cizim >= 5) sorunlar.push(['kotu', `Ekran kartı yetişemiyor: atlanan kare %${yz(cizim)}`]);
  else if (cizim >= 1) sorunlar.push(['dikkat', `Ekran kartı zorlanıyor: atlanan kare %${yz(cizim)}`]);
  if (fpsDusuk) sorunlar.push(['dikkat', `Kare hızı ${Math.round(s.fps)}, hedef ${Math.round(hedef)}`]);
  if (s.cpu >= 90) sorunlar.push(['dikkat', `OBS işlemciyi %${Math.round(s.cpu)} kullanıyor`]);
  const seviye = sorunlar.some(x => x[0] === 'kotu') ? 'kotu' : sorunlar.length ? 'dikkat' : 'iyi';
  saglikSon = { seviye, sorunlar, yayinda, fps: s.fps, hedef, cpu: s.cpu, kbps, ag, kodlayici, cizim };
  // yayındayken durum kötüleşirse bir kez uyar (en fazla 2 dakikada bir)
  if (yayinda && seviye === 'kotu' && simdi - saglikUyariZaman > 120000) { saglikUyariZaman = simdi; hataGoster(sorunlar.find(x => x[0] === 'kotu')[1]); }
  saglikCiz();
}
function saglikCiz() {
  const el = $('pnSaglik'); if (!el) return;
  const o = durum.obsCanli || {}, S = saglikSon;
  if (o.kod !== 'bagli' || !S) { el.innerHTML = `<span class="pn-sg-durum yok"><i></i>Yayın sağlığı</span><span class="pn-sg-not">OBS'e bağlanınca görünür</span>`; el.title = ''; return; }
  const ad = { iyi: S.yayinda ? 'Sorunsuz' : 'Hazır', dikkat: 'Dikkat', kotu: 'Sorunlu' }[S.seviye];
  const sayi = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  el.innerHTML = `<span class="pn-sg-durum ${S.seviye}"><i></i>${ad}</span>
    <span class="pn-sg-d${S.hedef && S.fps < S.hedef * 0.9 ? ' sg-uyari' : ''}"><small>Kare</small>${Math.round(S.fps)}${S.hedef ? `<small class="sg-hedef">/ ${Math.round(S.hedef)}</small>` : ''}</span>
    <span class="pn-sg-d${S.cpu >= 90 ? ' sg-uyari' : ''}"><small>İşlemci</small>%${Math.round(S.cpu)}</span>
    ${S.yayinda ? `<span class="pn-sg-d"><small>Bit hızı</small>${S.kbps != null ? sayi(S.kbps) + ' kb/s' : '—'}</span>
    <span class="pn-sg-d${S.ag >= 1 ? ' sg-uyari' : ''}"><small>Düşen kare</small>%${sayi(S.ag + S.kodlayici)}</span>` : `<span class="pn-sg-not">Yayında değil</span>`}
    ${S.sorunlar.length ? `<span class="pn-sg-sorun" data-cevirme>${esc(S.sorunlar[0][1])}</span>` : ''}`;
  el.title = S.sorunlar.map(x => x[1]).join('\n') || 'Son 1 dakikada sorun yok';
}
function obsCiz() { if (!obsKur && !obsKurIstendi && typeof ws !== 'undefined' && durum.obsCanli) { obsKurIstendi = true; obsKomut('kurulumDurum'); } obsKurulumCiz(); obsBarCiz(); obsSahneCiz(); obsSesCiz(); if (sayfa === 'panel') pnEkranCiz(); if ((durum.obsCanli || {}).kod !== 'bagli') { saglikSon = null; saglikOrnek = []; } saglikCiz(); if (typeof rehberYenile === 'function') rehberYenile(); }
const obsRozet = o => { const [y, s] = OBS_DURUM[(o && o.kod) || 'kapatildi'] || OBS_DURUM.kapatildi; return `<span class="obs-rozet ${s}"><i></i>${esc(y)}</span>`; };
const obsSureYaz = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':'); };

// bağlantı formu (Host + şifre): Entegrasyonlar › OBS ile aynı ayar
function obsBaglantiFormu(o) {
  const e = (typeof ent !== 'undefined' && ent && ent.obs) || {};
  const ipucu = o.kod === 'sifre' ? 'Şifre yanlış ya da eksik. OBS › Araçlar › WebSocket Sunucu Ayarları › <b>Bağlantı bilgilerini göster</b> ile şifreyi kopyala.'
    : o.kod === 'kapali' ? 'OBS açık değil ya da WebSocket sunucusu kapalı. OBS açılınca Chatpark 5 saniye içinde kendiliğinden bağlanır.'
    : 'OBS › Araçlar › WebSocket Sunucu Ayarları\'nda <b>WebSocket sunucusunu etkinleştir</b>\'i aç, şifreyi <b>Bağlantı bilgilerini göster</b>\'den kopyala.';
  return `<form class="obs-form">
    <div class="obs-oto-yer">${obsOtoHtml()}</div>
    <div class="obs-kurulum-form">${obsKurulumHtml('form')}</div>
    <p class="aciklama">${ipucu}</p>
    <div class="obs-form-satir"><label>Adres<input name="adres" value="${esc(e.adres || 'ws://127.0.0.1:4455')}" placeholder="ws://127.0.0.1:4455" autocomplete="off" spellcheck="false" data-cevirme></label>
    <label>Şifre<input name="sifre" type="password" placeholder="${e.sifreVar ? 'Kayıtlı (değiştirmek için yaz)' : 'İsteğe bağlı'}" autocomplete="off"></label></div>
    <div class="obs-form-arac"><button class="kick-buton" type="submit">${ikon('plug', 15)}${e.acik ? 'Kaydet ve yeniden bağlan' : 'Bağlan'}</button>
    ${e.acik ? `<button class="kucuk-buton" type="button" data-obs="kapat">Bağlantıyı kapat</button>` : ''}</div></form>`;
}
function obsSahneCiz() { document.querySelectorAll('[data-obs-kok="sahne"]').forEach(obsSahneKokCiz); obsStudyoCiz(); }
function obsSahneKokCiz(el) {
  const o = durum.obsCanli || { kod: 'kapatildi' };
  if (!ent) gonder({ t: 'entegrasyon' });
  const odak = document.activeElement, yaziyor = odak && el.contains(odak) && odak.matches('.obs-form input');
  if (o.kod !== 'bagli') {
    if (yaziyor) return;   // yazarken formu silme
    el.dataset.kurulu = ''; el.dataset.imza = '';
    const iz = 'bagsiz' + (o.kod || ''); if (el.dataset.bagsiz === iz) return; el.dataset.bagsiz = iz;
    el.innerHTML = `<div class="obs-bagsiz">${obsRozet(o)}<button type="button" class="kucuk-buton" data-obs="ayar" title="OBS bağlantı ayarları">${ikon('plug', 14)}Bağlan</button></div>`; return;
  }
  // önizleme resmi kalıcı: her güncellemede yeniden yüklenip yanıp sönmesin
  if (el.dataset.kurulu !== '1') {
    el.dataset.kurulu = '1'; el.dataset.bagsiz = '';
    el.innerHTML = `<div class="obs-sol"><div class="obs-bas"></div><div class="obs-form-yer"></div>
      ${el.closest('#sayfa-panel') ? '' : `<div class="obs-onizleme"><img class="obs-oniz-resim" alt="OBS'te seçili sahnenin görüntüsü"><span class="obs-oniz-bos">Önizleme yükleniyor…</span>${el.classList.contains('genis') ? '<div class="obs-kutular" aria-label="Kaynakları sürükleyerek taşı"></div>' : ''}<b class="obs-oniz-ad"></b></div>`}
</div><div class="obs-sag"><div class="obs-kaynak-yer"></div>${el.classList.contains('genis') ? '<div class="obs-ayar-yer"></div>' : ''}</div>`;
    if (!el.closest('#sayfa-panel')) obsOnizlemeIste();
  }
  const q = c => el.querySelector(c);
  // istatistik ya da kutu güncellemelerinde liste ve panel aynıysa baştan çizme (sürüklerken kasmasın)
  const imza = JSON.stringify([o.kod, o.sahneler, o.aktif, o.secili, (o.kaynaklar || []).map(x => [x.id, x.ad, x.tur, x.acik, x.kilitli]), obsSec, obsAyarAcik, el.classList.contains('genis') && obsDetay && { ...obsDetay, kutu: null }]);
  if (el.dataset.imza === imza && !yaziyor) { if (el.classList.contains('genis')) obsKutularCiz(el); return; }
  el.dataset.imza = imza;
  q('.obs-bas').innerHTML = `${obsRozet(o)}<button class="pn-mod-dugme" data-obs="ayar" title="Bağlantı ayarları" aria-label="Bağlantı ayarları">${ikon('settings', 15)}</button>`;
  if (!yaziyor) q('.obs-form-yer').innerHTML = obsAyarAcik ? obsBaglantiFormu(o) : '';
  const secili = o.secili || o.aktif, k = o.kaynaklar || [];
  if (q('.obs-oniz-ad')) q('.obs-oniz-ad').innerHTML = esc(secili || '') + (secili && secili !== o.aktif ? ' <small>önizleme · ekranda değil</small>' : '');
  q('.obs-kaynak-yer').innerHTML = `<div class="obs-kaynak-bas"><span>Kaynaklar</span><select class="obs-sahne-sec" aria-label="Kaynakları gösterilen sahne">${o.sahneler.map(s => `<option value="${esc(s)}" ${s === secili ? 'selected' : ''} data-cevirme>${esc(s)}${s === o.aktif ? ' (ekranda)' : ''}</option>`).join('')}</select>
      <button class="kick-buton obs-ekle" data-obs="kaynakEkle">${ikon('plus', 14)}Kaynak ekle</button></div>
    <div class="obs-kaynaklar">${k.length ? k.map(x => `<div data-obs-kaynak-id="${x.id}" class="obs-kaynak${x.acik ? '' : ' kapali'}${obsSec && obsSec.id === x.id && el.classList.contains('genis') ? ' secili' : ''}"${el.classList.contains('genis') ? ` data-obs-kaynak-sec="${x.id}" title="Ayarlarını aç"` : ''}>${ikon(OBS_TUR_IK[x.tur] || OBS_TUR_IK[String(x.tur || '').replace(/_v\d+$/, '')] || 'layers', 15)}<span data-cevirme>${esc(x.ad)}</span>${x.kilitli ? `<span class="obs-kilit" title="Kilitli">${ikon('lock', 12)}</span>` : ''}
      <button class="obs-goz" data-obs-kaynak="${x.id}" data-acik="${x.acik ? 1 : 0}" title="${x.acik ? 'Gizle' : 'Göster'}" aria-label="${esc(x.ad)}: ${x.acik ? 'gizle' : 'göster'}" aria-pressed="${x.acik}">${ikon(x.acik ? 'eye' : 'eye-off', 16)}</button>
      ${el.classList.contains('genis') ? `<button class="obs-goz" data-obs-kaynak-ayar="${x.id}" title="Ayarla" aria-label="${esc(x.ad)}: ayarla">${ikon('sliders-horizontal', 15)}</button>` : ''}
      <button class="obs-goz obs-sil" data-obs-kaynak-sil="${x.id}" data-ad="${esc(x.ad)}" title="Sahneden kaldır" aria-label="${esc(x.ad)}: sahneden kaldır">${ikon('trash-2', 15)}</button></div>`).join('') : '<div class="sd-bos-sade">Bu sahnede kaynak yok. "Kaynak ekle" ile ekran, oyun, kamera ya da Chatpark overlay\'ini ekle.</div>'}</div>`;
  if (el.classList.contains('genis')) {
    if (obsSec && (obsSec.sahne !== secili || !k.some(x => x.id === obsSec.id))) { obsSec = null; obsDetay = null; }
    obsKutularCiz(el); obsAyarKokCiz(q('.obs-ayar-yer'));
  }
}
// canlı önizleme: panel ya da Overlay düzeni açıkken 2 sn'de bir "bakıyorum" der, çekirdek saniyede ~2 kare gönderir
// istenen kare genişliği: ekranda görünen en büyük önizlemenin gerçek piksel genişliği (keskin görüntü için)
function obsOnizGenislik() {
  let w = 0; document.querySelectorAll('.obs-onizleme, #odTuval, .tm-on').forEach(e => { if (e.offsetParent) w = Math.max(w, e.clientWidth); });
  return Math.round((w || 640) * Math.min(2, window.devicePixelRatio || 1));
}
function obsOnizlemeIste(surukle) { if (!document.hidden && (durum.obsCanli || {}).kod === 'bagli') obsKomut('onizleme', { hiz: sayfa === 'obs' || sayfa === 'duzen' ? 'canli' : 'normal', genislik: obsOnizGenislik(), surukle: surukle === true }); }
setInterval(() => { if ([...document.querySelectorAll('.obs-oniz-resim')].some(r => r.offsetParent)) obsOnizlemeIste(); }, 2000);
function obsOnizlemeGeldi(m) {
  if (!obsOnizlemeSon && $('enOnizleme')) { obsOnizlemeSon = m.resim; $('enOnizleme').closest('.dc-duzen').dispatchEvent(new Event('change')); }
  obsOnizlemeSon = m.resim;
  document.querySelectorAll('.obs-oniz-resim').forEach(r => { r.src = m.resim; r.parentElement.classList.add('hazir'); });
  const a = $('odArkaResim'); if (a && $('odArkaSec') && $('odArkaSec').checked) { a.src = m.resim; a.classList.remove('gizli'); }
}
// ---------- eklenmiş kaynakları ayarlama: önizlemede sürükle/boyutlandır + ayar paneli ----------
let obsSurukBitti = 0;   // sürükleme bitince gelen tıklama seçimi kaldırmasın (OBS'teki gibi seçili kalır)
let obsSec = null, obsDetay = null, obsKutuSurukle = null, obsSonGonder = 0, obsGonderZaman = null;
const obsHex = n => { n = Number(n) >>> 0; return '#' + [n & 255, (n >> 8) & 255, (n >> 16) & 255].map(x => x.toString(16).padStart(2, '0')).join(''); };
function obsTaban() { const o = durum.obsCanli || {}; return o.taban || { w: 1920, h: 1080 }; }
function obsKutularCiz(el) {
  const k = el.querySelector('.obs-kutular'); if (!k || obsKutuSurukle) return;
  const o = durum.obsCanli || {}, T = obsTaban();
  // küçük kutular üstte: tam ekran kaynakların altındakiler de tıklanabilsin
  const l = (o.kaynaklar || []).filter(x => x.kutu && x.acik).slice().sort((a, b) => b.kutu.w * b.kutu.h - a.kutu.w * a.kutu.h);
  const im = JSON.stringify([l.map(x => [x.id, x.ad, x.kilitli]), obsSec && obsSec.id]);
  if (k.dataset.imza === im) { for (const x of l) obsKutuYerlestir(k, x.id, x.kutu); return; }
  k.dataset.imza = im;
  k.innerHTML = l.map(x => { const b = x.kutu;
    return `<div class="obs-kutu${obsSec && obsSec.id === x.id ? ' secili' : ''}${x.kilitli ? ' kilitli' : ''}" data-obs-kutu="${x.id}" style="left:${b.x / T.w * 100}%;top:${b.y / T.h * 100}%;width:${b.w / T.w * 100}%;height:${b.h / T.h * 100}%${b.r ? `;transform:rotate(${b.r}deg)` : ''}">
      <span class="obs-kutu-ad" data-cevirme>${x.kilitli ? ikon('lock', 11) : ''}${esc(x.ad)}</span>${x.kilitli ? '' : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(c => `<i class="obs-tutamak ${c}" data-k="${c}"></i>`).join('')}</div>`; }).join('');
}
function obsKutuYerlestir(k, id, b) {
  const el = k.querySelector(`[data-obs-kutu="${id}"]`); if (!el || !b || (obsKutuSurukle && obsKutuSurukle.id === id)) return;
  const T = obsTaban(); el.style.left = b.x / T.w * 100 + '%'; el.style.top = b.y / T.h * 100 + '%'; el.style.width = b.w / T.w * 100 + '%'; el.style.height = b.h / T.h * 100 + '%';
}
// OBS'te bir kaynak taşındı: yalnız o kutu ve paneldeki sayılar güncellenir
function obsKutuGeldi(m) {
  const o = durum.obsCanli; if (!o || (o.secili || o.aktif) !== m.sahne) return;
  const x = (o.kaynaklar || []).find(k => k.id === m.id); if (x) x.kutu = m.kutu;
  if (x && x.cp) obsCpAlan();
  document.querySelectorAll('.obs-kutular').forEach(k => obsKutuYerlestir(k, m.id, m.kutu));
  if (obsDetay && obsDetay.id === m.id && m.kutu && !(obsKutuSurukle && obsKutuSurukle.id === m.id)) {
    obsDetay.kutu = m.kutu;
    const odak = document.activeElement;
    document.querySelectorAll('[data-oa-kutu]').forEach(i => { if (i !== odak) i.value = Math.round(m.kutu[i.dataset.oaKutu] ?? 0); });
  }
}
function obsKaynakSec(id) {
  const o = durum.obsCanli; if (!o) return;
  if (odSecili) { odSecili = null; odOzellikKapat(); odListeCiz(); odKutularCiz(); }
  const sahne = o.secili || o.aktif;
  if (obsSec && obsSec.id === id && obsSec.sahne === sahne) return;
  obsSec = { sahne, id }; obsDetay = null;
  obsSahneCiz();
  obsKomut('kaynakDetay', { sahne, id });
}
function obsDetayGeldi(m) {
  const d = m.detay; if (!d || !obsSec || d.sahne !== obsSec.sahne || d.id !== obsSec.id) return;
  obsDetay = d;
  document.querySelectorAll('.obs-ayar-yer').forEach(obsAyarKokCiz);
}
function obsDuzenle(veri, sessiz) { if (!obsSec) return; obsKomut('kaynakDuzenle', { sahne: obsSec.sahne, id: obsSec.id, sessiz: !!sessiz, ...veri }); }
// kutuyu yerelde hemen güncelle (OBS'ten olay gelene kadar titremesin)
function obsKutuYerel(id, b) { const x = ((durum.obsCanli || {}).kaynaklar || []).find(k => k.id === id); if (x) x.kutu = { ...x.kutu, ...b }; if (obsDetay && obsDetay.id === id) obsDetay.kutu = { ...obsDetay.kutu, ...b }; }
function obsAyarKokCiz(el) {
  if (!el) return;
  if (!obsSec) { el.innerHTML = `<div class="obs-ayar-bos">${ikon('mouse-pointer-2', 18)}<span>Bir kaynağı ayarlamak için listeden ya da önizlemeden seç. OBS'teki gibi: sürükleyerek taşı, köşeden çekerek oranı koruyarak büyüt (Shift: serbest), kenardan çekerek tek yönde esnet, Alt basılıyken tutamaktan çekerek kırp.</span></div>`; return; }
  const odak = document.activeElement;
  if (odak && el.contains(odak) && /INPUT|TEXTAREA|SELECT/.test(odak.tagName) && el.dataset.id === String(obsSec.id)) {
    // yazarken paneli baştan çizme; yalnızca odakta olmayan yer/boyut kutularını güncelle
    if (obsDetay && obsDetay.kutu) el.querySelectorAll('[data-oa-kutu]').forEach(i => { if (i !== odak) i.value = obsDetay.kutu[i.dataset.oaKutu] ?? 0; });
    return;
  }
  el.dataset.id = obsSec.id;
  const d = obsDetay;
  if (!d) { el.innerHTML = `<div class="obs-ayar"><div class="obs-ayar-bos">Yükleniyor…</div></div>`; return; }
  const a = d.ayar || {}, b = d.kutu || { x: 0, y: 0, w: 0, h: 0, r: 0 }, c = d.kirp || {};
  const say = (k, et, v, ek = '') => `<label class="obs-sayi"><span>${et}</span><input type="number" data-oa-kutu="${k}" value="${Math.round(v)}"${ek}></label>`;
  const onay = (k, et) => k in a ? `<label class="obs-onay"><input type="checkbox" data-oa-ayar="${k}"${a[k] ? ' checked' : ''}> ${et}</label>` : '';
  let tur = '';
  if (d.tur === 'chatpark') tur = `<p class="obs-not">${ikon('layers', 15)}<span>Chatpark overlay'i. İçindeki widget'ları önizlemede doğrudan sürükleyerek yerleştirirsin; açıp kapatmak için alttaki <b>Chatpark widget'ları</b> panelini kullan.</span></p>`;
  if (d.tur === 'tarayici') tur = `<div class="bp-kutu"><label>Adres</label><input data-oa-ayar="url" value="${esc(a.url || '')}" data-cevirme></div>
    <div class="bp-iki"><div class="bp-kutu"><label>Sayfa genişliği</label><input type="number" data-oa-ayar="width" value="${a.width || 1920}"></div><div class="bp-kutu"><label>Sayfa yüksekliği</label><input type="number" data-oa-ayar="height" value="${a.height || 1080}"></div></div>
    <details class="obs-ac"><summary>Özel CSS</summary><textarea rows="3" data-oa-ayar="css" data-cevirme>${esc(a.css || '')}</textarea></details>`;
  if (d.tur === 'metin') { const rk = 'color1' in a ? 'color1' : 'color';
    tur = `<div class="bp-kutu"><label>Yazı</label><textarea rows="3" data-oa-ayar="text" data-cevirme>${esc(a.text || '')}</textarea></div>
    <div class="bp-iki"><div class="bp-kutu"><label>Yazı boyutu</label><input type="number" min="6" max="1000" data-oa-ayar="font" value="${(a.font && a.font.size) || 64}"></div><div class="bp-kutu"><label>Renk</label><input type="color" data-oa-ayar="${rk}" value="${obsHex(a[rk] ?? 0xffffffff)}"></div></div>`; }
  if (d.tur === 'renk') tur = `<div class="bp-iki"><div class="bp-kutu"><label>Renk</label><input type="color" data-oa-ayar="color" value="${obsHex(a.color ?? 0xff000000)}"></div><div class="bp-kutu"><label>Boyut</label><div class="satir"><input type="number" data-oa-ayar="width" value="${a.width || 1920}" aria-label="Genişlik"><input type="number" data-oa-ayar="height" value="${a.height || 1080}" aria-label="Yükseklik"></div></div></div>`;
  if (d.tur === 'gorsel' || d.tur === 'video') { const fk = d.tur === 'video' ? 'local_file' : 'file';
    tur = `<div class="bp-kutu"><label>Dosya</label><div class="uy-dosya"><input data-oa-ayar="${fk}" value="${esc(a[fk] || '')}" data-cevirme><button type="button" class="kick-buton" data-oa-dosya="${fk}" title="Bilgisayarından seç" aria-label="Bilgisayarından seç">${ikon('upload', 16)}</button></div></div>${onay('looping', 'Başa sarıp tekrarla')}${onay('restart_on_activate', 'Sahne açılınca baştan başlat')}`; }
  if (['oyun', 'pencere', 'ekran'].includes(d.tur)) tur = onay('capture_cursor', 'Fare imlecini göster') + onay('cursor', 'Fare imlecini göster') + onay('show_cursor', 'Fare imlecini göster');
  const S = d.secim;
  const secim = S ? `<div class="bp-kutu"><label>${esc(S.soru || 'Kaynak')}</label><select data-oa-secim="${esc(S.ozellik)}">${S.bos ? '<option value="">Tam ekran açılan oyun (otomatik)</option>' : ''}${S.secenekler.map(x => `<option value="${esc(x.deger)}"${x.deger === S.secili ? ' selected' : ''} data-cevirme>${esc(x.ad)}</option>`).join('')}</select></div>` : '';
  const ses = d.ses ? `<div class="bp-kutu"><label>Ses <b>${Math.round(d.ses.seviye)}%</b></label><div class="satir"><button type="button" class="obs-goz${d.ses.sessiz ? ' kapali' : ''}" data-obs-sustur="${esc(d.ad)}" title="${d.ses.sessiz ? 'Sesi aç' : 'Sustur'}">${ikon(d.ses.sessiz ? 'volume-x' : 'volume-2', 16)}</button><input type="range" min="0" max="100" step="1" value="${d.ses.seviye}" data-oa-ses="${esc(d.ad)}"></div></div>` : '';
  const gorsel = d.kutu != null;
  el.innerHTML = `<div class="obs-ayar">
    <div class="obs-ayar-bas">${ikon(OBS_TUR_IK[d.kind] || OBS_TUR_IK[String(d.kind || '').replace(/_v\d+$/, '')] || 'layers', 17)}<input class="obs-ad" data-oa="yeniAd" value="${esc(d.ad)}" maxlength="80" aria-label="Kaynağın adı" data-cevirme><button type="button" class="pn-mod-dugme" data-oa-kapat title="Kapat" aria-label="Kapat">${ikon('x', 15)}</button></div>
    <div class="obs-ayar-arac">
      <button type="button" data-oa-eylem="gozat" title="${d.acik ? 'Gizle' : 'Göster'}">${ikon(d.acik ? 'eye' : 'eye-off', 15)}<span>${d.acik ? 'Gizle' : 'Göster'}</span></button>
      <button type="button" data-oa-eylem="kilit" title="${d.kilitli ? 'Kilidi aç' : 'Kilitle'}" class="${d.kilitli ? 'secili' : ''}">${ikon(d.kilitli ? 'lock' : 'lock-open', 15)}<span>${d.kilitli ? 'Kilitli' : 'Kilitle'}</span></button>
      <button type="button" data-oa-eylem="yukari" title="Öne al"${d.sira >= d.toplam - 1 ? ' disabled' : ''}>${ikon('bring-to-front', 15)}<span>Öne al</span></button>
      <button type="button" data-oa-eylem="asagi" title="Arkaya al"${d.sira <= 0 ? ' disabled' : ''}>${ikon('send-to-back', 15)}<span>Arkaya al</span></button>
    </div>
    ${secim}
    ${gorsel ? `<h4 class="obs-ayar-baslik">Yer ve boyut</h4>
    <div class="obs-hazir">${[['sigdir', 'Ekrana sığdır', 'maximize-2'], ['doldur', 'Ekranı doldur', 'expand'], ['ortala', 'Ortala', 'crosshair'], ['sagAlt', 'Sağ alt köşe', 'arrow-down-right'], ['solAlt', 'Sol alt köşe', 'arrow-down-left'], ['yansit', 'Aynala', 'flip-horizontal-2']].map(([k, t, i]) => `<button type="button" data-oa-yer="${k}" title="${t}">${ikon(i, 14)}<span>${t}</span></button>`).join('')}</div>
    <div class="obs-sayilar">${say('x', 'X', b.x)}${say('y', 'Y', b.y)}${say('w', 'Genişlik', b.w, ' min="2"')}${say('h', 'Yükseklik', b.h, ' min="2"')}${say('r', 'Döndür °', b.r || 0, ' min="-360" max="360"')}</div>
    <label class="obs-onay"><input type="checkbox" id="obsOran" checked> En-boy oranını koru</label>
    <details class="obs-ac"${c.sol || c.ust || c.sag || c.alt ? ' open' : ''}><summary>Kırp</summary><div class="obs-sayilar">${[['sol', 'Sol'], ['ust', 'Üst'], ['sag', 'Sağ'], ['alt', 'Alt']].map(([k, t]) => `<label class="obs-sayi"><span>${t}</span><input type="number" min="0" data-oa-kirp="${k}" value="${c[k] || 0}"></label>`).join('')}</div></details>` : ''}
    ${tur ? `<h4 class="obs-ayar-baslik">Kaynak</h4>${tur}` : ''}
    ${ses}
    <div class="obs-ayar-alt"><button type="button" class="kucuk-buton" data-oa-eylem="ozellik">${ikon('settings', 14)}OBS'te özellikler</button><button type="button" class="kucuk-buton" data-oa-eylem="filtre">${ikon('sliders-horizontal', 14)}Filtreler</button><button type="button" class="kucuk-buton tehlike-yazi" data-obs-kaynak-sil="${d.id}" data-ad="${esc(d.ad)}">${ikon('trash-2', 14)}Sahneden kaldır</button></div>
  </div>`;
}
// ---------- kamera çerçevesi: kamerayı çerçevenin içine bırakınca kendiliğinden oturur ----------
const KAMERA_TUR = /dshow_input|av_capture_input|v4l2_input|camera|video_capture|ndi_source|decklink/i;
const obsKameraMi = k => !!k && KAMERA_TUR.test(String(k.tur || ''));
// kamera çerçevesi widget'ının OBS tuvalindeki yeri (açık değilse ya da sahnede Chatpark kaynağı yoksa null)
function kcCerceve() {
  const g = (durum.games || []).find(x => x.id === 'kamera-cercevesi'); if (!g || !g.enabled) return null;
  const o = durum.obsCanli || {}, T = obsTaban();
  const cp = (o.kaynaklar || []).find(k => k.cp && k.acik && k.kutu); if (!cp) return null;
  const S = g.settings || {}, Y = (durum.overlayLayout || {})['kamera-cercevesi'];
  if (Y && Y.visible === false) return null;
  const w0 = Number(S.genislik) || 480, h0 = Number(S.yukseklik) || 270;
  let x, y, sc;
  if (Y && Number.isFinite(Number(Y.x)) && Number.isFinite(Number(Y.y))) { sc = Number(Y.scale) || 1; x = Number(Y.x); y = Number(Y.y); }
  else {   // ayardaki köşe + kenar boşluğu (overlay sayfası Chatpark kaynağının boyutunda açılır)
    sc = Number(S.boyut) || 1; const k = S.konum || 'sag-alt', b = Number(S.kenar ?? 40), w = w0 * sc, h = h0 * sc;
    x = /sol/.test(k) ? b : /sag/.test(k) ? T.w - b - w : (T.w - w) / 2;
    y = /ust/.test(k) ? b : /alt/.test(k) ? T.h - b - h : (T.h - h) / 2;
  }
  const f = cp.kutu.w / T.w, fy = cp.kutu.h / T.h;
  return { x: Math.round(cp.kutu.x + x * f), y: Math.round(cp.kutu.y + y * fy), w: Math.round(w0 * sc * f), h: Math.round(h0 * sc * fy) };
}
const kcIcinde = (b, c) => { const mx = b.x + b.w / 2, my = b.y + b.h / 2; return mx > c.x && mx < c.x + c.w && my > c.y && my < c.y + c.h; };
// sürüklerken çerçevenin yerini önizlemede göster
function kcHedefGoster(kat, c, ustunde) {
  let h = kat.querySelector('.obs-kc-hedef');
  if (!c) { if (h) h.remove(); return; }
  const T = obsTaban();
  if (!h) { h = document.createElement('div'); h.className = 'obs-kc-hedef'; h.innerHTML = '<span>Kamerayı bırak, çerçeveye otursun</span>'; kat.appendChild(h); }
  Object.assign(h.style, { left: c.x / T.w * 100 + '%', top: c.y / T.h * 100 + '%', width: c.w / T.w * 100 + '%', height: c.h / T.h * 100 + '%' });
  h.classList.toggle('ustunde', !!ustunde);
}
function kcOturt(sahne, id) {
  const c = kcCerceve(); if (!c) return hataGoster('Kamera çerçevesi açık değil ya da bu sahnede Chatpark kaynağı yok.');
  obsKutuYerel(id, c); obsSahneCiz();
  obsKomut('kaynakDuzenle', { sahne, id, cerceveye: c });
  bildirimGoster('Kamera çerçeveye oturtuldu');
}
// önizlemede sürükleme ve köşeden boyutlandırma
document.addEventListener('pointerdown', e => {
  const kutuEl = e.target.closest('.obs-kutular .obs-kutu'); if (!kutuEl || e.button !== 0) return;
  const id = Number(kutuEl.dataset.obsKutu), x = ((durum.obsCanli || {}).kaynaklar || []).find(k => k.id === id); if (!x) return;
  e.preventDefault();
  const kat = kutuEl.parentElement;   // seçim kutuları yeniden çizer: katmanı önce al
  obsKaynakSec(id);
  if (x.kilitli) return;
  const el = kat.querySelector(`[data-obs-kutu="${id}"]`) || kutuEl;
  obsKutuSurukle = { id, el, kat, mod: e.target.dataset.k || 'tasi', x0: e.clientX, y0: e.clientY, b0: { ...x.kutu }, olcek: kat.clientWidth / obsTaban().w, son: { ...x.kutu } };
  // OBS gibi: Alt basılıyken tutamaktan çekmek kırpar (kaynağın gerçek boyutu ve mevcut kırpma ayar panelinden bilinir)
  const D = obsDetay && obsDetay.id === id ? obsDetay : null;
  if (e.altKey && e.target.dataset.k && D && D.kaynakBoyut && D.kaynakBoyut.w && D.kaynakBoyut.h && !D.sinirli) {
    const k0 = { sol: 0, ust: 0, sag: 0, alt: 0, ...(D.kirp || {}) };
    obsKutuSurukle.kirp = { k0, sw: D.kaynakBoyut.w, sh: D.kaynakBoyut.h, sx: x.kutu.w / Math.max(1, D.kaynakBoyut.w - k0.sol - k0.sag), sy: x.kutu.h / Math.max(1, D.kaynakBoyut.h - k0.ust - k0.alt), son: { ...k0 } };
    el.classList.add('kirpiliyor');
  } else if (e.altKey && e.target.dataset.k) bildirimGoster(D && D.sinirli ? 'Bu kaynak sınırlayıcı kutuyla ölçekli; kırpmak için önce sağ tık › Dönüştür › Dönüşümü sıfırla.' : 'Kırpmak için kaynağı bir kez seç, sonra Alt ile tutamaktan çek.', 'uyari');
  if (obsKameraMi(x) && obsKutuSurukle.mod === 'tasi') obsKutuSurukle.cerceve = kcCerceve();
  kat.setPointerCapture && kat.setPointerCapture(e.pointerId);
  obsOnizlemeIste(true);
  el.classList.add('surukleniyor');
});
document.addEventListener('pointermove', e => {
  const S = obsKutuSurukle; if (!S) return;
  if (!S.onizSon || Date.now() - S.onizSon > 700) { S.onizSon = Date.now(); obsOnizlemeIste(true); }   // sürükleme boyunca hızlı kare
  const T = obsTaban(), dx = (e.clientX - S.x0) / S.olcek, dy = (e.clientY - S.y0) / S.olcek, b0 = S.b0;
  let b = { ...b0 };
  if (S.kirp) {   // Alt + tutamak: kırp (çekilen kenar içeri girdikçe kırpılır, dışarı çekince kırpma geri gelir)
    const K = S.kirp, k = { ...K.k0 }, m = S.mod;
    if (m.includes('w')) k.sol = Math.max(0, Math.min(K.sw - k.sag - 2, K.k0.sol + dx / K.sx));
    if (m.includes('e')) k.sag = Math.max(0, Math.min(K.sw - k.sol - 2, K.k0.sag - dx / K.sx));
    if (m.includes('n')) k.ust = Math.max(0, Math.min(K.sh - k.alt - 2, K.k0.ust + dy / K.sy));
    if (m.includes('s')) k.alt = Math.max(0, Math.min(K.sh - k.ust - 2, K.k0.alt - dy / K.sy));
    for (const a in k) k[a] = Math.round(k[a]);
    b.x = b0.x + (k.sol - K.k0.sol) * K.sx; b.y = b0.y + (k.ust - K.k0.ust) * K.sy;
    b.w = (K.sw - k.sol - k.sag) * K.sx; b.h = (K.sh - k.ust - k.alt) * K.sy;
    K.son = k;
    b = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) };
    S.son = b;
    Object.assign(S.el.style, { left: b.x / T.w * 100 + '%', top: b.y / T.h * 100 + '%', width: b.w / T.w * 100 + '%', height: b.h / T.h * 100 + '%' });
    clearTimeout(obsGonderZaman);
    const gonder = () => { obsSonGonder = Date.now(); obsDuzenle({ kirpCanli: { ...K.son, x: S.son.x, y: S.son.y } }, true); };
    if (Date.now() - obsSonGonder > 50) gonder(); else obsGonderZaman = setTimeout(gonder, 50);
    return;
  }
  if (S.mod === 'tasi') {
    b.x = b0.x + dx; b.y = b0.y + dy;
    if (!e.shiftKey) {   // kenarlara ve ortaya yapış
      const esik = 14 / S.olcek * 0.5 + 6;
      for (const [k, boy, son] of [['x', 'w', T.w], ['y', 'h', T.h]]) {
        const aday = [[0, 0], [son - b[boy], 0], [(son - b[boy]) / 2, 0]];
        for (const [v] of aday) if (Math.abs(b[k] - v) < esik) { b[k] = v; break; }
      }
    }
  } else {
    const sag = S.mod.includes('e'), alt = S.mod.includes('s'), kenar = S.mod.length === 1;
    const yatay = S.mod.includes('e') || S.mod.includes('w'), dikey = S.mod.includes('n') || S.mod.includes('s');
    let w = yatay ? Math.max(8, b0.w + (sag ? dx : -dx)) : b0.w, h = dikey ? Math.max(8, b0.h + (alt ? dy : -dy)) : b0.h;
    if (!kenar && !e.shiftKey) { const s = Math.max(w / b0.w, h / b0.h); w = b0.w * s; h = b0.h * s; }   // köşe: oran korunur (Shift: serbest); kenar: OBS gibi tek yönde esner
    b.w = w; b.h = h; b.x = !yatay || sag ? b0.x : b0.x + b0.w - w; b.y = !dikey || alt ? b0.y : b0.y + b0.h - h;
  }
  b = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) };
  S.son = b;
  if (S.cerceve) { S.cerceveUstu = !e.shiftKey && kcIcinde(b, S.cerceve); kcHedefGoster(S.kat, S.cerceve, S.cerceveUstu); }
  Object.assign(S.el.style, { left: b.x / T.w * 100 + '%', top: b.y / T.h * 100 + '%', width: b.w / T.w * 100 + '%', height: b.h / T.h * 100 + '%' });
  // OBS'e en fazla 10 kez/sn gönder; son konum her zaman gider
  clearTimeout(obsGonderZaman);
  const gec = Date.now() - obsSonGonder;
  if (gec > 33) { obsSonGonder = Date.now(); obsDuzenle({ kutu: b }, true); }
  else obsGonderZaman = setTimeout(() => { obsSonGonder = Date.now(); obsDuzenle({ kutu: S.son }, true); }, 33 - gec);
});
document.addEventListener('pointerup', () => {
  const S = obsKutuSurukle; if (!S) return;
  obsKutuSurukle = null; clearTimeout(obsGonderZaman); obsSurukBitti = Date.now();
  S.el.classList.remove('surukleniyor');
  kcHedefGoster(S.kat, null);
  if (S.kirp) {
    S.el.classList.remove('kirpiliyor');
    obsKutuYerel(S.id, S.son); if (obsDetay && obsDetay.id === S.id) obsDetay.kirp = { ...S.kirp.son };
    obsDuzenle({ kirpCanli: { ...S.kirp.son, x: S.son.x, y: S.son.y } });
    obsSahneCiz(); return;
  }
  if (S.cerceveUstu) { const o = durum.obsCanli || {}; kcOturt(o.secili || o.aktif, S.id); return; }
  if (S.son.x !== S.b0.x || S.son.y !== S.b0.y || S.son.w !== S.b0.w || S.son.h !== S.b0.h) { obsKutuYerel(S.id, S.son); obsDuzenle({ kutu: S.son }); }
  obsSahneCiz();
});
// ok tuşlarıyla ince ayar (Shift: 10 px)
document.addEventListener('keydown', e => {
  if (sayfa !== 'obs' || !obsSec || !obsDetay || !obsDetay.kutu || obsDetay.kilitli || !/^Arrow/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || document.querySelector('#botPerde:not(.gizli)')) return;
  e.preventDefault();
  const a = e.shiftKey ? 10 : 1, b = { ...obsDetay.kutu };
  if (e.key === 'ArrowLeft') b.x -= a; if (e.key === 'ArrowRight') b.x += a; if (e.key === 'ArrowUp') b.y -= a; if (e.key === 'ArrowDown') b.y += a;
  obsKutuYerel(obsSec.id, b); obsSahneCiz();
  clearTimeout(obsGonderZaman); obsGonderZaman = setTimeout(() => obsDuzenle({ kutu: b }), 120);
});
// panel alanları
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest('.obs-ayar') || !obsDetay) return;
  if (t.dataset.oa === 'yeniAd') { const y = t.value.trim(); if (y && y !== obsDetay.ad) obsDuzenle({ yeniAd: y }); else t.value = obsDetay.ad; return; }
  if (t.dataset.oaKutu) {
    const b0 = obsDetay.kutu, k = t.dataset.oaKutu, v = Number(t.value) || 0, b = { ...b0, [k]: v };
    if ($('obsOran') && $('obsOran').checked && b0.w && b0.h) { if (k === 'w') b.h = Math.round(v * b0.h / b0.w); if (k === 'h') b.w = Math.round(v * b0.w / b0.h); }
    obsKutuYerel(obsSec.id, b); obsDuzenle({ kutu: b }); return;
  }
  if (t.dataset.oaKirp) { const k = {}; t.closest('.obs-ayar').querySelectorAll('[data-oa-kirp]').forEach(i => { k[i.dataset.oaKirp] = Number(i.value) || 0; }); obsDuzenle({ kirp: k }); return; }
  if (t.dataset.oaSecim != null) { obsDuzenle({ secim: { ozellik: t.dataset.oaSecim, deger: t.value } }); return; }
  if (t.dataset.oaAyar) {
    const k = t.dataset.oaAyar;
    const v = t.type === 'checkbox' ? t.checked : k === 'font' ? { size: Number(t.value) || 64 } : t.type === 'number' ? Number(t.value) || 0 : t.value;
    const ayar = { [k]: v }; if (k === 'color1') ayar.color2 = v;
    obsDuzenle({ ayar }); return;
  }
});
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.oaSes) { obsKomut('seviye', { ad: t.dataset.oaSes, yuzde: Number(t.value) }); const l = t.closest('.bp-kutu').querySelector('label b'); if (l) l.textContent = t.value + '%'; } });
const obsAyarDosya = document.createElement('input'); obsAyarDosya.type = 'file'; obsAyarDosya.hidden = true; document.body.appendChild(obsAyarDosya);
obsAyarDosya.onchange = () => {
  const f = obsAyarDosya.files[0]; if (!f) return;
  if (f.size > 20 * 1024 * 1024) return hataGoster('Dosya 20 MB\'tan büyük. Yolunu yapıştırarak değiştirebilirsin.');
  const r = new FileReader();
  r.onload = () => gonder({ t: 'uyariDosya', tur: 'gorsel', ad: f.name, veri: String(r.result).split(',')[1], istek: 'oa:' + obsAyarDosya.dataset.k + ':' + Date.now() });
  r.readAsDataURL(f);
};
function obsAyarDosyaGeldi(m) { if (m.hata) return hataGoster(m.hata); const k = String(m.istek).split(':')[1]; obsDuzenle({ ayar: { [k]: m.url } }); kaydedildiGoster('Dosya değiştirildi'); }

// ---------- OBS sayfası: OBS Studio düzeni ----------
let obsOzellikAcik = false;
function obsStudyoCiz() {
  const kok = $('obsStudyo'); if (!kok) return;
  const o = durum.obsCanli || { kod: 'kapatildi' }, bagli = o.kod === 'bagli';
  kok.classList.toggle('bagli', bagli);
  const b = $('obsStBagla'), odak = document.activeElement, yaziyor = odak && b.contains(odak) && odak.matches('input');
  if (!bagli) { if (!yaziyor) b.innerHTML = `<div class="obs-bas">${obsRozet(o)}</div>${obsBaglantiFormu(o)}`; }
  else if (b.innerHTML) b.innerHTML = '';
  document.body.classList.toggle('studyo-bagli', bagli);
  if (!bagli) { $('obsOzellik').classList.add('gizli'); return; }
  const secili = o.secili || o.aktif, k = o.kaynaklar || [];
  if (obsSec && (obsSec.sahne !== secili || !k.some(x => x.id === obsSec.id))) { obsSec = null; obsDetay = null; obsOzellikAcik = false; }
  kok.querySelector('.obs-oniz-ad').innerHTML = esc(secili || '') + (secili && secili !== o.aktif ? ' <small>önizleme · ekranda değil</small>' : '');
  if (o.taban && o.taban.w && o.taban.h) kok.querySelector('.obs-st-ekran').style.setProperty('--oran', (o.taban.w / o.taban.h).toFixed(4));
  obsKutularCiz(kok);
  const imza = JSON.stringify([o.sahneler, o.aktif, secili, k.map(x => [x.id, x.ad, x.tur, x.acik, x.kilitli, x.cp]), o.gecisler, o.gecis, o.gecisSure, o.gecisSabit]);
  if (kok.dataset.imza !== imza) {
    kok.dataset.imza = imza;
    $('obsDSahne').innerHTML = (o.sahneler || []).map(sa => `<div class="obs-satir${sa === o.aktif ? ' aktif' : ''}${sa === secili ? ' secili' : ''}" data-obs-st-sahne="${esc(sa)}" role="button" tabindex="0" title="${esc(sa)} sahnesine geç"><span data-cevirme>${esc(sa)}</span>${sa === o.aktif ? '<i class="obs-canli-nokta" title="Ekranda"></i>' : ''}</div>`).join('') || '<div class="obs-dock-bos">Sahne yok</div>';
    $('obsDKaynak').innerHTML = k.map(x => `<div class="obs-satir${obsSec && obsSec.id === x.id ? ' secili' : ''}${x.acik ? '' : ' kapali'}${x.cp ? ' cp' : ''}" data-obs-kaynak-sec="${x.id}" role="button" tabindex="0" title="Seç · çift tıkla: özellikler">
        ${ikon(OBS_TUR_IK[x.tur] || OBS_TUR_IK[String(x.tur || '').replace(/_v\d+$/, '')] || 'layers', 14)}<span data-cevirme>${esc(x.ad)}</span>
        <button type="button" class="obs-st-ik" data-obs-kaynak="${x.id}" data-acik="${x.acik ? 1 : 0}" title="${x.acik ? 'Gizle' : 'Göster'}" aria-label="${esc(x.ad)}: ${x.acik ? 'gizle' : 'göster'}">${ikon(x.acik ? 'eye' : 'eye-off', 14)}</button>
        <button type="button" class="obs-st-ik${x.kilitli ? ' acik' : ''}" data-obs-st-kilit="${x.id}" data-k="${x.kilitli ? 1 : 0}" title="${x.kilitli ? 'Kilidi aç' : 'Kilitle'}" aria-label="${esc(x.ad)}: ${x.kilitli ? 'kilidi aç' : 'kilitle'}">${ikon(x.kilitli ? 'lock' : 'lock-open', 14)}</button></div>`).join('')
      || `<div class="obs-dock-bos">Bu sahnede kaynak yok.<br>Aşağıdaki <b>+</b> ile ekran, oyun, kamera ya da Chatpark overlay'i ekle.</div>`;
    // Chatpark widget'ları: overlay kaynağının hemen altında, onun alt öğeleri gibi
    const cpSatir = $('obsDKaynak').querySelector('.obs-satir.cp');
    odListeEl.hidden = false; odListeEl.classList.toggle('cpsiz', !cpSatir);
    odListeEl.title = cpSatir ? '' : 'Bu sahnede Chatpark overlay kaynağı yok; widget\'lar bu sahnede görünmez.';
    if (cpSatir) cpSatir.after(odListeEl); else $('obsDKaynak').appendChild(odListeEl);
    $('obsDGecis').innerHTML = (o.gecisler || []).length ? `<select data-obs-st-gecis aria-label="Sahne geçişi">${o.gecisler.map(g => `<option value="${esc(g.ad)}"${g.ad === o.gecis ? ' selected' : ''} data-cevirme>${esc(g.ad)}</option>`).join('')}</select>
      <label class="obs-gecis-sure"><span>Süre</span><input type="number" min="50" max="20000" step="50" value="${o.gecisSure || 300}" data-obs-st-sure${o.gecisSabit ? ' disabled' : ''}><small>ms</small></label>` : '<div class="obs-dock-bos">Geçiş bilgisi alınamadı</div>';
  }
  // seçim değişince liste baştan çizilmez (çift tıklama aynı satıra gelsin)
  $('obsDKaynak').querySelectorAll('[data-obs-kaynak-sec]').forEach(r => r.classList.toggle('secili', !!obsSec && Number(r.dataset.obsKaynakSec) === obsSec.id));
  obsCpAlan();
  obsDurumCiz();
  const oz = $('obsOzellik'), ac = obsOzellikAcik && !!obsSec;
  oz.classList.toggle('gizli', !ac);
  if (ac) obsAyarKokCiz(oz.querySelector('.obs-ayar-yer'));
}
// OBS'teki alt durum çubuğu: canlı ve kayıt süresi, CPU, FPS, kayıp kareler
// Chatpark widget'ları, sahnedeki Chatpark overlay kaynağının içinde düzenlenir: katman o kaynağın yerine ve boyutuna oturur
function obsCpAlan() {
  const alan = $('odTuval'), yok = $('obsCpYok'); if (!alan) return;
  const o = durum.obsCanli || {}, T = obsTaban(), cp = (o.kaynaklar || []).find(x => x.cp && x.kutu);
  alan.classList.toggle('gizli', !cp || !cp.acik);
  if (cp) {
    const b = cp.kutu, onceki = alan.style.width;
    Object.assign(alan.style, { left: b.x / T.w * 100 + '%', top: b.y / T.h * 100 + '%', width: b.w / T.w * 100 + '%', height: b.h / T.h * 100 + '%' });
    if (onceki !== alan.style.width) odOlcekle();
  }
  const sahne = o.secili || o.aktif;
  yok.classList.toggle('gizli', !!cp);
  if (!cp) yok.innerHTML = `${ikon('layers', 15)}<span>Bu sahnede Chatpark overlay yok, widget'lar burada görünmez.</span><button type="button" class="kick-buton" data-obs-st="cpEkle" data-sahne="${esc(sahne || '')}">${ikon('plus', 14)}Ekle</button>`;
  else if (!cp.acik) { yok.classList.remove('gizli'); yok.innerHTML = `${ikon('eye-off', 15)}<span>Chatpark overlay bu sahnede gizli.</span>`; }
}
function obsWidgetPenceresi() {
  const l = (durum.games || []).filter(g => g.widget && !g.gizli && !OD_DISARIDA.includes(g.id)).sort((a, b) => (b.enabled - a.enabled) || a.name.localeCompare(b.name, 'tr'));
  pencere("Chatpark widget'ları", `<p class="aciklama">Açtığın widget hemen önizlemede ve OBS'te görünür. Yerini önizlemede sürükleyerek ayarlarsın.</p>
    <div class="obs-widget-liste">${l.map(g => `<label class="obs-widget-satir">${ikon(g.ikon || 'layers', 17)}<span><b>${esc(g.name)}</b><small>${esc(g.description || '')}</small></span>
      <span class="anahtar"><input type="checkbox" data-obs-widget="${g.id}"${g.enabled ? ' checked' : ''}><span></span></span></label>`).join('')}</div>`, null, false, { kapaninca: () => { odListeCiz(); setTimeout(odKutularCiz, 300); } });
  $('botPerde').querySelector('.obs-widget-liste').addEventListener('change', e => { const c = e.target.closest('[data-obs-widget]'); if (c) gonder({ t: 'gameEnabled', id: c.dataset.obsWidget, enabled: c.checked }); });
}
function obsDurumCiz() {
  const el = $('obsStDurum'); if (!el) return;
  const o = durum.obsCanli || {}, y = o.yayin || {}, k = o.kayit || {}, s = o.istat;
  const kSure = k.duraklatildi ? (k.sure || 0) : k.baslangic ? Date.now() - obsFark - k.baslangic : 0;
  const drop = s ? s.render.atlanan + s.cikti.atlanan + (s.ag ? s.ag.atlanan : 0) : 0;
  el.innerHTML = `<span class="obs-d${y.aktif ? ' canli' : ''}"><i></i>Yayın <b class="obs-yayin-sure">${y.aktif && y.baslangic ? obsSureYaz(Date.now() - obsFark - y.baslangic) : '00:00:00'}</b></span>
    <span class="obs-d${k.aktif ? ' kayit' : ''}"><i></i>Kayıt <b class="obs-kayit-sure">${obsSureYaz(kSure)}</b>${k.duraklatildi ? ' <em>duraklatıldı</em>' : ''}</span>
    <span class="obs-d-bos"></span>
    ${s ? `<span class="obs-d">İşlemci <b>%${s.cpu.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}</b></span><span class="obs-d${o.hedefFps && s.fps < o.hedefFps * 0.95 ? ' uyari' : ''}">Kare hızı <b>${Math.round(s.fps)}</b>/${Math.round(o.hedefFps || 0)}</span><span class="obs-d${s.yeniKayip ? ' kotu' : drop ? ' uyari' : ''}">Düşen kare <b>${drop.toLocaleString('tr-TR')}</b></span>` : '<span class="obs-d">Ölçülüyor…</span>'}`;
}
function obsOzellikAc() { odOzellikKapat(); if (!obsSec) { hataGoster('Önce bir kaynak seç.'); return; } obsOzellikAcik = true; if (!obsDetay) obsKomut('kaynakDetay', { ...obsSec }); obsStudyoCiz(); }
document.addEventListener('click', async e => {
  const t = e.target; if (!t.closest('#obsStudyo')) return;
  const sa = t.closest('[data-obs-st-sahne]'); if (sa) { const ad = sa.dataset.obsStSahne; obsKomut('sahne', { sahne: ad }); obsKomut('sec', { sahne: ad }); return; }
  const ki = t.closest('[data-obs-st-kilit]'); if (ki) { const o = durum.obsCanli; obsKomut('kaynakDuzenle', { sahne: o.secili || o.aktif, id: Number(ki.dataset.obsStKilit), kilit: ki.dataset.k !== '1', sessiz: true }); return; }
  const st = t.closest('[data-obs-st]'); if (!st) return;
  const ey = st.dataset.obsSt, o = durum.obsCanli || {};
  if (ey === 'sahneSil') { const sa2 = o.secili || o.aktif; if (sa2 && await onay(`"${sa2}" sahnesi OBS'ten silinsin mi?`)) obsKomut('sahneSil', { ad: sa2 }); }
  if (ey === 'kaynakSil') { if (!obsSec) return hataGoster('Önce bir kaynak seç.'); const x = (o.kaynaklar || []).find(z => z.id === obsSec.id); if (x && await onay(`"${x.ad}" bu sahneden kaldırılsın mı?`)) obsKomut('kaynakSil', { sahne: obsSec.sahne, id: obsSec.id }); }
  if (ey === 'ozellik') obsOzellikAc();
  if (ey === 'widgetEkle') obsWidgetPenceresi();
  if (ey === 'cpEkle') obsKomut('kaynakEkle', { istek: 'k' + Date.now(), sahne: st.dataset.sahne, tur: 'chatpark', ad: 'Chatpark Overlay' });
  if (ey === 'yukari' || ey === 'asagi') { if (!obsSec) return hataGoster('Önce bir kaynak seç.'); obsDuzenle({ sira: ey === 'yukari' ? 'yukari' : 'asagi' }); }
}, true);
document.addEventListener('dblclick', e => { if (e.target.closest('#obsStudyo [data-obs-kaynak-sec], #obsStudyo .obs-kutu')) obsOzellikAc(); });
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('#obsStudyo')) return;
  if (t.matches('[data-obs-st-gecis]')) obsKomut('gecis', { ad: t.value });
  if (t.matches('[data-obs-st-sure]')) obsKomut('gecisSure', { ms: Number(t.value) });
});

function obsBaglantiPenceresi() {
  const o = durum.obsCanli || {};
  pencere('OBS bağlantısı', `<div class="obs-bas">${obsRozet(o)}</div>${obsBaglantiFormu(o)}`, () => { const f = $('botPerde').querySelector('form.obs-form'); if (f) f.requestSubmit(); return false; }, false, { tamam: 'Kaydet ve bağlan', sinif: 'obs-baglanti-pencere' });
  const f = $('botPerde').querySelector('.obs-form-arac .kick-buton'); if (f) f.remove();   // alttaki düğme yeter
}

// ---------- Stüdyo: sağ tık menüleri ----------
let bmEl = null;
function bmKapat() { if (bmEl) { bmEl.remove(); bmEl = null; } }
// ogeler: [{ ad, ik, kisa, is, alt: [...], ayrac, tehlike, kapali }]
function baglamMenu(x, y, ogeler) {
  bmKapat();
  const ciz = l => l.map((m, i) => m.ayrac ? '<div class="bm-ayrac"></div>' : m.baslik ? `<div class="bm-baslik">${esc(m.baslik)}</div>`
    : `<div role="menuitem" tabindex="-1" class="bm-oge${m.tehlike ? ' tehlike' : ''}${m.alt ? ' alt-var' : ''}${m.kapali ? ' kapali' : ''}" data-bm="${i}"${m.kapali ? ' aria-disabled="true"' : ''}>${m.ik ? ikon(m.ik, 14) : '<i class="bm-bos"></i>'}<span>${esc(m.ad)}</span>${m.kisa ? `<kbd>${esc(m.kisa)}</kbd>` : ''}${m.alt ? ikon('chevron-right', 13) : ''}${m.alt ? `<div class="bm bm-alt" role="menu">${ciz(m.alt).replace(/data-bm="(\d+)"/g, `data-bm="${i}.$1"`)}</div>` : ''}</div>`).join('');
  bmEl = document.createElement('div'); bmEl.className = 'bm'; bmEl.setAttribute('role', 'menu'); bmEl.innerHTML = ciz(ogeler);
  document.body.appendChild(bmEl);
  const r = bmEl.getBoundingClientRect();
  if (x + r.width + 220 > innerWidth) bmEl.classList.add('sola');
  bmEl.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'; bmEl.style.top = Math.min(y, innerHeight - r.height - 8) + 'px';
  // alt menü ekrandan taşmasın
  bmEl.addEventListener('pointerover', e => {
    const a = e.target.closest('.alt-var'); if (!a) return;
    const alt = a.querySelector(':scope > .bm-alt'); if (!alt || alt.dataset.yer) return;
    alt.dataset.yer = '1'; const r = alt.getBoundingClientRect();
    if (r.bottom > innerHeight - 8) alt.style.top = (-6 - (r.bottom - innerHeight + 8)) + 'px';
  });
  bmEl.addEventListener('click', e => {
    const b = e.target.closest('[data-bm]'); if (!b || b.classList.contains('kapali')) return;
    const yol = b.dataset.bm.split('.').map(Number); let m = ogeler[yol[0]]; if (yol.length > 1) m = m.alt[yol[1]];
    if (m.alt) return;
    e.stopPropagation(); bmKapat(); try { m.is && m.is(); } catch (er) { hataGoster(er.message); }
  });
}
document.addEventListener('pointerdown', e => { if (bmEl && !e.target.closest('.bm')) bmKapat(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') bmKapat(); });
addEventListener('blur', bmKapat); addEventListener('resize', bmKapat);
// OBS kaynağı için menü (önizlemedeki kutu ya da listedeki satır)
function obsKaynakMenu(id, x, y, panelden) {
  const o = durum.obsCanli || {}, sahne = o.secili || o.aktif, k = (o.kaynaklar || []).find(z => z.id === id); if (!k) return;
  obsKaynakSec(id);
  const duz = v => obsKomut('kaynakDuzenle', { sahne, id, ...v });
  baglamMenu(x, y, [
    { ad: 'Özellikler', ik: 'settings', kisa: panelden ? '' : 'Çift tık', is: () => { if (panelden) sayfaAc('obs'); obsSec = null; obsKaynakSec(id); obsOzellikAc(); } },
    { ad: 'Filtreler', ik: 'sliders-horizontal', is: () => duz({ obsPencere: 'filtre', sessiz: true }) },
    { ad: 'Yeniden adlandır', ik: 'pencil', kisa: 'F2', is: () => obsKaynakAdi(k) },
    { ayrac: true },
    { ad: k.acik ? 'Gizle' : 'Göster', ik: k.acik ? 'eye-off' : 'eye', is: () => obsKomut('kaynak', { sahne, id, acik: !k.acik }) },
    { ad: k.kilitli ? 'Kilidi aç' : 'Kilitle', ik: k.kilitli ? 'lock-open' : 'lock', is: () => duz({ kilit: !k.kilitli, sessiz: true }) },
    { ad: 'Sıra', ik: 'layers', alt: [
      { ad: 'En üste taşı', ik: 'bring-to-front', kisa: 'Ctrl+Home', is: () => duz({ sira: 'enUst', sessiz: true }) },
      { ad: 'Yukarı taşı', ik: 'arrow-up', kisa: 'Ctrl+↑', is: () => duz({ sira: 'yukari', sessiz: true }) },
      { ad: 'Aşağı taşı', ik: 'arrow-down', kisa: 'Ctrl+↓', is: () => duz({ sira: 'asagi', sessiz: true }) },
      { ad: 'En alta taşı', ik: 'send-to-back', kisa: 'Ctrl+End', is: () => duz({ sira: 'enAlt', sessiz: true }) }] },
    { ad: 'Dönüştür', ik: 'move', kapali: !k.kutu, alt: [
      { ad: 'Ekrana sığdır', ik: 'maximize-2', kisa: 'Ctrl+F', is: () => duz({ yer: 'sigdir', sessiz: true }) },
      { ad: 'Ekranı doldur', ik: 'expand', kisa: 'Ctrl+S', is: () => duz({ yer: 'doldur', sessiz: true }) },
      { ad: 'Ortala', ik: 'crosshair', kisa: 'Ctrl+D', is: () => duz({ yer: 'ortala', sessiz: true }) },
      { ad: 'Sağ alt köşe', ik: 'arrow-down-right', is: () => duz({ yer: 'sagAlt', sessiz: true }) },
      { ad: 'Sol alt köşe', ik: 'arrow-down-left', is: () => duz({ yer: 'solAlt', sessiz: true }) },
      { ad: 'Yatay aynala', ik: 'flip-horizontal-2', is: () => duz({ obsPencere: 'yansit', sessiz: true }) },
      ...(obsKameraMi(k) && kcCerceve() ? [{ ad: 'Kamera çerçevesine oturt', ik: 'frame', is: () => kcOturt(sahne, id) }] : []),
      { ayrac: true },
      { ad: 'Dönüşümü sıfırla', ik: 'rotate-ccw', is: () => duz({ yer: 'sifirla', sessiz: true }) }] },
    { ayrac: true },
    { ad: 'Sahneden kaldır', ik: 'trash-2', kisa: 'Del', tehlike: true, is: () => obsKaynakKaldir(k) }
  ]);
}
function obsKaynakAdi(k) {
  const o = durum.obsCanli || {}, sahne = o.secili || o.aktif;
  pencere('Kaynağı yeniden adlandır', `<div class="bp-kutu"><label for="obsYeniAd">Yeni ad</label><input id="obsYeniAd" maxlength="80" value="${esc(k.ad)}" data-cevirme></div>`, () => {
    const y = $('obsYeniAd').value.trim(); if (!y) { hataGoster('Ad boş olamaz.'); return false; }
    if (y !== k.ad) obsKomut('kaynakDuzenle', { sahne, id: k.id, yeniAd: y, sessiz: false });
  }, false);
  setTimeout(() => { const i = $('obsYeniAd'); if (i) { i.focus(); i.select(); } }, 40);
}
async function obsKaynakKaldir(k) { const o = durum.obsCanli || {}; if (await onay(`"${k.ad}" bu sahneden kaldırılsın mı?`)) obsKomut('kaynakSil', { sahne: o.secili || o.aktif, id: k.id }); }
function obsSahneMenu(ad, x, y) {
  const o = durum.obsCanli || {};
  baglamMenu(x, y, [
    { ad: ad === o.aktif ? 'Ekranda' : 'Bu sahneye geç', ik: 'play', kapali: ad === o.aktif, is: () => { obsKomut('sahne', { sahne: ad }); obsKomut('sec', { sahne: ad }); } },
    { ad: 'Kaynaklarını düzenle (geçmeden)', ik: 'pencil', is: () => obsKomut('sec', { sahne: ad }) },
    { ad: 'Yeniden adlandır', ik: 'type', is: () => obsSahneAdi(ad) },
    { ayrac: true },
    { ad: 'Yeni sahne', ik: 'plus', is: () => document.querySelector('[data-obs="sahneEkle"]').click() },
    { ad: 'Sil', ik: 'trash-2', tehlike: true, kapali: (o.sahneler || []).length <= 1, is: async () => { if (await onay(`"${ad}" sahnesi OBS'ten silinsin mi?`)) obsKomut('sahneSil', { ad }); } }
  ]);
}
function obsSahneAdi(ad) {
  pencere('Sahneyi yeniden adlandır', `<div class="bp-kutu"><label for="obsSahneYeni">Yeni ad</label><input id="obsSahneYeni" maxlength="80" value="${esc(ad)}" data-cevirme></div>`, () => {
    const y = $('obsSahneYeni').value.trim(); if (!y) { hataGoster('Ad boş olamaz.'); return false; }
    if (y !== ad) obsKomut('sahneAdi', { ad, yeni: y });
  }, false);
  setTimeout(() => { const i = $('obsSahneYeni'); if (i) { i.focus(); i.select(); } }, 40);
}
// Chatpark widget'ı için menü (önizlemedeki sarı kutu ya da widget listesindeki satır)
function odWidgetMenu(id, x, y) {
  const g = (durum.games || []).find(z => z.id === id); if (!g) return;
  const k = odKayit(id), t = OD_TEST[id];
  if (obsSec) { obsSec = null; obsDetay = null; obsOzellikAcik = false; obsStudyoCiz(); }
  odSecili = id; odListeCiz(); odKutularCiz();
  const z = () => Object.entries(odY).filter(([a]) => a !== id).map(([, v]) => Number(v.zIndex) || 10);
  baglamMenu(x, y, [
    { ad: 'Özellikler', ik: 'settings', kisa: 'Çift tık', is: () => odOzellikAc(id) },
    ...(t ? [{ ad: t[0], ik: 'zap', is: () => t[1]() }] : []),
    { ayrac: true },
    { ad: k.visible === false ? 'Göster' : 'Gizle', ik: k.visible === false ? 'eye' : 'eye-off', is: () => { k.visible = k.visible === false; odUygula(true); odListeCiz(); odKutularCiz(); } },
    { ad: k.locked ? 'Kilidi aç' : 'Kilitle', ik: k.locked ? 'lock-open' : 'lock', is: () => { k.locked = !k.locked; odUygula(true); odListeCiz(); odKutularCiz(); } },
    { ad: 'En öne al', ik: 'bring-to-front', is: () => { k.zIndex = Math.max(10, ...z()) + 1; odUygula(true); odListeCiz(); } },
    { ad: 'En arkaya al', ik: 'send-to-back', is: () => { k.zIndex = Math.min(10, ...z()) - 1; odUygula(true); odListeCiz(); } },
    { ad: 'Varsayılan yerine döndür', ik: 'rotate-ccw', is: () => { delete odY[id]; odUygula(true); odListeCiz(); setTimeout(odKutularCiz, 80); } },
    { ayrac: true },
    { ad: 'Widget\'ı kapat', ik: 'power', tehlike: true, is: () => { odSecili = null; gonder({ t: 'gameEnabled', id, enabled: false }); } }
  ]);
}
document.addEventListener('contextmenu', e => {
  const pn = e.target.closest('#sayfa-panel [data-obs-kok="sahne"], #pn-ekran');
  if (pn && (durum.obsCanli || {}).kod === 'bagli') {
    const sa = e.target.closest('[data-obs-sahne], [data-pn-sahne]'); if (sa) { e.preventDefault(); return obsSahneMenu(sa.dataset.obsSahne || sa.dataset.pnSahne, e.clientX, e.clientY); }
    const kr = e.target.closest('[data-obs-kaynak-id]'); if (kr) { e.preventDefault(); return obsKaynakMenu(Number(kr.dataset.obsKaynakId), e.clientX, e.clientY, true); }
    return;
  }
  const st = e.target.closest('#obsStudyo'); if (!st) return;
  e.preventDefault();
  const od = e.target.closest('#odKatman [data-od], #odListe [data-od-sec]');
  if (od) return odWidgetMenu(od.dataset.od || od.dataset.odSec, e.clientX, e.clientY);
  const kk = e.target.closest('.obs-kutular .obs-kutu, #obsDKaynak [data-obs-kaynak-sec]');
  if (kk) return obsKaynakMenu(Number(kk.dataset.obsKutu || kk.dataset.obsKaynakSec), e.clientX, e.clientY);
  const sa = e.target.closest('[data-obs-st-sahne]'); if (sa) return obsSahneMenu(sa.dataset.obsStSahne, e.clientX, e.clientY);
  if (e.target.closest('#obsDSahne')) return baglamMenu(e.clientX, e.clientY, [{ ad: 'Yeni sahne', ik: 'plus', is: () => document.querySelector('[data-obs="sahneEkle"]').click() }]);
  if (e.target.closest('#obsDKaynak, .obs-st-onizleme')) return baglamMenu(e.clientX, e.clientY, [
    { ad: 'Kaynak ekle', ik: 'plus', is: () => obsKaynakPenceresi() }, { ad: 'Widget aç / kapat', ik: 'layout-dashboard', is: () => obsWidgetPenceresi() }]);
  if (e.target.closest('#odListe')) return baglamMenu(e.clientX, e.clientY, [{ ad: 'Widget aç / kapat', ik: 'plus', is: () => obsWidgetPenceresi() }]);
});

// ---------- Stüdyo: listelerde sürükleyerek sıralama (kaynaklar ve widget'lar) ----------
let lsSurukle = null;
document.addEventListener('pointerdown', e => {
  if (e.button !== 0 || e.target.closest('button, input, select')) return;
  const satir = e.target.closest('#obsDKaynak [data-obs-kaynak-sec], #odListe [data-od-sec]'); if (!satir) return;
  lsSurukle = { satir, liste: satir.parentElement, y0: e.clientY, basladi: false, id: satir.dataset.obsKaynakSec || satir.dataset.odSec, tur: satir.dataset.obsKaynakSec ? 'kaynak' : 'widget' };
});
document.addEventListener('pointermove', e => {
  const S = lsSurukle; if (!S) return;
  if (!S.basladi) { if (Math.abs(e.clientY - S.y0) < 6) return; S.basladi = true; S.satir.classList.add('ls-tasiniyor'); document.body.classList.add('ls-suruk'); }
  const l = [...S.liste.children].filter(x => x !== S.satir && (x.dataset.obsKaynakSec || x.dataset.odSec));
  let hedef = null, once = true;
  for (const x of l) { const r = x.getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { hedef = x; once = true; break; } hedef = x; once = false; }
  S.liste.querySelectorAll('.ls-ust, .ls-alt').forEach(x => x.classList.remove('ls-ust', 'ls-alt'));
  if (hedef) hedef.classList.add(once ? 'ls-ust' : 'ls-alt');
  S.hedef = hedef; S.once = once;
});
document.addEventListener('pointerup', () => {
  const S = lsSurukle; lsSurukle = null; if (!S || !S.basladi) return;
  document.body.classList.remove('ls-suruk'); S.satir.classList.remove('ls-tasiniyor');
  S.liste.querySelectorAll('.ls-ust, .ls-alt').forEach(x => x.classList.remove('ls-ust', 'ls-alt'));
  if (!S.hedef) return;
  const sira = [...S.liste.children].filter(x => x.dataset.obsKaynakSec || x.dataset.odSec).map(x => x.dataset.obsKaynakSec || x.dataset.odSec).filter(x => x !== S.id);
  let i = sira.indexOf(S.hedef.dataset.obsKaynakSec || S.hedef.dataset.odSec); if (!S.once) i++;
  sira.splice(i, 0, S.id);
  if (S.tur === 'kaynak') {
    const o = durum.obsCanli || {}, sahne = o.secili || o.aktif;
    // yerelde hemen sırala (OBS'ten yeni liste gelene kadar)
    const k = o.kaynaklar || []; o.kaynaklar = sira.map(id => k.find(z => String(z.id) === id)).filter(Boolean);
    $('obsStudyo').dataset.imza = ''; obsStudyoCiz();
    obsKomut('kaynakDuzenle', { sahne, id: Number(S.id), sira: sira.indexOf(S.id), sessiz: false });
  } else {
    // widget'lar: listede üstteki en önde (z-index büyük)
    sira.forEach((id, n) => { odKayit(id).zIndex = 10 + (sira.length - n) * 2; });
    odUygula(true); odListeCiz();
  }
});

// ---------- Stüdyo: klavye kısayolları ----------
document.addEventListener('keydown', async e => {
  if (sayfa !== 'obs' || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || !$('botPerde').classList.contains('gizli')) return;
  const o = durum.obsCanli || {}; if (o.kod !== 'bagli') return;
  const ctrl = e.ctrlKey || e.metaKey;
  // widget seçiliyken
  if (odSecili && !obsSec) {
    if (e.key === 'Delete') { e.preventDefault(); const g = (durum.games || []).find(z => z.id === odSecili); if (g && await onay(`"${g.name}" kapatılsın mı?`)) { gonder({ t: 'gameEnabled', id: odSecili, enabled: false }); odSecili = null; } }
    return;
  }
  if (!obsSec) return;
  const k = (o.kaynaklar || []).find(z => z.id === obsSec.id); if (!k) return;
  const duz = v => obsKomut('kaynakDuzenle', { sahne: obsSec.sahne, id: obsSec.id, sessiz: true, ...v });
  const harita = ctrl ? { f: { yer: 'sigdir' }, s: { yer: 'doldur' }, d: { yer: 'ortala' }, ArrowUp: { sira: 'yukari' }, ArrowDown: { sira: 'asagi' }, Home: { sira: 'enUst' }, End: { sira: 'enAlt' } } : {};
  const v = harita[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (v) { e.preventDefault(); if (v.yer && k.kilitli) return; duz(v); return; }
  if (!ctrl && e.key === 'Delete') { e.preventDefault(); obsKaynakKaldir(k); return; }
  if (!ctrl && e.key === 'F2') { e.preventDefault(); obsKaynakAdi(k); return; }
  if (!ctrl && e.key === 'Escape') { obsSec = null; obsDetay = null; obsOzellikAcik = false; obsStudyoCiz(); }
});

// ---------- kaynak ekleme penceresi ----------
const OBS_EKLE = [
  ['chatpark', 'Chatpark Overlay', 'layers'], ['ekran', 'Ekran yakalama', 'monitor'], ['oyun', 'Oyun yakalama', 'gamepad-2'], ['pencere', 'Pencere yakalama', 'app-window'],
  ['kamera', 'Kamera', 'camera'], ['mikrofon', 'Mikrofon', 'mic'], ['masaustu', 'Masaüstü sesi', 'volume-2'], ['uygulamaSesi', 'Uygulama sesi', 'headphones'],
  ['gorsel', 'Görsel', 'image'], ['video', 'Video', 'film'], ['tarayici', 'Tarayıcı', 'globe'], ['metin', 'Metin', 'type'], ['renk', 'Renk', 'square'], ['var', 'Var olan kaynak', 'copy']
];
const OBS_SES_TUR = ['mikrofon', 'masaustu', 'uygulamaSesi'];
const OBS_SECIM_TUR = { ekran: 'ekranı', oyun: 'oyunu', pencere: 'pencereyi', kamera: 'kamerayı', mikrofon: 'mikrofonu', masaustu: 'ses çıkışını', uygulamaSesi: 'uygulamayı' };
let obsEkleTur = 'chatpark', obsEkleDosya = null, obsEkleSahne = null;
const obsDosyaGirdi = document.createElement('input'); obsDosyaGirdi.type = 'file'; obsDosyaGirdi.hidden = true; document.body.appendChild(obsDosyaGirdi);
obsDosyaGirdi.onchange = () => {
  const f = obsDosyaGirdi.files[0]; if (!f) return;
  if (f.size > 20 * 1024 * 1024) return hataGoster('Dosya 20 MB\'tan büyük. Yolunu yapıştırarak ekleyebilirsin.');
  const r = new FileReader();
  r.onload = () => { gonder({ t: 'uyariDosya', tur: 'gorsel', ad: f.name, veri: String(r.result).split(',')[1], istek: 'obs:' + Date.now() }); const y = $('obsKYol'); if (y) { y.value = f.name; y.disabled = true; } const d = $('obsKDurum'); if (d) d.textContent = 'Yükleniyor…'; };
  r.readAsDataURL(f);
};
function obsDosyaGeldi(m) {
  const d = $('obsKDurum'), y = $('obsKYol');
  if (m.hata) { obsEkleDosya = null; if (y) { y.disabled = false; y.value = ''; } if (d) d.textContent = ''; return hataGoster(m.hata); }
  obsEkleDosya = m.url; if (d) d.innerHTML = `${ikon('check', 13)} Yüklendi`;
}
function obsKaynakPenceresi() {
  const o = durum.obsCanli; if (!o) return;
  obsEkleSahne = o.secili || o.aktif; obsEkleDosya = null;
  pencere(`Kaynak ekle · ${obsEkleSahne}`, `<div class="obs-tur-izgara" id="obsTurler">${OBS_EKLE.map(([id, ad, ik]) => `<button type="button" data-tur="${id}" class="${id === obsEkleTur ? 'secili' : ''}">${ikon(ik, 20)}<span>${esc(ad)}</span></button>`).join('')}</div><div id="obsTurAlan" class="obs-tur-alan"></div>`, obsKaynakGonder, false);
  $('obsTurler').onclick = e => { const b = e.target.closest('[data-tur]'); if (!b) return; obsEkleTur = b.dataset.tur; obsEkleDosya = null; $('obsTurler').querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); obsTurAlanCiz(); };
  obsTurAlanCiz();
}
function obsTurAlanCiz() {
  const t = obsEkleTur, ad = (OBS_EKLE.find(x => x[0] === t) || [])[1] || '';
  const yerli = !OBS_SES_TUR.includes(t) && t !== 'var' && t !== 'chatpark';
  const vyer = t === 'kamera' ? 'sagAlt' : ['gorsel', 'tarayici', 'metin'].includes(t) ? 'olduguGibi' : 'tam';
  let h = '';
  if (t === 'chatpark') h += `<p class="obs-not">${ikon('info', 15)}<span>Chatpark'ın bütün oyunları ve widget'ları tek bir tam ekran kaynak olarak eklenir. Widget'ların yerini sonra OBS sayfasındaki önizlemede sürükleyerek ayarlarsın. En iyi sonuç için bu kaynak sahnenin en üstünde dursun.</span></p>`;
  if (t === 'var') { h += `<div class="bp-kutu"><label for="obsVar">OBS'teki kaynak</label><select id="obsVar"><option value="">Yükleniyor…</option></select><small>Başka sahnede olan bir kaynağı (ör. kameranı) bu sahneye de koyar.</small></div>`; obsKomut('girdiler'); }
  else h += `<div class="bp-kutu"><label for="obsKAd">Kaynağın adı</label><input id="obsKAd" value="${esc(ad)}" maxlength="80" data-cevirme></div>`;
  if (t === 'tarayici') h += `<div class="bp-kutu"><label for="obsKUrl">Adres</label><input id="obsKUrl" placeholder="https://…" data-cevirme></div><div class="bp-iki"><div class="bp-kutu"><label for="obsKG">Genişlik</label><input id="obsKG" type="number" value="1920"></div><div class="bp-kutu"><label for="obsKY">Yükseklik</label><input id="obsKY" type="number" value="1080"></div></div>`;
  if (t === 'metin') h += `<div class="bp-kutu"><label for="obsKMetin">Yazı</label><textarea id="obsKMetin" rows="2" maxlength="2000" data-cevirme></textarea></div><div class="bp-iki"><div class="bp-kutu"><label for="obsKBoyut">Yazı boyutu</label><input id="obsKBoyut" type="number" value="64" min="8" max="400"></div><div class="bp-kutu"><label for="obsKRenk">Renk</label><input id="obsKRenk" type="color" value="#ffffff"></div></div>`;
  if (t === 'renk') h += `<div class="bp-kutu"><label for="obsKRenk">Renk</label><input id="obsKRenk" type="color" value="#0b0d14"></div>`;
  if (t === 'gorsel' || t === 'video') h += `<div class="bp-kutu"><label for="obsKYol">Dosya</label><div class="uy-dosya"><input id="obsKYol" placeholder="${t === 'video' ? 'C:\\Videolar\\giris.mp4' : 'C:\\Resimler\\logo.png'}" data-cevirme><button type="button" class="kick-buton" id="obsKYukle" title="Bilgisayarından seç" aria-label="Bilgisayarından seç">${ikon('upload', 16)}</button></div><small>Bilgisayarından seç (en fazla 20 MB) ya da dosyanın yolunu yapıştır. <span id="obsKDurum"></span></small></div>`;
  if (yerli) h += `<div class="bp-kutu"><label>Ekrandaki yeri</label>${secimGrup('obsKYer', [['tam', 'Tam ekran'], ['sagAlt', 'Sağ alt köşe'], ['solAlt', 'Sol alt köşe'], ['orta', 'Ortada'], ['olduguGibi', 'Olduğu gibi']], vyer)}<small>Sonra OBS'te sürükleyip büyütebilirsin.</small></div>`;
  if (OBS_SECIM_TUR[t]) h += `<p class="obs-not">${ikon('info', 15)}<span>Ekledikten sonra hangi ${OBS_SECIM_TUR[t]} yakalayacağını seçeceksin.</span></p>`;
  $('obsTurAlan').innerHTML = h;
  const g = $('obsKYer'); if (g) g.onclick = e => { const b = e.target.closest('button[data-d]'); if (!b) return; g.querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); g.dataset.deger = b.dataset.d; };
  const y = $('obsKYukle'); if (y) y.onclick = () => { obsDosyaGirdi.accept = t === 'video' ? 'video/*' : 'image/*'; obsDosyaGirdi.value = ''; obsDosyaGirdi.click(); };
}
function obsKaynakGonder() {
  const t = obsEkleTur, v = id => ($(id) ? $(id).value : '');
  if (t === 'var') { if (!v('obsVar')) { hataGoster('Bir kaynak seç.'); return false; } obsKomut('kaynakBagla', { sahne: obsEkleSahne, kaynak: v('obsVar') }); kaydedildiGoster('Kaynak sahneye eklendi'); return; }
  if ((t === 'gorsel' || t === 'video') && !obsEkleDosya && !v('obsKYol').trim()) { hataGoster('Dosya seç ya da yolunu yaz.'); return false; }
  if (t === 'tarayici' && !/^https?:\/\//i.test(v('obsKUrl').trim())) { hataGoster('Adres http:// ya da https:// ile başlamalı.'); return false; }
  obsKomut('kaynakEkle', { istek: 'k' + Date.now(), sahne: obsEkleSahne, tur: t, ad: v('obsKAd').trim(), yer: $('obsKYer') ? $('obsKYer').dataset.deger : undefined,
    url: v('obsKUrl').trim(), genislik: Number(v('obsKG')) || undefined, yukseklik: Number(v('obsKY')) || undefined, metin: v('obsKMetin'), boyut: Number(v('obsKBoyut')) || undefined, renk: v('obsKRenk') || undefined,
    dosya: obsEkleDosya || undefined, yol: obsEkleDosya ? undefined : v('obsKYol').trim() || undefined });
}
function obsGirdilerGeldi(m) {
  const s = $('obsVar'); if (!s) return;
  const l = (m.girdiler || []).filter(g => !((durum.obsCanli || {}).kaynaklar || []).some(k => k.ad === g.ad));
  s.innerHTML = l.length ? l.map(g => `<option value="${esc(g.ad)}" data-cevirme>${esc(g.ad)}</option>`).join('') : '<option value="">Eklenecek başka kaynak yok</option>';
}
// eklendi: ekran / pencere / kamera / aygıt seçimi gerekiyorsa sor
let obsSecim = null;
function obsKaynakEklendi(m) {
  if (!m.secim) { kaydedildiGoster(`"${m.ad}" eklendi`); return; }
  obsSecim = m.secim;
  const S = m.secim, sec = S.secenekler;
  pencere(S.soru || 'Seç', `<div class="bp-kutu"><label for="obsSecimL">${esc(S.soru || 'Seç')}</label><select id="obsSecimL">${S.bos ? '<option value="-1">Tam ekran açılan oyun (otomatik)</option>' : ''}${sec.map((x, i) => `<option value="${i}" ${x.deger === S.secili ? 'selected' : ''} data-cevirme>${esc(x.ad)}</option>`).join('')}</select></div><p class="obs-not">${ikon('check', 15)}<span>"${esc(S.ad)}" eklendi. Seçimini sonra OBS'te kaynağın özelliklerinden de değiştirebilirsin.</span></p>`, () => {
    const i = Number($('obsSecimL').value), d = i >= 0 ? obsSecim.secenekler[i].deger : '';
    obsKomut('kaynakAyarla', { ad: obsSecim.ad, tur: obsSecim.tur, ozellik: obsSecim.ozellik, deger: d });
  });
}
function obsSesCiz() { document.querySelectorAll('[data-obs-kok="ses"]').forEach(obsSesKokCiz); }
function obsSesKokCiz(el) {
  if (obsSurukle) return;   // kaydırıcı sürüklenirken yeniden çizme
  const o = durum.obsCanli || {};
  if (o.kod !== 'bagli') { el.innerHTML = `<div class="sd-bos-sade">OBS bağlanınca mikrofon, masaüstü sesi ve diğer ses kaynakların burada görünür.</div>`; return; }
  const l = (o.ses || []).slice().sort((a, b) => (b.sabit - a.sabit));
  const gorunen = l.filter(x => !x.gizli), gizli = l.filter(x => x.gizli);
  const satir = x => `<div class="obs-ses${x.sessiz ? ' sessiz' : ''}" data-ses="${esc(x.ad)}">
    <button class="obs-sustur" data-obs-sustur="${esc(x.ad)}" title="${x.sessiz ? 'Sesi aç' : 'Sustur'}" aria-label="${esc(x.ad)}: ${x.sessiz ? 'sesi aç' : 'sustur'}" aria-pressed="${x.sessiz}">${ikon(obsMikrofon(x.tur) ? (x.sessiz ? 'mic-off' : 'mic') : (x.sessiz ? 'volume-x' : 'volume-2'), 17)}</button>
    <div class="obs-ses-orta"><div class="obs-ses-ust"><b data-cevirme>${esc(x.ad)}</b>${x.sabit ? ikon('pin', 12) : ''}<output>${x.sessiz ? 'Sessiz' : Math.round(x.seviye) + '%'}</output></div>
      <input type="range" min="0" max="100" step="1" value="${Math.round(x.seviye)}" data-obs-seviye="${esc(x.ad)}" aria-label="${esc(x.ad)} ses seviyesi" style="--d:${x.seviye}%"></div>
    <div class="obs-ses-arac"><button class="sade" data-obs-sabit="${esc(x.ad)}" data-d="${x.sabit ? 0 : 1}" title="${x.sabit ? 'Sabitlemeyi kaldır' : 'Üste sabitle'}" aria-label="${x.sabit ? 'Sabitlemeyi kaldır' : 'Üste sabitle'}">${ikon(x.sabit ? 'pin-off' : 'pin', 14)}</button>
      <button class="sade" data-obs-gizle="${esc(x.ad)}" data-d="${x.gizli ? 0 : 1}" title="${x.gizli ? 'Panelde göster' : 'Panelde gizle'}" aria-label="${x.gizli ? 'Panelde göster' : 'Panelde gizle'}">${ikon(x.gizli ? 'eye' : 'eye-off', 14)}</button></div></div>`;
  el.innerHTML = `<div class="obs-sesler">${gorunen.length ? gorunen.map(satir).join('') : '<div class="sd-bos-sade">Gösterilecek ses kaynağı yok.</div>'}</div>
    ${gizli.length ? `<button class="obs-gizli-ac" data-obs="gizliGoster">${ikon(obsGizliGoster ? 'chevron-up' : 'chevron-down', 14)}Gizlenenler (${gizli.length})</button>${obsGizliGoster ? `<div class="obs-sesler gizlenen">${gizli.map(satir).join('')}</div>` : ''}` : ''}`;
}
// üst çubuk: yayın / kayıt düğmeleri, süreler ve FPS · CPU · Drop
let obsDurdurOnay = null;
function obsBarCiz() { document.querySelectorAll('[data-obs-kok="bar"]').forEach(obsBarKokCiz); }
function obsBarKokCiz(el) {
  const o = durum.obsCanli || {};
  if (!o.kod || o.kod === 'kapatildi') { el.classList.add('gizli'); el.innerHTML = ''; el.dataset.imza = ''; return; }
  el.classList.remove('gizli');
  if (o.kod !== 'bagli') { el.dataset.imza = ''; el.innerHTML = `<div class="obs-bar-sol">${ikon('radio', 16)}<b>OBS</b>${obsRozet(o)}</div><span class="aciklama">${esc(o.hata || '')}</span>`; return; }
  const y = o.yayin || {}, k = o.kayit || {}, s = o.istat;
  const ySur = y.durum === 'basliyor' || y.durum === 'duruyor', kSur = k.durum === 'basliyor' || k.durum === 'duruyor';
  const yDug = y.aktif || y.durum === 'duruyor'
    ? `<button class="obs-yayin canli${obsDurdurOnay === 'yayin' ? ' onay' : ''}" data-obs-yayin="durdur" ${ySur ? 'disabled' : ''}><i></i>${obsDurdurOnay === 'yayin' ? 'Durdurmak için tekrar tıkla' : y.durum === 'duruyor' ? 'Durduruluyor…' : y.yenidenBaglaniyor ? 'Yeniden bağlanıyor…' : 'Yayını durdur'}<b class="obs-yayin-sure">${y.baslangic ? obsSureYaz(Date.now() - obsFark - y.baslangic) : ''}</b></button>`
    : `<button class="obs-yayin" data-obs-yayin="baslat" ${ySur ? 'disabled' : ''}>${ikon('radio', 15)}${y.durum === 'basliyor' ? 'Başlıyor…' : 'Yayını başlat'}</button>`;
  const kSure = k.duraklatildi ? (k.sure || 0) : k.baslangic ? Date.now() - obsFark - k.baslangic : 0;
  const kDug = k.aktif || k.durum === 'duruyor'
    ? `<button class="obs-kayit aktif${k.duraklatildi ? ' durdu' : ''}${obsDurdurOnay === 'kayit' ? ' onay' : ''}" data-obs-kayit="durdur" ${kSur ? 'disabled' : ''}><i></i>${obsDurdurOnay === 'kayit' ? 'Durdurmak için tekrar tıkla' : 'Kaydı durdur'}<b class="obs-kayit-sure">${obsSureYaz(kSure)}</b></button>
       <button class="obs-kucuk" data-obs-kayit="duraklat" title="${k.duraklatildi ? 'Devam et' : 'Duraklat'}" aria-label="${k.duraklatildi ? 'Kayda devam et' : 'Kaydı duraklat'}">${ikon(k.duraklatildi ? 'play' : 'pause', 15)}</button>`
    : `<button class="obs-kayit" data-obs-kayit="baslat" ${kSur ? 'disabled' : ''}>${ikon('circle-dot', 15)}${k.durum === 'basliyor' ? 'Başlıyor…' : 'Kaydı başlat'}</button>`;
  let olcum = '<span class="obs-olcum soluk">Ölçülüyor…</span>';
  if (s) {
    const h = o.hedefFps || 0, fpsS = h && s.fps < h * 0.75 ? 'o-kotu' : h && s.fps < h * 0.95 ? 'o-uyari' : '';
    const cpuS = s.cpu >= 90 ? 'o-kotu' : s.cpu >= 70 ? 'o-uyari' : '';
    const drop = s.render.atlanan + s.cikti.atlanan + (s.ag ? s.ag.atlanan : 0), dropS = s.yeniKayip ? 'o-kotu' : drop ? 'o-uyari' : '';
    const dropBaslik = `Görüntü oluşturma: ${s.render.atlanan} · Kodlama: ${s.cikti.atlanan}${s.ag ? ` · Ağ: ${s.ag.atlanan}` : ''}`;
    olcum = `<span class="obs-olcum ${fpsS}" title="Hedef: ${h || '?'} FPS"><b>${Math.round(s.fps)}</b> FPS</span><span class="obs-olcum ${cpuS}">CPU <b>%${s.cpu.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}</b></span><span class="obs-olcum ${dropS}" title="${esc(dropBaslik)}">Drop: <b>${drop.toLocaleString('tr-TR')}</b></span>`;
  }
  // düğmeler yalnızca durumları değişince yeniden çizilir (2 sn'lik ölçüm güncellemesi tıklamayı bölmesin)
  const imza = [y.aktif, y.durum, y.yenidenBaglaniyor, !!y.baslangic, k.aktif, k.durum, k.duraklatildi, obsDurdurOnay].join('|');
  const olc = el.querySelector('.obs-olcumler');
  if (olc && el.dataset.imza === imza) { olc.innerHTML = olcum; return; }
  el.dataset.imza = imza;
  el.innerHTML = `<div class="obs-bar-sol">${ikon('radio', 16)}<b>OBS</b></div>${yDug}${kDug}<div class="obs-olcumler">${olcum}</div>`;
}
setInterval(() => {
  const o = durum.obsCanli; if (!o || o.kod !== 'bagli') return;
  if (o.yayin && o.yayin.baslangic) document.querySelectorAll('.obs-yayin-sure').forEach(y => { y.textContent = obsSureYaz(Date.now() - obsFark - o.yayin.baslangic); });
  if (o.kayit && o.kayit.baslangic && !o.kayit.duraklatildi) document.querySelectorAll('.obs-kayit-sure').forEach(k => { k.textContent = obsSureYaz(Date.now() - obsFark - o.kayit.baslangic); });
}, 1000);
// olaylar
document.addEventListener('click', async e => {
  const t = e.target;
  const oa = t.closest('[data-obs-kaynak-ayar]'); if (oa) { obsKaynakSec(Number(oa.dataset.obsKaynakAyar)); return; }
  const sec = t.closest('[data-obs-kaynak-sec]'); if (sec && !t.closest('button')) { obsKaynakSec(Number(sec.dataset.obsKaynakSec)); return; }
  if (t.closest('#obsOzellik [data-oa-kapat]')) { obsOzellikAcik = false; obsStudyoCiz(); return; }
  if (t.closest('[data-oa-kapat]')) { obsSec = null; obsDetay = null; obsSahneCiz(); return; }
  if (t.closest('.obs-kutular') && !t.closest('.obs-kutu') && Date.now() - obsSurukBitti > 400) { obsSec = null; obsDetay = null; obsSahneCiz(); return; }
  const oy = t.closest('[data-oa-yer]'); if (oy) { obsDuzenle(oy.dataset.oaYer === 'yansit' ? { obsPencere: 'yansit' } : { yer: oy.dataset.oaYer }); return; }
  const od = t.closest('[data-oa-dosya]'); if (od) { obsAyarDosya.dataset.k = od.dataset.oaDosya; obsAyarDosya.accept = od.dataset.oaDosya === 'local_file' ? 'video/*' : 'image/*'; obsAyarDosya.value = ''; obsAyarDosya.click(); return; }
  const oe = t.closest('[data-oa-eylem]');
  if (oe && obsDetay) {
    const ey = oe.dataset.oaEylem;
    if (ey === 'gozat') obsKomut('kaynak', { sahne: obsSec.sahne, id: obsSec.id, acik: !obsDetay.acik });
    else if (ey === 'kilit') obsDuzenle({ kilit: !obsDetay.kilitli });
    else if (ey === 'yukari' || ey === 'asagi') obsDuzenle({ sira: ey });
    else if (ey === 'ozellik' || ey === 'filtre') { obsDuzenle({ obsPencere: ey }, true); kaydedildiGoster(ey === 'ozellik' ? 'Özellik penceresi OBS\'te açıldı' : 'Filtre penceresi OBS\'te açıldı'); }
    if (ey === 'gozat') setTimeout(() => obsSec && obsKomut('kaynakDetay', { ...obsSec }), 250);
    return;
  }
  const ss = t.closest('[data-obs-sahne-sil]'); if (ss) { if (await onay(`"${ss.dataset.obsSahneSil}" sahnesi OBS'ten silinsin mi? İçindeki kaynaklar diğer sahnelerde kullanılıyorsa orada kalır.`)) obsKomut('sahneSil', { ad: ss.dataset.obsSahneSil }); return; }
  const ks = t.closest('[data-obs-kaynak-sil]'); if (ks) { const o = durum.obsCanli; if (await onay(`"${ks.dataset.ad}" bu sahneden kaldırılsın mı?`)) obsKomut('kaynakSil', { sahne: o.secili || o.aktif, id: Number(ks.dataset.obsKaynakSil) }); return; }
  const sh = t.closest('[data-obs-sahne]'); if (sh) { obsKomut('sahne', { sahne: sh.dataset.obsSahne }); return; }
  const ky = t.closest('[data-obs-kaynak]'); if (ky) { const o = durum.obsCanli; obsKomut('kaynak', { sahne: o.secili || o.aktif, id: Number(ky.dataset.obsKaynak), acik: ky.dataset.acik !== '1' }); return; }
  const su = t.closest('[data-obs-sustur]'); if (su) { obsKomut('sustur', { ad: su.dataset.obsSustur }); return; }
  const sb = t.closest('[data-obs-sabit]'); if (sb) { obsKomut('sesTercih', { ad: sb.dataset.obsSabit, sabit: sb.dataset.d === '1' }); return; }
  const gz = t.closest('[data-obs-gizle]'); if (gz) { obsKomut('sesTercih', { ad: gz.dataset.obsGizle, gizli: gz.dataset.d === '1' }); return; }
  const yb = t.closest('[data-obs-yayin], [data-obs-kayit]');
  if (yb) {
    const tur = yb.dataset.obsYayin ? 'yayin' : 'kayit', eylem = yb.dataset.obsYayin || yb.dataset.obsKayit;
    if (eylem === 'durdur' && obsDurdurOnay !== tur) {   // yanlışlıkla durdurmaya karşı: 2 sn içinde ikinci tık
      obsDurdurOnay = tur; obsBarCiz();
      clearTimeout(obsBarCiz.z); obsBarCiz.z = setTimeout(() => { obsDurdurOnay = null; obsBarCiz(); }, 2000);
      return;
    }
    obsDurdurOnay = null; clearTimeout(obsBarCiz.z);
    obsKomut(tur, { eylem }); return;
  }
  const b = t.closest('[data-obs]'); if (!b) return;
  if (b.dataset.obs === 'ayar') obsBaglantiPenceresi();
  if (b.dataset.obs === 'kaynakEkle') obsKaynakPenceresi();
  if (b.dataset.obs === 'sahneEkle') pencere('Yeni sahne', `<div class="bp-kutu"><label for="obsSahneAd">Sahnenin adı</label><input id="obsSahneAd" maxlength="80" placeholder="Ör. Oyun, Sohbet, Kamera" data-cevirme></div>`, () => { const a = $('obsSahneAd').value.trim(); if (!a) { hataGoster('Sahne adı yaz.'); return false; } obsKomut('sahneEkle', { ad: a }); }, false);
  if (b.dataset.obs === 'gizliGoster') { obsGizliGoster = !obsGizliGoster; obsSesCiz(); }
  if (b.dataset.obs === 'kapat') entIslem('kaydet', 'obs', { acik: false });
});
document.addEventListener('change', e => { if (e.target.matches('.obs-sahne-sec')) obsKomut('sec', { sahne: e.target.value }); });
document.addEventListener('submit', e => {
  if (!e.target.matches('form.obs-form')) return;
  e.preventDefault();
  const f = e.target, veri = { adres: f.adres.value.trim(), acik: true };
  if (f.sifre.value) veri.sifre = f.sifre.value;
  entIslem('kaydet', 'obs', veri); obsAyarAcik = false;
  if (f.closest('#botPerde')) $('botPerde').classList.add('gizli');
  kaydedildiGoster('OBS\'e bağlanılıyor…');
});
// ses kaydırıcısı: sürüklerken 60 ms'de bir gönder, bırakınca son değeri kesin gönder
document.addEventListener('input', e => {
  const r = e.target.closest('[data-obs-seviye]'); if (!r) return;
  obsSurukle = r.dataset.obsSeviye;
  const v = Number(r.value); r.style.setProperty('--d', v + '%');
  const out = r.closest('.obs-ses').querySelector('output'); if (out && !r.closest('.obs-ses').classList.contains('sessiz')) out.textContent = v + '%';
  const s = (durum.obsCanli.ses || []).find(x => x.ad === obsSurukle); if (s) s.seviye = v;
  const simdi = Date.now();
  if (simdi - obsSonSeviye >= 60) { obsSonSeviye = simdi; obsKomut('seviye', { ad: obsSurukle, yuzde: v }); }
});
document.addEventListener('change', e => {
  const r = e.target.closest('[data-obs-seviye]'); if (!r) return;
  obsKomut('seviye', { ad: r.dataset.obsSeviye, yuzde: Number(r.value) });
  obsSurukle = null; setTimeout(obsSesCiz, 120);
});

// ---------- Overlay düzeni: sürükle-bırak yerleşim editörü ----------
// Önizleme, OBS'teki ana overlay'in kendisidir (/demo/overlay?duzen=1). Kutuların yeri ondan ölçülür, değişiklik anında
// önizlemeye ve OBS'e gider; ayarlarla birlikte kaydedilir (bulut eşitlemesi dahil).
const OD_KAYNAK = Math.random().toString(36).slice(2);
const OD_DISARIDA = ['yayin-ekrani', 'jenerik', 'magaza'];   // tam ekran ya da görünmez: taşınmaz
// içi boşken (bildirim gelmemişken) kutunun kaplayacağı yaklaşık yer
const OD_BOY = { uyarilar: [760, 190], 'chat-kutusu': [420, 520], shoutout: [620, 170], tts: [700, 130], anket: [520, 320], cekilis: [560, 260], 'hype-treni': [700, 120], 'sabit-mesaj': [620, 130], aktivite: [380, 300], etiketler: [420, 90], izleyici: [260, 80], subathon: [520, 130], 'emoji-kombo': [300, 160], 'spotify-calan': [460, 110], 'kamera-cercevesi': [480, 270], kupa: [420, 160] };
const OD_TEST = {
  uyarilar: ['Test bildirimi', () => gonder({ t: 'kickOlayTest', tip: 'takip', ev: { name: 'Chatpark' } })],
  'chat-kutusu': ['Test mesajı', () => gonder({ t: 'testChat', name: 'testizleyici', text: 'Overlay düzeni denemesi 👋' })],
  'emoji-kombo': ['Test emojisi', () => { for (let i = 0; i < 4; i++) setTimeout(() => gonder({ t: 'testChat', name: 'izleyici' + i, text: '🔥🔥🔥' }), i * 150); }],
  aktivite: ['Test olayı', () => gonder({ t: 'kickOlayTest', tip: 'takip', ev: { name: 'Chatpark' } })],
  etiketler: ['Test olayı', () => gonder({ t: 'kickOlayTest', tip: 'sub', ev: { names: ['Chatpark'], gifter: null, adet: 1 } })]
};
let odY = {}, odSecili = null, odSurukle = null, odZaman = null, odGonderZaman = 0, odGonderBekle = null, odIzgara = true;
const odOyunlar = () => (durum.games || []).filter(g => g.widget && g.enabled && !OD_DISARIDA.includes(g.id));
const odCerceve = () => $('odCerceve'), odPencere = () => { try { return odCerceve().contentWindow; } catch (e) { return null; } };
function odAc() {
  odY = JSON.parse(JSON.stringify(durum.overlayLayout || {}));
  $('odAdres').textContent = durum.overlayUrl || `http://localhost:${durum.port || 3939}/overlay`;
  const f = odCerceve(); if (!f.getAttribute('src')) f.src = '/demo/overlay?duzen=1&onizleme=1';
  odOlcekle(); odListeCiz();
  if ($('odArkaSec').checked) obsOnizlemeIste();
  clearInterval(odZaman); odZaman = setInterval(() => { if (!odSurukle) odKutularCiz(); }, 400);
}
function odKapat() { clearInterval(odZaman); odZaman = null; const f = odCerceve(); if (f) f.removeAttribute('src'); }
function odOlcekle() { const t = $('odTuval'); if (!t || !t.clientWidth) return; const o = t.clientWidth / 1920; odCerceve().style.transform = `scale(${o})`; t.style.setProperty('--o', o); odKutularCiz(); }
new ResizeObserver(odOlcekle).observe($('odTuval'));
const odOlcek = () => ($('odTuval').clientWidth || 1920) / 1920;
// kutunun 1920×1080'deki yeri: önizlemede ölçülen, yoksa ayara göre tahmin
function odKutu(g) {
  const y = odY[g.id], W = window.ChatparkWidget, w = odPencere();
  const sc = y ? Number(y.scale) || 1 : Number(g.settings && g.settings.boyut) || 1;
  let el = null;
  try { const l = w && w.ChatparkWidget ? w.ChatparkWidget.yerOgeleri() : []; el = (l.find(o => o.id === g.id && o.el.getBoundingClientRect().width > 4) || l.find(o => o.id === g.id) || {}).el; } catch (e) { el = null; }
  const r = el && el.getBoundingClientRect();
  if (r && r.width > 4 && r.height > 4) return { x: r.left, y: r.top, w: r.width, h: r.height, sc, olculdu: true };
  const [bw, bh] = OD_BOY[g.id] || [420, 140], ww = bw * sc, hh = bh * sc;
  if (y) return { x: y.x, y: y.y, w: ww, h: hh, sc };
  if (g.id === 'uyarilar') return { x: (1920 - ww) / 2, y: (1080 - hh) / 2, w: ww, h: hh, sc };
  const S = g.settings || {}, k = S.konum || 'sol-alt', b = Number(S.kenar ?? 40);
  const x = /sol/.test(k) ? b : /sag/.test(k) ? 1920 - b - ww : (1920 - ww) / 2;
  const yy = /ust/.test(k) ? b : /alt/.test(k) ? 1080 - b - hh : (1080 - hh) / 2;
  return { x, y: yy, w: ww, h: hh, sc };
}
function odKutularCiz() {
  const k = $('odKatman'); if (!k || sayfa !== 'obs') return;
  const o = odOlcek(), l = odOyunlar();
  k.innerHTML = l.map(g => {
    const b = odKutu(g), y = odY[g.id] || {};
    const cls = ['od-kutu', g.id === odSecili ? 'secili' : '', y.visible === false ? 'gizli' : '', y.locked ? 'kilitli' : '', b.olculdu ? '' : 'tahmini', b.y < 40 ? 'ust-kenar' : ''].filter(Boolean).join(' ');
    return `<div class="${cls}" data-od="${g.id}" style="left:${b.x * o}px;top:${b.y * o}px;width:${b.w * o}px;height:${b.h * o}px;z-index:${(Number(y.zIndex) || 10) + 10}">
      <span class="od-ad">${y.locked ? ikon('lock', 11) : ''}${esc(g.name)}</span>
      ${!y.locked && g.id === odSecili ? ['nw', 'ne', 'sw', 'se'].map(c => `<i class="od-tut ${c}" data-tut="${c}"></i>`).join('') : ''}</div>`;
  }).join('') + '<i class="od-kilavuz dikey gizli"></i><i class="od-kilavuz yatay gizli"></i>';
  odSeciliBilgi();
}
const odListeEl = $('odListe');   // Kaynaklar listesinde Chatpark kaynağının altına taşınır
function odListeCiz() {
  const el = odListeEl; if (!el) return;
  const l = odOyunlar().slice().sort((a, b) => (Number((odY[b.id] || {}).zIndex) || 10) - (Number((odY[a.id] || {}).zIndex) || 10));
  el.innerHTML = `<div class="od-satirlar">${l.length ? l.map(g => { const y = odY[g.id] || {}, t = OD_TEST[g.id]; return `<div class="od-satir${g.id === odSecili ? ' secili' : ''}${y.visible === false ? ' kapali' : ''}" data-od-sec="${g.id}">
      ${ikon(g.ikon || 'layers', 16)}<b>${esc(g.name)}</b>
      <span class="od-arac">
        <button class="sade" data-od-is="gorunur" data-id="${g.id}" title="${y.visible === false ? 'Göster' : 'Gizle'}" aria-label="${esc(g.name)}: ${y.visible === false ? 'göster' : 'gizle'}">${ikon(y.visible === false ? 'eye-off' : 'eye', 15)}</button>
        <button class="sade${y.locked ? ' acik' : ''}" data-od-is="kilit" data-id="${g.id}" title="${y.locked ? 'Kilidi aç' : 'Kilitle'}" aria-label="${esc(g.name)}: ${y.locked ? 'kilidi aç' : 'kilitle'}">${ikon(y.locked ? 'lock' : 'lock-open', 15)}</button>
        <button class="sade" data-od-is="one" data-id="${g.id}" title="Öne al" aria-label="${esc(g.name)}: öne al">${ikon('arrow-up', 15)}</button>
        <button class="sade" data-od-is="arkaya" data-id="${g.id}" title="Arkaya al" aria-label="${esc(g.name)}: arkaya al">${ikon('arrow-down', 15)}</button>
      </span>
      </div>`; }).join('')
      : `<button type="button" class="od-bos" data-obs-st="widgetEkle">${ikon('plus', 13)}Widget ekle</button>`}</div>
`;
  odSeciliBilgi();
}
function odSeciliBilgi() {
  const el = $('odSeciliBilgi'); if (!el) return;
  const id = odoId || odSecili, g = odOyunlar().find(x => x.id === id);
  if (!g) { el.innerHTML = ''; return; }
  const b = odKutu(g), y = odY[g.id] || {}, t = OD_TEST[g.id];
  const odak = document.activeElement;
  if (odak && el.contains(odak) && odak.matches('input') && el.dataset.id === id) { el.querySelectorAll('[data-od-sayi]').forEach(i => { if (i !== odak) i.value = Math.round(i.dataset.odSayi === 'scale' ? (y.scale || b.sc) * 100 : b[i.dataset.odSayi]); }); return; }
  el.dataset.id = id;
  const sayi = (k, v, a, ek = '') => `<label>${k}<input type="number" data-od-sayi="${a}" value="${Math.round(v)}" step="1"${ek}></label>`;
  const hiza = [['sol-ust', 'arrow-up-left'], ['ust', 'arrow-up'], ['sag-ust', 'arrow-up-right'], ['sol', 'arrow-left'], ['orta', 'crosshair'], ['sag', 'arrow-right'], ['sol-alt', 'arrow-down-left'], ['alt', 'arrow-down'], ['sag-alt', 'arrow-down-right']];
  el.innerHTML = `<div class="od-sayilar">${sayi('X', b.x, 'x')}${sayi('Y', b.y, 'y')}${sayi('Ölçek %', (y.scale || b.sc) * 100, 'scale', ' min="20" max="400"')}</div>
    <div class="odo-satir"><div class="odo-hiza" role="group" aria-label="Ekrana hizala">${hiza.map(([h, i]) => `<button type="button" data-od-hiza="${h}" title="Hizala: ${h.replace('-', ' ')}" aria-label="Hizala: ${h.replace('-', ' ')}">${ikon(i, 13)}</button>`).join('')}</div>
      <div class="odo-dugmeler">
        <button type="button" class="kucuk-buton${y.visible === false ? ' acik' : ''}" data-od-is="gorunur" data-id="${g.id}">${ikon(y.visible === false ? 'eye-off' : 'eye', 14)}${y.visible === false ? 'Gizli' : 'Görünür'}</button>
        <button type="button" class="kucuk-buton${y.locked ? ' acik' : ''}" data-od-is="kilit" data-id="${g.id}">${ikon(y.locked ? 'lock' : 'lock-open', 14)}${y.locked ? 'Kilitli' : 'Kilitle'}</button>
        ${t ? `<button type="button" class="kucuk-buton" data-od-is="test" data-id="${g.id}">${ikon('zap', 14)}${esc(t[0])}</button>` : ''}
        <button type="button" class="kucuk-buton" data-od-is="yerSifirla" data-id="${g.id}"${odY[g.id] ? '' : ' disabled title="Henüz taşınmadı"'}>${ikon('rotate-ccw', 14)}Varsayılan yer</button>
      </div></div>`;
}
// ---------- widget özellikleri: çift tıklayınca sağda açılan panel (OBS'teki özellikler penceresi gibi) ----------
// Widget'ın kendi ayar formu (sekmeler + alanlar) panele taşınır; kapanınca yerine döner.
let odoId = null;
const odoYer = { sekme: null, ayar: null };
function odOzellikAc(id) {
  const g = odOyunlar().find(x => x.id === id) || (durum.games || []).find(x => x.id === id); if (!g) return;
  if (obsSec || obsOzellikAcik) { obsSec = null; obsDetay = null; obsOzellikAcik = false; obsStudyoCiz(); }
  odSecili = id; odoId = id; seciliOyun = id;
  const sl = $('sekmeListe'), oa = $('oyunAyarlar');
  if (!odoYer.sekme) { odoYer.sekme = sl.parentElement; odoYer.ayar = oa.parentElement; }
  document.querySelector('#odOzellik .odo-sekme-yer').appendChild(sl);
  document.querySelector('#odOzellik .odo-ayar-yer').appendChild(oa);
  $('odoAd').textContent = g.name; $('odoIk').innerHTML = ikon(g.ikon || 'layers', 18);
  oyunSayfasi(id); odSeciliBilgi();
  $('odOzellik').classList.remove('gizli');
  odListeCiz(); odKutularCiz();
}
function odOzellikKapat() {
  if (!odoId) return;
  odoId = null;
  $('odOzellik').classList.add('gizli');
  if (odoYer.sekme) { odoYer.sekme.prepend($('sekmeListe')); odoYer.ayar.appendChild($('oyunAyarlar')); }
  if (sayfa !== 'oyun') seciliOyun = null;
}
$('odoKapat').onclick = odOzellikKapat;
$('odoSayfa').onclick = () => { const id = odoId; odOzellikKapat(); sayfaAc('oyun', id); };
$('odOzellik').addEventListener('click', e => {
  const h = e.target.closest('[data-od-hiza]');
  if (h && odoId) {
    const g = odOyunlar().find(x => x.id === odoId), y = odKayit(odoId); if (!g || y.locked) return;
    const b = odKutu(g), W = 1920, H = 1080, m = 24, k = h.dataset.odHiza;
    y.x = Math.round(k.includes('sol') ? m : k.includes('sag') ? W - b.w - m : (W - b.w) / 2);
    y.y = Math.round(k.includes('ust') ? m : k.includes('alt') ? H - b.h - m : (H - b.h) / 2);
    odUygula(true); odKutularCiz(); odSeciliBilgi(); return;
  }
  odDugme(e);
});
$('odOzellik').addEventListener('change', odSayiDegisti);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && odoId && sayfa === 'obs' && $('botPerde').classList.contains('gizli') && !bmEl) odOzellikKapat(); });
// bir öğenin kaydı yoksa şu anki yerinden oluştur
function odKayit(id) {
  if (!odY[id]) { const g = odOyunlar().find(x => x.id === id); const b = odKutu(g); odY[id] = { x: Math.round(b.x), y: Math.round(b.y), scale: Math.round(b.sc * 1000) / 1000, visible: true, locked: false, zIndex: 10 }; }
  return odY[id];
}
// önizlemeye anında uygula, sunucuya en fazla 80 ms'de bir gönder (son değer kaybolmaz)
function odUygula(hemen) {
  const w = odPencere();
  try { if (w && w.document) { w.CHATPARK_YERLESIM = JSON.parse(JSON.stringify(odY)); w.document.querySelectorAll('#katman > [data-widget]').forEach(k => { const y = odY[k.dataset.widget] || {}; k.style.zIndex = Number.isFinite(Number(y.zIndex)) ? String(y.zIndex) : ''; k.classList.toggle('cp-soluk', y.visible === false); }); w.ChatparkWidget && w.ChatparkWidget.yerlesimUygula(); } } catch (e) { /* önizleme hazır değil */ }
  const gonderNow = () => { odGonderZaman = Date.now(); durum.overlayLayout = JSON.parse(JSON.stringify(odY)); gonder({ t: 'yerlesim', yerlesim: odY, kaynak: OD_KAYNAK }); };
  clearTimeout(odGonderBekle);
  if (hemen || Date.now() - odGonderZaman > 40) gonderNow(); else odGonderBekle = setTimeout(gonderNow, 40);
}
// yapışma: 10 px ızgara + kenarlara ve merkeze yaklaşınca
function odYapis(x, y, w, h, serbest) {
  const kil = { x: null, y: null };
  if (serbest) return { x, y, kil };
  const esik = 14;
  const dene = (v, boy, tam, eksen) => {
    for (const [hedef, cizgi] of [[0, 0], [(tam - boy) / 2, tam / 2], [tam - boy, tam]]) if (Math.abs(v - hedef) <= esik) { kil[eksen] = cizgi; return hedef; }
    return odIzgara ? Math.round(v / 10) * 10 : v;
  };
  return { x: dene(x, w, 1920, 'x'), y: dene(y, h, 1080, 'y'), kil };
}
function odKilavuz(kil) {
  const o = odOlcek(), d = document.querySelector('.od-kilavuz.dikey'), y = document.querySelector('.od-kilavuz.yatay');
  if (d) { d.classList.toggle('gizli', kil.x == null); if (kil.x != null) d.style.left = kil.x * o + 'px'; }
  if (y) { y.classList.toggle('gizli', kil.y == null); if (kil.y != null) y.style.top = kil.y * o + 'px'; }
}
$('odKatman').addEventListener('pointerdown', e => {
  if (e.button !== 0) return;   // sağ tık: menü kendi seçer
  const k = e.target.closest('[data-od]'); if (!k) { odSecili = null; odKutularCiz(); odListeCiz(); return; }
  const id = k.dataset.od, g = odOyunlar().find(x => x.id === id); if (!g) return;
  if (odCiftTik(id)) { e.preventDefault(); odOzellikAc(id); return; }
  if (obsSec) { obsSec = null; obsDetay = null; obsOzellikAcik = false; obsStudyoCiz(); }
  if (odSecili !== id) { odSecili = id; odListeCiz(); }
  if ((odY[id] || {}).locked) { odKutularCiz(); return; }
  e.preventDefault();
  const b = odKutu(g), y = odKayit(id), tut = e.target.dataset.tut || null;
  odSurukle = { id, tut, mx: e.clientX, my: e.clientY, x0: b.x, y0: b.y, w0: b.w, h0: b.h, s0: y.scale, taban: b.w / (y.scale || 1) };
  odKutularCiz();
  $('odKatman').setPointerCapture(e.pointerId);
});
$('odKatman').addEventListener('pointermove', e => {
  const s = odSurukle; if (!s) return;
  const o = odOlcek(), dx = (e.clientX - s.mx) / o, dy = (e.clientY - s.my) / o, y = odY[s.id];
  let x = s.x0, yy = s.y0, w = s.w0, h = s.h0;
  if (!s.tut) { x += dx; yy += dy; }
  else {
    // köşeden boyutlandırma: en-boy oranı korunur, karşı köşe sabit kalır
    const sag = /e/.test(s.tut), alt = /s/.test(s.tut);
    const yeniW = Math.max(40, s.w0 + (sag ? dx : -dx));
    const sc = Math.min(4, Math.max(0.2, Math.round(s.s0 * (yeniW / s.w0) * 100) / 100));
    w = s.taban * sc; h = s.h0 * (sc / s.s0); y.scale = sc;
    if (!sag) x = s.x0 + s.w0 - w; if (!alt) yy = s.y0 + s.h0 - h;
  }
  const yp = s.tut ? { x, y: yy, kil: { x: null, y: null } } : odYapis(x, yy, w, h, e.shiftKey);
  y.x = Math.round(yp.x); y.y = Math.round(yp.y);
  const k = document.querySelector(`.od-kutu[data-od="${s.id}"]`);
  if (k) Object.assign(k.style, { left: y.x * o + 'px', top: y.y * o + 'px', width: w * o + 'px', height: h * o + 'px' });
  odKilavuz(yp.kil); odUygula();
});
const odBirak = () => { if (!odSurukle) return; odSurukle = null; odKilavuz({}); odUygula(true); setTimeout(odKutularCiz, 60); };
$('odKatman').addEventListener('pointerup', odBirak);
$('odKatman').addEventListener('pointercancel', odBirak);
document.addEventListener('keydown', e => {
  if (sayfa !== 'obs' || !odSecili || obsSec || e.ctrlKey || e.metaKey || e.altKey || !$('botPerde').classList.contains('gizli') || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return;
  const ad = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!ad) return;
  const y = odKayit(odSecili); if (y.locked) return;
  e.preventDefault(); const n = e.shiftKey ? 10 : 1; y.x += ad[0] * n; y.y += ad[1] * n; odUygula(); odKutularCiz();
});
function odDugme(e) {
  const b = e.target.closest('[data-od-is]');
  if (b) {
    const id = b.dataset.id, is = b.dataset.odIs;
    if (is === 'test') { OD_TEST[id] && OD_TEST[id][1](); kaydedildiGoster('Test gönderildi: önizlemede ve OBS\'te görünür'); return true; }
    if (is === 'yerSifirla') { delete odY[id]; odUygula(true); odListeCiz(); setTimeout(() => { odKutularCiz(); odSeciliBilgi(); }, 80); return true; }
    const y = odKayit(id);
    if (is === 'gorunur') y.visible = y.visible === false;
    if (is === 'kilit') y.locked = !y.locked;
    if (is === 'one' || is === 'arkaya') {
      const z = Object.entries(odY).filter(([k]) => k !== id).map(([, v]) => Number(v.zIndex) || 10);
      y.zIndex = is === 'one' ? Math.max(10, ...z) + 1 : Math.min(10, ...z) - 1;
    }
    odUygula(true); odListeCiz(); odKutularCiz(); odSeciliBilgi(); return true;
  }
}
odListeEl.addEventListener('click', e => {
  if (odDugme(e)) return;
  const s = e.target.closest('[data-od-sec]'); if (!s) return;
  const id = s.dataset.odSec;
  if (odCiftTik(id)) { odOzellikAc(id); return; }
  odSecili = id; if (odoId && odoId !== odSecili) odOzellikKapat();
  // satırları baştan çizme (çift tıklama aynı satıra gelsin): yalnızca seçimi değiştir
  odListeEl.querySelectorAll('[data-od-sec]').forEach(r => r.classList.toggle('secili', r.dataset.odSec === id));
  odKutularCiz();
});
// çift tıklama: aynı öğeye 400 ms içinde ikinci tık (satırlar ve kutular arada yeniden çizilebildiği için elle sayılır)
let odSonTik = { id: null, z: 0 };
function odCiftTik(id) { const n = Date.now(), c = odSonTik.id === id && n - odSonTik.z < 400; odSonTik = c ? { id: null, z: 0 } : { id, z: n }; return c; }
function odSayiDegisti(e) {
  const id = odoId || odSecili;
  const i = e.target.closest('[data-od-sayi]'); if (!i || !id) return;
  const y = odKayit(id), v = Number(i.value);
  if (!Number.isFinite(v)) return;
  if (i.dataset.odSayi === 'scale') y.scale = Math.min(4, Math.max(0.2, v / 100)); else y[i.dataset.odSayi] = Math.round(v);
  odUygula(true); odKutularCiz();
}
$('odKopyala').onclick = () => navigator.clipboard.writeText($('odAdres').textContent).then(() => kaydedildiGoster('Overlay adresi kopyalandı')).catch(() => hataGoster('Kopyalanamadı'));
$('odSifirla').onclick = async () => { if (!await onay('Bütün öğeler widget ayarlarındaki eski yerlerine dönsün mü?')) return; odY = {}; odSecili = null; odUygula(true); odListeCiz(); setTimeout(odKutularCiz, 80); };
$('odIzgara').onchange = e => { odIzgara = e.target.checked; };
$('odArkaSec').onchange = e => { if (e.target.checked) obsOnizlemeIste(); else $('odArkaResim').classList.add('gizli'); };
function odUzaktan(m) {   // başka bir pencereden (ör. ayrı panel) gelen değişiklik
  durum.overlayLayout = m.yerlesim || {};
  if (m.kaynak === OD_KAYNAK || odSurukle) return;
  odY = JSON.parse(JSON.stringify(durum.overlayLayout));
  if (sayfa === 'obs') { odListeCiz(); odKutularCiz(); }
}

// ---------- Yayın ekranları: düzenleme sayfası ----------
// Solda gruplu ayarlar (seçili ekran + tüm ekranlar), sağda canlı önizleme. Her değişiklik anında kaydedilir.
// ---------- Temalar: galeri + ekranlar, oyun içi katmanlar, widget'lar, uyarılar ----------
let tmSekme = 'galeri', tmKat = 'hepsi', tmSecili = null, tmFontYuklendi = false;
const TM_BOLUM = [['ekranlar', 'Ekranlar', 'monitor-play'], ['katmanlar', 'Oyun içi katmanlar', 'layers'], ['widgetlar', "Widget'lar", 'layout-dashboard'], ['uyarilar', 'Uyarılar', 'bell']];
const TM_PARCA_AD = {
  'yayin-ekrani': ['Yayın ekranları', 'monitor-play', 'Başlıyor, Kısa bir ara, Bitti, Sohbet, Teknik sorun'],
  'kamera-cercevesi': ['Kamera çerçevesi', 'camera', 'Kameranın etrafında çerçeve ve isim etiketi'],
  'bilgi-bandi': ['Bilgi bandı', 'panel-bottom', 'Kanal adı, son takipçi ve abone, sosyal medya, saat'],
  etiketler: ['Etkinlik etiketleri', 'tags', 'Son takipçi, son abone, son hediye'],
  'chat-kutusu': ['Chat Overlay', 'message-square', 'Sohbet mesajları ekranda'],
  'takipci-hedefi': ['Takipçi hedefi', 'user-plus', 'İlerleme çubuğuyla takipçi hedefi'],
  'abone-hedefi': ['Abone hedefi', 'star', 'İlerleme çubuğuyla abone hedefi'],
  aktivite: ['Aktivite akışı', 'activity', 'Son takip, abone, hediye ve raid listesi'],
  uyarilar: ['Uyarılar', 'bell', 'Takip, abone, hediye, raid uyarıları']
};
const TM_PARCALAR = { katmanlar: ['kamera-cercevesi', 'bilgi-bandi', 'etiketler'], widgetlar: ['chat-kutusu', 'takipci-hedefi', 'abone-hedefi', 'aktivite'] };
const TM_HIZLI = { 'kamera-cercevesi': ['stil', 'Çerçeve stili'], 'bilgi-bandi': ['stil', 'Bant stili'], etiketler: ['etTema', 'Tema'], 'chat-kutusu': ['chatTema', 'Tema'], aktivite: ['akTema', 'Tema'], 'takipci-hedefi': ['hedefStil', 'Stil'], 'abone-hedefi': ['hedefStil', 'Stil'] };
const tmKatAd = k => ((durum.temaKategori || []).find(x => x[0] === k) || [k, k])[1];
const tmIzliyor = id => (((durum.tema || {}).izle) || {})[id] !== false;
function tmFontlar() {
  if (tmFontYuklendi || !durum.temalar) return; tmFontYuklendi = true;
  const aile = [...new Set(durum.temalar.flatMap(t => [t.f, t.g]))].filter(f => f && f !== 'Inter');
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?' + aile.map(f => 'family=' + encodeURIComponent(f).replace(/%20/g, '+')).join('&') + '&display=swap';
  document.head.appendChild(l);
}
// tema kartlarındaki küçük önizleme: başlıyor ekranı + kamera çerçevesi + chat + bilgi bandı
function tmMock(t, buyuk) {
  const v = `--r:${t.r};--r2:${t.r2};--z:${t.z};--y:${t.y};--f:'${t.f}';--g:'${t.g}';--ko:${Math.min(t.ko, 18)}px`;
  return `<div class="tm-mock d-${t.d} c-${t.c} b-${t.b} ch-${t.ch}${buyuk ? ' buyuk' : ''}${t.hz === 'orta' ? ' orta' : ''}" style="${v}" aria-hidden="true">
    <div class="tm-m-zemin"></div>
    <div class="tm-m-yazi"><small>BUGÜN</small><b>YAYIN<br>BAŞLIYOR</b><span>05:00</span></div>
    <div class="tm-m-cam"></div>
    <div class="tm-m-chat"><p><b>deniz</b> selam!</p><p><b>elif</b> hype 🔥</p><p><b>mert</b> GG</p></div>
    <div class="tm-m-bant"><b>kanaladi</b><span>SON TAKİPÇİ <i>yeni_izleyici</i></span><em>21:30</em></div>
  </div>`;
}
// Yayın rengi: oyunlar, widget'lar, ekranlar ve uyarılar tek renk ayarıyla değişir
function yrCiz() {
  const k = $('yrKart'); if (!k) return;
  if (k.contains(document.activeElement) && document.activeElement.type === 'color') return;
  const y = durum.yayinRengi || { acik: false, v1: '#ffcc3d', v2: '#53fc18' };
  const hazir = [['#ffcc3d', '#53fc18'], ['#00e5ff', '#ff2bd6'], ['#ff4655', '#ece8e1'], ['#8b7bff', '#ff5fa2'], ['#4cc2ff', '#2ee6c5'], ['#ff8a3d', '#ffcc3d'], ['#53fc18', '#ffffff'], ['#ffffff', '#9aa3b5']];
  k.innerHTML = `<div class="yr-bas"><div><h3>${ikon('palette', 16)}Yayın rengi</h3><p class="aciklama">Tek bir renk seç: oyunlar, widget'lar, yayın ekranları ve uyarılar bu renge geçsin. Etkin bir temaya sahipsen onun yazı tipi ve stili kalır, yalnızca renkleri değişir. Kendi ayarında bıraktığın parçalara dokunulmaz.</p></div>
    <label class="anahtar"><input type="checkbox" id="yrAcik" ${y.acik ? 'checked' : ''}><span></span></label></div>
    <div class="yr-ic${y.acik ? '' : ' kapali'}">
      <div class="yr-renk"><label>Ana renk<input type="color" id="yrV1" value="${esc(y.v1 || '#ffcc3d')}"></label><label>İkinci renk<input type="color" id="yrV2" value="${esc(y.v2 || '#53fc18')}"></label></div>
      <div class="yr-hazir">${hazir.map(([a, b]) => `<button type="button" class="yr-cift" data-yr="${a},${b}" title="${a} · ${b}"><i style="background:${a}"></i><i style="background:${b}"></i></button>`).join('')}</div>
    </div>`;
}
function yrGonder(ek) { const y = { ...(durum.yayinRengi || { v1: '#ffcc3d', v2: '#53fc18' }), ...ek }; durum.yayinRengi = y; gonder({ t: 'yayinRengi', ...y }); kaydedildiGoster(); }
$('yrKart').addEventListener('change', e => {
  if (e.target.id === 'yrAcik') { yrGonder({ acik: e.target.checked }); yrCiz(); }
  if (e.target.id === 'yrV1' || e.target.id === 'yrV2') { e.target.blur(); yrGonder({ acik: true, v1: $('yrV1').value, v2: $('yrV2').value }); yrCiz(); }
});
$('yrKart').addEventListener('click', e => { const b = e.target.closest('[data-yr]'); if (!b) return; const [v1, v2] = b.dataset.yr.split(','); yrGonder({ acik: true, v1, v2 }); yrCiz(); });
function tmCiz(sadeceVeri) {
  yrCiz();
  const ad = (durum.temalar || []).find(x => x.id === (durum.tema || {}).aktif);
  $('tmAktif').innerHTML = ad ? `${ikon('palette', 14)}<span>Etkin tema: <b>${esc(ad.ad)}</b></span>` : '';
  document.querySelectorAll('[data-tm-sekme]').forEach(b => { b.classList.toggle('secili', b.dataset.tmSekme === tmSekme); b.setAttribute('aria-selected', b.dataset.tmSekme === tmSekme); });
  document.querySelectorAll('[data-tm-ic]').forEach(x => x.classList.toggle('gizli', x.dataset.tmIc !== tmSekme));
  if (tmSekme === 'galeri') tmGaleriCiz();
  else if (tmSekme === 'ekranlar') { if (!sadeceVeri) yeCiz(); else yeDurumCiz(); }
  else if (tmSekme === 'uyarilar') tmUyariCiz();
  else tmParcaCiz(tmSekme);
}
function tmGaleriCiz() {
  tmFontlar();
  const T = durum.temalar || [], aktif = (durum.tema || {}).aktif;
  if (!T.length) { $('tmGaleri').innerHTML = '<div class="sd-bos-sade">Yükleniyor…</div>'; return; }
  if (!tmSecili || !T.some(x => x.id === tmSecili)) tmSecili = aktif || T[0].id;
  const t = T.find(x => x.id === tmSecili);
  const kopuk = Object.keys(durum.temaParca || {}).filter(id => !tmIzliyor(id));
  const l = tmKat === 'hepsi' ? T : T.filter(x => x.k === tmKat);
  const secimler = {}; document.querySelectorAll('[data-tm-bolum]').forEach(c => { secimler[c.dataset.tmBolum] = c.checked; });
  $('tmGaleri').innerHTML = `
    <div class="tm-detay">
      <div class="tm-detay-on">${tmMock(t, true)}</div>
      <div class="tm-detay-bilgi">
        <span class="tm-kat">${esc(tmKatAd(t.k))}</span>
        <h2 style="font-family:'${esc(t.f)}', Inter, sans-serif" data-cevirme>${esc(t.ad)}</h2>
        <p>${esc(t.not)}</p>
        <div class="tm-renkler">${[t.r, t.r2, t.z, t.y].map(c => `<i style="background:${c}" title="${c}"></i>`).join('')}<span>${esc(t.f)} · ${esc(t.g)}</span></div>
        <div class="tm-bolum-bas">Neler değişsin?</div>
        <div class="tm-bolumler">${TM_BOLUM.map(([b, a, ik]) => `<label><input type="checkbox" data-tm-bolum="${b}"${secimler[b] === false ? '' : ' checked'}>${ikon(ik, 15)}<span>${esc(a)}</span></label>`).join('')}</div>
        ${kopuk.length ? `<p class="tm-not">${ikon('info', 14)}<span>Kendi ayarında bıraktığın parçalar değişmez: ${kopuk.map(id => esc(TM_PARCA_AD[id][0])).join(', ')}.</span></p>` : ''}
        <div class="tm-dugmeler"><button class="kick-buton" data-tm-uygula="${t.id}">${ikon(t.id === aktif ? 'refresh-cw' : 'check', 16)}${t.id === aktif ? 'Yeniden uygula' : 'Temayı uygula'}</button><button class="kucuk-buton" data-tm-uygula="${t.id}" data-obs="0" data-tm-obs>${ikon('clapperboard', 15)}Uygula ve OBS'e kur</button></div>
      </div>
    </div>
    <div class="tm-filtre" role="tablist">${[['hepsi', 'Tümü'], ...(durum.temaKategori || [])].map(([k, a]) => `<button type="button" class="${tmKat === k ? 'secili' : ''}" data-tm-kat="${k}">${esc(a)}<small>${k === 'hepsi' ? T.length : T.filter(x => x.k === k).length}</small></button>`).join('')}</div>
    <div class="tm-izgara">${l.map(x => `<button type="button" class="tm-kart${x.id === tmSecili ? ' secili' : ''}" data-tm-tema="${x.id}" aria-pressed="${x.id === tmSecili}">${tmMock(x)}<span class="tm-kart-alt"><b style="font-family:'${esc(x.f)}', Inter, sans-serif" data-cevirme>${esc(x.ad)}</b><small>${esc(tmKatAd(x.k))}</small>${x.id === aktif ? `<em>${ikon('check', 12)}Kullanılıyor</em>` : ''}</span></button>`).join('')}</div>`;
}
function tmParcaCiz(bolum) {
  const el = $(bolum === 'katmanlar' ? 'tmKatmanlar' : 'tmWidgetlar'), ids = TM_PARCALAR[bolum];
  if (el.dataset.kurulu !== '1') {
    el.dataset.kurulu = '1';
    el.innerHTML = `<div class="tm-parca-duzen">
      <div class="tm-on-kutu"><div class="tm-on"><img class="tm-on-arka" alt=""><iframe title="Önizleme" tabindex="-1"></iframe></div>
        <p class="aciklama">${bolum === 'katmanlar' ? 'Oyun sırasında ekranda duran katmanlar. Yerlerini <button type="button" class="metin-link" data-git="obs">OBS</button> sayfasındaki önizlemede sürükleyerek ayarlarsın.' : "Widget'lar temanın renk, yazı tipi ve stilini alır. Birini kendi sayfasında değiştirirsen o widget temadan ayrılır ve sonraki tema değişikliklerinde olduğu gibi kalır."}</p></div>
      <div class="tm-parcalar"></div></div>`;
  }
  const f = el.querySelector('iframe'), src = `/demo/overlay?onizleme=1&goster=${ids.join(',')}`;
  if (f.getAttribute('src') !== src) f.src = src;
  const a = el.querySelector('.tm-on-arka'); if (obsOnizlemeSon) { a.src = obsOnizlemeSon; a.classList.add('var'); }
  tmOnOlcek();
  tmParcaListe(bolum);
}
function tmParcaListe(bolum) {
  const el = $(bolum === 'katmanlar' ? 'tmKatmanlar' : 'tmWidgetlar'); if (!el || el.dataset.kurulu !== '1') return;
  const odak = document.activeElement; if (odak && el.contains(odak) && odak.tagName === 'SELECT') return;
  el.querySelector('.tm-parcalar').innerHTML = TM_PARCALAR[bolum].map(id => tmParcaKart(id, bolum)).join('');
}
function tmParcaKart(id, bolum) {
  const g = durum.games.find(x => x.id === id); if (!g) return '';
  const [ad, ik, not] = TM_PARCA_AD[id], izle = tmIzliyor(id), h = TM_HIZLI[id];
  const f = h && (g.schema || []).find(x => x.key === h[0]);
  const sec = f && f.options ? `<label class="tm-hizli"><span>${esc(h[1])}</span><select data-tm-hizli="${id}" data-k="${h[0]}">${f.options.map(o => `<option value="${esc(o.value)}"${g.settings[h[0]] === o.value ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>` : '';
  return `<article class="tm-parca${g.enabled ? '' : ' kapali'}">
    <div class="tm-parca-bas"><span class="tm-parca-ik">${ikon(ik, 18)}</span><div><b>${esc(ad)}</b><small>${esc(not)}</small></div>
      <label class="anahtar" title="${g.enabled ? 'Yayında: kapat' : 'Kapalı: aç'}"><input type="checkbox" data-tm-ac="${id}"${g.enabled ? ' checked' : ''} aria-label="${esc(ad)} açık"><span></span></label></div>
    <div class="tm-parca-durum ${izle ? 'izliyor' : 'kendi'}">${izle ? `${ikon('palette', 13)}<span>Temayı izliyor</span>` : `${ikon('pencil', 13)}<span>Kendi ayarın</span><button type="button" class="metin-link" data-tm-don="${id}">Temaya döndür</button>`}</div>
    ${sec}
    <div class="tm-parca-arac"><button class="kucuk-buton" data-tm-git="${id}">${ikon('sliders-horizontal', 14)}Tüm ayarlar</button>${bolum === 'katmanlar' ? `<button class="kucuk-buton" data-git="duzen">${ikon('move', 14)}Yerini ayarla</button>` : ''}</div>
  </article>`;
}
function tmUyariCiz() {
  const el = $('tmUyarilar'), izle = tmIzliyor('uyarilar'), g = durum.games.find(x => x.id === 'uyarilar');
  if (el.dataset.kurulu !== '1') {
    el.dataset.kurulu = '1';
    el.innerHTML = `<div class="tm-parca-duzen"><div class="tm-on-kutu"><div class="tm-on"><img class="tm-on-arka" alt=""><iframe title="Uyarı önizlemesi" tabindex="-1" src="/demo/overlay/uyarilar?onizleme=1"></iframe><span class="tm-on-ipucu">${ikon('play', 15)}Aşağıdan bir uyarı türü seçip dene</span></div>
      <div class="tm-uy-test">${[['takip', 'Takip'], ['abone', 'Abone'], ['hediye', 'Hediye'], ['raid', 'Raid'], ['kicks', 'KICKs']].map(([t, a]) => `<button class="kucuk-buton" data-tm-uy-test="${t}">${ikon('play', 13)}${a}</button>`).join('')}</div></div>
      <div class="tm-parcalar tm-uy-yan"></div></div>`;
  }
  const a = el.querySelector('.tm-on-arka'); if (obsOnizlemeSon) { a.src = obsOnizlemeSon; a.classList.add('var'); }
  el.querySelector('.tm-uy-yan').innerHTML = `<article class="tm-parca${g && g.enabled ? '' : ' kapali'}">
    <div class="tm-parca-bas"><span class="tm-parca-ik">${ikon('bell', 18)}</span><div><b>Uyarılar</b><small>Tema stili, yazı tipi ve renkleri verir; metinler, sesler ve görseller senin kalır.</small></div>
      <label class="anahtar"><input type="checkbox" data-tm-ac="uyarilar"${g && g.enabled ? ' checked' : ''} aria-label="Uyarılar açık"><span></span></label></div>
    <div class="tm-parca-durum ${izle ? 'izliyor' : 'kendi'}">${izle ? `${ikon('palette', 13)}<span>Temayı izliyor</span>` : `${ikon('pencil', 13)}<span>Kendi ayarın</span><button type="button" class="metin-link" data-tm-don="uyarilar">Temaya döndür</button>`}</div>
    <div class="tm-parca-arac"><button class="kucuk-buton" data-git="uyarilar">${ikon('sliders-horizontal', 14)}Uyarıları özelleştir</button></div></article>`;
  tmOnOlcek();
}
function tmOnOlcek() { document.querySelectorAll('.tm-on').forEach(k => { const f = k.querySelector('iframe'); if (f && k.clientWidth) f.style.transform = `scale(${k.clientWidth / 1920})`; }); }
addEventListener('resize', tmOnOlcek);
document.addEventListener('click', e => {
  const t = e.target;
  const sk = t.closest('[data-tm-sekme]'); if (sk) { if (tmSekme === 'ekranlar' && sk.dataset.tmSekme !== 'ekranlar') yeAcikHatirla(); tmSekme = sk.dataset.tmSekme; tmCiz(); return; }
  const kat = t.closest('[data-tm-kat]'); if (kat) { tmKat = kat.dataset.tmKat; tmGaleriCiz(); return; }
  const kart = t.closest('[data-tm-tema]'); if (kart) { tmSecili = kart.dataset.tmTema; tmGaleriCiz(); document.querySelector('.tm-detay').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
  const uy = t.closest('[data-tm-uygula]');
  if (uy) {
    const bolumler = [...document.querySelectorAll('[data-tm-bolum]')].filter(c => c.checked).map(c => c.dataset.tmBolum);
    if (!bolumler.length) { hataGoster('En az bir bölüm seç.'); return; }
    gonder({ t: 'tema', islem: 'uygula', id: uy.dataset.tmUygula, bolumler });
    if (uy.hasAttribute('data-tm-obs')) setTimeout(() => gonder({ t: 'tema', islem: 'obsKur' }), 300);
    return;
  }
  const don = t.closest('[data-tm-don]'); if (don) { gonder({ t: 'tema', islem: 'izle', parca: don.dataset.tmDon, deger: true }); return; }
  const git = t.closest('[data-tm-git]'); if (git) { sayfaAc('oyun', git.dataset.tmGit); return; }
  const ut = t.closest('[data-tm-uy-test]'); if (ut) { const ip = document.querySelector('#tmUyarilar .tm-on-ipucu'); if (ip) ip.remove(); gonder({ t: 'gameAction', id: 'uyarilar', action: 'test', data: ut.dataset.tmUyTest }); return; }
  if (t.closest('#tmObsKur')) { gonder({ t: 'tema', islem: 'obsKur' }); kaydedildiGoster('OBS sahneleri kuruluyor…'); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.tmAc) { gonder({ t: 'gameEnabled', id: t.dataset.tmAc, enabled: t.checked }); return; }
  if (t.dataset && t.dataset.tmHizli) { gonder({ t: 'gameSettings', id: t.dataset.tmHizli, settings: { [t.dataset.k]: t.value } }); return; }
});

const YE_EKRAN = [['basliyor', 'Başlıyor', 'play'], ['ara', 'Kısa bir ara', 'coffee'], ['bitti', 'Yayın bitti', 'flag'], ['sohbet', 'Sadece sohbet', 'message-square-text'], ['teknik', 'Teknik sorun', 'wrench']];
const YE_FONT = ['Space Grotesk', 'Inter', 'Bebas Neue', 'Montserrat', 'Oswald', 'Poppins', 'Pixelify Sans'];
const YE_DESEN = [['izgara', 'Izgara'], ['noktalar', 'Noktalar'], ['dalga', 'Dalgalar'], ['isik', 'Işık'], ['altigen', 'Altıgen'], ['hiz', 'Hız'], ['dama', 'Dama'], ['saha', 'Saha'], ['yildiz', 'Yıldız'], ['sakura', 'Yaprak'], ['tarama', 'Eski ekran'], ['piksel', 'Piksel'], ['sis', 'Sis'], ['duz', 'Düz'], ['gorsel', 'Görsel / video']];
const YE_PALET = [
  ['Kick', '#53fc18', '#ffcc3d', '#0b0d14', '#f3f5fa'], ['Neon mor', '#a970ff', '#3ee8ff', '#0e0a1a', '#f4f0ff'], ['Gün batımı', '#ff7a45', '#ffd166', '#1a0f14', '#fff4ec'],
  ['Okyanus', '#38bdf8', '#34d399', '#06121f', '#eaf6ff'], ['Kırmızı', '#ff3b5c', '#ffcc3d', '#120a0c', '#fff1f3'], ['Sade', '#f3f5fa', '#9aa3b5', '#0c0d10', '#f3f5fa'],
  ['Açık', '#16a34a', '#f59e0b', '#f5f5f0', '#14161a'], ['Pembe', '#ff6fb5', '#b388ff', '#160c16', '#fff0f8']
];
const YE_SOSYAL = [['kick', 'Kick', 'kanaladi'], ['discord', 'Discord', 'discord.gg/davet'], ['youtube', 'YouTube', '@kanal'], ['instagram', 'Instagram', '@kullanici'], ['tiktok', 'TikTok', '@kullanici'], ['x', 'X', '@kullanici']];
let yeSecili = 'basliyor', yeAcik = null, yeBekle = {}, yeZaman = null;
const yeOyun = () => durum.games.find(x => x.id === 'yayin-ekrani');
function yeKaydet(degisen, hemen) {
  const g = yeOyun(); if (!g) return;
  Object.assign(g.settings, degisen); Object.assign(yeBekle, degisen);
  clearTimeout(yeZaman);
  yeZaman = setTimeout(() => { gonder({ t: 'gameSettings', id: 'yayin-ekrani', settings: yeBekle }); yeBekle = {}; }, hemen ? 0 : 250);
}
function yeCiz() {
  const g = yeOyun(); if (!g) { $('yeAyarlar').innerHTML = '<div class="sd-bos-sade">Yükleniyor…</div>'; return; }
  $('yeSekmeler').innerHTML = `<button role="tab" aria-selected="${yeSecili === 'temalar'}" class="ye-sekme ye-sekme-tema${yeSecili === 'temalar' ? ' secili' : ''}" data-ye-sekme="temalar">${ikon('image', 17)}<span>Kendi tasarımın</span></button><span class="ye-sekme-ayrac"></span>` +
    YE_EKRAN.map(([id, ad, ik]) => `<button role="tab" aria-selected="${id === yeSecili}" class="ye-sekme${id === yeSecili ? ' secili' : ''}" data-ye-sekme="${id}">${ikon(ik, 17)}<span>${esc(ad)}</span><i class="ye-canli" hidden>canlı</i></button>`).join('');
  const tema = yeSecili === 'temalar';
  document.querySelector('#sayfa-ekranlar .ye-duzen').classList.toggle('gizli', tema);
  $('yeTemalar').classList.toggle('gizli', !tema);
  if (tema) { yeTemaCiz(); yeDurumCiz(); return; }
  yeAyarCiz(); yeDurumCiz(); yeOnizlemeAc();
}
// ayar parçaları
const yeV = k => { const g = yeOyun(); return g ? g.settings[k] : undefined; };
const yeAlan = (etiket, ic, not) => `<div class="ye-alan"><label>${esc(etiket)}</label>${ic}${not ? `<small>${esc(not)}</small>` : ''}</div>`;
const yeMetin = (k, ph, max = 80) => `<input type="text" data-ye="${k}" value="${esc(yeV(k) ?? '')}" placeholder="${esc(ph || '')}" maxlength="${max}" data-cevirme>`;
const yeAnahtar = (k, etiket, not) => `<label class="ye-anahtar"><span><b>${esc(etiket)}</b>${not ? `<small>${esc(not)}</small>` : ''}</span><span class="anahtar"><input type="checkbox" data-ye="${k}" ${yeV(k) ? 'checked' : ''}><span></span></span></label>`;
const yeKaydir = (k, min, max, adim, birim) => `<div class="kaydirici"><input type="range" data-ye="${k}" min="${min}" max="${max}" step="${adim}" value="${Number(yeV(k)) || 0}"><output>${Number(yeV(k)) || 0}${birim}</output></div>`;
const yeSecim = (k, l) => `<div class="secim ye-secim" data-ye-secim="${k}">${l.map(([d, a]) => `<button type="button" data-d="${d}" class="${String(yeV(k)) === d ? 'secili' : ''}">${esc(a)}</button>`).join('')}</div>`;
const yeRenk = (k, etiket) => `<label class="ye-renk"><input type="color" data-ye="${k}" value="${esc(yeV(k) || '#000000')}"><span>${esc(etiket)}</span><code>${esc(yeV(k) || '')}</code></label>`;
const yeMedya = (k, ph) => `<div class="uy-dosya"><input type="text" data-ye="${k}" value="${esc(yeV(k) || '')}" placeholder="${esc(ph)}" data-cevirme><button class="kick-buton" data-ye-yukle="${k}" aria-label="Yükle" title="Bilgisayarından yükle">${ikon('upload', 16)}</button>${yeV(k) ? `<button class="kucuk-buton" data-ye-bosalt="${k}" aria-label="Kaldır" title="Kaldır">${ikon('x', 14)}</button>` : ''}</div>`;
const yeBolum = (id, ad, ik, govde, ust) => `<details class="ye-bolum" data-ye-bolum="${id}" ${yeAcik === null ? (ust ? 'open' : '') : yeAcik.includes(id) ? 'open' : ''}><summary>${ikon(ik, 16)}<span>${esc(ad)}</span>${ikon('chevron-down', 16)}</summary><div class="ye-bolum-govde">${govde}</div></details>`;
function yeAyarCiz() {
  const e = yeSecili, ad = YE_EKRAN.find(x => x[0] === e)[1], g = yeOyun();
  const o = (g && g.overlay) || {};
  const sahneler = (o.obsSahneSecenek || [{ value: '', label: 'Önceki sahne' }]);
  $('yeAyarlar').innerHTML = `
    <div class="ye-grup-bas">${esc(ad)} ekranı</div>
    ${yeBolum('icerik', 'İçerik', 'type', `
      ${yeAlan('Başlık', yeMetin(e + 'Baslik', 'ör. YAYIN BAŞLIYOR', 60))}
      ${yeAlan('Alt yazı', yeMetin(e + 'Alt', 'ör. Birazdan buradayız', 120))}
      ${yeAlan('Üst etiket', yeMetin(e + 'Ek', 'ör. BUGÜN: CS2 RANK', 40), 'Başlığın üstünde renkli küçük bir etiket. Boş bırakırsan çıkmaz.')}
      ${e === 'bitti' ? yeAlan('Sonraki yayın', yeMetin('sonrakiYayin', 'ör. Sonraki yayın: Cuma 20:00', 80)) + yeAnahtar('bittiTesekkur', 'Teşekkür listesi', 'Bu yayına gelen yeni takipçi, abone ve hediye edenler.') : ''}`, true)}
    ${yeBolum('duzen', 'Düzen', 'layout-grid', `
      ${yeAlan('Hizalama', yeSecim(e + 'Hiza', [['sol', 'Sola yaslı'], ['orta', 'Ortada']]))}
      ${yeAlan('Sohbet kutusunun yeri', yeSecim(e + 'SohbetYer', [['sag', 'Sağda'], ['sol', 'Solda']]))}
      ${yeAlan('Başlık boyutu', yeKaydir(e + 'BaslikBoyut', 60, 240, 5, ' px'))}
      ${yeAnahtar(e + 'Logo', 'Logoyu göster', yeV('logo') ? '' : 'Önce aşağıdan bir logo yükle.')}`, true)}
    ${e !== 'bitti' ? yeBolum('sayac', 'Geri sayım', 'timer', `
      ${yeAlan('Süre', yeKaydir(e + 'Sure', 0, 60, 1, ' dk'), '0 = geri sayım yok. Sayaç, ekranı açtığın anda başlar.')}
      ${yeAlan('Görünüm', yeSecim(e + 'SayacStil', [['buyuk', 'Büyük'], ['kompakt', 'Küçük'], ['gizli', 'Gizli']]))}
      ${yeAnahtar('otomatikGec', 'Süre bitince yayına dön', 'Tüm ekranlar için geçerli.')}`) : ''}
    ${yeBolum('tasarim', 'Kendi tasarımın', 'image', `
      ${yeAlan('Bu ekranın görseli ya da videosu', yeMedya(e + 'Gorsel', 'ör. Canva\'da hazırladığın 1920×1080 görsel'), 'Yüklersen bu ekranda genel arka planın yerine geçer.')}
      ${yeAnahtar(e + 'YaziGizle', 'Chatpark yazılarını gizle', 'Görselinde başlık zaten yazıyorsa aç. Geri sayım, sohbet ve kartlar görünmeye devam eder.')}`)}
    ${yeBolum('parca', 'Ekrandaki parçalar', 'layers', `
      ${yeAnahtar(e + 'Sohbet', 'Canlı sohbet kutusu', 'Kick emote\'larıyla birlikte.')}
      ${yeAnahtar(e + 'SonOlay', 'Son takipçi ve son abone')}
      ${yeAnahtar(e + 'Calan', 'Şu an çalan şarkı', 'Spotify bağlıysa kapağıyla.')}
      ${yeAnahtar(e + 'Emoji', 'Uçuşan emojiler', 'Sohbette atılan emojiler ekranda yükselir.')}
      ${yeAnahtar(e + 'Sosyal', 'Sosyal medya hesapları', 'Aşağıdaki Sosyal medya bölümünden doldur.')}`)}
    <div class="ye-grup-bas">Tüm ekranlar</div>
    ${yeBolum('marka', 'Logo ve yazı tipi', 'image', `
      ${yeAlan('Logo', yeMedya('logo', 'PNG, SVG ya da GIF'))}
      ${yeAlan('Logo boyutu', yeKaydir('logoBoyut', 40, 260, 5, ' px'))}
      ${yeAlan('Başlık yazı tipi', `<div class="ye-fontlar" data-ye-font="font">${YE_FONT.map(f => `<button type="button" class="${yeV('font') === f ? 'secili' : ''}" data-d="${esc(f)}" style="font-family:'${esc(f)}', Inter, sans-serif">${esc(f)}</button>`).join('')}</div>`)}
      ${yeAlan('Metin yazı tipi', `<select data-ye="govdeFont">${YE_FONT.map(f => `<option ${yeV('govdeFont') === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select>`)}`)}
    ${yeBolum('renk', 'Renkler', 'palette', `
      <div class="ye-paletler">${YE_PALET.map(([ad, a, b, z, y], i) => `<button type="button" class="ye-palet" data-ye-palet="${i}" title="${esc(ad)}"><span style="background:${z}"><i style="background:${a}"></i><i style="background:${b}"></i></span><small>${esc(ad)}</small></button>`).join('')}</div>
      <div class="ye-renkler">${yeRenk('renk', 'Vurgu')}${yeRenk('renk2', 'İkinci vurgu')}${yeRenk('zemin', 'Zemin')}${yeRenk('yazi', 'Yazı')}</div>`)}
    ${yeBolum('arka', 'Arka plan', 'grid-2x2', `
      <div class="ye-desenler">${YE_DESEN.map(([d, a]) => `<button type="button" class="ye-desen d-${d}${yeV('desen') === d ? ' secili' : ''}" data-ye-desen="${d}"><span></span><small>${esc(a)}</small></button>`).join('')}</div>
      ${yeV('desen') === 'gorsel' ? `${yeAlan('Görsel ya da video', yeMedya('arkaGorsel', 'JPG, PNG, GIF, MP4 ya da WEBM'))}
        ${yeAlan('Karartma', yeKaydir('karartma', 0, 90, 5, '%'))}${yeAlan('Bulanıklık', yeKaydir('bulanik', 0, 30, 1, ' px'))}`
      : yeV('desen') === 'duz' ? '' : `${yeAlan('Desen yoğunluğu', yeKaydir('desenGuc', 0, 100, 5, '%'))}${yeAnahtar('desenHareket', 'Hareketli desen')}`}
      ${yeAnahtar('kenarlik', 'Kartlarda ince kenarlık')}`)}
    ${yeBolum('sosyal', 'Sosyal medya', 'share-2', `
      <div class="ye-sosyal-ayar">${YE_SOSYAL.map(([k, ad, ph]) => `<label><span>${esc(ad)}</span>${yeMetin(k, ph, 60)}</label>`).join('')}</div>
      <small class="aciklama">Doldurduğun hesaplar, "Sosyal medya hesapları" açık olan ekranların altında görünür.</small>`)}
    ${yeBolum('obs', 'OBS sahneleri (isteğe bağlı)', 'monitor', `
      <small class="aciklama">Gerek yok: ekranlar tek Chatpark kaynağıyla çalışır. Her ekranın OBS'te kendi sahnesi olsun istersen (ör. Başlıyor sahnesinde kameranı da göstermek için) aşağıdaki düğmeyi kullan.</small>
      ${yeAlan('Yayına dönünce açılacak sahne', `<select data-ye="oyunSahnesi">${sahneler.map(x => `<option value="${esc(x.value)}" ${String(yeV('oyunSahnesi') || '') === x.value ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>`, 'OBS sahneleri kuruluysa "Yayına dön" bu sahneye geçer.')}
      <button class="kucuk-buton" data-ye-eylem="obsKur">${ikon('layers', 14)}${o.obsKurulu ? 'OBS sahnelerini yenile' : "Sahneleri OBS'e kur"}</button>
      <small class="aciklama">Beş sahne oluşturulur ("Chatpark · Başlıyor" gibi); düğmeler o zaman OBS sahnesini değiştirir. OBS bağlantısı gerekir (Entegrasyonlar › OBS).</small>`)}
    <button class="kucuk-buton ye-sifirla" data-ye-eylem="sifirla">${ikon('rotate-ccw', 14)}${esc(ad)} ekranını varsayılana döndür</button>`;
}
function yeDurumCiz() {
  const g = yeOyun(); if (!g || sayfa !== 'ekranlar') return;
  const o = g.overlay || {}, a = o.aktif;
  document.querySelectorAll('#yeSekmeler .ye-sekme').forEach(b => { const c = b.querySelector('.ye-canli'); if (c) c.hidden = !(a && a.ekran === b.dataset.yeSekme); });
  if (yeSecili === 'temalar') { $('yeUstArac').innerHTML = a ? `<span class="pn-ekran-durum"><i></i>${esc((YE_EKRAN.find(x => x[0] === a.ekran) || [])[1] || '')} yayında</span>` : ''; return; }
  const buAcik = a && a.ekran === yeSecili;
  $('yeOnizlemeArac').innerHTML = `
    ${buAcik ? `<button class="kucuk-buton tehlike-yazi" data-ye-eylem="kapat">${ikon('radio', 15)}Yayına dön</button>${a.bitis ? `<button class="kucuk-buton" data-ye-eylem="sure5">${ikon('plus', 14)}5 dk</button>` : ''}`
      : `<button class="kick-buton" data-ye-eylem="goster">${ikon('play', 15)}Bu ekranı yayında göster</button>`}
    <small class="aciklama">${o.obsKurulu ? 'Ekranlar OBS\'teki Chatpark sahnelerinde açılır.' : 'Ayrı bir kaynak eklemene gerek yok: ekran, OBS\'e zaten eklediğin Chatpark kaynağında oyunların ve widget\'ların üstünde tam ekran açılır.'} Önizlemede boş alanlar örnek verilerle doluyor.</small>`;
  $('yeUstArac').innerHTML = a ? `<span class="pn-ekran-durum"><i></i>${esc((YE_EKRAN.find(x => x[0] === a.ekran) || [])[1] || '')} yayında</span>` : '';
}
function yeOnizlemeAc() {
  const f = $('yeCerceve'), url = `/demo/overlay/yayin-ekrani?ekran=${yeSecili}&onizleme=1`;
  if (!f.src.endsWith(url)) f.src = url;
  yeOlcek();
}
function yeOlcek() { const k = $('yeOnizleme'); if (k && k.clientWidth) $('yeCerceve').style.transform = `scale(${k.clientWidth / 1920})`; }
new ResizeObserver(yeOlcek).observe($('yeOnizleme'));
// olaylar
$('yeSekmeler').addEventListener('click', e => { const b = e.target.closest('[data-ye-sekme]'); if (!b) return; yeAcikHatirla(); yeSecili = b.dataset.yeSekme; yeCiz(); });
function yeAcikHatirla() { yeAcik = [...document.querySelectorAll('#yeAyarlar .ye-bolum[open]')].map(d => d.dataset.yeBolum); }
$('yeAyarlar').addEventListener('input', e => {
  const el = e.target, k = el.dataset.ye; if (!k) return;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'range') { v = Number(v); const o = el.nextElementSibling; o.textContent = v + o.textContent.replace(/^[\d.]+/, ''); }
  if (el.type === 'color') el.parentElement.querySelector('code').textContent = v;
  yeKaydet({ [k]: v }, el.type === 'checkbox' || el.tagName === 'SELECT');
});
$('yeAyarlar').addEventListener('change', e => { const k = e.target.dataset.ye || ''; if (k === 'logo' || k === 'arkaGorsel' || k.endsWith('Gorsel')) { yeAcikHatirla(); yeAyarCiz(); } });
$('yeAyarlar').addEventListener('click', e => {
  const sec = e.target.closest('[data-ye-secim] button[data-d]'); if (sec) { const g = sec.parentElement; g.querySelectorAll('button').forEach(b => b.classList.toggle('secili', b === sec)); yeKaydet({ [g.dataset.yeSecim]: sec.dataset.d }, true); return; }
  const fn = e.target.closest('[data-ye-font] button'); if (fn) { fn.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('secili', b === fn)); yeKaydet({ font: fn.dataset.d }, true); return; }
  const pl = e.target.closest('[data-ye-palet]'); if (pl) { const [, renk, renk2, zemin, yazi] = YE_PALET[+pl.dataset.yePalet]; yeKaydet({ renk, renk2, zemin, yazi }, true); yeAcikHatirla(); yeAyarCiz(); return; }
  const ds = e.target.closest('[data-ye-desen]'); if (ds) { yeKaydet({ desen: ds.dataset.yeDesen }, true); yeAcikHatirla(); yeAyarCiz(); return; }
  const yk = e.target.closest('[data-ye-yukle]'); if (yk) { medyaHedef = { oyun: 'yayin-ekrani', alan: yk.dataset.yeYukle }; medyaGirdi.value = ''; medyaGirdi.click(); return; }
  const bs = e.target.closest('[data-ye-bosalt]'); if (bs) { yeKaydet({ [bs.dataset.yeBosalt]: '' }, true); yeAcikHatirla(); yeAyarCiz(); return; }
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-ye-eylem]'); if (!b || !b.closest('#sayfa-ekranlar')) return;
  const ey = b.dataset.yeEylem;
  if (ey === 'goster') gonder({ t: 'gameAction', id: 'yayin-ekrani', action: yeSecili });
  if (ey === 'kapat' || ey === 'sure5' || ey === 'obsKur') gonder({ t: 'gameAction', id: 'yayin-ekrani', action: ey });
  if (ey === 'kopyala') { navigator.clipboard.writeText(`http://localhost:${durum.port || 3939}/overlay/yayin-ekrani?ekran=${yeSecili}`).then(() => kaydedildiGoster('Adres kopyalandı')).catch(() => hataGoster('Kopyalanamadı')); }
  if (ey === 'sifirla' && await onay('Bu ekranın içerik, düzen ve parça ayarları varsayılana dönsün mü?')) {
    const g = yeOyun(), d = (g && g.defaults) || {}, deg = {};
    for (const k of Object.keys(d)) if (k.startsWith(yeSecili) && k !== yeSecili) deg[k] = d[k];
    yeKaydet(deg, true); yeAcikHatirla(); setTimeout(yeAyarCiz, 50);
  }
});

// ---------- Yayın ekranları › Temalar ----------
// Hazır temalar, kaydedilen / içe aktarılan temalar ve ekran başına kendi tasarımın.
const YE_TEMA_ANAHTAR = ['font', 'govdeFont', 'renk', 'renk2', 'zemin', 'yazi', 'desen', 'desenGuc', 'desenHareket', 'kenarlik', 'arkaGorsel', 'karartma', 'bulanik', 'logoBoyut'];
const YE_TEMA_EKRAN = ['Hiza', 'SohbetYer', 'BaslikBoyut', 'SayacStil', 'Gorsel', 'YaziGizle'];
const YE_HAZIR = [
  { id: 'kick', ad: 'Kick Klasik', not: 'Koyu zemin, Kick yeşili, ızgara', ayar: { font: 'Space Grotesk', govdeFont: 'Inter', renk: '#53fc18', renk2: '#ffcc3d', zemin: '#0b0d14', yazi: '#f3f5fa', desen: 'izgara', desenGuc: 50, desenHareket: true, kenarlik: true }, duzen: { Hiza: 'sol', BaslikBoyut: 150 } },
  { id: 'neon', ad: 'Neon Gece', not: 'Mor ışıklar, büyük başlık', ayar: { font: 'Bebas Neue', govdeFont: 'Inter', renk: '#a970ff', renk2: '#3ee8ff', zemin: '#0e0a1a', yazi: '#f4f0ff', desen: 'isik', desenGuc: 70, desenHareket: true, kenarlik: true }, duzen: { Hiza: 'orta', BaslikBoyut: 200 } },
  { id: 'gunbatimi', ad: 'Gün Batımı', not: 'Sıcak tonlar, dalgalar', ayar: { font: 'Montserrat', govdeFont: 'Montserrat', renk: '#ff7a45', renk2: '#ffd166', zemin: '#1a0f14', yazi: '#fff4ec', desen: 'dalga', desenGuc: 60, desenHareket: true, kenarlik: false }, duzen: { Hiza: 'sol', BaslikBoyut: 140 } },
  { id: 'okyanus', ad: 'Okyanus', not: 'Mavi-yeşil, yumuşak', ayar: { font: 'Poppins', govdeFont: 'Poppins', renk: '#38bdf8', renk2: '#34d399', zemin: '#06121f', yazi: '#eaf6ff', desen: 'dalga', desenGuc: 45, desenHareket: true, kenarlik: true }, duzen: { Hiza: 'orta', BaslikBoyut: 140 } },
  { id: 'piksel', ad: 'Piksel', not: 'Retro oyun havası', ayar: { font: 'Pixelify Sans', govdeFont: 'Inter', renk: '#53fc18', renk2: '#ff6fb5', zemin: '#101418', yazi: '#f3f5fa', desen: 'noktalar', desenGuc: 60, desenHareket: true, kenarlik: true }, duzen: { Hiza: 'orta', BaslikBoyut: 130 } },
  { id: 'beyaz', ad: 'Minimal Beyaz', not: 'Açık zemin, sade', ayar: { font: 'Inter', govdeFont: 'Inter', renk: '#16a34a', renk2: '#f59e0b', zemin: '#f5f5f0', yazi: '#14161a', desen: 'duz', desenGuc: 0, desenHareket: false, kenarlik: true }, duzen: { Hiza: 'sol', BaslikBoyut: 140 } },
  { id: 'alarm', ad: 'Kırmızı Alarm', not: 'Sert, dikkat çekici', ayar: { font: 'Oswald', govdeFont: 'Inter', renk: '#ff3b5c', renk2: '#ffcc3d', zemin: '#120a0c', yazi: '#fff1f3', desen: 'izgara', desenGuc: 70, desenHareket: true, kenarlik: true }, duzen: { Hiza: 'sol', BaslikBoyut: 190 } },
  { id: 'sakura', ad: 'Sakura', not: 'Pembe ve lila ışıklar', ayar: { font: 'Poppins', govdeFont: 'Poppins', renk: '#ff6fb5', renk2: '#b388ff', zemin: '#160c16', yazi: '#fff0f8', desen: 'isik', desenGuc: 60, desenHareket: true, kenarlik: false }, duzen: { Hiza: 'orta', BaslikBoyut: 140 } }
];
function yeTemaUygula(t) {
  const deg = {};
  for (const k of YE_TEMA_ANAHTAR) if (t.ayar && t.ayar[k] !== undefined) deg[k] = t.ayar[k];
  for (const [e] of YE_EKRAN) for (const k of YE_TEMA_EKRAN) {
    if (t.ekran && t.ekran[e] && t.ekran[e][k] !== undefined) deg[e + k] = t.ekran[e][k];
    else if (t.duzen && t.duzen[k] !== undefined) deg[e + k] = t.duzen[k];
  }
  if (!t.ekran) for (const [e] of YE_EKRAN) { deg[e + 'Gorsel'] = ''; deg[e + 'YaziGizle'] = false; }   // hazır tema: önceki özel görseller kalkar
  yeKaydet(deg, true); kaydedildiGoster(`${t.ad} uygulandı`);
  setTimeout(yeTemaCiz, 80);
}
// şu anki görünüm → tema verisi (görseller adresleriyle)
function yeTemaTopla(ad) {
  const g = yeOyun(), S = (g && g.settings) || {}, ayar = {}, ekran = {};
  for (const k of YE_TEMA_ANAHTAR) ayar[k] = S[k];
  for (const [e] of YE_EKRAN) { ekran[e] = {}; for (const k of YE_TEMA_EKRAN) ekran[e][k] = S[e + k]; }
  return { id: 'k' + Date.now().toString(36), ad: String(ad || 'Temam').slice(0, 40), ayar, ekran };
}
function yeTemaKart(t, kayitli) {
  const a = Object.assign({}, YE_HAZIR[0].ayar, t.ayar), d = t.duzen || {};
  const g = yeOyun(), S = (g && g.settings) || {};
  const secili = YE_TEMA_ANAHTAR.slice(0, 6).every(k => a[k] === undefined || S[k] === a[k]);
  const orta = (d.Hiza || (t.ekran && t.ekran.basliyor && t.ekran.basliyor.Hiza)) === 'orta';
  const resim = t.ekran && t.ekran.basliyor && t.ekran.basliyor.Gorsel;
  return `<article class="ye-tema${secili ? ' secili' : ''}">
    <button class="ye-tema-onizleme d-${esc(a.desen)}${orta ? ' orta' : ''}" data-ye-tema="${esc(t.id)}" style="--v:${esc(a.renk)};--v2:${esc(a.renk2)};--z:${esc(a.zemin)};--y:${esc(a.yazi)}" aria-label="${esc(t.ad)} temasını uygula">
      ${resim ? `<img src="${esc(resim)}" alt="">` : ''}<i class="d"></i>
      <span class="t" style="font-family:'${esc(a.font)}', Inter, sans-serif">YAYIN<br>BAŞLIYOR</span><span class="s">05:00</span><span class="c"></span>
      ${secili ? `<b class="ye-tema-isaret">${ikon('check', 13)}Kullanılıyor</b>` : ''}
    </button>
    <div class="ye-tema-alt"><div><b>${esc(t.ad)}</b><small>${esc(t.not || (kayitli ? 'Senin temam' : ''))}</small></div>
      ${kayitli ? `<button class="sade" data-ye-tema-disa="${esc(t.id)}" title="Dosya olarak indir" aria-label="Dosya olarak indir">${ikon('download', 15)}</button><button class="sade" data-ye-tema-sil="${esc(t.id)}" title="Sil" aria-label="Sil">${ikon('trash-2', 15)}</button>` : ''}
    </div></article>`;
}
function yeTemaCiz() {
  const g = yeOyun(); if (!g) return;
  const kayitli = g.settings.kayitliTemalar || [];
  $('yeTemalar').innerHTML = `
    <div class="ye-tema-arac">
      <div><h2>Kayıtlı ekran görünümlerin</h2><p class="aciklama">Hazır temalar <button type="button" class="metin-link" data-tm-sekme="galeri">Tema galerisinde</button>. Burada ekranların şu anki görünümünü kaydedebilir, başkasının paylaştığı tema dosyasını yükleyebilir ya da kendi tasarımını ekleyebilirsin.</p></div>
      <div class="ye-tema-dugmeler">
        <button class="kucuk-buton" data-ye-tema-eylem="kaydet">${ikon('plus', 14)}Şu anki görünümü kaydet</button>
        <button class="kick-buton" data-ye-tema-eylem="yukle">${ikon('upload', 15)}Tema dosyası yükle</button>
      </div>
    </div>
    ${kayitli.length ? `<div class="ye-tema-izgara">${kayitli.map(t => yeTemaKart(t, true)).join('')}</div>`
      : `<div class="ye-tema-bos">${ikon('palette', 22)}<div><b>Henüz kayıtlı temanız yok</b><span>Ekranları beğendiğin hale getir ve "Şu anki görünümü kaydet"e bas, ya da başkasının paylaştığı bir <code>.chatpark-tema</code> dosyasını yükle.</span></div></div>`}
    <h2 class="ye-tema-h">Kendi tasarımını ekle</h2>
    <p class="aciklama">Canva, Photoshop gibi bir programda hazırladığın 1920×1080 görselleri ya da videoları her ekran için yükle. Görselinde başlık yazıyorsa "Yazıları gizle"yi aç; geri sayım, sohbet ve kartlar üstünde görünmeye devam eder.</p>
    <div class="ye-tasarim-izgara">${YE_EKRAN.map(([e, ad, ik]) => { const v = g.settings[e + 'Gorsel']; const vid = v && /\.(webm|mp4)(\?|$)/i.test(v); return `<div class="ye-tasarim">
      <div class="ye-tasarim-resim">${v ? (vid ? `<video src="${esc(v)}" muted loop autoplay playsinline></video>` : `<img src="${esc(v)}" alt="">`) : `<span>${ikon(ik, 22)}</span>`}</div>
      <b>${esc(ad)}</b>
      <div class="ye-tasarim-arac"><button class="kucuk-buton" data-ye-yukle-tasarim="${e}">${ikon('upload', 14)}${v ? 'Değiştir' : 'Yükle'}</button>${v ? `<button class="kucuk-buton" data-ye-tasarim-sil="${e}" aria-label="Kaldır">${ikon('x', 14)}</button>` : ''}</div>
      ${v ? `<label class="ye-tasarim-yazi"><input type="checkbox" data-ye-yazigizle="${e}" ${g.settings[e + 'YaziGizle'] ? 'checked' : ''}> Yazıları gizle</label>` : ''}
    </div>`; }).join('')}</div>`;
}
const temaGirdi = document.createElement('input'); temaGirdi.type = 'file'; temaGirdi.hidden = true; temaGirdi.accept = '.chatpark-tema,.json,application/json'; document.body.appendChild(temaGirdi);
temaGirdi.onchange = () => {
  const f = temaGirdi.files[0]; if (!f) return;
  if (f.size > 512 * 1024) return hataGoster('Tema dosyası çok büyük.');
  f.text().then(m => {
    let j; try { j = JSON.parse(m); } catch (e) { return hataGoster('Bu bir Chatpark tema dosyası değil.'); }
    if (!j || j.chatpark !== 'yayin-ekrani-tema' || !j.ayar) return hataGoster('Bu bir Chatpark tema dosyası değil.');
    // sadece bilinen alanlar ve güvenli değerler
    const temiz = { id: 'k' + Date.now().toString(36), ad: String(j.ad || f.name.replace(/\.[^.]+$/, '')).slice(0, 40), ayar: {}, ekran: {} };
    const guvenli = v => typeof v === 'boolean' || typeof v === 'number' || (typeof v === 'string' && v.length < 600 && !/^\s*javascript:/i.test(v));
    for (const k of YE_TEMA_ANAHTAR) if (guvenli(j.ayar[k])) temiz.ayar[k] = j.ayar[k];
    for (const [e] of YE_EKRAN) { temiz.ekran[e] = {}; for (const k of YE_TEMA_EKRAN) { const v = j.ekran && j.ekran[e] && j.ekran[e][k]; if (v !== undefined && guvenli(v)) temiz.ekran[e][k] = v; } }
    const l = (yeOyun().settings.kayitliTemalar || []).concat(temiz).slice(-30);
    yeKaydet({ kayitliTemalar: l }, true); kaydedildiGoster(`"${temiz.ad}" eklendi`); setTimeout(yeTemaCiz, 80);
  });
};
let tasarimHedef = null;
$('yeTemalar').addEventListener('click', async e => {
  const g = yeOyun(); if (!g) return;
  const kayitli = g.settings.kayitliTemalar || [];
  const tm = e.target.closest('[data-ye-tema]'); if (tm) { const t = YE_HAZIR.concat(kayitli).find(x => x.id === tm.dataset.yeTema); if (t) yeTemaUygula(t); return; }
  const ey = e.target.closest('[data-ye-tema-eylem]');
  if (ey && ey.dataset.yeTemaEylem === 'yukle') { temaGirdi.value = ''; temaGirdi.click(); return; }
  if (ey && ey.dataset.yeTemaEylem === 'kaydet') {
    pencere('Temayı kaydet', `<div class="bp-kutu"><label for="yeTemaAd">Tema adı</label><input id="yeTemaAd" maxlength="40" value="Temam ${kayitli.length + 1}"></div><small class="aciklama">Renkler, yazı tipleri, arka plan, düzen ve yüklediğin görseller kaydedilir.</small>`, () => {
      const t = yeTemaTopla($('yeTemaAd').value.trim() || 'Temam'); yeKaydet({ kayitliTemalar: kayitli.concat(t).slice(-30) }, true); setTimeout(yeTemaCiz, 80);
    });
    return;
  }
  const ds = e.target.closest('[data-ye-tema-disa]'); if (ds) {
    const t = kayitli.find(x => x.id === ds.dataset.yeTemaDisa); if (!t) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ chatpark: 'yayin-ekrani-tema', surum: 1, ad: t.ad, ayar: t.ayar, ekran: t.ekran }, null, 2)], { type: 'application/json' }));
    a.download = `${t.ad.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'tema'}.chatpark-tema`; a.click(); return;
  }
  const sl = e.target.closest('[data-ye-tema-sil]'); if (sl && await onay('Bu tema silinsin mi?')) { yeKaydet({ kayitliTemalar: kayitli.filter(x => x.id !== sl.dataset.yeTemaSil) }, true); setTimeout(yeTemaCiz, 80); return; }
  const yk = e.target.closest('[data-ye-yukle-tasarim]'); if (yk) { medyaHedef = { oyun: 'yayin-ekrani', alan: yk.dataset.yeYukleTasarim + 'Gorsel' }; medyaGirdi.value = ''; medyaGirdi.click(); return; }
  const ts = e.target.closest('[data-ye-tasarim-sil]'); if (ts) { yeKaydet({ [ts.dataset.yeTasarimSil + 'Gorsel']: '', [ts.dataset.yeTasarimSil + 'YaziGizle']: false }, true); setTimeout(yeTemaCiz, 80); }
});
$('yeTemalar').addEventListener('change', e => { const c = e.target.closest('[data-ye-yazigizle]'); if (c) yeKaydet({ [c.dataset.yeYazigizle + 'YaziGizle']: c.checked }, true); });
