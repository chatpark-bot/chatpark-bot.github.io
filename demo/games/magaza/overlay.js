// Sadakat mağazası (overlay): satın alınan ödülün görseli/videosu, sesi ve "X, Y aldı" kartı.
Chatpark.register('magaza', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, kuyruk = [], aktif = false;
  C.stil('magaza', `
    .mg-sahne { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; pointer-events: none; }
    .mg-g img, .mg-g video { max-width: 640px; max-height: 480px; display: block; border-radius: 14px; }
    .mg-k { display: flex; align-items: center; gap: 14px; padding: 14px 24px; border-radius: 18px; background: rgba(12,14,20,.9); color: #fff; font-size: 28px; font-weight: 800; box-shadow: 0 12px 40px rgba(0,0,0,.45); border: 2px solid #53fc18; }
    .mg-k b { color: #53fc18; }
    .mg-k small { display: block; font-size: 20px; font-weight: 600; opacity: .85; margin-top: 4px; }
    .mg-gir { animation: mgGir .5s cubic-bezier(.2,.9,.3,1.2) both; }
    .mg-cik { transition: opacity .5s, transform .5s; opacity: 0; transform: scale(.9); }
    @keyframes mgGir { from { opacity: 0; transform: translateY(30px) scale(.9); } }
  `);
  const sahne = document.createElement('div'); sahne.className = 'mg-sahne'; api.kok.appendChild(sahne);
  const cal = (url, sv) => new Promise(r => { if (!url || window.CHATPARK_SESSIZ) return r(); const a = new Audio(url); a.volume = Math.max(0, Math.min(1, sv)); a.onended = a.onerror = () => r(); a.play().catch(() => r()); });
  async function goster(d) {
    aktif = true;
    const g = d.gorsel ? (/\.(webm|mp4)(\?|$)/i.test(d.gorsel) ? `<video src="${C.esc(d.gorsel)}" autoplay ${d.ses ? 'muted' : ''} playsinline></video>` : `<img src="${C.esc(d.gorsel)}" alt="">`) : '';
    sahne.innerHTML = `${g ? `<div class="mg-g mg-gir">${g}</div>` : ''}${d.kart ? `<div class="mg-k mg-gir" data-cevirme><span><b>${C.esc(d.isim)}</b> <span>${C.esc(C.cevir('aldı:'))}</span> ${C.esc(d.odul)}${d.girdi ? `<small>${C.esc(d.girdi)}</small>` : ''}</span></div>` : ''}`;
    await Promise.all([new Promise(r => setTimeout(r, (Number(d.sure) || 6) * 1000)), cal(d.ses, d.sesSeviye ?? .6).then(() => cal(d.ttsUrl, 1))]);
    sahne.querySelectorAll('.mg-g, .mg-k').forEach(e => e.classList.add('mg-cik'));
    await new Promise(r => setTimeout(r, 500));
    sahne.innerHTML = ''; aktif = false;
    if (kuyruk.length) setTimeout(() => goster(kuyruk.shift()), 600);
  }
  return {
    onGame(pub) { S = pub.settings || {}; },
    onEvent(type, d) { if (type === 'satis') { if (aktif) { if (kuyruk.length < 20) kuyruk.push(d); } else goster(d); } }
  };
});
