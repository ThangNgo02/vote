/* Tiện ích dùng chung */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = n => new Intl.NumberFormat('en-US').format(Math.round(n));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RANKS = { 1: { name: 'Nhất', pts: 4 }, 2: { name: 'Nhì', pts: 3 }, 3: { name: 'Ba', pts: 2 }, 4: { name: 'Tư', pts: 1 } };

async function api(path, opt = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opt.headers || {}) };
  const pin = sessionStorage.getItem('yep_pin'); if (pin) headers['x-admin-pin'] = pin;
  const r = await fetch(path, { ...opt, headers, body: opt.body && typeof opt.body !== 'string' ? JSON.stringify(opt.body) : opt.body });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Lỗi ' + r.status); e.status = r.status; throw e; }
  return j;
}

/* Ảnh đại diện ca sĩ (minh hoạ SVG khi chưa tải ảnh thật) */
const LOOKS = [
  { a: '#1b2f7a', b: '#6a3bd1', skin: '#f1c9a5', hair: '#1a1a24', outfit: '#223052', style: 'short', mic: true },
  { a: '#0e2c68', b: '#1aa6d8', skin: '#e9b98f', hair: '#2a1d16', outfit: '#101827', style: 'spike', mic: true },
  { a: '#2a2370', b: '#d1457c', skin: '#f6d2b4', hair: '#2b1b12', outfit: '#7a2c58', style: 'long', mic: true },
  { a: '#14336e', b: '#e29a2c', skin: '#edc19b', hair: '#3b2a1d', outfit: '#2c4a8f', style: 'bun', mic: false },
];
function avatar(act, idx = 0) {
  if (act && act.img) return act.img;
  const L = LOOKS[idx % LOOKS.length];
  const hair = {
    short: `<path d="M41 52 Q40 28 60 28 Q80 28 79 52 Q74 40 60 40 Q46 40 41 52Z" fill="${L.hair}"/>`,
    spike: `<path d="M40 54 L40 34 L47 40 L52 24 L58 36 L66 22 L70 38 L79 30 L80 54 Q70 40 60 40 Q50 40 40 54Z" fill="${L.hair}"/>`,
    long: `<path d="M38 56 Q34 26 60 26 Q86 26 82 56 L86 96 L74 84 L74 52 Q60 40 46 52 L46 84 L34 96Z" fill="${L.hair}"/>`,
    bun: `<circle cx="60" cy="24" r="9" fill="${L.hair}"/><path d="M41 52 Q40 30 60 30 Q80 30 79 52 Q70 38 60 40 Q50 38 41 52Z" fill="${L.hair}"/>`,
  }[L.style];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L.a}"/><stop offset="1" stop-color="${L.b}"/></linearGradient></defs>
<rect width="120" height="120" fill="url(#g)"/><path d="M60 -6 L20 120 L44 120Z M60 -6 L100 120 L78 120Z" fill="#fff" opacity=".13"/><circle cx="22" cy="30" r="3" fill="#fff" opacity=".6"/><circle cx="98" cy="22" r="2.5" fill="#fff" opacity=".5"/><circle cx="92" cy="60" r="2" fill="#fff" opacity=".4"/>
<path d="M6 124 Q10 88 60 86 Q110 88 114 124Z" fill="${L.outfit}"/><path d="M50 86 L60 104 L70 86Z" fill="#fff" opacity=".85"/>
<rect x="52" y="68" width="16" height="22" rx="7" fill="${L.skin}"/>
${L.style === 'long' ? hair : ''}<ellipse cx="60" cy="54" rx="20" ry="24" fill="${L.skin}"/>${L.style !== 'long' ? hair : `<path d="M41 52 Q46 38 60 40 Q74 38 79 52 Q70 44 60 46 Q50 44 41 52Z" fill="${L.hair}"/>`}
<ellipse cx="52" cy="56" rx="2.3" ry="2.8" fill="#222"/><ellipse cx="68" cy="56" rx="2.3" ry="2.8" fill="#222"/><path d="M53 66 Q60 72 67 66" stroke="#b4574c" stroke-width="2.4" fill="none" stroke-linecap="round"/>
${L.mic ? `<rect x="66" y="74" width="9" height="20" rx="4" fill="#2a2f3d" transform="rotate(25 70 84)"/><circle cx="76" cy="72" r="7" fill="#9aa4b8" transform="rotate(25 70 84)"/>` : ''}</svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

