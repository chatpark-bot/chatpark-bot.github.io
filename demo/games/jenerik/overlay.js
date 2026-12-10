// Kapanış Jeneriği (overlay): tam ekran, aşağıdan yukarı kayan teşekkür listesi.
Chatpark.register('jenerik', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, anim = null;
  C.stil('jenerik', `
    .jn { position: absolute; inset: 0; display: none; overflow: hidden; color: #fff; }
    .jn-k { position: absolute; left: 0; right: 0; top: 0; text-align: center; text-shadow: 0 2px 10px rgba(0,0,0,.6); }
    .jn-b { font-size: 76px; font-weight: 950; line-height: 1.05; padding: 0 120px; }
    .jn-a { font-size: 30px; font-weight: 600; opacity: .85; margin-top: 18px; }
    .jn-bo { margin-top: 120px; }
    .jn-bo h3 { font-size: 26px; font-weight: 900; letter-spacing: 5px; text-transform: uppercase; margin: 0 0 22px; }
    .jn-bo div { font-size: 38px; font-weight: 700; line-height: 1.55; }
  `);
  const kutu = document.createElement('div'); kutu.className = 'jn'; api.kok.appendChild(kutu);
  function durdur() { if (anim) { anim.cancel(); anim = null; } kutu.style.display = 'none'; kutu.innerHTML = ''; }
  function oynat(d) {
    durdur();
    const renk = S.renk || '#53fc18';
    kutu.style.background = `rgba(5,7,10,${Number(S.arkaPlan ?? .75)})`;
    kutu.style.display = 'block';
    kutu.innerHTML = `<div class="jn-k"><div class="jn-b" style="color:${renk}">${C.esc(d.baslik || '')}</div>${d.altBaslik ? `<div class="jn-a">${C.esc(d.altBaslik)}</div>` : ''}
      ${d.bolumler.map(b => `<div class="jn-bo"><h3 style="color:${renk}">${C.esc(C.cevir(b.baslik))}</h3><div data-cevirme>${b.adlar.map(a => `<div>${C.esc(a)}</div>`).join('')}</div></div>`).join('')}
      <div style="height:200px"></div></div>`;
    const k = kutu.querySelector('.jn-k'), boy = k.offsetHeight, yol = 1080 + boy;
    const sure = yol / (Number(S.hiz) || 60) * 1000;
    kutu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, fill: 'forwards' });
    anim = k.animate([{ transform: 'translateY(1080px)' }, { transform: `translateY(${-boy}px)` }], { duration: sure, easing: 'linear', fill: 'forwards' });
    anim.onfinish = () => { kutu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, fill: 'forwards' }).onfinish = durdur; };
  }
  return { onGame(pub) { S = pub.settings || {}; }, onEvent(type, data) { if (type === 'oynat') oynat(data); if (type === 'durdur') durdur(); } };
});
