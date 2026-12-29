/* Linh vật 3D-style (SVG + vật lý lò xo). Mascot.mount(el,{state}) -> {set(state,{for}), burst()} */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  let uid = 0;
  const COLORS = ['#ffd23f', '#ff5d8f', '#3fd0ff', '#8f6bff', '#ffffff', '#5ef2a0', '#ff9a3c'];
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rot = (deg, x, y) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c]; };

  const STATES = {
    idle:    { armL: 9,   armR: -9,   happy: 0,   mouth: 0,    props: [] },
    wave:    { armL: 8,   armR: -152, happy: 0,   mouth: .18,  props: [], waveR: 1 },
    cheer:   { armL: 154, armR: -154, happy: 1,   mouth: .9,   props: [], wiggle: 1, jump: 1, burst: 46 },
    confirm: { armL: 10,  armR: -142, happy: .9,  mouth: .35,  props: ['coin'], nod: 1 },
    crown:   { armL: 146, armR: -150, happy: .9,  mouth: .5,   props: ['crown', 'trophy'], waveL: 1, sparkle: 1, hop: 1 },
    banner:  { armL: 104, armR: -104, happy: .85, mouth: .4,   props: ['banner'], hop: 1, sparkle: 1 },
    party:   { armL: 152, armR: -152, happy: 1,   mouth: .8,   props: ['horn'], waveR: 1, stream: 1, hop: 1 },
    toast:   { armL: 12,  armR: -122, happy: .9,  mouth: .45,  props: ['bottle'], cork: 1 },
  };
  const PROPS = ['crown', 'trophy', 'coin', 'bottle', 'horn', 'banner'];

  function template(u) {
    const G = (id, a, b) => `<linearGradient id="${id}${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    return `<svg viewBox="0 0 240 280" xmlns="${NS}" style="overflow:visible;width:100%;height:100%;display:block" aria-hidden="true">
<defs>
 ${G('hb', '#86bcff', '#2f66f2')}${G('bd', '#ffffff', '#c9dcff')}${G('gold', '#fff0a0', '#f0a81c')}${G('arm', '#5b94ff', '#2c5fe8')}${G('vz', '#17327f', '#071443')}${G('ft', '#4f89ff', '#1f4fd8')}${G('ban', '#2f6bff', '#1646c9')}${G('cup', '#fff3b0', '#e99a12')}
 <radialGradient id="hh${u}" cx=".3" cy=".22" r=".65"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <radialGradient id="eye${u}" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#e6fdff"/><stop offset=".45" stop-color="#5ee6ff"/><stop offset="1" stop-color="#17a2ea"/></radialGradient>
 <radialGradient id="glow${u}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5ee6ff" stop-opacity=".55"/><stop offset="1" stop-color="#5ee6ff" stop-opacity="0"/></radialGradient>
</defs>
<ellipse class="sh" cx="120" cy="262" rx="52" ry="8" fill="#0a1a50" opacity=".3"/>
<g class="body">
  <!-- chân -->
  <rect x="92" y="236" width="26" height="22" rx="11" fill="url(#ft${u})"/><rect x="122" y="236" width="26" height="22" rx="11" fill="url(#ft${u})"/>
  <ellipse cx="105" cy="252" rx="10" ry="4" fill="#fff" opacity=".35"/><ellipse cx="135" cy="252" rx="10" ry="4" fill="#fff" opacity=".35"/>
  <!-- thân -->
  <rect x="84" y="166" width="72" height="84" rx="32" fill="url(#bd${u})"/>
  <ellipse cx="104" cy="186" rx="14" ry="22" fill="#fff" opacity=".65"/>
  <circle cx="120" cy="208" r="14" fill="#2f6bff"/><circle cx="120" cy="208" r="10" fill="none" stroke="#fff" stroke-width="2.5"/>
  <circle cx="120" cy="208" r="4" fill="#fff"/><circle cx="120" cy="208" r="1.6" fill="#2f6bff"/>
  <!-- đầu -->
  <g class="head">
    <circle cx="50" cy="106" r="16" fill="#1d4ed8"/><circle cx="50" cy="106" r="9" fill="#9cc4ff"/><circle cx="190" cy="106" r="16" fill="#1d4ed8"/><circle cx="190" cy="106" r="9" fill="#9cc4ff"/>
    <g class="earL"><path d="M72 66 L62 22 L106 46 Z" fill="#3d7bff" stroke="#3d7bff" stroke-width="12" stroke-linejoin="round"/><path d="M72 58 L68 34 L92 48 Z" fill="#a9ccff" stroke="#a9ccff" stroke-width="4" stroke-linejoin="round"/></g>
    <g class="earR"><path d="M168 66 L178 22 L134 46 Z" fill="#3d7bff" stroke="#3d7bff" stroke-width="12" stroke-linejoin="round"/><path d="M168 58 L172 34 L148 48 Z" fill="#a9ccff" stroke="#a9ccff" stroke-width="4" stroke-linejoin="round"/></g>
    <ellipse cx="120" cy="100" rx="72" ry="62" fill="url(#hb${u})"/>
    <ellipse cx="120" cy="100" rx="72" ry="62" fill="url(#hh${u})"/>
    <rect x="64" y="68" width="112" height="66" rx="32" fill="url(#vz${u})" stroke="#a9ccff" stroke-opacity=".55" stroke-width="2"/>
    <path d="M82 76 Q120 66 158 76" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g class="face">
      <g class="eyeL"><circle r="22" fill="url(#glow${u})"/><ellipse rx="11.5" ry="14.5" fill="url(#eye${u})"/><circle cx="-3.5" cy="-5" r="3.8" fill="#fff"/></g>
      <g class="eyeR"><circle r="22" fill="url(#glow${u})"/><ellipse rx="11.5" ry="14.5" fill="url(#eye${u})"/><circle cx="-3.5" cy="-5" r="3.8" fill="#fff"/></g>
      <path class="hapL" d="M-12 5 Q0 -13 12 5" fill="none" stroke="#6fe9ff" stroke-width="6" stroke-linecap="round"/>
      <path class="hapR" d="M-12 5 Q0 -13 12 5" fill="none" stroke="#6fe9ff" stroke-width="6" stroke-linecap="round"/>
      <ellipse class="blL" rx="8" ry="4.5" fill="#ff8fb4"/><ellipse class="blR" rx="8" ry="4.5" fill="#ff8fb4"/>
      <path class="mouth" d="M-8 0 Q0 6 8 0" fill="none" stroke="#6fe9ff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <g class="crown" style="display:none"><path d="M-30 0 L-35 -30 L-16 -14 L0 -38 L16 -14 L35 -30 L30 0 Z" fill="url(#gold${u})" stroke="#d58a0a" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="-30" y="-6" width="60" height="9" rx="3" fill="#e9a21a"/><circle cx="0" cy="-2" r="3.6" fill="#ff5d8f"/><circle cx="-16" cy="-2" r="2.8" fill="#3fd0ff"/><circle cx="16" cy="-2" r="2.8" fill="#3fd0ff"/>
      <circle cx="-35" cy="-31" r="4" fill="#fff3b0"/><circle cx="35" cy="-31" r="4" fill="#fff3b0"/><circle cx="0" cy="-40" r="4.5" fill="#fff3b0"/></g>
  </g>
  <!-- băng rôn -->
  <g class="banner" style="display:none"><g class="bn">
    <path d="M-76 -20 L76 -20 L70 0 L76 20 L-76 20 L-70 0 Z" fill="url(#ban${u})" stroke="#ffd23f" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-70 -14 L70 -14" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>
    <text x="0" y="6" text-anchor="middle" font-family="Be Vietnam Pro,Segoe UI,Arial,sans-serif" font-weight="800" font-size="16" fill="#fff" letter-spacing=".5">CHÚC MỪNG!</text></g></g>
  <!-- tay trái -->
  <g class="armL"><rect x="-8" y="-6" width="16" height="48" rx="8" fill="url(#arm${u})"/><rect x="-4" y="0" width="4" height="30" rx="2" fill="#fff" opacity=".28"/>
    <circle cx="0" cy="46" r="10.5" fill="url(#bd${u})"/>
    <g class="holdL"><g class="p-horn" style="display:none"><path d="M-6 6 L-17 -26 Q0 -34 17 -26 L6 6 Z" fill="#ff5d8f"/><path d="M-12 -12 L12 -12" stroke="#ffd23f" stroke-width="4"/><path d="M-9 -2 L9 -2" stroke="#ffd23f" stroke-width="3"/><ellipse cx="0" cy="-27" rx="17" ry="4" fill="#ffb3cb"/></g></g></g>
  <!-- tay phải -->
  <g class="armR"><rect x="-8" y="-6" width="16" height="48" rx="8" fill="url(#arm${u})"/><rect x="0" y="0" width="4" height="30" rx="2" fill="#fff" opacity=".28"/>
    <circle cx="0" cy="46" r="10.5" fill="url(#bd${u})"/>
    <g class="holdR">
      <g class="p-trophy" style="display:none"><g transform="translate(0,-4)">
        <path d="M-15 -42 h30 v11 q0 20 -15 24 q-15 -4 -15 -24z" fill="url(#cup${u})"/>
        <path d="M-15 -37 q-14 0 -13 11 q1 10 13 11" fill="none" stroke="url(#cup${u})" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M15 -37 q14 0 13 11 q-1 10 -13 11" fill="none" stroke="url(#cup${u})" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="-3.5" y="-8" width="7" height="10" fill="#e08e0c"/><rect x="-12" y="1" width="24" height="8" rx="2.5" fill="#c98a10"/>
        <path d="M-9 -38 q-1 12 4 18" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/></g></g>
      <g class="p-coin" style="display:none"><g transform="translate(0,-18)"><circle r="17" fill="url(#cup${u})"/><circle r="13" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/><path d="M-7 0 L-2 5 L8 -6" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></g></g>
      <g class="p-bottle" style="display:none"><g transform="translate(0,-2) rotate(14)"><rect x="-7" y="-36" width="14" height="38" rx="4" fill="#17704a"/><rect x="-3.5" y="-52" width="7" height="18" rx="2" fill="#17704a"/><rect x="-5" y="-14" width="10" height="14" rx="2" fill="#ffe08a"/><rect x="-4" y="-56" width="8" height="6" rx="2" fill="#e8c36a" class="cork"/></g></g>
    </g></g>
</g>
<g class="fx"></g>
</svg>`;
  }

  /* ---------- lò xo ---------- */
  const spring = v => ({ x: v, v: 0, t: v });
  function stepSpring(s, dt, k, c) {
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { s.v += (k * (s.t - s.x) - c * s.v) * h; s.x += s.v * h; }
  }

  const insts = new Set();
  const ptr = { x: 0, y: 0, t: -1e9 };
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now() / 1000; }, { passive: true });
  let last = 0, running = false;
  function loop(ms) {
    const t = ms / 1000, dt = Math.min(0.05, t - last || 0.016); last = t;
    if (!document.hidden) insts.forEach(m => m.visible && m.step(dt, t));
    requestAnimationFrame(loop);
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { e.target.__m.visible = e.isIntersecting; }), { rootMargin: '120px' }) : null;

  function mount(el, opts = {}) {
    const u = ++uid;
    el.classList.add('mascot');
    el.innerHTML = template(u);
    const svg = el.firstElementChild, q = s => svg.querySelector(s);
    const n = {
      sh: q('.sh'), body: q('.body'), armL: q('.armL'), armR: q('.armR'), holdL: q('.holdL'), holdR: q('.holdR'),
      head: q('.head'), earL: q('.earL'), earR: q('.earR'), eyeL: q('.eyeL'), eyeR: q('.eyeR'),
      hapL: q('.hapL'), hapR: q('.hapR'), blL: q('.blL'), blR: q('.blR'), mouth: q('.mouth'), face: q('.face'),
      crown: q('.crown'), banner: q('.banner'), bn: q('.bn'), fx: q('.fx'), cork: q('.cork'),
      p: { trophy: q('.p-trophy'), coin: q('.p-coin'), bottle: q('.p-bottle'), horn: q('.p-horn') },
    };
    const S = {
      armL: spring(9), armR: spring(-9), happy: spring(0), mouth: spring(0),
      waveR: spring(0), waveL: spring(0), look: spring(0), lookY: spring(0), hop: spring(0),
    };
    PROPS.forEach(p => (S[p] = spring(0)));
    const m = {
      el, visible: true, state: 'idle', cfg: STATES.idle, phase: rand(0, 6), particles: [],
      nextBlink: rand(1, 3), blinkT: -9, twitch: 0, nextTwitch: rand(3, 7), nextGlance: 0, glX: 0, glY: 0,
      nextAuto: rand(5, 9), autoUntil: 0, emitAcc: 0, nextCork: 2, timer: 0, jumpT: 0, cork: null,
    };

    m.set = function (state, o = {}) {
      const c = STATES[state] || STATES.idle; this.state = state; this.cfg = c;
      clearTimeout(this.timer);
      S.armL.t = c.armL; S.armR.t = c.armR; S.happy.t = c.happy; S.mouth.t = c.mouth;
      S.waveR.t = c.waveR || 0; S.waveL.t = c.waveL || 0; S.hop.t = c.hop || c.jump ? 1 : 0;
      PROPS.forEach(p => (S[p].t = c.props.includes(p) ? 1 : 0));
      if (c.burst) this.burst(c.burst);
      if (o.for) this.timer = setTimeout(() => this.set(o.then || 'idle'), o.for);
      return this;
    };

    /* ---- confetti ---- */
    m.burst = function (count = 40, x = 120, y = 90, power = 1) {
      for (let i = 0; i < count; i++) this.spawn(x + rand(-14, 14), y + rand(-10, 10), rand(-300, 300) * power, rand(-620, -200) * power);
    };
    m.spawn = function (x, y, vx, vy, kind) {
      if (this.particles.length > 140) return;
      const c = COLORS[(Math.random() * COLORS.length) | 0];
      const shape = kind || (Math.random() < .25 ? 'circle' : Math.random() < .2 ? 'stream' : 'rect');
      const e = document.createElementNS(NS, shape === 'circle' ? 'circle' : 'rect');
      if (shape === 'circle') e.setAttribute('r', rand(2, 4));
      else if (shape === 'stream') { e.setAttribute('width', 3); e.setAttribute('height', rand(14, 24)); e.setAttribute('rx', 1.5); }
      else { const w = rand(5, 10); e.setAttribute('width', w); e.setAttribute('height', w * rand(.45, .7)); e.setAttribute('rx', 1); }
      e.setAttribute('fill', c); n.fx.appendChild(e);
      this.particles.push({ e, x, y, vx, vy, r: rand(0, 360), vr: rand(-540, 540), life: 0, max: rand(1.6, 2.8), w: rand(4, 9) });
    };
    m.fxStep = function (dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i]; p.life += dt;
        if (p.life > p.max) { p.e.remove(); this.particles.splice(i, 1); continue; }
        p.vy += 620 * dt; p.vx *= (1 - 1.6 * dt); p.vy *= (1 - .7 * dt);
        p.x += p.vx * dt + Math.sin(p.life * p.w) * 18 * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        const a = p.life > p.max - .6 ? (p.max - p.life) / .6 : 1;
        p.e.setAttribute('opacity', a.toFixed(2));
        p.e.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.r.toFixed(0)}) scale(1 ${Math.abs(Math.cos(p.life * p.w * .8)).toFixed(2)})`);
      }
    };

    /* ---- mỗi khung hình ---- */
    m.step = function (dt, t) {
      const c = this.cfg, ph = t + this.phase;
      // lò xo (tay nảy nhẹ, mặt mượt, đạo cụ "pop")
      stepSpring(S.armL, dt, 80, 8.5); stepSpring(S.armR, dt, 80, 8.5);
      stepSpring(S.happy, dt, 110, 15); stepSpring(S.mouth, dt, 130, 15);
      stepSpring(S.waveR, dt, 60, 10); stepSpring(S.waveL, dt, 60, 10); stepSpring(S.hop, dt, 50, 10);
      PROPS.forEach(p => stepSpring(S[p], dt, 120, 11));
      stepSpring(S.look, dt, 45, 9); stepSpring(S.lookY, dt, 45, 9);

      // thỉnh thoảng tự vẫy tay khi đang chờ
      if (this.state === 'idle') {
        if (t > this.nextAuto) { this.autoUntil = t + 1.9; this.nextAuto = t + rand(9, 15); }
        const on = t < this.autoUntil;
        S.armR.t = on ? -152 : -9; S.waveR.t = on ? 1 : 0; S.happy.t = on ? .5 : 0;
      }

      // nhảy
      let jump = 0, sq = 0;
      const hop = S.hop.x;
      if (hop > .02) {
        const rate = c.jump ? 1.5 : 1.1, u = (t * rate) % 1;
        if (u < .72) jump = Math.sin(u / .72 * Math.PI) * (c.jump ? 20 : 9) * hop;
        else sq = Math.sin((u - .72) / .28 * Math.PI) * (c.jump ? .09 : .045) * hop;
      }
      const breath = Math.sin(ph * 2.0) * .012;
      const by = -jump + Math.sin(ph * 1.9) * 1.7;
      const sx = 1 + sq + breath * .6, sy = 1 - sq - breath;
      n.body.setAttribute('transform', `translate(0 ${by.toFixed(2)}) translate(120 255) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-120 -255)`);
      const ss = 1 - jump / 70;
      n.sh.setAttribute('transform', `translate(120 262) scale(${ss.toFixed(3)} ${ss.toFixed(3)}) translate(-120 -262)`);
      n.sh.setAttribute('opacity', (.3 * ss).toFixed(2));

      // tay
      const wig = c.wiggle ? Math.sin(t * 13) * 10 : 0;
      let aL = S.armL.x + Math.sin(ph * 1.3 + 1) * 3 + wig + Math.sin(t * 8.5) * 17 * S.waveL.x + jump * .25;
      let aR = S.armR.x - Math.sin(ph * 1.2) * 3 - wig * .9 + Math.sin(t * 9) * 17 * S.waveR.x - jump * .25;
      if (this.state === 'banner') { aL += Math.sin(t * 2.6) * 2; aR -= Math.sin(t * 2.6) * 2; }
      n.armL.setAttribute('transform', `translate(87 186) rotate(${aL.toFixed(2)})`);
      n.armR.setAttribute('transform', `translate(153 186) rotate(${aR.toFixed(2)})`);
      n.holdL.setAttribute('transform', `translate(0 46) rotate(${(-aL).toFixed(2)})`);
      n.holdR.setAttribute('transform', `translate(0 46) rotate(${(-aR).toFixed(2)})`);
      const pr = (el, v, extra = '') => {
        el.style.display = v > .02 ? '' : 'none';
        el.setAttribute('transform', `${extra}scale(${v.toFixed(3)})`);
      };
      pr(n.p.trophy, S.trophy.x); pr(n.p.coin, S.coin.x, `translate(0 ${(Math.sin(t * 5) * 1.5).toFixed(1)}) `);
      pr(n.p.bottle, S.bottle.x); pr(n.p.horn, S.horn.x);
      n.banner.style.display = S.banner.x > .02 ? '' : 'none';
      n.banner.setAttribute('transform', `translate(120 178) scale(${clamp(S.banner.x, 0, 1.15).toFixed(3)} ${S.banner.x.toFixed(3)})`);
      n.bn.setAttribute('transform', `rotate(${(Math.sin(t * 2.2) * 1.6).toFixed(2)}) skewY(${(Math.sin(t * 3.1) * 1.4).toFixed(2)})`);

      // đầu: trễ nhịp so với thân, nghiêng nhẹ, gật đầu / lắc khi vui
      let tilt = Math.sin(ph * .7) * 2.2 + S.look.x * 4;
      if (c.jump) tilt += Math.sin(t * 6.5) * 4; if (c.hop && !c.jump) tilt += Math.sin(t * 4) * 2.4;
      const hy = Math.sin(ph * 1.9 - .55) * 1.4 + (c.nod ? Math.sin(t * 6) * 2.6 : 0) - jump * .08;
      n.head.setAttribute('transform', `translate(0 ${hy.toFixed(2)}) rotate(${tilt.toFixed(2)} 120 168)`);

      // tai: giật nhẹ ngẫu nhiên, vỗ khi vui
      if (t > this.nextTwitch) { this.twitch = 1; this.nextTwitch = t + rand(3, 8); }
      this.twitch *= Math.pow(.02, dt);
      const flap = c.jump ? Math.sin(t * 14) * 7 : 0;
      const tw = Math.sin(t * 38) * this.twitch * 9;
      n.earL.setAttribute('transform', `rotate(${(Math.sin(ph * 1.7) * 2 + tw + flap).toFixed(2)} 76 66)`);
      n.earR.setAttribute('transform', `rotate(${(-Math.sin(ph * 1.7 + 1) * 2 - tw * .4 - flap).toFixed(2)} 164 66)`);

      // ánh nhìn: theo con trỏ, hoặc liếc ngẫu nhiên
      if (t - ptr.t < 4 && ptr.t > 0) {
        const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .35;
        S.look.t = clamp((ptr.x - cx) / 260, -1, 1); S.lookY.t = clamp((ptr.y - cy) / 260, -1, 1);
      } else {
        if (t > this.nextGlance) { this.glX = Math.random() < .35 ? 0 : rand(-1, 1); this.glY = rand(-.4, .5); this.nextGlance = t + rand(1.4, 3.6); }
        S.look.t = this.glX; S.lookY.t = this.glY;
      }
      // chớp mắt (đôi khi chớp đôi)
      if (t > this.nextBlink) { this.blinkT = t; this.nextBlink = t + (Math.random() < .2 ? .32 : rand(2.2, 5.5)); }
      const b = (t - this.blinkT) / .15, blink = b >= 0 && b <= 1 ? 1 - Math.abs(2 * b - 1) : 0;

      const hp = smooth(.35, .7, S.happy.x), lx = S.look.x * 5, ly = S.lookY.x * 3.5;
      const bounce = hp * Math.sin(t * 9) * 1.2;
      n.eyeL.setAttribute('transform', `translate(${(98 + lx).toFixed(2)} ${(100 + ly).toFixed(2)}) scale(1 ${(1 - blink * .92).toFixed(3)})`);
      n.eyeR.setAttribute('transform', `translate(${(142 + lx).toFixed(2)} ${(100 + ly).toFixed(2)}) scale(1 ${(1 - blink * .92).toFixed(3)})`);
      n.eyeL.setAttribute('opacity', (1 - hp).toFixed(2)); n.eyeR.setAttribute('opacity', (1 - hp).toFixed(2));
      n.hapL.setAttribute('transform', `translate(${(98 + lx * .6).toFixed(2)} ${(100 + bounce).toFixed(2)})`);
      n.hapR.setAttribute('transform', `translate(${(142 + lx * .6).toFixed(2)} ${(100 + bounce).toFixed(2)})`);
      n.hapL.setAttribute('opacity', hp.toFixed(2)); n.hapR.setAttribute('opacity', hp.toFixed(2));
      n.blL.setAttribute('transform', 'translate(80 118)'); n.blR.setAttribute('transform', 'translate(160 118)');
      const bo = (.12 + hp * .5).toFixed(2); n.blL.setAttribute('opacity', bo); n.blR.setAttribute('opacity', bo);
      n.face.setAttribute('transform', `translate(${(S.look.x * 1.5).toFixed(2)} 0)`);

      let open = clamp(S.mouth.x + (c.jump || c.stream ? (Math.sin(t * 15) * .5 + .5) * .16 : 0), 0, 1.1);
      const dep = 5 + open * 15;
      n.mouth.setAttribute('transform', `translate(${(120 + S.look.x * 3).toFixed(2)} ${(121 + ly * .4).toFixed(2)})`);
      n.mouth.setAttribute('d', open > .22 ? `M-9 -1 Q0 ${dep.toFixed(1)} 9 -1 Z` : `M-8 0 Q0 ${(4 + open * 8).toFixed(1)} 8 0`);
      n.mouth.setAttribute('fill', open > .22 ? '#29b8f5' : 'none');

      // vương miện
      const cr = S.crown.x;
      n.crown.style.display = cr > .02 ? '' : 'none';
      n.crown.setAttribute('transform', `translate(120 ${(46 - (1 - cr) * 46).toFixed(1)}) rotate(${(Math.sin(t * 2.4) * 3).toFixed(2)}) scale(${cr.toFixed(3)})`);

      // hiệu ứng: hoa giấy, kèn, nút chai
      this.emitAcc += dt;
      if (c.stream && this.emitAcc > .05 && S.horn.x > .6) {
        this.emitAcc = 0;
        const [dx, dy] = rot(aL, 0, 46);
        this.spawn(87 + dx + rand(-8, 8), 186 + dy - 36 + by, rand(-90, 90) - 60, rand(-470, -260), 'stream');
        if (Math.random() < .5) this.spawn(87 + dx, 186 + dy - 36 + by, rand(-160, 40), rand(-520, -300));
      }
      if (c.sparkle && this.emitAcc > .22) { this.emitAcc = 0; this.spawn(120 + rand(-80, 80), 30 + rand(0, 20), rand(-60, 60), rand(-140, -40), 'circle'); }
      if (c.cork && t > this.nextCork && S.bottle.x > .9) {
        this.nextCork = t + rand(3.2, 4.8);
        const [dx, dy] = rot(aR, 0, 46);
        const hx = 153 + dx + 7, hy2 = 186 + dy - 56 + by;
        this.burst(26, hx, hy2, .9);
        this.spawn(hx, hy2, 60, -520, 'circle');
        S.mouth.x = 1; S.armR.v += 90;
      }
      this.fxStep(dt);
    };

    el.__m = m; io && io.observe(el);
    m.set(opts.state || 'idle');
    if (opts.interactive !== false) {
      el.style.cursor = 'pointer';
      el.addEventListener('pointerdown', () => { if (m.state === 'idle' || m.state === 'wave') m.set('cheer', { for: 1900, then: opts.state || 'idle' }); });
    }
    insts.add(m);
    if (!running) { running = true; requestAnimationFrame(loop); }
    return m;
  }

  window.Mascot2D = { mount, STATES: Object.keys(STATES) };
})();
