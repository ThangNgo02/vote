// YEP 2026 – Vote server. Không cần cài thư viện: `node server.js`
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), crypto = require('crypto');

const PORT = +process.env.PORT || 3000;
const PIN = String(process.env.ADMIN_PIN || '1234');
const DATA = path.join(__dirname, 'data.json');
const PUB = path.join(__dirname, 'public');
const MAXS = 4; // thang sao 1–4

const DEFAULT_ACTS = [
  { id: 'a1', title: 'Hành Trình Rực Rỡ', dept: 'Phòng Kinh Doanh', img: '/assets/img/singer1.jpg', cover: '/assets/img/stage.jpg' },
  { id: 'a2', title: 'Sóng Gió Đêm Đông', dept: 'Phòng Kỹ Thuật', img: '/assets/img/singer2.jpg' },
  { id: 'a3', title: 'Khát Vọng', dept: 'Phòng Nhân Sự', img: '' },
  { id: 'a4', title: 'Xuân Về', dept: 'Phòng Marketing', img: '' },
];
const fresh = () => ({
  settings: { totalEmployees: 1268, published: false, eventName: 'YEP 2026' },
  acts: JSON.parse(JSON.stringify(DEFAULT_ACTS)),
  votes: [],
});
let db;
try { db = JSON.parse(fs.readFileSync(DATA, 'utf8')); } catch { db = fresh(); }
let saveTimer = null;
const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => fs.writeFile(DATA, JSON.stringify(db), () => {}), 150); };

// ---------- thống kê ----------
function stats() {
  const acts = db.acts.map(a => ({ ...a, points: 0, votes: 0, avg: 0, counts: { 1: 0, 2: 0, 3: 0, 4: 0 } }));
  const byId = new Map(acts.map(a => [a.id, a]));
  for (const v of db.votes) for (const [id, n] of Object.entries(v.stars || {})) {
    const a = byId.get(id); if (a && n >= 1 && n <= MAXS) { a.points += n; a.votes++; a.counts[n]++; }
  }
  acts.forEach(a => (a.avg = a.votes ? Math.round(a.points / a.votes * 10) / 10 : 0));
  // bằng điểm: admin kéo thả chọn thứ hạng (chỉ còn hiệu lực khi điểm chưa đổi)
  const T = db.tie || {}, pos = a => (a.picked ? T[a.id].pos : 99);
  acts.forEach(a => (a.picked = !!T[a.id] && T[a.id].points === a.points));
  acts.sort((x, y) => y.points - x.points || pos(x) - pos(y) || y.avg - x.avg || y.counts[4] - x.counts[4]);
  // điểm công bố phải khác nhau: tiết mục được xếp trên được cộng điểm BGK (tính từ dưới lên, giữ nguyên thứ tự)
  acts.forEach(a => (a.votePoints = a.points));
  for (let i = acts.length - 2; i >= 0; i--) {
    const x = acts[i], y = acts[i + 1];
    const chosen = x.votePoints === y.votePoints && x.picked && y.picked;
    if (chosen || (x.votePoints > y.votePoints && x.points <= y.points)) x.points = y.points + 1;
  }
  acts.forEach(a => (a.bgk = a.points - a.votePoints));
  acts.forEach((a, i) => (a.rank = i === 3 ? 3 : i + 1)); // cơ cấu giải: Nhất, Nhì, đồng Ba
  // 8 mốc giờ gần nhất
  const H = 3600e3, end = Math.floor(Date.now() / H) * H, hourly = [];
  for (let i = 7; i >= 0; i--) hourly.push({ t: end - i * H, n: 0 });
  for (const v of db.votes) { const b = hourly.find(h => v.ts >= h.t && v.ts < h.t + H); if (b) b.n++; }
  const total = db.votes.length, emp = db.settings.totalEmployees || 1;
  return {
    acts, totalVotes: total, totalEmployees: emp,
    rate: Math.min(100, Math.round((total / emp) * 1000) / 10),
    hourly, published: db.settings.published, settings: db.settings,
  };
}

