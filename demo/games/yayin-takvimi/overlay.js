// Yayın Takvimi (overlay)
Chatpark.register('yayin-takvimi', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, D = {};
  C.stil('yayin-takvimi', `
    .yt { font-family: var(--cw-font); color: var(--cw-yazi); font-size: var(--yt-boy, 20px); background: var(--cw-arka); border-radius: var(--cw-kose); box-shadow: var(--cw-golge); padding: .7em .9em; min-width: 11em; }
    .yt-b { font-size: .6em; font-weight: 900; letter-spacing: .16em; color: var(--cw-vurgu); margin-bottom: .5em; }
    .yt-l { display: grid; gap: .3em; }
    .yt.yatay .yt-l { grid-template-columns: repeat(var(--yt-n, 7), minmax(4.2em, 1fr)); gap: .4em; }
    .yt-g { display: flex; align-items: baseline; gap: .6em; padding: .25em .45em; border-radius: .4em; }
    .yt.yatay .yt-g { flex-direction: column; align-items: center; gap: .1em; text-align: center; padding: .4em .3em; background: rgba(255,255,255,.05); }
    .yt-g b { width: 2.6em; font-weight: 850; } .yt.yatay .yt-g b { width: auto; }
    .yt-g span { font-weight: 700; font-variant-numeric: tabular-nums; }
    .yt-g em { font-style: normal; font-size: .78em; opacity: .75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 12em; }
    .yt-g.kapali { opacity: .35; }
    .yt-g.bugun { background: color-mix(in srgb, var(--cw-vurgu) 22%, transparent); box-shadow: inset 3px 0 0 var(--cw-vurgu); }
    .yt.yatay .yt-g.bugun { box-shadow: inset 0 -3px 0 var(--cw-vurgu); }
    .yt-s { margin-top: .6em; padding-top: .5em; border-top: 1px solid rgba(255,255,255,.12); font-size: .72em; font-weight: 700; }
    .yt-s b { color: var(--cw-vurgu); }
  `);
  const kok = document.createElement('div'); api.kok.appendChild(kok);
  const saat = v => { const m = String(v || '').match(/^(\d{1,2})[:.](\d{2})$/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; };
  function siradaki(l) {
    const simdi = new Date(); let en = null;
    for (const x of l) { const s = saat(S[x.g + 'Saat']); if (!s) continue; const [h, d] = s.split(':').map(Number);
      for (let ek = 0; ek < 8; ek++) { const t = new Date(simdi); t.setDate(simdi.getDate() + ek); t.setHours(h, d, 0, 0); if (t.getDay() !== x.gun || t <= simdi) continue; if (!en || t < en.t) en = { ...x, s, t }; break; } }
    return en;
  }
  const kalan = ms => { const dk = Math.round(ms / 60000), g = Math.floor(dk / 1440), s = Math.floor(dk / 60) % 24, d = dk % 60; return g ? `${g} gün ${s} sa` : s ? `${s} sa ${d} dk` : `${Math.max(1, d)} dk`; };
  function ciz() {
    const tum = D.gunler || [], bugun = new Date().getDay();
    const acik = tum.filter(x => S[x.g + 'Acik']), l = S.kapaliGoster ? tum : acik;
    const sr = S.sonrakiGoster !== false ? siradaki(acik) : null;
    kok.innerHTML = `<div class="yt ${S.dizilim === 'yatay' ? 'yatay' : 'dikey'}" style="--yt-boy:${Number(S.yaziBoyu) || 20}px;--yt-n:${l.length || 1}">
      ${S.baslik ? `<div class="yt-b">${C.esc(S.baslik)}</div>` : ''}
      <div class="yt-l">${l.length ? l.map(x => { const on = S[x.g + 'Acik']; return `<div class="yt-g${on ? '' : ' kapali'}${S.bugunVurgula !== false && x.gun === bugun ? ' bugun' : ''}"><b>${C.esc(x.kisa)}</b><span>${on ? C.esc(saat(S[x.g + 'Saat']) || '—') : '—'}</span>${on && S[x.g + 'Ne'] ? `<em data-cevirme>${C.esc(S[x.g + 'Ne'])}</em>` : ''}</div>`; }).join('') : '<div class="yt-g kapali"><span>Plan yok</span></div>'}</div>
      ${sr ? `<div class="yt-s">Sıradaki: <b>${C.esc(sr.ad)} ${C.esc(sr.s)}</b> · ${kalan(sr.t - Date.now())} sonra</div>` : ''}
    </div>`;
    C.gorunumUygula(kok.firstElementChild, S);
    C.konum(kok, S, 'sag');
  }
  setInterval(() => { if (kok.isConnected) ciz(); }, 60000);
  return { onGame(pub) { S = pub.settings || {}; D = pub.overlay || {}; ciz(); } };
});
