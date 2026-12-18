(async function () {
  const device = localStorage.yep_device || (localStorage.yep_device = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36));
  fireworks($('#fw'), { every: 1700, size: 1.3 });

  /* pháo hoa nét mảnh tĩnh (trang trí) */
  const burstSVG = (id, col, n = 28) => {
    let s = '';
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r1 = 7 + (i % 2) * 4, r2 = 28 + (i % 3) * 6; s += `<line x1="${40 + Math.cos(a) * r1}" y1="${40 + Math.sin(a) * r1}" x2="${40 + Math.cos(a) * r2}" y2="${40 + Math.sin(a) * r2}" stroke="${col}" stroke-width="1.4" stroke-linecap="round"/>`; }
    $(id).innerHTML = s;
  };
  burstSVG('#fwk', '#9fb8d8'); burstSVG('#fwL', '#7fb4ff', 32); burstSVG('#fwR', '#f2d98a', 32);

  const mHero = Mascot.mount($('#mHero'), { state: 'mic' });
  const mBtn = Mascot.mount($('#mBtn'), { state: 'idle', interactive: false });

  let acts = [], stars = {}, pollT = 0;
  const show = id => { ['vote', 'thanks', 'result'].forEach(v => ($('#' + v).hidden = v !== id)); scrollTo(0, 0); };
  const cfgLoad = async () => { const c = await api('/api/config'); acts = c.acts; return c; };

  let cfg;
  try { cfg = await cfgLoad(); } catch { toast('Không kết nối được máy chủ'); return; }

  /* ---------- danh sách tiết mục (chấm sao 1–5) ---------- */
  const LABEL = { 4: 'Xuất sắc', 3: 'Rất tốt', 2: 'Khá', 1: 'Cần cố gắng' };
  const box = $('#acts');
  function render(bump) {
    box.innerHTML = acts.map((a, i) => {
      const n = stars[a.id] || 0;
      return `<article class="act ${n ? 'has s' + n : ''}" data-id="${a.id}">
        <div class="ph"><img class="av" src="${avatar(a, i)}" alt=""><span class="bd">${i + 1}</span></div>
        <div class="inf"><h3>Tiết mục “${esc(a.title)}”</h3>
          <div class="stars">${[1, 2, 3, 4].map(k => `<button class="st ${k <= n ? 'on' : ''}" data-n="${k}" aria-label="${k} sao">★</button>`).join('')}</div></div>
        <span class="tag">${n ? LABEL[n] : '☆'}</span>
      </article>`;
    }).join('');
    if (bump) { const b = $(`.act[data-id="${bump.id}"] .st[data-n="${bump.n}"]`, box); b && b.classList.add('bump'); $$(`.act[data-id="${bump.id}"] .st.on`, box).forEach((e, j) => { e.style.animationDelay = j * 45 + 'ms'; e.classList.add('bump'); }); }
    $('#submit').classList.toggle('off', Object.keys(stars).length < acts.length);
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('.st'); if (!b) return;
    const id = b.closest('.act').dataset.id, n = +b.dataset.n;
    stars[id] = n; render({ id, n });
    mHero.set('cheer', { for: 1500, then: 'mic' });
    navigator.vibrate && navigator.vibrate(20);
  });
  $('#clear').onclick = () => { stars = {}; render(); mHero.set('cheer', { for: 1200, then: 'mic' }); };
  render();

  /* ---------- gửi bình chọn ---------- */
  $('#submit').onclick = async () => {
    const name = $('#name').value.trim(), pos = $('#pos').value.trim();
    $('#name').classList.toggle('err', name.length < 2); $('#pos').classList.toggle('err', !pos);
    if (name.length < 2) { $('#name').focus(); toast('Vui lòng nhập họ và tên'); mBtn.set('wave', { for: 1500 }); return; }
    if (!pos) { $('#pos').focus(); toast('Vui lòng nhập chức vụ'); mBtn.set('wave', { for: 1500 }); return; }
    if (Object.keys(stars).length < acts.length) { toast('Hãy chấm sao (1–4) cho cả ' + acts.length + ' tiết mục'); mBtn.set('wave', { for: 1500 }); return; }
    const btn = $('#submit'); btn.classList.add('busy'); mBtn.set('confirm');
    try {
      await api('/api/vote', { method: 'POST', body: { name, position: pos, stars, device } });
      localStorage.yep_voted = JSON.stringify({ name, stars });
      mHero.set('cheer', { for: 1800, then: 'mic' }); mBtn.set('cheer', { for: 1800 });
      setTimeout(() => thanks(name, stars), 1500);
    } catch (e) {
      btn.classList.remove('busy'); mBtn.set('idle'); toast(e.message, 3600);
      if (e.status === 409) { localStorage.yep_voted = JSON.stringify({ name, stars: null }); setTimeout(() => thanks(name, null), 1800); }
    }
  };

  /* ---------- cảm ơn + chờ công bố ---------- */
  let mThanks;
  function thanks(name, rk) {
    show('thanks');
    $('#tkName').textContent = `Cảm ơn ${name}!`;
    $('#recap').innerHTML = rk ? acts.map(a => `<li><span>${esc(a.title)}</span><small>${'★'.repeat(rk[a.id] || 0)}<i style="font-style:normal;color:rgba(255,255,255,.25)">${'★'.repeat(4 - (rk[a.id] || 0))}</i></small></li>`).join('') : '';
    mThanks = mThanks || Mascot.mount($('#mThanks'), { state: 'confirm' });
    mThanks.set('cheer', { for: 2200, then: 'confirm' });
    clearInterval(pollT);
    pollT = setInterval(async () => { try { const c = await cfgLoad(); if (c.published) { clearInterval(pollT); results(); } } catch {} }, 4000);
  }

  /* ---------- vinh danh ---------- */
  let mWin, mRes;
  const mdl = (n, cls = '') => `<span class="mdl m${n} ${cls}"><b>${n}</b></span>`;
  const leaves = () => { let o = ''; for (const sd of [-1, 1]) for (let i = 0; i < 10; i++) { const th = (118 + i * 13) * Math.PI / 180, x = 65 + sd * 49 * Math.sin(th - Math.PI / 2) * -1 * -1, y = 62 - 49 * Math.cos(th - Math.PI / 2) * -1; const px = 65 + sd * 50 * Math.cos(th), py = 62 + 50 * Math.sin(th); o += '<ellipse cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" rx="3.4" ry="8.5" transform="rotate(' + (sd * (-(118 + i * 13) + 90 + 20)).toFixed(0) + ' ' + px.toFixed(1) + ' ' + py.toFixed(1) + ')"/>'; } return o; };
  const scallop = (() => { let p = []; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, r = i % 2 ? 41 : 45; p.push((65 + Math.cos(a) * r).toFixed(1) + ',' + (62 + Math.sin(a) * r).toFixed(1)); } return p.join(' '); })();
  const MEDAL = `<svg viewBox="0 0 130 150"><defs>
    <linearGradient id="mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#f5b319"/><stop offset="1" stop-color="#b8760a"/></linearGradient>
    <radialGradient id="mi" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".6" stop-color="#f2b629"/><stop offset="1" stop-color="#c98a10"/></radialGradient></defs>
    <path d="M44 96 L32 146 L54 132 L64 148 L70 104Z" fill="#d6372e"/><path d="M86 96 L98 146 L76 132 L66 148 L60 104Z" fill="#b82a22"/>
    <g fill="#f3c64a" opacity=".95">${leaves()}</g>
    <polygon points="${scallop}" fill="url(#mg)" transform="translate(65 62) scale(.9) translate(-65 -62)"/>
    <circle cx="65" cy="62" r="35" fill="none" stroke="#fff3b0" stroke-width="1.5" opacity=".8"/><circle cx="65" cy="62" r="32" fill="url(#mi)"/>
    <g transform="translate(44 38) scale(.42)">${trophySVG('gold').replace(/<svg[^>]*>|<\/svg>/g, '')}</g></svg>`;

  async function results() {
    let r; try { r = await api('/api/results'); } catch (e) { toast(e.message); return; }
    show('result');
    const [w, ...rest] = r.acts, idx = id => acts.findIndex(a => a.id === id);
    const full = acts.find(a => a.id === w.id) || w;
    $('#medalBig').innerHTML = MEDAL;
    $('#winner').innerHTML = `<span class="rib">QUÁN QUÂN / GIẢI NHẤT</span><i class="sash a"></i><i class="sash b"></i><div class="in"><img src="${full.cover || full.img || avatar(w, idx(w.id))}" alt="">
      <div class="bt"><h3>Tiết mục “${esc(w.title)}”</h3>
      <div class="sc">${fmt(w.points)} P <small>- 1st PLACE</small></div></div></div>${mdl(1, 'big')}`;
    $('#others').innerHTML = rest.map(a => `<div class="row">${mdl(a.rank)}<div><h4>Tiết mục “${esc(a.title)}”</h4></div><b>${fmt(a.points)} P</b></div>`).join('');
    mWin = mWin || Mascot.mount($('#mWin'), { state: 'toast' });
    mRes = mRes || Mascot.mount($('#mRes'), { state: 'party', interactive: false });
    $('#congrats').onclick = () => { mWin.set('crown', { for: 3000, then: 'toast' }); mRes.burst(50, 120, 100, 1.2); };
  }

  /* ---------- khởi động ---------- */
  // phiếu đã lưu ở máy chỉ còn hiệu lực nếu server vẫn có phiếu của thiết bị này
  // (admin xoá phiếu / xoá toàn bộ để bình chọn lại → máy được bình chọn mới)
  let prev = localStorage.yep_voted && JSON.parse(localStorage.yep_voted);
  if (prev) { try { if (!(await api('/api/mine?device=' + encodeURIComponent(device))).voted) { localStorage.removeItem('yep_voted'); prev = null; } } catch {} }
  if (cfg.published && (prev || new URLSearchParams(location.search).has('results'))) return results();
  if (prev) { thanks(prev.name, prev.stars); }
  else if (cfg.published) results();
})();
