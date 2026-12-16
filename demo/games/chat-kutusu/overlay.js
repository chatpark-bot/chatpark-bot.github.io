// Chat Overlay (overlay): sohbet mesajları HTML katmanında. 8 tema; renkler, yazı tipi ve animasyonlar ayarlardan.
Chatpark.register('chat-kutusu', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, ilk = true, ornekVar = false;
  const TEMALAR = ['temiz', 'kutu', 'kart', 'baloncuk', 'kalin', 'neon', 'liste', 'kick', 'rpg', 'kawaii', 'not', 'mesajlasma', 'terminal'];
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

    /* Oyun diyaloğu: piksel çerçeve, ad sekmesi, harf harf yazılan metin */
    .ck.t-rpg .ck-m { margin-top: .7em; background: var(--cw-arka); border: 3px solid #fff; box-shadow: 0 0 0 3px var(--cw-arka-tam), var(--cw-golge); border-radius: var(--cw-kose); padding: .75em .8em .55em; }
    .ck.t-rpg .ck-ust { position: absolute; top: -.85em; left: .6em; display: inline-flex !important; align-items: center; gap: .2em; background: var(--ad); padding: 0 .45em; border: 3px solid #fff; border-radius: 4px; line-height: 1.25; }
    .ck.t-rpg .ck-ad { color: #0d1030; text-transform: uppercase; font-size: .8em; }
    .ck.t-rpg .ck-ad::after { content: none; }
    .ck.t-rpg .ck-m:last-child::after { content: "▼"; position: absolute; right: .45em; bottom: .1em; font-size: .55em; animation: ckOk .8s steps(2) infinite; }
    @keyframes ckOk { 50% { opacity: 0; } }
    /* Pastel kawaii */
    .ck.t-kawaii .ck-m { background: var(--cw-arka); border: 3px dashed color-mix(in srgb, var(--ad) 55%, #fff); border-radius: var(--cw-kose); padding: .45em .8em; box-shadow: var(--cw-golge); }
    .ck.t-kawaii .ck-m:nth-child(even) { background: color-mix(in srgb, var(--cw-arka-tam) 70%, #dff0ff); }
    .ck.t-kawaii .ck-ad { color: color-mix(in srgb, var(--ad) 70%, #ff4f9a); }
    .ck.t-kawaii .ck-ad::after { content: " ♡ "; color: #ff6fa5; }
    /* Not kâğıdı: sarı/pembe/mavi notlar, hafif eğik, bantlı */
    .ck.t-not .ck-m { background: #fff59a; color: var(--cw-yazi); padding: .4em .8em .45em; border-radius: var(--cw-kose); box-shadow: var(--cw-golge); transform: rotate(-1.2deg); }
    .ck.t-not .ck-m:nth-child(3n+2) { background: #ffc8e0; transform: rotate(1deg); }
    .ck.t-not .ck-m:nth-child(3n) { background: #bfe6ff; transform: rotate(-.4deg); }
    .ck.t-not .ck-m::before { content: ""; position: absolute; top: -.45em; left: 50%; width: 3.2em; height: .9em; margin-left: -1.6em; background: rgba(255,255,255,.55); transform: rotate(-3deg); box-shadow: 0 1px 2px rgba(0,0,0,.1); }
    .ck.t-not .ck-ad { color: color-mix(in srgb, var(--ad) 55%, #2a2418); }
    .ck.t-not .rozetsiz .cw-rozet { display: none; }
    /* Mesajlaşma: yuvarlak harf avatarı ve konuşma baloncuğu */
    .ck.t-mesajlasma .ck-m { display: grid; grid-template-columns: 1.6em 1fr; column-gap: .45em; align-items: end; padding: 0; }
    .ck.t-mesajlasma .ck-m::before { content: attr(data-bas); grid-row: 1 / span 2; width: 1.6em; height: 1.6em; border-radius: 50%; background: var(--ad); color: #0b0d14; font-weight: 900; font-size: .9em; display: flex; align-items: center; justify-content: center; text-shadow: none; }
    .ck.t-mesajlasma .ck-ust { display: block; font-size: .7em; margin: 0 0 .2em .7em; opacity: .9; }
    .ck.t-mesajlasma .ck-ad::after { content: none; }
    .ck.t-mesajlasma .ck-metin { display: inline-block; justify-self: start; max-width: 100%; box-sizing: border-box; background: var(--cw-arka); border-radius: var(--cw-kose) var(--cw-kose) var(--cw-kose) 4px; padding: .45em .8em; box-shadow: var(--cw-golge); }
    /* Terminal: tek kutu, pencere çubuğu, yeşil yazı, yanıp sönen imleç */
    .ck.t-terminal { background: var(--cw-arka); border: 1px solid color-mix(in srgb, var(--cw-yazi) 25%, transparent); border-radius: var(--cw-kose); box-shadow: var(--cw-golge); padding: 2.1em .9em .7em; position: relative; text-shadow: 0 0 6px color-mix(in srgb, var(--cw-yazi) 60%, transparent); }
    .ck.t-terminal::before { content: "● ● ●   chat.log"; position: absolute; left: 0; right: 0; top: 0; padding: .25em .7em; font-size: .7em; letter-spacing: .1em; color: color-mix(in srgb, var(--cw-yazi) 60%, transparent); background: color-mix(in srgb, var(--cw-yazi) 9%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--cw-yazi) 20%, transparent); border-radius: var(--cw-kose) var(--cw-kose) 0 0; }
    .ck.t-terminal .ck-m::before { content: "> "; opacity: .7; }
    .ck.t-terminal .ck-ad::before { content: "["; } .ck.t-terminal .ck-ad::after { content: "] "; }
    .ck.t-terminal .ck-m:last-child::after { content: ""; display: inline-block; width: .55em; height: 1em; margin-left: .2em; vertical-align: -.15em; background: var(--cw-yazi); animation: ckOk 1s steps(2) infinite; }
    .ck.t-terminal .cw-rozet { display: none; }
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
  // oyun diyaloğu: metin harf harf yazılır (emote resimleri bütün olarak gelir)
  function daktilo(el) {
    if (!el) return;
    const parcalar = []; el.childNodes.forEach(n => parcalar.push(n)); el.innerHTML = '';
    let i = 0, j = 0, metin = null;
    const adim = () => {
      if (!el.isConnected) return;
      if (metin) { metin.textContent += metin.dataset.tam[j++]; if (j >= metin.dataset.tam.length) { metin = null; i++; } }
      else if (i < parcalar.length) { const n = parcalar[i]; if (n.nodeType === 3) { metin = document.createElement('span'); metin.dataset.tam = n.textContent; j = 0; el.appendChild(metin); if (!n.textContent.length) { metin = null; i++; } } else { el.appendChild(n); i++; } }
      else return;
      setTimeout(adim, 28);
    };
    adim();
  }
  function ekle(m, anim = true) {
    const el = document.createElement('div');
    el.className = 'ck-m' + (anim && S.animasyon !== 'yok' ? ' cw-gir-' + (S.animasyon || 'kay') : '');
    el.dataset.ad = m.ad; el.dataset.renk = m.renk || ''; el.dataset.bas = String(m.ad || '?').charAt(0).toLocaleUpperCase('tr');
    el.style.setProperty('--ad', adRenk(m.ad, m.renk));
    el.innerHTML = `<span class="ck-ust">${S.rozet === false ? '' : C.rozetHtml(m.rozetler)}<span class="ck-ad">${C.esc(m.ad)}</span></span><span class="ck-metin">${C.mesajHtml(m.metin)}</span>`;
    kutu.appendChild(el);
    if (anim && tema() === 'rpg') daktilo(el.querySelector('.ck-metin'));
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
