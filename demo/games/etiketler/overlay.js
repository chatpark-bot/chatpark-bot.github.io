// Etkinlik Etiketleri (overlay): ortak görünüm motoruyla 6 tema
Chatpark.register('etiketler', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, son = {}, donenI = 0, donenZaman = null, onceki = {};
  const SIRA = ['takip', 'abone', 'hediye', 'raid', 'enCok'];
  const IKON = { takip: '♥', abone: '★', hediye: '🎁', raid: '⚑', enCok: '👑' };
  const KISA = { takip: 'Takipçi', abone: 'Abone', hediye: 'Hediye', raid: 'Raid', enCok: 'En cömert' };
  C.stil('etiketler', `
    .et { display: flex; gap: var(--et-ara, 10px); font-family: var(--cw-font); color: var(--cw-yazi); }
    .et.dikey, .et.donen { flex-direction: column; align-items: flex-start; }
    .et-s { font-size: var(--et-boy, 22px); font-weight: 700; white-space: nowrap; text-shadow: var(--cw-kontur); display: flex; align-items: center; gap: .45em; }
    .et-s b { font-weight: 850; color: var(--cw-vurgu); }
    .et-i { color: var(--cw-vurgu); font-size: .85em; }
    .t-kutu .et-s { background: var(--cw-arka); border-radius: var(--cw-kose); padding: .45em .85em; box-shadow: var(--cw-golge); }
    .t-temiz .et-s { padding: .1em 0; }
    .t-kapsul .et-s { background: var(--cw-arka); border-radius: 999px; padding: .3em .9em .3em .3em; box-shadow: var(--cw-golge); }
    .t-kapsul .et-e { background: var(--cw-vurgu); color: #000; border-radius: 999px; padding: .25em .7em; font-size: .62em; font-weight: 900; letter-spacing: .06em; text-transform: uppercase; text-shadow: none; }
    .t-kapsul .et-s b { color: var(--cw-yazi); }
    .t-kart .et-s { flex-direction: column; align-items: flex-start; gap: .1em; background: var(--cw-arka); border-radius: var(--cw-kose); border-left: 4px solid var(--cw-vurgu); padding: .45em .9em; box-shadow: var(--cw-golge); }
    .t-kart .et-e { font-size: .55em; letter-spacing: .12em; text-transform: uppercase; opacity: .7; font-weight: 800; }
    .t-kart .et-s b { font-size: 1.1em; }
    .t-neon .et-s { background: var(--cw-arka); border: 2px solid var(--cw-vurgu); border-radius: var(--cw-kose); padding: .45em .85em; box-shadow: 0 0 14px var(--cw-vurgu), inset 0 0 10px color-mix(in srgb, var(--cw-vurgu) 30%, transparent); }
    .t-neon .et-s b { text-shadow: 0 0 10px var(--cw-vurgu); }
    .t-serit .et-s { background: var(--cw-arka); border-radius: var(--cw-kose); overflow: hidden; gap: 0; box-shadow: var(--cw-golge); }
    .t-serit .et-e { background: var(--cw-vurgu); color: #000; align-self: stretch; display: flex; align-items: center; padding: 0 .8em; font-size: .6em; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; text-shadow: none; }
    .t-serit .et-s b { padding: .45em .85em; color: var(--cw-yazi); }
  `);
  const kutu = document.createElement('div'); api.kok.appendChild(kutu);
  const isimB = v => `<b data-cevirme>${C.esc(v.isim)}</b>`;
  // tam cümle (kutu, temiz, neon) ya da etiket + isim (kapsül, kart, şerit)
  function yazi(k) {
    const v = son[k], sablon = C.cevir(S[k + 'Yazi'] || ''), tema = S.etTema || 'kutu';
    if (['kapsul', 'kart', 'serit'].includes(tema)) {
      const etiket = C.esc(sablon.split('{')[0].replace(/[:\s]+$/, '') || C.cevir(KISA[k]));
      const ek = v && v.adet && (k === 'hediye' || k === 'enCok') ? ` ×${v.adet}` : v && k === 'raid' && v.izleyici ? ` · ${v.izleyici}` : '';
      return `<span class="et-e">${etiket}</span>${v ? isimB(v) + C.esc(ek) : `<b>${C.esc(S.bosYazi || '—')}</b>`}`;
    }
    const ik = S.ikon !== false ? `<span class="et-i">${IKON[k]}</span>` : '';
    if (!v) return ik + '<span>' + C.esc(sablon.replace(/\{\w+\}.*$/, '').trim() + ' ' + (S.bosYazi || '—')) + '</span>';
    return ik + '<span>' + C.esc(sablon).replace(/\{(\w+)\}/g, (_, a) => a === 'isim' ? isimB(v) : C.esc(v[a] ?? '')) + '</span>';
  }
  function ciz() {
    const acik = SIRA.filter(k => S[k]);
    const l = S.dizilim === 'donen' ? (acik.length ? [acik[donenI % acik.length]] : []) : acik;
    kutu.className = `et ${S.dizilim || 'dikey'} t-${S.etTema || 'kutu'}`;
    C.gorunumUygula(kutu, S);
    kutu.style.setProperty('--et-boy', (Number(S.yaziBoyu) || 22) + 'px');
    kutu.style.setProperty('--et-ara', (Number(S.aralik ?? 10)) + 'px');
    const anim = S.animasyon && S.animasyon !== 'yok' ? 'cw-gir-' + S.animasyon : '';
    kutu.innerHTML = l.map(k => {
      // yalnızca değeri değişen (ya da sırası gelen) etiket animasyonla girer
      const imza = JSON.stringify(son[k] || null), yeni = onceki[k] !== imza || S.dizilim === 'donen';
      onceki[k] = imza;
      return `<div class="et-s ${yeni ? anim : ''}">${yazi(k)}</div>`;
    }).join('');
    C.konum(kutu, S, 'sol-ust');
  }
  function zamanla() {
    clearInterval(donenZaman);
    if (S.dizilim === 'donen') donenZaman = setInterval(() => { donenI++; ciz(); }, Math.max(3, Number(S.donenSure) || 6) * 1000);
  }
  return { onGame(pub) { const eskiSure = S.donenSure + S.dizilim; S = pub.settings || {}; son = (pub.overlay && pub.overlay.son) || {}; if (eskiSure !== S.donenSure + S.dizilim) zamanla(); ciz(); } };
});
