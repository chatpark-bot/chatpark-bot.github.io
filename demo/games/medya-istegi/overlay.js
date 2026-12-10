// Medya İsteği (overlay): YouTube oynatıcısı. Önizlemelerde (panel) video yerine kapak görseli gösterilir.
Chatpark.register('medya-istegi', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, calan = null, kapanis = null;
  C.stil('medya-istegi', `
    .mi { width: var(--mi-w, 640px); border-radius: 16px; overflow: hidden; background: #000; box-shadow: 0 20px 60px rgba(0,0,0,.5); border: 2px solid rgba(255,255,255,.12); }
    .mi-v { position: relative; aspect-ratio: 16 / 9; background: #000; }
    .mi-v iframe, .mi-v img { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; object-fit: cover; }
    .mi-b { display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: rgba(12,14,20,.95); color: #fff; font: 700 16px Inter, sans-serif; }
    .mi-b i { font-style: normal; color: #ff3d3d; font-size: 20px; }
    .mi-b span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .mi-b small { color: #9aa0ae; font-weight: 650; white-space: nowrap; }
    .mi-c { height: 4px; background: rgba(255,255,255,.1); } .mi-c > i { display: block; height: 100%; background: #ff3d3d; transform-origin: left; }
  `);
  const kok = document.createElement('div'); api.kok.appendChild(kok);
  // YouTube iframe ile konuşma (enablejsapi): bitti / hata olaylarını dinle, sesi ayarla
  addEventListener('message', e => {
    if (!calan || !/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) return;
    let d = e.data; try { d = typeof d === 'string' ? JSON.parse(d) : d; } catch (er) { return; }
    if (!d || !d.event) return;
    if (d.event === 'onStateChange' && d.info === 0) bitti('bitti');
    if (d.event === 'onError') bitti('hata');
    if (d.event === 'infoDelivery' && d.info && d.info.playerState === 0) bitti('bitti');
  });
  function bitti(tur) { if (!calan) return; const id = calan.id; api.send(tur, { id }); kapat(); }
  function komut(f, args = []) { const fr = kok.querySelector('iframe'); if (fr && fr.contentWindow) fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: f, args }), '*'); }
  function oynat(d) {
    calan = d; clearTimeout(kapanis);
    const onizleme = !!window.CHATPARK_SESSIZ;
    const ust = d.bas || 0, son = ust + (Number(d.sure) || 180);
    const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(d.vid)}?autoplay=1&controls=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&start=${ust}&end=${son}&origin=${encodeURIComponent(location.origin)}`;
    kok.innerHTML = `<div class="mi" style="--mi-w:${Number(S.genislik) || 640}px"><div class="mi-v">${onizleme ? `<img src="https://i.ytimg.com/vi/${encodeURIComponent(d.vid)}/hqdefault.jpg" alt="">` : `<iframe src="${src}" allow="autoplay; encrypted-media" title="Video isteği"></iframe>`}</div>
      ${S.baslikGoster !== false ? `<div class="mi-b"><i>▶</i><span data-cevirme>${C.esc(d.baslik || 'Video isteği')}</span><small data-cevirme>${C.esc(d.kim)}</small></div>` : ''}<div class="mi-c"><i></i></div></div>`;
    C.konum(kok, S, 'sag-ust');
    const gecen = d.basladi ? Math.max(0, (Date.now() - d.basladi) / 1000) : 0, kalan = Math.max(1, (Number(d.sure) || 180) - gecen);
    kok.querySelector('.mi-c > i').animate([{ transform: `scaleX(${gecen / (Number(d.sure) || 180)})` }, { transform: 'scaleX(1)' }], { duration: kalan * 1000, easing: 'linear', fill: 'both' });
    const fr = kok.querySelector('iframe');
    if (fr) fr.addEventListener('load', () => { fr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: d.id }), '*'); setTimeout(() => komut('setVolume', [Number(d.ses ?? 60)]), 800); });
    kok.firstElementChild.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out', fill: 'both' });
    kapanis = setTimeout(() => { if (calan && calan.id === d.id) kapat(); }, (kalan + 8) * 1000);   // güvenlik: sunucudan "dur" gelmezse
  }
  function kapat() { calan = null; clearTimeout(kapanis); const el = kok.firstElementChild; if (!el) return; const a = el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.95)' }], { duration: 250, fill: 'both' }); a.onfinish = () => { if (!calan) kok.innerHTML = ''; }; }
  return {
    onGame(pub) {
      S = pub.settings || {};
      const c = pub.overlay && pub.overlay.calan;
      if (c && (!calan || calan.id !== c.id)) oynat(c);   // overlay sonradan açıldıysa kaldığı yerden
      else if (!c && calan) kapat();
    },
    onEvent(type, d) { if (type === 'oynat') oynat(d); if (type === 'dur' && calan && (!d.id || d.id === calan.id)) kapat(); }
  };
});
