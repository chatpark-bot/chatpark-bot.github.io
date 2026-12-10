// Ekranda Emojiler (overlay): her emoji kendi CSS animasyonuyla uçar, bitince silinir.
Chatpark.register('emojiler', function (api) {
  const C = window.ChatparkWidget;
  let S = {};
  C.stil('emojiler', `
    .em { position: absolute; left: 0; top: 0; will-change: transform, opacity; filter: drop-shadow(0 4px 8px rgba(0,0,0,.35)); }
    .em img, .em span { display: block; }
  `);
  const kok = api.kok;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function xAraligi() { const a = S.alan || 'tum'; return a === 'sol' ? [40, 640] : a === 'sag' ? [1280, 1860] : a === 'orta' ? [560, 1360] : [40, 1860]; }
  function ucur(f) {
    const boy = Number(S.boyutPx) || 72, sure = (Number(S.sure) || 5) * 1000, tip = S.animasyon || 'yuksel';
    const el = document.createElement('div'); el.className = 'em';
    el.innerHTML = C.ifadeHtml(f, boy);
    kok.appendChild(el);
    const [x0, x1] = xAraligi(), x = rnd(x0, x1 - boy);
    let kf;
    if (tip === 'yuksel') { const s = rnd(-60, 60); kf = [{ transform: `translate(${x}px, 1100px) scale(.6)`, opacity: 0 }, { transform: `translate(${x + s}px, 760px) scale(1)`, opacity: 1, offset: .15 }, { transform: `translate(${x - s}px, 300px) scale(1)`, opacity: 1, offset: .7 }, { transform: `translate(${x + s}px, -160px) scale(.9)`, opacity: 0 }]; }
    else if (tip === 'yagmur') { const r = rnd(-180, 180); kf = [{ transform: `translate(${x}px, -180px) rotate(0)`, opacity: 1 }, { transform: `translate(${x + rnd(-80, 80)}px, 1120px) rotate(${r}deg)`, opacity: 1 }]; }
    else if (tip === 'patla') { const y = rnd(120, 900); kf = [{ transform: `translate(${x}px, ${y}px) scale(0)`, opacity: 0 }, { transform: `translate(${x}px, ${y}px) scale(1.3)`, opacity: 1, offset: .12 }, { transform: `translate(${x}px, ${y - 40}px) scale(1)`, opacity: 1, offset: .75 }, { transform: `translate(${x}px, ${y - 90}px) scale(.8)`, opacity: 0 }]; }
    else { const p = []; let px = x, py = rnd(100, 900), vx = rnd(-1, 1) > 0 ? 1 : -1, vy = rnd(-1, 1) > 0 ? 1 : -1; for (let i = 0; i <= 6; i++) { p.push({ transform: `translate(${px}px, ${py}px)`, opacity: i === 6 ? 0 : 1 }); px = Math.max(0, Math.min(1920 - boy, px + vx * rnd(200, 500))); py = Math.max(0, Math.min(1080 - boy, py + vy * rnd(150, 400))); vx = -vx; if (Math.random() < .5) vy = -vy; } kf = p; }
    const a = el.animate(kf, { duration: sure * rnd(.85, 1.15), easing: tip === 'yagmur' ? 'cubic-bezier(.4,0,.9,.6)' : 'ease-in-out', fill: 'forwards' });
    a.onfinish = () => el.remove();
  }
  return {
    onGame(pub) { S = pub.settings || {}; },
    onEvent(type, data) { if (type === 'ifade') data.liste.forEach((f, i) => setTimeout(() => ucur(f), i * 120)); }
  };
});