// ---------- dữ liệu demo ----------
function seed() {
  const ho = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
  const dem = ['Văn', 'Thị', 'Minh', 'Quốc', 'Thanh', 'Ngọc', 'Hoài', 'Gia', 'Khánh', 'Anh'];
  const ten = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Hải', 'Hiếu', 'Hương', 'Khoa', 'Lan', 'Linh', 'Long', 'Mai', 'Nam', 'Nhung', 'Phong', 'Quân', 'Sơn', 'Thảo', 'Trang', 'Tuấn', 'Vy', 'Yến'];
  const pos = ['Nhân viên Kinh doanh', 'Nhân viên Kỹ thuật', 'Nhân viên Marketing', 'Chuyên viên Nhân sự', 'Kế toán viên', 'Trưởng nhóm', 'Chuyên viên IT', 'Nhân viên Hành chính', 'Quản lý dự án', 'Nhân viên Chăm sóc KH'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const mean = [3.5, 3.2, 2.7, 2.3];
  const ids = db.acts.map(a => a.id);
  const now = Date.now(), votes = [];
  for (let i = 0; i < 1248; i++) {
    const stars = {};
    ids.forEach((id, k) => { const g = (Math.random() + Math.random() + Math.random() - 1.5) * 1.1; stars[id] = Math.max(1, Math.min(MAXS, Math.round((mean[k] || 3) + g))); });
    const hoursAgo = Math.min(7.9, Math.abs((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 16);
    votes.push({
      id: 'd' + i, name: `${pick(ho)} ${pick(dem)} ${pick(ten)}`, position: pick(pos),
      stars, ts: now - hoursAgo * 3600e3, device: 'seed' + i,
    });
  }
  db.votes = votes.sort((a, b) => a.ts - b.ts);
  db.tie = {};
  db.settings.published = false;
  save();
}

// ---------- helpers ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json' };
const send = (res, code, body, type = 'application/json; charset=utf-8', extra = {}) => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', ...extra });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const readBody = req => new Promise((ok, no) => {
  let s = ''; req.on('data', c => { s += c; if (s.length > 6e6) { no(new Error('too big')); req.destroy(); } });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { no(e); } });
});
const norm = s => String(s || '').trim().replace(/\s+/g, ' ');
const lanUrls = () => Object.values(os.networkInterfaces()).flat()
  .filter(i => i && i.family === 'IPv4' && !i.internal).map(i => `http://${i.address}:${PORT}`);

// ---------- ảnh tiết mục ----------
// Ảnh tải lên nằm dạng base64 trong data.json; API chỉ trả link để máy khách tải 1 lần rồi cache.
// Link chứa mã băm nội dung nên đổi ảnh là đổi link.
const imgCache = new Map(); // id -> { src, url, type, buf }
function actImage(a) {
  const c = imgCache.get(a.id); if (c && c.src === a.img) return c;
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/s.exec(a.img || ''); if (!m) return null;
  const buf = Buffer.from(m[2], 'base64'), v = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);
  const x = { src: a.img, url: `/api/act-img/${encodeURIComponent(a.id)}?v=${v}`, type: m[1], buf };
  imgCache.set(a.id, x); return x;
}
const withImgUrl = a => { const x = actImage(a); return x ? { ...a, img: x.url } : a; };

