(function () {
  let D = null, sig = '', fwDone = [], barMode = 'points', q = '', shown = 60;
  const page$ = $('#page');
  const AWARD = new Proxy(['', 'Giải Nhất', 'Giải Nhì', 'Giải Ba'], { get: (t, k) => (k in t ? t[k] : /^\d+$/.test(k) ? 'Hạng ' + k : t[k]) });
  const SHADE = ['#1d4fd8', '#2f6bff', '#5b91ff', '#8fb6ff'];

  /* ---------- đăng nhập PIN ---------- */
  async function boot() {
    try { await load(); $('#gate').hidden = true; route(); setInterval(tick, 4000); }
    catch (e) { $('#gate').hidden = false; $('#gateErr').textContent = e.status === 401 && sessionStorage.yep_pin ? 'Sai mã PIN' : ''; }
  }
  $('#gateForm').onsubmit = e => { e.preventDefault(); sessionStorage.yep_pin = $('#pin').value.trim(); boot(); };
  const load = async () => { D = await api('/api/admin/summary'); };
  const signature = () => [D.totalVotes, D.published, D.settings.totalEmployees, D.acts.map(a => a.id + a.points + a.picked + a.title + (a.img || '').length).join(), (D.actsOrder || []).join()].join('|');

  async function tick() {
    const prev = D.totalVotes;
    try { await load(); } catch { return; }
    $('.bell').classList.toggle('on', false);
    const s = signature();
    const ae = document.activeElement; if (s !== sig && !(ae && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName) && page$.contains(ae))) {
      if (D.totalVotes > prev) { $('.bell').classList.add('on'); toast(`🎉 Có ${D.totalVotes - prev} phiếu bình chọn mới`); mascots.forEach(m => m.set('cheer', { for: 1600, then: m.base })); }
      route(true);
    }
  }

  /* ---------- router ---------- */
  const curPage = () => (location.hash || '#dashboard').slice(1);
  let mascots = [];
  function route(soft) {
    const p = 'dashboard', fn = PAGES.dashboard;
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.p === (PAGES[p] ? p : 'dashboard')));
    mascots = []; sig = signature();
    page$.innerHTML = fn();
    $$('.hero .m', page$).forEach(el => { const base = el.dataset.s || 'wave'; const m = Mascot.mount(el, { state: base }); m.base = 'idle'; if (base === 'wave') setTimeout(() => m.state === 'wave' && m.set('idle'), 2800); else m.base = base; mascots.push(m); });
    $$('canvas.fw', page$).forEach(c => fireworks(c, { every: 1700, size: 1.1 }));
    (AFTER[p] || (() => {}))();
  }
  addEventListener('hashchange', () => route());

  /* ---------- thành phần ---------- */
  const fw = (cls, n, col, w = 1.3) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, c = Math.cos(a), si = Math.sin(a), r1 = 9 + (i % 2) * 6, r2 = 40 - (i % 3) * 5;
      s += `<line x1="${(50 + c * r1).toFixed(1)}" y1="${(50 + si * r1).toFixed(1)}" x2="${(50 + c * r2).toFixed(1)}" y2="${(50 + si * r2).toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/><circle cx="${(50 + c * (r2 + 5)).toFixed(1)}" cy="${(50 + si * (r2 + 5)).toFixed(1)}" r="1.1" fill="${col}"/>`;
    }
    return `<svg class="${cls}" viewBox="0 0 100 100">${s}</svg>`;
  };
  const STAR = '<svg class="st" viewBox="0 0 20 20"><path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8Z" fill="#fff"/></svg>';
  const WAVES = `<svg class="waves" viewBox="0 0 600 200" preserveAspectRatio="none"><defs><linearGradient id="wg" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#cfe4ff" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a8" stop-opacity=".9"/></linearGradient></defs>
    <path d="M0 176C140 132 250 196 400 148S560 70 600 96" fill="none" stroke="url(#wg)" stroke-width="2"/><path d="M0 192C160 156 270 204 420 166S580 108 600 126" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.4"/><path d="M80 200C200 150 330 186 440 130S560 40 600 56" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1.2"/></svg>`;
  const hero = ({ kicker, title, big, state = 'sit', cls = '' }) => `<section class="hero ${cls}"><div class="hbg">${WAVES}<canvas class="fw"></canvas>${fw('fa', 22, '#d4e6ff')}${fw('fb', 28, '#dbe9ff')}${STAR}</div>
    <div class="ht">${kicker ? `<small>${kicker}</small>` : ''}<h1>${title}</h1>${big || ''}</div><div class="m" data-s="${state}"></div></section>`;
  const niceMax = v => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1)))); for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p; return 10 * p; };
  const BARS = [['#0e3da6', '#1b63d6'], ['#1b5ccb', '#3d88e5'], ['#3b84de', '#62a7ee'], ['#68aaed', '#8fc4f4']];

  function barChart() {
    const arr = D.acts.map(a => ({ a, v: barMode === 'points' ? a.points : a.avg }));
    const isAvg = barMode === 'avg', max = isAvg ? 4 : niceMax(Math.max(...arr.map(x => x.v), 1)), N = isAvg ? 4 : 5;
    return `<div class="hb"><div class="grid">${Array.from({ length: N + 1 }, () => '<i></i>').join('')}</div>
      ${arr.map(({ a, v }, i) => { const p = v / max * 100, c = BARS[Math.min(i, 3)]; return `<div class="r"><span class="n">#${a.rank}</span><div class="f" style="width:${p}%;background:linear-gradient(90deg,${c[0]},${c[1]})" title="${esc(a.title)}"></div><span class="v" style="left:calc(${p}% + 10px)">${isAvg ? v.toFixed(1) + " ★" : fmt(v)}</span></div>`; }).join('')}
      <div class="axis">${Array.from({ length: N + 1 }, (_, i) => `<span>${isAvg ? i : fmt(max / N * i)}</span>`).join('')}</div></div>`;
  }
  function colChart() {
    const H = D.hourly, top = D.acts[0], H1 = 3600e3, second = H.map(() => 0);
    D.votes.forEach(v => { const k = H.findIndex(h => v.ts >= h.t && v.ts < h.t + H1); if (k >= 0 && top && v.stars[top.id] === 4) second[k]++; });
    const max = niceMax(Math.max(...H.map(h => h.n), 1)), W = 300, x0 = 32, pw = W - x0 - 2, slot = pw / H.length, bw = 9, y0 = 8, y1 = 130;
    let s = `<svg viewBox="0 0 ${W} 150">`;
    for (let i = 0; i <= 4; i++) { const y = y1 - (y1 - y0) * i / 4; s += `<line x1="${x0}" x2="${W}" y1="${y}" y2="${y}" stroke="#eef1f7"/><text x="${x0 - 7}" y="${y + 3.5}" text-anchor="end" font-size="9.5" fill="#8a97b8">${fmt(max / 4 * i)}</text>`; }
    H.forEach((h, i) => {
      const cx = x0 + slot * (i + .5), h1 = h.n / max * (y1 - y0), h2 = second[i] / max * (y1 - y0);
      s += `<rect x="${cx - bw - 1}" y="${y1 - h1}" width="${bw}" height="${Math.max(h1, 1)}" rx="1.5" fill="#1a55c4"><title>${h.n} phiếu</title></rect><rect x="${cx + 1}" y="${y1 - h2}" width="${bw}" height="${Math.max(h2, 1)}" rx="1.5" fill="#7db2ee"><title>${second[i]} phiếu 4★ cho tiết mục dẫn đầu</title></rect><text x="${cx}" y="145" text-anchor="middle" font-size="9.5" fill="#8a97b8">${new Date(h.t).getHours()}h</text>`;
    });
    return s + '</svg>';
  }
  const ICO_DL = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M4 20h16"/></svg>';
  const ICO_FILE = '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';

  /* ---------- bằng điểm ---------- */
  const tied = a => D.totalVotes > 0 && D.acts.some(b => b !== a && b.votePoints === a.votePoints);
  // điểm công bố phải khác nhau nên mọi cặp bằng điểm đều phải được chọn
  const unresolved = () => D.totalVotes > 0 && D.acts.some((a, i) => { const b = D.acts[i + 1]; return b && a.votePoints === b.votePoints && !(a.picked && b.picked); });
  const saveTie = async order => {
    try { await api('/api/admin/tiebreak', { method: 'POST', body: { order } }); await load(); route(true); toast('Đã lưu thứ hạng'); }
    catch (e) { toast('Không lưu được: ' + (e.message || 'lỗi kết nối'), 4000); }
  };
  const group = id => { const a = D.acts.find(x => x.id === id); return D.acts.filter(x => x.votePoints === a.votePoints).map(x => x.id); };
  const moveTie = (from, to) => {
    const g = group(from), i = g.indexOf(from), j = g.indexOf(to);
    if (j < 0 || i === j) return;
    g.splice(j, 0, ...g.splice(i, 1)); saveTie(g);
  };

  /* ---------- trang Dashboard ---------- */
  const PAGES = {};
  PAGES.dash0 = () => `
    ${hero({ kicker: 'Bảng điều khiển Admin - HCNS', title: 'TỔNG HỢP KẾT QUẢ BÌNH CHỌN YEP 2026', big: `<div class="big"><span id="cnt">${fmt(D.totalVotes)}</span><span class="l">Lượt bình chọn</span></div>` })}
    <div class="acts-r" style="margin:16px 0"><div class="pop" id="exp"><div class="menu"><a id="xl">📊 Excel (.csv)</a><a id="pdf">📄 PDF (in trang này)</a></div><button class="btn pri" id="expBtn">${ICO_DL} Xuất báo cáo Excel / PDF</button></div></div>
    ${unresolved() ? `<div class="tie-note"><span>⚠️ Có tiết mục bằng điểm. Kéo thả (hoặc bấm ▲▼) để chọn thứ hạng trước khi công bố; tiết mục xếp trên được cộng điểm BGK.</span><button class="btn" id="tieKeep">Giữ thứ tự này</button></div>` : ''}
    <div class="tcard"><table><thead><tr><th>Rank</th><th>Tiết mục</th><th>Điểm vote</th><th>Điểm công bố</th><th>Giải thưởng</th></tr></thead><tbody>
      ${D.acts.map(a => `<tr${tied(a) ? ` class="tie" data-id="${a.id}"` : ''}><td class="rk">#${a.rank}</td><td><b class="tt">Tiết mục “${esc(a.title)}”</b>${tied(a) ? '<span class="mv"><i title="Kéo để đổi thứ hạng">⠿ Bằng điểm</i><button data-mv="-1">▲</button><button data-mv="1">▼</button></span>' : ''}</td><td class="pts">${fmt(a.votePoints)} điểm</td><td class="pts">${fmt(a.points)} điểm${a.bgk ? `<small class="bgk">+${a.bgk} BGK</small>` : ''}</td><td><span class="pill g${a.rank}">${AWARD[a.rank]}</span></td></tr>`).join('')}</tbody></table></div>`;
  const AFTER = {};
  AFTER.dash0 = () => {
    $('#expBtn').onclick = e => { e.stopPropagation(); $('#exp').classList.toggle('open'); };
    document.onclick = () => $('#exp') && $('#exp').classList.remove('open');
    $('#xl').onclick = () => (location.href = '/api/admin/export.csv?pin=' + encodeURIComponent(sessionStorage.yep_pin));
    $('#pdf').onclick = () => print();
    // kéo bằng pointer events: chạy cả chuột lẫn cảm ứng (HTML5 drag không chạy trên điện thoại)
    $$('tr.tie').forEach(tr => {
      tr.onpointerdown = e => {
        if (e.button || e.target.closest('button')) return;
        if (e.pointerType !== 'mouse' && !e.target.closest('.mv i')) return; // cảm ứng: kéo ở nhãn ⠿ để vẫn cuộn được trang
        e.preventDefault();
        const id = tr.dataset.id, y0 = e.clientY;
        let over = null;
        const at = ev => { const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('tr.tie'); return t && t !== tr && group(id).includes(t.dataset.id) ? t : null; };
        const move = ev => { tr.style.transform = 'translateY(' + (ev.clientY - y0) + 'px)'; over?.classList.remove('over'); over = at(ev); over?.classList.add('over'); };
        const end = ev => {
          removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
          tr.classList.remove('drag'); tr.style.transform = ''; over?.classList.remove('over');
          const to = ev.type === 'pointerup' && at(ev);
          if (to) moveTie(id, to.dataset.id);
        };
        tr.classList.add('drag');
        addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
      };
      $$('[data-mv]', tr).forEach(b => (b.onclick = () => { const g = group(tr.dataset.id), to = g[g.indexOf(tr.dataset.id) + +b.dataset.mv]; if (to) moveTie(tr.dataset.id, to); }));
    });
    const keep = $('#tieKeep');
    if (keep) keep.onclick = async () => { for (const g of new Set(D.acts.filter(tied).map(a => group(a.id).join()))) await saveTie(g.split(',')); };
  };

  /* ---------- Kết quả & vinh danh ---------- */
  PAGES.results = () => {
    const [a1, a2, a3, a4] = D.acts, top = a1;
    const col = (a, k, c) => a ? `<div class="pc ${c}"><div class="tro" data-k="${k}"></div><div class="blk"><i class="top"></i><b>${a.rank}</b></div><p><span>Tiết mục</span><b>“${esc(a.title)}”</b><em>${fmt(a.points)} Điểm</em></p></div>` : '';
    const cf = [[8, 46, 30], [20, 30, -40], [70, 12, 50], [86, 34, -20], [92, 60, 35], [4, 70, 60], [58, 8, -30], [36, 6, 20]].map(([x, y, r]) => `<i class="cf" style="left:${x}%;top:${y}%;transform:rotate(${r}deg)"></i>`).join('');
    return `<div class="row3"><div class="podium"><div class="rays"></div><canvas class="fw"></canvas>${fw('fa', 30, '#9fc6ff')}${fw('fb', 34, '#bcd8ff')}${cf}<div class="pd${a4 ? ' n4' : ''}">${col(a2, 'silver', 'c2')}${col(a1, 'gold', 'c1')}${col(a3, 'bronze', 'c3')}${col(a4, 'bronze', 'c3')}</div></div>
      <div class="card stats"><div><small>Tổng số lượt bình chọn</small><b>${fmt(D.totalVotes)}</b></div><div><small>Tỷ lệ tham gia</small><b>${D.rate}%</b></div><div><small>Tiết mục bình chọn nhiều nhất</small><b class="t">${top && D.totalVotes ? esc(top.title) : '—'}</b></div></div></div>
    <div class="acts-r"><button class="btn" id="pdf2">${ICO_FILE} XUẤT BẢNG VINH DANH (PDF/BANNER)</button>
      <button class="btn ${D.published ? 'ok' : 'pri'}" id="pub">${D.published ? '✔ ĐÃ CÔNG BỐ – BẤM ĐỂ THU HỒI' : 'CÔNG BỐ KẾT QUẢ ĐẾN TOÀN CÔNG TY'}</button></div>`;
  };
  AFTER.results = () => {
    $$('.tro').forEach(el => { const k = el.dataset.k; if (window.Trophy3D) Trophy3D.mount(el, k, { crown: k === 'gold' }); else el.innerHTML = trophySVG(k); });
    $('#pdf2').onclick = () => print();
    $('#pub').onclick = async () => {
      const on = !D.published;
      if (on && unresolved()) { toast('Còn tiết mục bằng điểm – hãy chọn thứ hạng ở bảng xếp hạng trước', 4500); return; }
      if (on && !confirm('Công bố kết quả đến toàn bộ nhân viên đã quét QR?\nMàn hình điện thoại sẽ chuyển sang màn vinh danh.')) return;
      if (!on && !confirm('Thu hồi kết quả đã công bố?')) return;
      try { await api('/api/admin/settings', { method: 'POST', body: { published: on } }); await load(); route(); } catch (e) { toast('Không công bố được: ' + (e.message || e.status || 'lỗi kết nối'), 4500); return; }
      toast(on ? '🏆 Đã công bố kết quả đến toàn công ty' : 'Đã thu hồi kết quả');
      if (on) mascots.forEach(m => m.set('cheer', { for: 2500, then: 'idle' }));
    };
  };

  /* ---------- Tổng hợp điểm ---------- */
  PAGES.scores = () => {
    const rows = D.votes.filter(v => !q || (v.name + ' ' + v.position).toLowerCase().includes(q.toLowerCase()));
    const COL = ['#9fb3d9', '#5b8de8', '#2f6bff', '#f5b319'];
    const time = ts => { const d = new Date(ts), p = n => String(n).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}`; };
    return `<div class="card"><h3>Tổng hợp điểm theo tiết mục</h3><div class="cardgrid" style="margin-top:0">${D.acts.map(a => {
      const tot = Math.max(1, D.totalVotes);
      return `<div class="card" style="background:#fafcff"><span class="pill g${a.rank}">${AWARD[a.rank]}</span><h4>“${esc(a.title)}”</h4><div class="v">${fmt(a.points)} <small style="font-size:12px;color:#8a97b8">điểm · TB ${a.avg.toFixed(1)}★</small></div>
        <div class="bar5" style="margin-top:8px">${[1, 2, 3, 4].map(r => `<i style="width:${a.counts[r] / tot * 100}%;background:${COL[r - 1]}"></i>`).join('')}</div>
        <div class="lg">${[1, 2, 3, 4].map(r => `<span><span class="dot" style="background:${COL[r - 1]}"></span>${r}★: <b>${fmt(a.counts[r])}</b></span>`).join('&nbsp; ')}</div></div>`; }).join('')}</div></div>
    <div class="card" style="margin-top:16px"><h3>Nhân viên đã bình chọn (${fmt(rows.length)})</h3>
      <div class="srch"><input class="t" id="q" placeholder="Tìm theo tên / chức vụ…" value="${esc(q)}"></div>
      <table><thead><tr><th>#</th><th>Họ tên</th><th>Chức vụ</th><th>Thời gian</th>${D.acts.map(a => `<th title="${esc(a.title)}">${esc(a.title.length > 12 ? a.title.slice(0, 11) + '…' : a.title)}</th>`).join('')}<th></th></tr></thead><tbody>
      ${rows.slice(0, shown).map((v, i) => `<tr><td class="rk">${rows.length - i}</td><td><b>${esc(v.name)}</b></td><td>${esc(v.position)}</td><td>${time(v.ts)}</td>${D.acts.map(a => `<td><span class="stars" title="${v.stars[a.id]} sao">${'★'.repeat(v.stars[a.id] || 0)}<i>${'★'.repeat(4 - (v.stars[a.id] || 0))}</i></span></td>`).join('')}<td><button class="btn red" data-del="${v.id}" style="padding:5px 9px">Xoá</button></td></tr>`).join('') || '<tr><td colspan="9" style="text-align:center;color:#8a97b8;padding:30px">Chưa có phiếu bình chọn nào</td></tr>'}</tbody></table>
      ${rows.length > shown ? '<button class="btn" id="more" style="margin:14px auto 0;display:flex">Hiển thị thêm</button>' : ''}</div>`;
  };
  AFTER.scores = () => {
    const qi = $('#q'); qi.oninput = () => { q = qi.value; shown = 60; const pos = qi.selectionStart; route(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); };
    const more = $('#more'); if (more) more.onclick = () => { shown += 100; route(); };
    $$('[data-del]').forEach(b => b.onclick = async () => { if (!confirm('Xoá phiếu bình chọn này?')) return; await api('/api/admin/delete', { method: 'POST', body: { id: b.dataset.del } }); await load(); route(); });
  };

  /* ---------- Cài đặt ---------- */
  PAGES.settings = () => `<div class="card set"><h3>Cài đặt chương trình</h3>
    <div class="line"><div><b>Tổng số nhân viên</b><p>Dùng để tính tỷ lệ tham gia</p></div><input class="t" id="emp" type="number" min="1" value="${D.settings.totalEmployees}" style="width:110px"></div>
    <div class="line"><div><b>Link bình chọn cho nhân viên</b><p id="lnk">…</p></div><a class="btn" href="/qr.html" target="_blank">Mở standee QR</a></div>
    <div class="line"><div><b>Nạp dữ liệu demo</b><p>Tạo 1.248 phiếu giả để xem dashboard (xoá phiếu hiện có)</p></div><button class="btn" id="seed">Nạp demo</button></div>
    <div class="line"><div><b>Xoá toàn bộ phiếu</b><p>Đưa chương trình về trạng thái ban đầu – không thể hoàn tác</p></div><button class="btn red" id="reset">Xoá tất cả</button></div>
    <div><button class="btn pri" id="saveSet">Lưu cài đặt</button></div></div>`;
  AFTER.settings = async () => {
    $('#saveSet').onclick = async () => { await api('/api/admin/settings', { method: 'POST', body: { totalEmployees: +$('#emp').value } }); await load(); toast('✔ Đã lưu'); };
    $('#seed').onclick = async () => { if (!confirm('Nạp 1.248 phiếu demo? Phiếu hiện có sẽ bị thay thế.')) return; await api('/api/admin/seed', { method: 'POST' }); await load(); toast('✔ Đã nạp dữ liệu demo'); };
    $('#reset').onclick = async () => { if (!confirm('Xoá TOÀN BỘ phiếu bình chọn? Không thể hoàn tác.')) return; await api('/api/admin/reset', { method: 'POST' }); await load(); toast('Đã xoá toàn bộ phiếu'); };
    try { const i = await api('/api/info'); const u = (location.hostname === 'localhost' ? i.urls[0] : location.origin) || location.origin; $('#lnk').innerHTML = `<span class="url">${esc(u)}/</span>`; } catch {}
  };

  /* ---------- Quản lý tiết mục ---------- */
  const actImg = f => new Promise((ok, no) => {
    const r = new FileReader(); r.onerror = no;
    r.onload = () => { const im = new Image(); im.onerror = no; im.onload = () => {
      const k = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', .85)); }; im.src = r.result; };
    r.readAsDataURL(f);
  });
  let actDraft = { title: '', img: '' };
  PAGES.acts = () => {
    const locked = D.totalVotes > 0, ids = D.actsOrder || D.acts.map(a => a.id);
    const list = ids.map(id => D.acts.find(a => a.id === id));
    const ph = img => img ? `<img src="${esc(img)}" alt="">` : '<span>＋ Ảnh</span>';
    return `<div class="card acts-mg"><h3>Quản lý tiết mục (${list.length})</h3>
      <p class="hint">${locked ? '🔒 Đã có ' + fmt(D.totalVotes) + ' phiếu: chỉ sửa được tên và ảnh. Muốn thêm/xoá/đổi thứ tự hãy “Xoá toàn bộ phiếu” ở phần Cài đặt.' : 'Chưa có phiếu: có thể thêm, xoá, đổi thứ tự và sửa tiết mục.'}</p>
      ${list.map((a, i) => `<div class="am" data-id="${a.id}"><label class="ph">${ph(a.img)}<input type="file" accept="image/*" hidden></label>
        <div class="f"><input class="t" data-k="title" value="${esc(a.title)}" placeholder="Tên tiết mục"></div>
        <div class="b"><button class="btn" data-up ${locked || !i ? 'disabled' : ''}>▲</button><button class="btn" data-dn ${locked || i === list.length - 1 ? 'disabled' : ''}>▼</button>
        <button class="btn pri" data-save>Lưu</button><button class="btn red" data-rm ${locked || list.length <= 1 ? 'disabled' : ''}>Xoá</button></div></div>`).join('')}
      <div class="am new ${locked ? 'off' : ''}"><label class="ph" id="nph">${ph(actDraft.img)}<input type="file" accept="image/*" hidden id="nimg" ${locked ? 'disabled' : ''}></label>
        <div class="f"><input class="t" id="ntitle" value="${esc(actDraft.title)}" placeholder="Tên tiết mục mới" ${locked ? 'disabled' : ''}></div>
        <div class="b"><button class="btn pri" id="nadd" ${locked ? 'disabled' : ''}>＋ Thêm tiết mục</button></div></div></div>`;
  };
  AFTER.acts = () => {
    const act = async (path, body, msg) => { try { await api('/api/admin/acts' + path, { method: 'POST', body }); await load(); route(); msg && toast(msg); return true; } catch (e) { toast(e.message, 3600); return false; } };
    $$('.acts-mg .am[data-id]').forEach(row => {
      const id = row.dataset.id, val = k => $(`[data-k="${k}"]`, row).value;
      const fi = $('input[type=file]', row);
      fi.onchange = async () => { if (!fi.files[0]) return; try { const img = await actImg(fi.files[0]); await act('', { acts: [{ id, title: val('title'), img }] }, '✔ Đã đổi ảnh'); } catch { toast('Không đọc được ảnh'); } };
      $('[data-save]', row).onclick = () => act('', { acts: [{ id, title: val('title') }] }, '✔ Đã lưu tiết mục');
      $('[data-up]', row).onclick = () => act('/move', { id, dir: -1 });
      $('[data-dn]', row).onclick = () => act('/move', { id, dir: 1 });
      $('[data-rm]', row).onclick = () => { if (confirm('Xoá tiết mục “' + val('title') + '”?')) act('/delete', { id }, 'Đã xoá tiết mục'); };
    });
    const sync = () => { actDraft.title = $('#ntitle').value; };
    $('#ntitle').oninput = sync;
    $('#nimg').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { actDraft.img = await actImg(f); $('#nph').innerHTML = `<img src="${actDraft.img}" alt=""><input type="file" accept="image/*" hidden id="nimg">`; } catch { toast('Không đọc được ảnh'); } };
    $('#nadd').onclick = async () => { sync(); if (!actDraft.title.trim()) { toast('Vui lòng nhập tên tiết mục'); return; } if (await act('/add', actDraft, '✔ Đã thêm tiết mục')) { actDraft = { title: '', img: '' }; route(); } };
  };

  /* ---------- gom 1 trang Dashboard ---------- */
  PAGES.dashboard = () => PAGES.dash0() + '<h2 class="sec">Vinh danh &amp; công bố kết quả</h2>' + PAGES.results() + '<h2 class="sec">Tổng hợp điểm &amp; danh sách bình chọn</h2>' + PAGES.scores() + '<h2 class="sec">Tiết mục</h2>' + PAGES.acts() + '<h2 class="sec">Cài đặt</h2>' + PAGES.settings();
  AFTER.dashboard = () => { AFTER.dash0(); AFTER.results(); AFTER.scores(); AFTER.acts(); AFTER.settings(); };

  boot();
})();
