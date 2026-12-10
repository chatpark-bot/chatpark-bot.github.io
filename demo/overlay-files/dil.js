// Chatpark dil motoru: Türkçe metni sözlükten çevirir. Hem Node (sunucu) hem tarayıcıda (panel, overlay) çalışır.
// Sözlük anahtarları Türkçe metnin kendisi; {isim}, {0} gibi yer tutucular joker olur ve yakalanan parça da çevrilir.
(function (kok) {
  const KACIR = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let eksikTopla = null;
  try {
    if (typeof window !== 'undefined' && window.__cpEksik) eksikTopla = t => window.__cpEksik.add(t);
    else if (typeof process !== 'undefined' && process.env && process.env.CHATPARK_DIL_EKSIK) {
      const fs = require('fs'), dosya = process.env.CHATPARK_DIL_EKSIK, gorulen = new Set();
      eksikTopla = t => { if (gorulen.has(t)) return; gorulen.add(t); try { fs.appendFileSync(dosya, JSON.stringify(t) + '\n'); } catch (e) { /* */ } };
    }
  } catch (e) { /* */ }
  function olustur(sozluk) {
    const tam = new Map(), desenler = [];
    for (const [k, v] of Object.entries(sozluk || {})) {
      if (!v) continue;
      tam.set(k, v);
      if (!/\{\w+\}/.test(k)) continue;
      const sabit = k.replace(/\{\w+\}/g, '');
      if (!/[A-Za-zÇĞİÖŞÜçğıöşü]{2}/.test(sabit)) continue;   // sadece joker olan anahtarlar her şeye uyar, alma
      if (/^(ve|ile|veya)$/.test(sabit.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, ''))) continue;   // "{isim} ve {odul}" gibi yardım metinleri de her şeye uyar
      const adlar = [];
      const kaynak = k.split(/(\{\w+\})/).map(p => { const m = p.match(/^\{(\w+)\}$/); if (m) { adlar.push(m[1]); return '([\\s\\S]*?)'; } return KACIR(p); }).join('');
      desenler.push({ re: new RegExp('^' + kaynak + '$'), adlar, v, uzunluk: sabit.length });
    }
    desenler.sort((a, b) => b.uzunluk - a.uzunluk);
    const bellek = new Map();
    function cevir(t, derinlik = 0) {
      if (typeof t !== 'string' || !t || derinlik > 3) return t;
      const hazir = tam.get(t); if (hazir !== undefined) return hazir;
      if (bellek.has(t)) return bellek.get(t);
      let r = t;
      const m0 = t.match(/^(\s*)([\s\S]*?)(\s*)$/);
      if ((m0[1] || m0[3]) && m0[2]) { const ic = cevir(m0[2], derinlik + 1); if (ic !== m0[2]) r = m0[1] + ic + m0[3]; }
      if (r === t && /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(t)) {
        for (const d of desenler) {
          const m = d.re.exec(t); if (!m) continue;
          const deg = {}; d.adlar.forEach((a, i) => { deg[a] = cevir(m[i + 1], derinlik + 1); });
          r = d.v.replace(/\{(\w+)\}/g, (x, a) => (a in deg ? deg[a] : x));
          break;
        }
        // "Oyun: mesaj" biçimindeki kayıtlar: iki parçayı ayrı çevir
        if (r === t) { const i = t.indexOf(': '); if (i > 0) { const a = cevir(t.slice(0, i), derinlik + 1), b = cevir(t.slice(i + 2), derinlik + 1); if (a !== t.slice(0, i) || b !== t.slice(i + 2)) r = a + ': ' + b; } }
      }
      // metnin içinde geçen komutlar (!atla → !drop)
      r = r.replace(/![A-Za-zçğıöşü]+/g, w => { const k = tam.get(w); return k && k[0] === '!' ? k : w; });
      // geliştirme: çevrilemeyen metinleri topla (window.__cpEksik ya da CHATPARK_DIL_EKSIK)
      if (r === t && derinlik === 0 && eksikTopla) eksikTopla(t);
      if (bellek.size > 4000) bellek.clear();
      bellek.set(t, r);
      return r;
    }
    return cevir;
  }
  if (typeof module === 'object' && module.exports) module.exports = { olustur };
  else kok.ChatparkDil = { olustur };
})(typeof window !== 'undefined' ? window : this);
