// Yayın Maskotu (overlay): SVG karakter + CSS animasyonları (nefes, göz kırpma, selam, dans, zıplama, uyku)
Chatpark.register('maskot', function (api) {
  const C = window.ChatparkWidget;
  let S = {}, sonSohbet = Date.now(), durum = '', durumZaman = null, balonZaman = null, kurulu = '', uyuyor = false;
  C.stil('maskot', `
    .mk { position: absolute; width: 220px; display: flex; flex-direction: column; align-items: center; font-family: Inter, system-ui, sans-serif; }
    .mk-sahne { position: relative; width: 220px; height: 220px; }
    .mk-svg { position: absolute; inset: 10px; width: 200px; height: 200px; overflow: visible; filter: drop-shadow(0 10px 14px rgba(0,0,0,.35)); }
    .mk-golge { position: absolute; left: 50%; bottom: 6px; width: 120px; height: 16px; margin-left: -60px; border-radius: 50%; background: rgba(0,0,0,.28); filter: blur(4px); animation: mkGolge 3.2s ease-in-out infinite; }
    .mk-govde { transform-origin: 100px 185px; animation: mkNefes 3.2s ease-in-out infinite; }
    .mk-hayalet .mk-govde { animation: mkSuzul 3.6s ease-in-out infinite; }
    @keyframes mkNefes { 50% { transform: scale(1.025, .975); } }
    @keyframes mkSuzul { 50% { transform: translateY(-10px); } }
    @keyframes mkGolge { 50% { transform: scaleX(.92); opacity: .8; } }
    .mk-goz { transform-box: fill-box; transform-origin: center; }
    .mk.kirp .mk-goz { animation: mkKirp .2s ease; }
    @keyframes mkKirp { 50% { transform: scaleY(.08); } }
    .mk-bebek { transition: transform .5s ease; }
    .mk-kapali, .mk-mutlu, .mk-agiz-acik, .mk-zzz { display: none; }
    .mk.uyku .mk-acik, .mk.mutlu .mk-acik { display: none; }
    .mk.uyku .mk-kapali { display: inline; }
    .mk.mutlu .mk-mutlu { display: inline; }
    .mk.agiz .mk-agiz { display: none; } .mk.agiz .mk-agiz-acik { display: inline; }
    .mk.uyku .mk-zzz { display: block; }
    .mk.uyku .mk-govde { animation-duration: 5s; }
    .mk-yanak { transition: opacity .4s; }
    .mk.mutlu .mk-yanak { opacity: 1 !important; }
    .mk-kol { transform-box: fill-box; }
    .mk-kol.sag { transform-origin: 0% 50%; } .mk-kol.sol { transform-origin: 100% 50%; }
    .mk.selam .mk-kol.sag { animation: mkSalla .45s ease-in-out 5; }
    @keyframes mkSalla { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-55deg); } }
    .mk.dans .mk-sahne { animation: mkDans .5s ease-in-out 6; }
    .mk.dans .mk-kol.sag { animation: mkSalla .5s ease-in-out 6; } .mk.dans .mk-kol.sol { animation: mkSalla2 .5s ease-in-out 6; }
    @keyframes mkSalla2 { 50% { transform: rotate(55deg); } }
    @keyframes mkDans { 0%, 100% { transform: rotate(0) translateY(0); } 25% { transform: rotate(-9deg) translateY(-14px); } 75% { transform: rotate(9deg) translateY(-14px); } }
    .mk.zipla .mk-sahne { animation: mkZipla .75s cubic-bezier(.3,.6,.4,1) 2; }
    @keyframes mkZipla { 0%, 100% { transform: translateY(0) scale(1); } 15% { transform: translateY(0) scale(1.12, .86); } 50% { transform: translateY(-80px) scale(.94, 1.08); } 85% { transform: translateY(0) scale(1.1, .9); } }
    .mk.bas .mk-sahne { animation: mkBas .32s ease-in-out 2; }
    @keyframes mkBas { 50% { transform: rotate(-5deg) translateY(4px); } }
    .mk.titre .mk-sahne { animation: mkTitre .08s linear 14; }
    @keyframes mkTitre { 25% { transform: translateX(-4px) rotate(-2deg); } 75% { transform: translateX(4px) rotate(2deg); } }
    .mk-zzz { position: absolute; right: 22px; top: 18px; width: 60px; height: 70px; pointer-events: none; }
    .mk-zzz b { position: absolute; left: 0; bottom: 0; color: #fff; font: 900 20px Inter, sans-serif; text-shadow: 0 2px 6px rgba(0,0,0,.5); opacity: 0; animation: mkZ 3s ease-in infinite; }
    .mk-zzz b:nth-child(2) { animation-delay: 1s; font-size: 26px; } .mk-zzz b:nth-child(3) { animation-delay: 2s; font-size: 32px; }
    @keyframes mkZ { 0% { transform: translate(0, 0); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(34px, -60px); opacity: 0; } }
    .mk-balon { position: absolute; bottom: 206px; left: 50%; max-width: 340px; padding: 12px 18px; border-radius: 20px; background: #fff; color: #1b1530; font-weight: 800; font-size: 22px; line-height: 1.25; text-align: center; box-shadow: 0 8px 22px rgba(0,0,0,.3); transform: translateX(-50%); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; animation: mkBalon .45s cubic-bezier(.3,1.6,.5,1) both; }
    .mk-balon::after { content: ""; position: absolute; left: 50%; bottom: -10px; margin-left: -10px; border: 10px solid transparent; border-top-color: #fff; border-bottom: 0; }
    .mk-balon.kucuk { padding: 6px 10px; border-radius: 16px; font-size: 26px; bottom: 196px; }
    .mk-balon.git { animation: mkBalonGit .3s ease forwards; }
    .mk-balon.sag { left: auto; right: 0; transform: none; animation-name: mkBalonY; } .mk-balon.sag::after { left: auto; right: 90px; }
    .mk-balon.sol { left: 0; transform: none; animation-name: mkBalonY; } .mk-balon.sol::after { left: 100px; }
    .mk-balon.sag.git, .mk-balon.sol.git { animation-name: mkBalonYGit; }
    @keyframes mkBalonY { from { opacity: 0; transform: translateY(16px) scale(.6); } }
    @keyframes mkBalonYGit { to { opacity: 0; transform: translateY(-10px) scale(.9); } }
    @keyframes mkBalon { from { opacity: 0; transform: translate(-50%, 16px) scale(.6); } }
    @keyframes mkBalonGit { to { opacity: 0; transform: translate(-50%, -10px) scale(.9); } }
    .mk-ad { margin-top: -6px; padding: 4px 14px; border-radius: 99px; background: rgba(12,14,20,.75); color: #fff; font-weight: 800; font-size: 18px; letter-spacing: .02em; }
    .mk-ucan { position: absolute; pointer-events: none; font-size: 28px; line-height: 1; }
  `);
  const kutu = document.createElement('div'); kutu.className = 'mk'; api.kok.appendChild(kutu);
  const koyu = (hex, k) => { const n = parseInt(String(hex).slice(1, 7), 16); if (isNaN(n)) return hex; const f = v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); };
  const renk = (x, y) => (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) ? x : y);
  // gözler: açık (bebekli), kapalı (uyku), mutlu (^ ^); ağız: gülümseme / açık
  function yuz(gx1, gx2, gy, ay, koyuRenk, robot, R2) {
    const acik = robot
      ? `<rect class="mk-goz mk-acik" x="${gx1 - 9}" y="${gy - 12}" width="18" height="24" rx="8" fill="${R2}"/><rect class="mk-goz mk-acik" x="${gx2 - 9}" y="${gy - 12}" width="18" height="24" rx="8" fill="${R2}"/>`
      : [gx1, gx2].map(x => `<g class="mk-goz mk-acik"><ellipse cx="${x}" cy="${gy}" rx="12" ry="15" fill="#fff"/><g class="mk-bebek"><circle cx="${x + 2}" cy="${gy + 2}" r="7.5" fill="#1b1530"/><circle cx="${x + 4.5}" cy="${gy - 2}" r="2.6" fill="#fff"/></g></g>`).join('');
    const ciz = robot ? R2 : '#1b1530';
    const kapali = [gx1, gx2].map(x => `<path class="mk-kapali" d="M${x - 11} ${gy + 2} Q${x} ${gy + 10} ${x + 11} ${gy + 2}" stroke="${ciz}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('');
    const mutlu = [gx1, gx2].map(x => `<path class="mk-mutlu" d="M${x - 11} ${gy + 4} Q${x} ${gy - 10} ${x + 11} ${gy + 4}" stroke="${ciz}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('');
    const agiz = `<path class="mk-agiz" d="M${100 - 11} ${ay} Q100 ${ay + 11} ${100 + 11} ${ay}" stroke="${ciz}" stroke-width="5" fill="none" stroke-linecap="round"/>`
      + `<g class="mk-agiz-acik"><ellipse cx="100" cy="${ay + 4}" rx="12" ry="11" fill="${robot ? R2 : '#3b1630'}"/>${robot ? '' : `<ellipse cx="100" cy="${ay + 9}" rx="7" ry="4.5" fill="#ff6f91"/>`}</g>`;
    return acik + kapali + mutlu + agiz;
  }
  function karakterSvg() {
    const k = ['pofuduk', 'robot', 'hayalet'].includes(S.karakter) ? S.karakter : 'pofuduk';
    const R = renk(S.renk, '#8b7bff'), R2 = renk(S.renk2, '#ff8fb7'), K = koyu(R, 0.72);
    const yanak = (o = '.55') => `<ellipse class="mk-yanak" cx="60" cy="128" rx="11" ry="7" fill="${R2}" opacity="${o}"/><ellipse class="mk-yanak" cx="140" cy="128" rx="11" ry="7" fill="${R2}" opacity="${o}"/>`;
    const grad = `<defs><radialGradient id="mkg" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${koyu(R, 1.18)}"/><stop offset=".6" stop-color="${R}"/><stop offset="1" stop-color="${K}"/></radialGradient></defs>`;
    if (k === 'robot') return `${grad}<g class="mk-govde">
      <rect class="mk-kol sol" x="14" y="128" width="26" height="14" rx="7" fill="${K}"/><rect class="mk-kol sag" x="160" y="128" width="26" height="14" rx="7" fill="${K}"/>
      <rect x="62" y="150" width="76" height="34" rx="12" fill="${K}"/><rect x="88" y="158" width="24" height="8" rx="4" fill="${R2}" opacity=".9"/>
      <line x1="100" y1="22" x2="100" y2="46" stroke="${K}" stroke-width="6"/><circle cx="100" cy="20" r="9" fill="${R2}"><animate attributeName="opacity" values="1;.35;1" dur="1.6s" repeatCount="indefinite"/></circle>
      <rect x="34" y="44" width="132" height="110" rx="32" fill="url(#mkg)"/><rect x="50" y="64" width="100" height="70" rx="20" fill="#141821"/>
      <rect x="54" y="68" width="92" height="12" rx="6" fill="#fff" opacity=".06"/>
      ${yuz(78, 122, 96, 116, K, true, R2)}</g>`;
    if (k === 'hayalet') return `${grad}<g class="mk-govde">
      <ellipse class="mk-kol sol" cx="36" cy="118" rx="16" ry="10" fill="${R}"/><ellipse class="mk-kol sag" cx="164" cy="118" rx="16" ry="10" fill="${R}"/>
      <path d="M100 26 C150 26 172 64 172 110 L172 178 L151 163 L131 180 L110 163 L90 180 L69 163 L49 180 L28 165 L28 110 C28 64 50 26 100 26Z" fill="url(#mkg)" opacity=".96"/>
      <path d="M62 46 C70 38 82 34 92 34" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
      ${yanak('.75')}${yuz(78, 122, 98, 124, K, false, R2)}</g>`;
    return `${grad}<g class="mk-govde">
      <ellipse cx="72" cy="182" rx="22" ry="11" fill="${K}"/><ellipse cx="128" cy="182" rx="22" ry="11" fill="${K}"/>
      <ellipse class="mk-kol sol" cx="30" cy="124" rx="16" ry="12" fill="${K}"/><ellipse class="mk-kol sag" cx="170" cy="124" rx="16" ry="12" fill="${K}"/>
      <path d="M58 56 L46 18 L88 40 Z M142 56 L154 18 L112 40 Z" fill="${K}"/><path d="M60 50 L54 30 L76 42 Z M140 50 L146 30 L124 42 Z" fill="${R2}" opacity=".8"/>
      <path d="M100 34 C154 34 180 76 180 122 C180 168 148 186 100 186 C52 186 20 168 20 122 C20 76 46 34 100 34Z" fill="url(#mkg)"/>
      <ellipse cx="100" cy="146" rx="48" ry="32" fill="#fff" opacity=".2"/><path d="M58 64 C68 52 82 46 96 45" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".45"/>
      ${yanak()}${yuz(78, 122, 104, 128, K, false, R2)}</g>`;
  }
  function kur() {
    const anahtar = [S.karakter, S.renk, S.renk2, S.ad, S.adGoster].join('|');
    if (anahtar !== kurulu) {
      kurulu = anahtar;
      kutu.innerHTML = `<div class="mk-sahne"><div class="mk-golge"></div><svg class="mk-svg" viewBox="0 0 200 200" aria-hidden="true">${karakterSvg()}</svg><div class="mk-zzz"><b>z</b><b>z</b><b>Z</b></div></div>${S.adGoster !== false && S.ad ? `<div class="mk-ad" data-cevirme>${C.esc(S.ad)}</div>` : ''}`;
    }
    kutu.classList.toggle('mk-hayalet', S.karakter === 'hayalet');
    C.konum(kutu, S, 'sag-alt');
  }
  // tek seferlik hareket: sınıf eklenir, süre bitince kaldırılır
  function hareket(sinif, sure, ekstra = []) {
    clearTimeout(durumZaman);
    kutu.classList.remove('selam', 'dans', 'zipla', 'bas', 'titre', 'mutlu', 'agiz');
    void kutu.offsetWidth;
    durum = sinif; kutu.classList.add(sinif, ...ekstra);
    durumZaman = setTimeout(() => kutu.classList.remove(sinif, ...ekstra), sure);
  }
  function uyan() { sonSohbet = Date.now(); if (uyuyor) { uyuyor = false; kutu.classList.remove('uyku'); hareket('titre', 900, ['agiz']); } }
  function balon(html, kucuk) {
    if (!html) return;
    const eski = kutu.querySelector('.mk-balon'); if (eski) eski.remove(); clearTimeout(balonZaman);
    const yon = /sag/.test(S.konum || 'sag-alt') ? ' sag' : /sol/.test(S.konum || '') ? ' sol' : '';
    const b = document.createElement('div'); b.className = 'mk-balon' + (kucuk ? ' kucuk' : yon); b.innerHTML = html;
    kutu.querySelector('.mk-sahne').appendChild(b);
    balonZaman = setTimeout(() => { b.classList.add('git'); setTimeout(() => b.remove(), 300); }, kucuk ? 2600 : 4200);
  }
  const metin = (sablon, ad) => C.esc(C.sablon(C.cevir(sablon || ''), { ad: ad && ad !== 'deneme' ? ad : C.cevir('deneme') }));
  // etrafa uçuşan kalp, nota, yıldız
  function ucur(isaretler, n, renk2) {
    const sahne = kutu.querySelector('.mk-sahne'); if (!sahne) return;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('span'); el.className = 'mk-ucan'; el.textContent = isaretler[i % isaretler.length];
      if (renk2) el.style.color = renk2;
      el.style.left = (80 + Math.random() * 60) + 'px'; el.style.top = (70 + Math.random() * 40) + 'px'; sahne.appendChild(el);
      const dx = (Math.random() - 0.5) * 220, dy = -90 - Math.random() * 120;
      el.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 0 }, { transform: `translate(${dx * 0.4}px, ${dy * 0.4}px) scale(1.1)`, opacity: 1, offset: 0.25 }, { transform: `translate(${dx}px, ${dy}px) scale(.9)`, opacity: 0 }], { duration: 1600 + Math.random() * 600, delay: i * 90, easing: 'ease-out', fill: 'both' }).onfinish = () => el.remove();
    }
  }
  function kurabiye(ad) {
    const sahne = kutu.querySelector('.mk-sahne'); if (!sahne) return;
    const el = document.createElement('span'); el.className = 'mk-ucan'; el.textContent = '🍪'; el.style.fontSize = '40px'; el.style.left = '-60px'; el.style.top = '40px'; sahne.appendChild(el);
    kutu.classList.add('agiz');
    el.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(90px,-50px) rotate(200deg)', offset: 0.5 }, { transform: 'translate(150px,72px) rotate(400deg) scale(.5)', opacity: 1 }], { duration: 900, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
      el.remove(); hareket('bas', 1400, ['mutlu']); ucur(['✦', '·', '✦'], 6, '#d9a066');
      setTimeout(() => balon(metin(S.besleMetin, ad)), 300);
    };
  }
  function tepki(tur, ad) {
    uyan();
    const yaz = S.balon !== false;
    if (tur === 'takip') { hareket('selam', 2400, ['mutlu']); if (yaz) balon(metin(S.takipMetin, ad)); }
    else if (tur === 'abone') { hareket('dans', 3000, ['mutlu', 'agiz']); ucur(['♪', '♫', '♪'], 10, '#fff'); if (yaz) balon(metin(S.aboneMetin, ad)); }
    else if (tur === 'bagis') { hareket('zipla', 1500, ['agiz']); ucur(['✦', '★', '✦'], 12, '#ffd75e'); if (yaz) balon(metin(S.bagisMetin, ad)); }
    else if (tur === 'raid') { hareket('titre', 1300, ['agiz']); setTimeout(() => hareket('dans', 2400, ['mutlu']), 1300); if (yaz) balon(metin(S.raidMetin, ad)); }
    else if (tur === 'besle') kurabiye(ad);
    else if (tur === 'sev') { hareket('bas', 1800, ['mutlu']); ucur(['❤', '♥', '❤'], 12, '#ff5c8a'); if (yaz) balon(metin(S.sevMetin, ad)); }
    else if (tur === 'uyu') { uyuyor = true; kutu.classList.add('uyku'); sonSohbet = 0; }
  }
  // göz kırpma ve etrafa bakma
  setInterval(() => {
    if (uyuyor) return;
    if (Math.random() < 0.45) { kutu.classList.remove('kirp'); void kutu.offsetWidth; kutu.classList.add('kirp'); setTimeout(() => kutu.classList.remove('kirp'), 250); }
    if (Math.random() < 0.35) { const x = (Math.random() - 0.5) * 8, y = (Math.random() - 0.5) * 4; kutu.querySelectorAll('.mk-bebek').forEach(b => { b.style.transform = `translate(${x}px, ${y}px)`; }); }
  }, 1800);
  // uzun sessizlikte uyu
  setInterval(() => {
    const dk = Number(S.uykuDk); if (!dk || uyuyor || window.CHATPARK_SESSIZ) return;
    if (Date.now() - sonSohbet > dk * 60000) { uyuyor = true; kutu.classList.add('uyku'); }
  }, 5000);
  return {
    onGame(pub) { S = pub.settings || {}; kur(); },
    onEvent(type, data) {
      data = data || {};
      if (type === 'tepki') tepki(data.tur, data.ad);
      if (type === 'sohbet') {
        uyan();
        if (S.sohbetTepki !== false && !['dans', 'zipla', 'selam', 'titre'].some(c => kutu.classList.contains(c))) hareket('bas', 700);
        if (S.emojiGoster !== false && data.ifade && !kutu.querySelector('.mk-balon:not(.kucuk)')) balon(C.ifadeHtml(data.ifade, 30), true);
      }
    }
  };
});
