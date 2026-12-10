// Emoji Kombosu (overlay): büyük emoji + ×sayı, her artışta zıplar.
Chatpark.register('emoji-kombo', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, zaman = null, anahtar = null;
  C.stil('emoji-kombo', `
    .kb { display: flex; align-items: center; gap: 18px; opacity: 0; transition: opacity .3s; }
    .kb.acik { opacity: 1; }
    .kb-f { filter: drop-shadow(0 6px 14px rgba(0,0,0,.45)); }
    .kb-s { display: flex; flex-direction: column; line-height: .95; }
    .kb-x { font-size: 84px; font-weight: 950; font-style: italic; -webkit-text-stroke: 3px rgba(0,0,0,.55); paint-order: stroke fill; font-variant-numeric: tabular-nums; }
    .kb-y { font-size: 26px; font-weight: 900; letter-spacing: 3px; color: #fff; text-shadow: 0 2px 6px rgba(0,0,0,.8); }
    .kb.zipla .kb-f, .kb.zipla .kb-x { animation: kbZipla .35s cubic-bezier(.3,1.6,.5,1); }
    .kb-cubuk { height: 6px; border-radius: 3px; margin-top: 8px; background: rgba(255,255,255,.25); overflow: hidden; }
    .kb-cubuk i { display: block; height: 100%; border-radius: 3px; transform-origin: left; }
    @keyframes kbZipla { 0% { transform: scale(1.35) rotate(-6deg); } 100% { transform: scale(1); } }
  `);
  const kutu = document.createElement('div'); kutu.className = 'kb'; api.kok.appendChild(kutu);
  function goster(d) {
    const renk = S.renk || '#ffcc3d', ayni = anahtar === d.f.anahtar && kutu.classList.contains('acik');
    anahtar = d.f.anahtar;
    if (!ayni) kutu.innerHTML = `<div class="kb-f">${C.ifadeHtml(d.f, 110)}</div><div class="kb-s"><span class="kb-x"></span><span class="kb-y"></span><div class="kb-cubuk"><i></i></div></div>`;
    const x = kutu.querySelector('.kb-x'); x.textContent = '×' + d.adet; x.style.color = renk;
    kutu.querySelector('.kb-y').textContent = S.yazi || '';
    const c = kutu.querySelector('.kb-cubuk i'); c.style.background = renk;
    c.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: d.sure, fill: 'forwards' });
    kutu.classList.add('acik'); kutu.classList.remove('zipla'); void kutu.offsetWidth; kutu.classList.add('zipla');
    C.konum(kutu, S, 'sag');
    clearTimeout(zaman); zaman = setTimeout(() => kutu.classList.remove('acik'), d.sure);
  }
  return { onGame(pub) { S = pub.settings || {}; C.konum(kutu, S, 'sag'); }, onEvent(type, data) { if (type === 'kombo') goster(data); } };
});