// ---------- file tĩnh: nén 1 lần rồi giữ trong RAM, trình duyệt cache theo ETag ----------
const ZIP = new Set(['.html', '.js', '.css', '.svg', '.json', '.glb']);
const LONG = /^\/assets\/(img|models|js\/vendor)\//; // file nặng, ít đổi: không cần hỏi lại server trong 1 giờ
const fileCache = new Map(); // đường dẫn -> { tag, data: Promise<{ raw, br, gzip }> }
const zip = (fn, buf, opt) => new Promise((ok, no) => fn(buf, opt, (e, r) => (e ? no(e) : ok(r))));
async function loadFile(file, ext) {
  const raw = await fs.promises.readFile(file);
  if (!ZIP.has(ext)) return { raw };
  const [br, gzip] = await Promise.all([zip(zlib.brotliCompress, raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }), zip(zlib.gzip, raw, { level: 9 })]);
  return { raw, br, gzip };
}
async function sendFile(req, res, file, urlPath) {
  const ext = path.extname(file);
  let c, d;
  try {
    const st = await fs.promises.stat(file), tag = `W/"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`;
    c = fileCache.get(file);
    if (!c || c.tag !== tag) { c = { tag, data: loadFile(file, ext) }; fileCache.set(file, c); }
    d = await c.data;
  } catch { fileCache.delete(file); return send(res, 404, 'Not found', 'text/plain'); }
  // s-maxage: CDN giữ 1 ngày (deploy xong phải invalidate /assets/*); max-age: trình duyệt. HTML không cache ở CDN
  const cc = !urlPath.startsWith('/assets/') ? 'no-cache' : `public, max-age=${LONG.test(urlPath) ? 3600 : 0}, s-maxage=86400`;
  const head = { 'Cache-Control': cc, ETag: c.tag, Vary: 'Accept-Encoding' };
  if (req.headers['if-none-match'] === c.tag) { res.writeHead(304, head); return res.end(); }
  const ae = String(req.headers['accept-encoding'] || ''), enc = d.br && /\bbr\b/.test(ae) ? 'br' : d.gzip && /\bgzip\b/.test(ae) ? 'gzip' : '';
  send(res, 200, enc ? d[enc] : d.raw, MIME[ext] || 'application/octet-stream', enc ? { ...head, 'Content-Encoding': enc } : head);
}