/* Cúp vàng / bạc / đồng */
let _tid = 0;
function trophySVG(kind = 'gold', cls = '') {
  const P = { gold: ['#fff4b0', '#f5b319', '#b8760a'], silver: ['#ffffff', '#c3ccdc', '#7d889e'], bronze: ['#ffd9b0', '#d98a4e', '#8a4a1f'] }[kind];
  const id = 'tr' + (++_tid);
  return `<svg class="${cls}" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P[0]}"/><stop offset=".55" stop-color="${P[1]}"/><stop offset="1" stop-color="${P[2]}"/></linearGradient></defs>
<path d="M26 18 h48 v22 q0 30 -24 36 q-24 -6 -24 -36z" fill="url(#${id})"/>
<path d="M26 26 q-22 0 -20 18 q2 16 24 18" fill="none" stroke="url(#${id})" stroke-width="6" stroke-linecap="round"/>
<path d="M74 26 q22 0 20 18 q-2 16 -24 18" fill="none" stroke="url(#${id})" stroke-width="6" stroke-linecap="round"/>
<rect x="44" y="72" width="12" height="18" fill="url(#${id})"/><path d="M28 98 q22 -12 44 0 v12 h-44z" fill="url(#${id})"/><rect x="28" y="108" width="44" height="8" rx="2" fill="${P[2]}"/>
<path d="M34 24 q-2 22 6 36" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round" fill="none"/>
<path d="M50 30 l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1z" fill="#fff" fill-opacity=".55"/></svg>`;
}

/* Huy chương số hạng */
const medal = (n, cls = '') => `<span class="medal m${n} ${cls}"><b>${n}</b></span>`;

/* Pháo hoa (canvas) */
function fireworks(canvas, o = {}) {
  const ctx = canvas.getContext('2d'), cols = o.colors || ['#ffd23f', '#6fc2ff', '#ffffff', '#ff8fb4', '#8fb3ff'];
  const sparks = []; let W = 0, H = 0, next = 0, last = performance.now(), vis = true;
  const fit = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  fit(); new ResizeObserver(fit).observe(canvas);
  if ('IntersectionObserver' in window) new IntersectionObserver(e => (vis = e[0].isIntersecting)).observe(canvas);
  function burst() {
    const x = W * (.12 + Math.random() * .76), y = H * (.1 + Math.random() * .5), c = cols[(Math.random() * cols.length) | 0], n = 34 + (Math.random() * 14 | 0), sp = (o.size || 1) * (70 + Math.random() * 60);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.random() * .1, v = sp * (.55 + Math.random() * .5); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: 1 + Math.random() * .7, c }); }
  }
  (function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis && !document.hidden && W) {
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      if (now > next) { burst(); next = now + (o.every || 1300) * (.6 + Math.random() * .8); }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]; s.l += dt; if (s.l > s.m) { sparks.splice(i, 1); continue; }
        s.vy += 55 * dt; s.vx *= .985; s.vy *= .985; const px = s.x, py = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
        const a = 1 - s.l / s.m; ctx.strokeStyle = s.c; ctx.globalAlpha = a; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(px - s.vx * .03, py - s.vy * .03); ctx.lineTo(s.x, s.y); ctx.stroke();
        ctx.globalAlpha = a * .5; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, 1.6, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    requestAnimationFrame(loop);
  })(last);
}

function toast(msg, ms = 2600) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), ms);
}
