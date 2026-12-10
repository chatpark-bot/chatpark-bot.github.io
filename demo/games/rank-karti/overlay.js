// Rank Kartı (overlay): oyun, rank, puan çubuğu ve hedef
Chatpark.register('rank-karti', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, D = {};
  // ranka göre renk (adında geçen kelimeye bakar; yoksa vurgu rengi)
  const RENK = [[/radiant|challenger|predator|champion|global/i, '#ffe680'], [/immortal|grandmaster|grand master|elit|elite/i, '#ff4f7a'], [/ascendant|y[üu]ksel|master|usta/i, '#2fd38b'],
    [/diamond|elmas/i, '#b48cff'], [/platin|platinum/i, '#4fd1e8'], [/emerald|z[üu]mr[üu]t/i, '#2ecc71'], [/gold|alt[ıi]n/i, '#f5c542'], [/silver|g[üu]m[üu]ş|gumus/i, '#cfd6e0'],
    [/bronz|bronze/i, '#cd8a4b'], [/iron|demir/i, '#8a8f99']];
  const rankRengi = r => (RENK.find(([re]) => re.test(r || '')) || [])[1];
  C.stil('rank-karti', `
    .rk { display: flex; align-items: center; gap: .6em; font-family: var(--cw-font); color: var(--cw-yazi); font-size: var(--rk-boy, 28px); min-width: 9em; }
    .rk-rozet { width: 2.4em; height: 2.4em; flex: none; display: grid; place-items: center; border-radius: .6em; background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--rk-renk) 70%, #fff), var(--rk-renk) 55%, color-mix(in srgb, var(--rk-renk) 45%, #000)); box-shadow: 0 0 .7em color-mix(in srgb, var(--rk-renk) 55%, transparent); }
    .rk-rozet svg { width: 1.4em; height: 1.4em; color: rgba(0,0,0,.6); }
    .rk-g { display: grid; gap: .12em; min-width: 0; }
    .rk-ust { font-size: .42em; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; opacity: .75; white-space: nowrap; }
    .rk-ad { font-weight: 900; line-height: 1.05; color: var(--rk-renk); text-shadow: var(--cw-kontur); white-space: nowrap; }
    .rk-alt { display: flex; align-items: center; gap: .5em; font-size: .48em; font-weight: 700; opacity: .9; white-space: nowrap; }
    .rk-bar { width: 7em; height: .5em; border-radius: 99px; background: rgba(255,255,255,.14); overflow: hidden; }
    .rk-bar > i { display: block; height: 100%; border-radius: 99px; background: var(--rk-renk); }
    .s-kart .rk, .s-neon .rk { background: var(--cw-arka); border-radius: var(--cw-kose); padding: .45em .8em .45em .45em; box-shadow: var(--cw-golge); }
    .s-neon .rk { border: 2px solid var(--rk-renk); box-shadow: 0 0 .8em var(--rk-renk); }
    .s-serit .rk { background: var(--cw-arka); border-radius: var(--cw-kose); padding: .35em .8em .35em .35em; border-left: .3em solid var(--rk-renk); box-shadow: var(--cw-golge); }
  `);
  const kok = document.createElement('div'); api.kok.appendChild(kok);
  const IKON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>';
  function ciz() {
    kok.className = 's-' + (S.kartStil || 'kart');
    const renk = rankRengi(S.rank) || S.renk || '#53fc18';
    const puan = Number(S.puan), puanVar = S.puanGoster !== false && S.puan !== '' && Number.isFinite(puan);
    const yuzde = puanVar ? Math.max(0, Math.min(100, D.puanAdi === 'RR' || D.puanAdi === 'LP' ? puan : puan % 100)) : 0;
    kok.innerHTML = `<div class="rk" style="--rk-renk:${C.esc(renk)};--rk-boy:${Number(S.yaziBoyu) || 28}px">
      <div class="rk-rozet">${IKON}</div>
      <div class="rk-g"><div class="rk-ust">${C.esc(S.baslik || 'RANK')}${D.oyunAd ? ' · ' + C.esc(D.oyunAd) : ''}${S.hesap ? ' · <span data-cevirme>' + C.esc(S.hesap) + '</span>' : ''}</div>
        <div class="rk-ad" data-cevirme>${C.esc(S.rank || '—')}</div>
        ${puanVar || S.hedef ? `<div class="rk-alt">${puanVar ? `<span class="rk-bar"><i style="width:${yuzde}%"></i></span><span>${puan} ${C.esc(D.puanAdi || '')}</span>` : ''}${S.hedef ? `<span>→ <span data-cevirme>${C.esc(S.hedef)}</span></span>` : ''}</div>` : ''}
      </div></div>`;
    C.gorunumUygula(kok.firstElementChild, S);
    C.konum(kok, S, 'sol-ust');
  }
  return { onGame(pub) { S = pub.settings || {}; D = pub.overlay || {}; ciz(); } };
});