// ---------- routes ----------
async function api(req, res, url) {
  const p = url.pathname, m = req.method;
  if (p === '/api/config' && m === 'GET') {
    // không trả điểm ở đây: link này công khai kể cả khi chưa công bố
    return send(res, 200, { published: db.settings.published, eventName: db.settings.eventName, totalVotes: db.votes.length, acts: db.acts.map(withImgUrl) });
  }
  // máy đang chờ công bố hỏi mỗi 4 giây nên phải thật nhẹ
  if (p === '/api/status' && m === 'GET') return send(res, 200, { published: db.settings.published });
  if (p.startsWith('/api/act-img/') && m === 'GET') {
    const id = decodeURIComponent(p.slice('/api/act-img/'.length)), a = db.acts.find(x => x.id === id), x = a && actImage(a);
    if (!x) return send(res, 404, { error: 'not found' });
    return send(res, 200, x.buf, x.type, { 'Cache-Control': 'public, max-age=86400, immutable' });
  }
  if (p === '/api/mine' && m === 'GET') { const d = String(url.searchParams.get('device') || '').slice(0, 64); return send(res, 200, { voted: !!d && db.votes.some(x => x.device === d) }); }
  if (p === '/api/info') return send(res, 200, { urls: lanUrls(), port: PORT });
  if (p === '/api/results' && m === 'GET') {
    const s = stats();
    if (!s.published) return send(res, 403, { error: 'Kết quả chưa được công bố' });
    return send(res, 200, { acts: s.acts.map(withImgUrl), totalVotes: s.totalVotes, rate: s.rate });
  }
  if (p === '/api/vote' && m === 'POST') {
    const b = await readBody(req);
    const name = norm(b.name), position = norm(b.position), device = String(b.device || '').slice(0, 64);
    if (name.length < 2 || name.length > 60) return send(res, 400, { error: 'Vui lòng nhập họ tên hợp lệ' });
    if (position.length < 1 || position.length > 60) return send(res, 400, { error: 'Vui lòng nhập chức vụ' });
    const ids = db.acts.map(a => a.id), r = b.stars || {};
    if (ids.some(id => !Number.isInteger(+r[id]) || +r[id] < 1 || +r[id] > MAXS))
      return send(res, 400, { error: `Cần chấm từ 1 đến 4 sao cho đủ ${ids.length} tiết mục` });
    const key = (name + '|' + position).toLowerCase();
    if (db.votes.some(v => (device && v.device === device) || (v.name + '|' + v.position).toLowerCase() === key))
      return send(res, 409, { error: 'Bạn đã bình chọn rồi, mỗi nhân viên chỉ được bình chọn một lần' });
    const stars = {}; ids.forEach(id => (stars[id] = +r[id]));
    db.votes.push({ id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, position, stars, ts: Date.now(), device });
    save();
    return send(res, 200, { ok: true });
  }

  // ----- admin -----
  if (p.startsWith('/api/admin/')) {
    if (req.headers['x-admin-pin'] !== PIN) return send(res, 401, { error: 'Sai mã PIN' });
    if (p === '/api/admin/summary') { const s = stats(); return send(res, 200, { ...s, acts: s.acts.map(withImgUrl), actsOrder: db.acts.map(a => a.id), votes: db.votes.slice().reverse() }); }
    if (p === '/api/admin/acts' && m === 'POST') {
      const b = await readBody(req);
      for (const a of b.acts || []) {
        const t = db.acts.find(x => x.id === a.id); if (!t) continue;
        t.title = norm(a.title) || t.title; t.dept = norm(a.dept) || t.dept;
        if (typeof a.img === 'string') t.img = a.img.slice(0, 4e6);
      }
      save(); return send(res, 200, { ok: true });
    }
    // cố định 4 tiết mục (không thêm/xoá); đổi thứ tự chỉ khi CHƯA có phiếu
    if (p === '/api/admin/acts/move' && m === 'POST') {
      if (db.votes.length) return send(res, 409, { error: 'Đã có phiếu bình chọn – không đổi thứ tự được' });
      const b = await readBody(req), i = db.acts.findIndex(a => a.id === b.id), j = i + (b.dir < 0 ? -1 : 1);
      if (i >= 0 && j >= 0 && j < db.acts.length) [db.acts[i], db.acts[j]] = [db.acts[j], db.acts[i]];
      save(); return send(res, 200, { ok: true });
    }
    if (p === '/api/admin/tiebreak' && m === 'POST') {
      const b = await readBody(req), acts = stats().acts;
      const group = (Array.isArray(b.order) ? b.order : []).map(id => acts.find(a => a.id === id));
      if (group.length < 2 || group.some(a => !a || a.votePoints !== group[0].votePoints))
        return send(res, 400, { error: 'Chỉ đổi thứ hạng được giữa các tiết mục bằng điểm' });
      db.tie = db.tie || {}; group.forEach((a, i) => (db.tie[a.id] = { pos: i, points: a.votePoints }));
      save(); return send(res, 200, { ok: true });
    }
    if (p === '/api/admin/settings' && m === 'POST') {
      const b = await readBody(req);
      if (b.totalEmployees > 0) db.settings.totalEmployees = Math.floor(b.totalEmployees);
      if (typeof b.published === 'boolean') db.settings.published = b.published;
      save(); return send(res, 200, { ok: true });
    }
    if (p === '/api/admin/seed' && m === 'POST') { seed(); return send(res, 200, { ok: true }); }
    if (p === '/api/admin/reset' && m === 'POST') { db.votes = []; db.tie = {}; db.settings.published = false; save(); return send(res, 200, { ok: true }); }
    if (p === '/api/admin/delete' && m === 'POST') {
      const b = await readBody(req); db.votes = db.votes.filter(v => v.id !== b.id); save(); return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'not found' });
  }
  send(res, 404, { error: 'not found' });
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    let f = decodeURIComponent(url.pathname);
    if (f === '/') f = '/index.html';
    if (/^\/(css|img|js|models)\//.test(f)) f = '/assets' + f; // link cũ: trang đang mở sẵn và ảnh mặc định trong data.json
    const file = path.normalize(path.join(PUB, f));
    if (!file.startsWith(PUB)) return send(res, 403, 'forbidden', 'text/plain');
    return await sendFile(req, res, file, f);
  } catch (e) { send(res, 400, { error: e.message }); }
}).listen(PORT, '0.0.0.0', () => {
  console.log(`\n  YEP Vote đang chạy:`);
  console.log(`   Bình chọn : http://localhost:${PORT}/`);
  console.log(`   Admin HCNS: http://localhost:${PORT}/admin.html   (PIN: ${PIN})`);
  console.log(`   Standee QR: http://localhost:${PORT}/qr.html`);
  console.log(`   Linh vật  : http://localhost:${PORT}/mascots.html`);
  lanUrls().forEach(u => console.log(`   Điện thoại (cùng Wi-Fi): ${u}/`));
  console.log('');
});
