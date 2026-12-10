// Chat Overlay (overlay): sohbet mesajları HTML katmanında. 8 tema; renkler, yazı tipi ve animasyonlar ayarlardan.
Chatpark.register('chat-kutusu', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, ilk = true, ornekVar = false;
  const TEMALAR = ['temiz', 'kutu', 'kart', 'baloncuk', 'kalin', 'neon', 'liste', 'kick'];
  C.stil('chat-kutusu', `
    .ck { display: flex; flex-direction: column; justify-content: flex-end; gap: var(--ck-aralik); max-height: 1000px; overflow: hidden; color: var(--cw-yazi); font-family: var(--cw-font); }
    .ck.ust { flex-direction: column-reverse; justify-content: flex-end; }
    .ck-m { line-height: 1.4; word-wrap: break-word; overflow-wrap: anywhere; position: relative; text-shadow: var(--cw-kontur); }
    .ck-ust { display: inline; }
    .ck-ad { font-weight: 800; color: var(--ad); }
    .ck-ad::after { content: ':'; margin-right: .35em; }
    .ck-metin { display: inline; }
    .ck-metin .cw-emote { height: var(--ck-emote); margin: -.25em .05em; }
    .ck.adust .ck-ust, .ck.t-kart .ck-ust, .ck.t-baloncuk .ck-ust, .ck.t-kalin .ck-ust { display: block; margin-bottom: 3px; }
    .ck.adust .ck-ad::after, .ck.t-kart .ck-ad::after, .ck.t-baloncuk .ck-ad::after, .ck.t-kalin .ck-ad::after { content: none; }
    .ck.adust .ck-metin, .ck.t-kart .ck-metin, .ck.t-baloncuk .ck-metin, .ck.t-kalin .ck-metin { display: block; }
    /* Temiz: kutusuz */
    .ck.t-temiz .ck-m { padding: 2px 0; }
    /* Kutu: her mesaj ayrı kutu */
    .ck.t-kutu .ck-m { background: var(--cw-arka); border-radius: var(--cw-kose); padding: .45em .7em; box-shadow: var(--cw-golge); }
    /* Kart: üstte küçük büyük harfli ad, solda ad renginde şerit */
    .ck.t-kart .ck-m { background: var(--cw-arka); border-radius: var(--cw-kose); padding: .5em .8em .6em; border-left: 4px solid var(--ad); box-shadow: var(--cw-golge); }
    .ck.t-kart .ck-ad { font-size: .68em; letter-spacing: .1em; text-transform: uppercase; }
    /* Baloncuk: ad üstte, mesaj kuyruklu balonda */
    .ck.t-baloncuk .ck-m { padding: 0; }
    .ck.t-baloncuk .ck-ust { margin: 0 0 4px .5em; font-size: .78em; }
    .ck.t-baloncuk .ck-metin { display: inline-block; max-width: 100%; box-sizing: border-box; background: var(--cw-arka); border-radius: var(--cw-kose) var(--cw-kose) var(--cw-kose) 4px; padding: .45em .75em; box-shadow: var(--cw-golge); }
    /* Kalın: ad renkli etiket, mesaj altındaki kutuda */
    .ck.t-kalin .ck-m { padding: 0; }
    .ck.t-kalin .ck-ust { display: inline-flex !important; align-items: center; gap: .25em; margin: 0 0 -4px .4em; position: relative; z-index: 1; background: var(--ad); padding: .1em .55em; border-radius: 6px; }
    .ck.t-kalin .ck-ad { color: #0b0d14; font-weight: 900; text-transform: uppercase; font-size: .78em; letter-spacing: .03em; }
    .ck.t-kalin .ck-metin { background: var(--cw-arka); border-radius: var(--cw-kose); padding: .65em .8em .5em; box-shadow: var(--cw-golge); font-weight: 600; }
    /* Neon: ad renginde parlayan çerçeve */
    .ck.t-neon .ck-m { background: var(--cw-arka); border-radius: var(--cw-kose); padding: .45em .75em; border: 2px solid var(--ad); box-shadow: 0 0 14px var(--ad), inset 0 0 10px rgba(0,0,0,.5); }
    .ck.t-neon .ck-ad { text-shadow: 0 0 8px var(--ad); }
    /* Tek kutu: bütün sohbet tek kutuda */
    .ck.t-liste { background: var(--cw-arka); border-radius: var(--cw-kose); padding: 14px 16px; box-shadow: var(--cw-golge); }
    /* Kick: koyu, solda yeşil şerit */
    .ck.t-kick .ck-m { background: var(--cw-arka); border-radius: calc(var(--cw-kose) / 2); padding: .45em .7em; border-left: 3px solid var(--cw-vurgu); }
  `);
  const kutu = document.createElement('div');
  kutu.setAttribute('data-cevirme', '');
  api.kok.appendChild(kutu);
  const tema = () => (TEMALAR.includes(S.chatTema) ? S.chatTema : (S.stil === 'liste' ? 'liste' : 'kutu'));

  function duzen() {
    kutu.className = `ck t-${tema()}${S.siralama === 'ust' ? ' ust' : ''}${S.adUstte ? ' adust' : ''}`;
    C.gorunumUygula(kutu, S);
    kutu.style.width = (Number(S.genislik) || 480) + 'px';
    kutu.style.fontSize = (Number(S.yaziBoyu) || 22) + 'px';
    kutu.style.setProperty('--ck-aralik', (Number(S.aralik ?? 8)) + 'px');
    kutu.style.setProperty('--ck-emote', (Number(S.emoteBoyu) || 1.6) + 'em');
    kutu.querySelectorAll('.ck-m').forEach(el => el.style.setProperty('--ad', adRenk(el.dataset.ad, el.dataset.renk)));
    C.konum(kutu, S, 'sol-alt');
  }
  const adRenk = (ad, renk) => (S.renkliAd === false ? (S.adRenk || '#53fc18') : C.adRengi(ad, renk));
  function ekle(m, anim = true) {
    const el = document.createElement('div');
    el.className = 'ck-m' + (anim && S.animasyon !== 'yok' ? ' cw-gir-' + (S.animasyon || 'kay') : '');
    el.dataset.ad = m.ad; el.dataset.renk = m.renk || '';
    el.style.setProperty('--ad', adRenk(m.ad, m.renk));
    el.innerHTML = `<span class="ck-ust">${S.rozet === false ? '' : C.rozetHtml(m.rozetler)}<span class="ck-ad">${C.esc(m.ad)}</span></span><span class="ck-metin">${C.mesajHtml(m.metin)}</span>`;
    kutu.appendChild(el);
    const enCok = Number(S.enCok) || 10;
    const canli = [...kutu.children].filter(x => !x.dataset.cikiyor);
    if (canli.length > enCok) canli.slice(0, canli.length - enCok).forEach(x => x.remove());
    const sure = Number(S.sure) || 0;
    if (sure) setTimeout(() => C.cikar(el, S.cikis || 'belir'), sure * 1000);
  }
  // panel önizlemesinde sohbet boşsa örnek mesajlar
  const ORNEK = [['deniz', 'Selam herkese! 👋', ['subscriber'], '#53fc18'], ['mod_ali', 'Kurallara dikkat 🙏', ['moderator'], '#7ad3ff'], ['elif', 'Bu yayın efsane 🔥🔥', ['vip'], '#ff7ad9'], ['kaan', 'GG WP', [], '#ffb347']];
  return {
    onGame(pub) {
      S = pub.settings || {};
      if (ilk) {
        ilk = false;
        const son = (pub.overlay && pub.overlay.son) || [];
        if (son.length) son.slice(-(Number(S.enCok) || 10)).forEach(m => ekle(m, false));
        else if (window.CHATPARK_SESSIZ) { ornekVar = true; ORNEK.forEach(([ad, metin, rozetler, renk]) => ekle({ ad, metin, rozetler, renk }, false)); }
      }
      duzen();
    },
    onEvent(type, data) {
      if (type === 'mesaj') { if (ornekVar) { kutu.innerHTML = ''; ornekVar = false; } ekle(data); }
      if (type === 'temizle') kutu.innerHTML = '';
    }
  };
});
