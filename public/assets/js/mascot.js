/* Linh vật 3D thật (three.js) – API: Mascot.mount(el,{state,interactive}) -> {set(state,{for,then}), burst(), state}
   Tự động rơi về bản SVG (mascot2d.js) nếu thiết bị không có WebGL. */
(function () {
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const D2R = Math.PI / 180;

  const STATES = {
    idle:    { armL: 8,   armR: -8,   happy: 0,  mouth: .22, props: [] },
    wave:    { armL: 8,   armR: -150, happy: 0,  mouth: .3,  props: [], waveR: 1, elR: 35 },
    cheer:   { armL: 150, armR: -150, happy: 1,  mouth: .95, props: [], wiggle: 1, jump: 1, burst: 50, elL: 20, elR: -20 },
    confirm: { armL: 8,   armR: -120, happy: .9, mouth: .5,  props: ['coin'], nod: 1, elR: -70 },
    crown:   { armL: 140, armR: -150, happy: .9, mouth: .6,  props: ['crown', 'trophy'], waveL: 1, sparkle: 1, hop: 1, elL: 25 },
    banner:  { armL: 80,  armR: -80,  happy: .9, mouth: .55, props: ['banner'], hop: 1, sparkle: 1, elL: 40, elR: -40 },
    party:   { armL: 150, armR: -150, happy: 1,  mouth: .9,  props: ['horn'], waveR: 1, stream: 1, hop: 1, elL: 20 },
    toast:   { armL: 10,  armR: -118, happy: .9, mouth: .6,  props: ['bottle'], cork: 1, elR: -30 },
    mic:     { armL: 120, armR: -95,  happy: .9, mouth: .55, props: ['mic'], waveL: 1, hop: 1, elR: -85, elL: 20 },
    point:   { armL: 112, armR: -10, happy: .95, mouth: .6, props: [], hop: 1, elL: 22, elR: -12 },
    sit:     { armL: 18,  armR: -140, happy: .95, mouth: .6, props: [], waveR: 1, sit: 1, elR: 40 },
  };
  const PROPS = ['crown', 'trophy', 'coin', 'bottle', 'horn', 'banner', 'mic'];
  const spring = v => ({ x: v, v: 0, t: v });
  function stepSpring(s, dt, k, c) { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (k * (s.t - s.x) - c * s.v) * h; s.x += s.v * h; } }

  /* ---------- tải three.js 1 lần ---------- */
  const base = (document.currentScript && document.currentScript.src || location.origin + '/assets/js/mascot.js').replace(/[^/]*$/, '');
  let libP = null;
  function lib() {
    if (!libP) libP = Promise.all([import(base + 'vendor/three.module.js'), import(base + 'vendor/RoomEnvironment.js'), import(base + 'glb.js')]).then(async ([T, R, G]) => ({ T, RoomEnvironment: R.RoomEnvironment, parts: await G.loadGLB(T, new URL('../models/robot.glb', base).href) }));
    return libP;
  }
  const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
  window.__three = lib;

  /* ---------- tiện ích dựng hình ---------- */
  function ellipsoid(T, sx, sy, sz, n = 2, seg = 56) {
    const g = new T.SphereGeometry(1, seg, Math.round(seg * .75)); g.rotateY(-Math.PI / 2);
    if (n !== 2) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = Math.pow(Math.pow(Math.abs(x), n) + Math.pow(Math.abs(y), n) + Math.pow(Math.abs(z), n), 1 / n) || 1;
        p.setXYZ(i, x / k, y / k, z / k);
      }
      g.computeVertexNormals();
    }
    g.scale(sx, sy, sz); return g;
  }
  const glowTex = (T, rgb = [120, 235, 255]) => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); const c3 = rgb.join(','); g.addColorStop(0, 'rgba(' + c3 + ',.9)'); g.addColorStop(.4, 'rgba(' + c3 + ',.35)'); g.addColorStop(1, 'rgba(' + c3 + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  };
  const shadowTex = (T) => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(5,20,80,.55)'); g.addColorStop(.6, 'rgba(5,20,80,.2)'); g.addColorStop(1, 'rgba(5,20,80,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
  };
  function textTex(T, text, w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function roundedTri(T, w, h, r) {
    const s = new T.Shape(); s.moveTo(-w / 2 + r, 0); s.lineTo(w / 2 - r, 0); s.quadraticCurveTo(w / 2, 0, w / 2 - r * .6, r * .8);
    s.lineTo(r * .6, h - r); s.quadraticCurveTo(0, h + r * .3, -r * .6, h - r); s.lineTo(-w / 2 + r * .6, r * .8); s.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0); return s;
  }

  function makeMats(T, env) {
    const phys = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .32, metalness: 0, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1, ...o });
    return {
      white: phys(0xf6f9ff, { roughness: .3, envMapIntensity: 1.05 }),
      blue: phys(0x2d7be8,{envMapIntensity:.45}), blueD: phys(0x1f5fcf,{envMapIntensity:.4}), blueL: phys(0x6db0ff,{envMapIntensity:.5}),
      visor: phys(0x040d2e, { roughness: .1, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .55 }),
      cyan: new T.MeshBasicMaterial({ color: 0x86eaff, toneMapped: false }),
      gold: phys(0xf5bd2e, { metalness: .95, roughness: .22, clearcoat: .6 }),
      goldL: phys(0xffe08a, { metalness: .8, roughness: .3 }),
      red: phys(0xe53c3c), pink: phys(0xff5d8f),
      glass: phys(0x17704a, { roughness: .1 }), steel: phys(0xcfd8e6, { metalness: 1, roughness: .2 }), dark: phys(0x2b3550, { roughness: .45 }), black: phys(0x1b2236, { roughness: .4 }),
    };
  }

  /* ---------- dựng nhân vật ---------- */
  function build(T, M, tex, parts) {
    const G = () => new T.Group(), mesh = (g, m) => { const o = new T.Mesh(g, m); return o; };
    const root = G(), body = G(); root.add(body);
    const R = { root, body };

    // ===== robot từ file GLB (robot_3d.glb), chia khớp theo tên bộ phận =====
    const model = G(); model.scale.setScalar(1.12); body.add(model); R.model = model;
    const MATMAP = { 'Sky blue armor': M.blue, 'Glossy white polymer': M.white, 'Graphite joints': M.dark, 'Warm gold trim': M.gold, 'Cyan display glow': M.cyan, 'Dark face display': M.visor };
    const V3 = (x, y, z) => new T.Vector3(x, y, z), ctr = n => { const b = P[n].geo.boundingBox; return b.getCenter(new T.Vector3()); };
    const P = parts;
    // nhóm: các mesh (toạ độ thế giới) đặt vào group có gốc tại pivot (toạ độ thế giới); parentPivot = gốc của group cha
    const grp = (names, pivot, parent, parentPivot, filter) => {
      const g = G(); g.position.copy(pivot).sub(parentPivot); parent.add(g);
      names.forEach(n => { if (!P[n]) return; const m = new T.Mesh(P[n].geo, MATMAP[P[n].mat] || M.white); m.position.copy(pivot).negate(); g.add(m); });
      return g;
    };
    const ZERO = V3(0, 0, 0), has = s => Object.keys(P).filter(k => k.startsWith(s));
    // thân tĩnh
    R.torso = grp(['Pelvis_shell', 'Torso_shell', 'Chest_blue_panel', 'Chest_core_gold', 'Chest_core_glass', 'Chest_indicator_-1', 'Chest_indicator_1', 'Neck_gold', 'Neck_core', 'Backpack_core', 'Backpack_top', 'Backpack_side_-1', 'Backpack_side_1'], ZERO, model, ZERO);
    // chân
    R.legs = ['L', 'R'].map(s => { const pv = ctr('Hip_joint_' + s);
      return grp(['Hip_joint_' + s, ...has('Upper_leg_' + s), 'Knee_joint_' + s, ...has('Lower_leg_' + s), ...has('Boot_') .filter(k => k.endsWith('_' + s))], pv, model, ZERO); });
    // tay
    const arm = s => {
      const spv = ctr('Shoulder_' + s), epv = ctr('Elbow_' + s), wpv = ctr('Wrist_' + s);
      const sh = grp(['Shoulder_' + s, ...has('Upper_arm_' + s)], spv, model, ZERO);
      const el = grp(['Elbow_' + s, ...has('Forearm_' + s)], epv, sh, spv);
      const hand = grp(['Wrist_' + s, 'Hand_' + s, ...has('Finger_' + s)], wpv, el, epv);
      const hold = G(); hold.position.set(0, -.12, 0); hand.add(hold);
      return { sh, el, hand, hold };
    };
    R.armL = arm('L'); R.armR = arm('R');

    // đầu
    const HP = V3(0, 2.05, 0), head = grp(['Head_shell', 'Face_bezel', 'Face_screen', 'Crown_blue'], HP, model, ZERO); R.head = head;
    R.headY = HP.y;
    // dáng mập mạp, đầu to như ảnh thiết kế
    R.torso.scale.set(1.22, 1.02, 1.35);
    R.legs.forEach(l => { l.scale.set(1.6, .92, 1.6); l.position.x *= 1.35; });
    [R.armL, R.armR].forEach(a => { a.sh.scale.setScalar(1.2); a.sh.position.x *= 1.14; });
    head.scale.setScalar(1.15);
    // ăng-ten + đèn
    const apv = V3(0, 3.18, 0), ant = grp(['Antenna_stem', 'Antenna_tip'], apv, head, HP); R.antenna = ant;
    R.bulbGlow = new T.Sprite(new T.SpriteMaterial({ map: tex.glowY, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .9 })); R.bulbGlow.position.copy(ctr('Antenna_tip')).sub(apv); ant.add(R.bulbGlow);
    // tai nghe
    R.ears = ['L', 'R'].map(s => { const pv = ctr('Ear_pod_' + s); return grp(['Ear_pod_' + s, 'Ear_inner_' + s], pv, head, HP); });
    // mặt: mắt + miệng
    const e1 = ctr('Eye_1'), em = ctr('Eye_-1'), FP = V3(0, (e1.y + em.y) / 2, e1.z), face = G(); face.position.copy(FP).sub(HP); head.add(face); R.face = face;
    R.EX = Math.abs(e1.x);
    const gt = tex.glow;
    const mkEye = (name, s) => {
      const c = ctr(name), g = G(); g.position.set(s * R.EX, 0, 0); face.add(g);
      const e = new T.Mesh(P[name].geo, M.cyan); e.position.copy(c).negate(); const ew = G(); ew.position.copy(c).sub(FP).sub(g.position); /* ew: gốc ở tâm mắt */
      const eg = G(); eg.add(e); g.add(eg); e.position.copy(c).negate();
      const hl = mesh(new T.SphereGeometry(.022, 10, 10), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); hl.position.set(-.03, .06, .03); g.add(hl);
      const gl = new T.Sprite(new T.SpriteMaterial({ map: gt, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 })); gl.scale.set(.42, .42, 1); gl.position.z = .02; g.add(gl);
      const hap = mesh(new T.TorusGeometry(.09, .03, 10, 24, Math.PI), M.cyan); hap.position.y = -.02; hap.scale.z = .5; g.add(hap);
      return { g, e: eg, hl, gl, hap };
    };
    R.eyeL = mkEye('Eye_-1', -1); R.eyeR = mkEye('Eye_1', 1);
    const sm = ['Smile_left_shaft', 'Smile_left_endA', 'Smile_left_endB', 'Smile_right_shaft', 'Smile_right_endA', 'Smile_right_endB'], sb = new T.Box3();
    sm.forEach(n => sb.union(P[n].geo.boundingBox)); const spv = sb.getCenter(new T.Vector3());
    const mouth = G(); mouth.position.copy(spv).sub(FP); face.add(mouth); R.mouth = mouth; R.mY = mouth.position.y; R.mZ = mouth.position.z;
    R.mouthSmile = grp(sm, spv, mouth, spv);
    const ms = new T.Shape(); ms.moveTo(-.1, 0); ms.quadraticCurveTo(0, -.26, .1, 0); ms.quadraticCurveTo(0, .03, -.1, 0);
    R.mouthOpen = mesh(new T.ShapeGeometry(ms, 14), M.cyan); R.mouthOpen.position.z = .02; mouth.add(R.mouthOpen);
    R.bulb = R.bulbGlow;

    // vương miện
    const crownW = G(); crownW.position.set(0, 1.1, .02); head.add(crownW); R.crown = crownW;
    const crown = G(); crown.scale.setScalar(1.25); crownW.add(crown);
    const cs = new T.Shape(); cs.moveTo(-.4, 0); cs.lineTo(-.46, .5); cs.lineTo(-.22, .26); cs.lineTo(0, .6); cs.lineTo(.22, .26); cs.lineTo(.46, .5); cs.lineTo(.4, 0); cs.closePath();
    const cmesh = mesh(new T.ExtrudeGeometry(cs, { depth: .1, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 4 }), M.gold); cmesh.position.z = -.05; crown.add(cmesh);
    const band = mesh(new T.BoxGeometry(.86, .1, .2), M.goldL); band.position.y = .02; crown.add(band);
    [[0, .06, M.red], [-.22, .05, M.blue], [.22, .05, M.blue]].forEach(([x, y, m]) => { const j = mesh(new T.SphereGeometry(.05, 12, 12), m); j.position.set(x, y, .11); crown.add(j); });
    [[-.46, .52], [.46, .52], [0, .63]].forEach(([x, y]) => { const j = mesh(new T.SphereGeometry(.055, 12, 12), M.goldL); j.position.set(x, y, 0); crown.add(j); });
    crownW.visible = false;

    // ----- đạo cụ cầm tay (hold nhận hướng thẳng đứng) -----
    const H = R.armR.hold, HL = R.armL.hold;
    const trophy = G(); trophy.position.y = .3; trophy.scale.setScalar(.5);
    { const pts = [[0, 0], [.34, 0], [.38, .05], [.1, .1], [.1, .32], [.2, .38], [.14, .45], [.3, .55], [.52, .8], [.6, 1.1], [.58, 1.45], [.52, 1.5], [.46, 1.42], [.5, 1.1], [.4, .85], [.12, .62], [0, .6]].map(p => new T.Vector2(p[0], p[1]));
      const cup = mesh(new T.LatheGeometry(pts, 40), M.gold); cup.material = M.gold.clone(); cup.material.side = T.DoubleSide; trophy.add(cup);
      [-1, 1].forEach(s => { const h = mesh(new T.TorusGeometry(.3, .06, 12, 24, Math.PI), M.gold); h.position.set(s * .6, 1.05, 0); h.rotation.z = s * Math.PI / -2 ; h.scale.y = 1.25; trophy.add(h); }); }
    trophy.position.y = .15; H.add(trophy); R.trophy = trophy; trophy.visible = false;
    const coin = G(); coin.position.y = .36; H.add(coin); R.coin = coin;
    { const cy = mesh(new T.CylinderGeometry(.3, .3, .08, 40), M.gold); cy.rotation.x = Math.PI / 2; coin.add(cy);
      const ct = textTex(T, '', 128, 128, (x, w, h) => { x.strokeStyle = '#fff6c8'; x.lineWidth = 9; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); x.lineWidth = 13; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(38, 66); x.lineTo(57, 86); x.lineTo(92, 44); x.stroke(); });
      const fc = mesh(new T.PlaneGeometry(.52, .52), new T.MeshBasicMaterial({ map: ct, transparent: true, toneMapped: false })); fc.position.z = .045; coin.add(fc); }
    coin.visible = false;
    const bottle = G(); bottle.position.y = .2; bottle.rotation.z = -.25; H.add(bottle); R.bottle = bottle;
    { const pts = [[0, 0], [.17, 0], [.18, .1], [.18, .62], [.14, .82], [.07, .98], [.07, 1.12], [.09, 1.14], [0, 1.14]].map(p => new T.Vector2(p[0], p[1]));
      const b = mesh(new T.LatheGeometry(pts, 24), M.glass); bottle.add(b);
      const lab = mesh(new T.CylinderGeometry(.185, .185, .28, 24, 1, true), M.goldL); lab.position.y = .35; bottle.add(lab);
      const cork = mesh(new T.CylinderGeometry(.08, .09, .14, 16), new T.MeshStandardMaterial({ color: 0xe8c07a })); cork.position.y = 1.2; bottle.add(cork); R.cork = cork; bottle.scale.setScalar(.8); }
    bottle.visible = false;
    const mic = G(); mic.position.y = .12; mic.rotation.z = .5; H.add(mic); R.mic = mic;
    { const h = mesh(new T.CylinderGeometry(.06, .07, .5, 16), M.black); h.position.y = .15; mic.add(h); const hd = mesh(new T.SphereGeometry(.15, 24, 18), M.steel); hd.position.y = .5; mic.add(hd);
      const gr = mesh(new T.TorusGeometry(.15, .012, 8, 24), M.black); gr.position.y = .5; gr.rotation.x = Math.PI / 2; mic.add(gr); }
    mic.visible = false;
    const horn = G(); horn.position.y = .1; HL.add(horn); R.horn = horn;
    { const c = mesh(new T.ConeGeometry(.24, .62, 24, 1, true), M.pink); c.position.y = .3; c.rotation.z = Math.PI; c.material = M.pink.clone(); c.material.side = T.DoubleSide; horn.add(c);
      const st = mesh(new T.TorusGeometry(.17, .02, 8, 24), M.goldL); st.rotation.x = Math.PI / 2; st.position.y = .3; horn.add(st); horn.rotation.z = -.25; }
    horn.visible = false;

    // băng rôn "CHÚC MỪNG!"
    const bt = textTex(T, '', 512, 150, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3b86ff'); g.addColorStop(1, '#1646c9'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#ffd23f'; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16);
      x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(12, 12, w - 24, 34);
      x.fillStyle = '#fff'; x.font = '800 66px "Be Vietnam Pro","Segoe UI",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CHÚC MỪNG!', w / 2, h / 2 + 4);
    });
    const bg = new T.PlaneGeometry(2.3, .66, 24, 1);
    R.bannerGeo = bg; R.bannerBase = Float32Array.from(bg.attributes.position.array);
    const banner = mesh(bg, new T.MeshBasicMaterial({ map: bt, side: T.DoubleSide, toneMapped: false })); banner.position.set(0, 1.5, .8); model.add(banner); R.banner = banner; banner.visible = false;
    R.shadow = mesh(new T.PlaneGeometry(2.6, 1.6), new T.MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false })); R.shadow.rotation.x = -Math.PI / 2; R.shadow.position.y = .01; root.add(R.shadow);
    return R;
  }

  /* ---------- gắn vào DOM ---------- */
  function mount(el, opts = {}) {
    el.classList.add('mascot');
    const px = { state: opts.state || 'idle', pending: [{ s: opts.state || 'idle', o: {} }], real: null };
    const proxy = {
      get state() { return px.real ? px.real.state : px.state; },
      set(s, o = {}) { px.state = s; px.real ? px.real.set(s, o) : px.pending.push({ s, o }); return proxy; },
      burst(...a) { px.real && px.real.burst(...a); },
      get el() { return el; },
    };
    const fallback = () => { const m = window.Mascot2D ? window.Mascot2D.mount(el, opts) : null; px.real = m; if (m) px.pending.forEach(p => m.set(p.s, p.o)); };
    if (!webgl) { loadScript(base + 'mascot2d.js').then(fallback); return proxy; }
    lib().then(L => { px.real = real(L, el, opts); px.pending.forEach(p => px.real.set(p.s, p.o)); })
      .catch(e => { console.warn('3D mascot fallback', e); el.innerHTML = ''; loadScript(base + 'mascot2d.js').then(fallback); });
    return proxy;
  }
  const loaded = {};
  const loadScript = src => loaded[src] || (loaded[src] = new Promise(ok => { if (window.Mascot2D) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ok; document.head.appendChild(s); }));

  const insts = new Set(); const ptr = { x: 0, y: 0, t: -1e9 };
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now() / 1000; }, { passive: true });
  let last = 0, running = false;
  function loop(ms) { const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t; if (!document.hidden) insts.forEach(m => m.visible && m.step(dt, t)); requestAnimationFrame(loop); }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.target.__m) e.target.__m.visible = e.isIntersecting; }), { rootMargin: '150px' }) : null;
  const COLORS = [0xffd23f, 0xff5d8f, 0x3fd0ff, 0x8f6bff, 0xffffff, 0x5ef2a0, 0xff9a3c];

  function real({ T, RoomEnvironment, parts }, el, opts) {
    const SPREAD = 1.6;                       // canvas rộng hơn khung để hoa giấy bay ra ngoài
    const canvas = document.createElement('canvas');
    canvas.style.cssText = `position:absolute;left:${-(SPREAD - 1) * 50}%;top:${-(SPREAD - 1) * 50}%;width:${SPREAD * 100}%;height:${SPREAD * 100}%;pointer-events:none;display:block`;
    el.innerHTML = ''; el.appendChild(canvas);
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setClearColor(0, 0); renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    const scene = new T.Scene(); const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture;
    const key = new T.DirectionalLight(0xfff4e6, 1.5); key.position.set(-2.5, 5, 5); scene.add(key);
    const rim = new T.DirectionalLight(0x7ab8ff, 1.1); rim.position.set(4, 3, -3); scene.add(rim);
    scene.add(new T.HemisphereLight(0xdbeaff, 0x3a6fd8, .55));
    const cam = new T.PerspectiveCamera(24, 1, .1, 100); scene.add(cam);

    const tex = { glow: glowTex(T), glowY: glowTex(T, [255, 215, 100]), shadow: shadowTex(T) }, M = makeMats(T), R = build(T, M, tex, parts);
    scene.add(R.root);

    // hoa giấy 3D
    const NP = 170, conf = new T.InstancedMesh(new T.PlaneGeometry(.11, .065), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), NP);
    conf.frustumCulled = false; conf.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(conf);
    const P = Array.from({ length: NP }, () => ({ life: 99, max: 0, p: new T.Vector3(), v: new T.Vector3(), r: new T.Vector3(), vr: new T.Vector3(), s: 1, w: 1 }));
    const col = new T.Color(), dum = new T.Object3D(); let pi = 0;
    for (let i = 0; i < NP; i++) { conf.setColorAt(i, col.set(COLORS[i % COLORS.length])); dum.scale.setScalar(0); dum.updateMatrix(); conf.setMatrixAt(i, dum.matrix); }

    const S = { armL: spring(8), armR: spring(-8), elL: spring(10), elR: spring(-10), happy: spring(0), mouth: spring(.22), waveR: spring(0), waveL: spring(0), look: spring(0), lookY: spring(0), hop: spring(0), sit: spring(0) };
    PROPS.forEach(p => (S[p] = spring(0)));
    const m = { el, visible: true, state: 'idle', cfg: STATES.idle, phase: rand(0, 6), nextBlink: rand(1, 3), blinkT: -9, twitch: 0, nextTwitch: rand(3, 7), nextGlance: 0, glX: 0, glY: 0, nextAuto: rand(5, 9), autoUntil: 0, acc: 0, timer: 0, nextCork: 2 };
    const wp = new T.Vector3();
    m.spawn = (pos, vel, streamer) => { const p = P[pi = (pi + 1) % NP]; p.p.copy(pos); p.v.copy(vel); p.r.set(rand(0, 6), rand(0, 6), rand(0, 6)); p.vr.set(rand(-9, 9), rand(-9, 9), rand(-9, 9)); p.life = 0; p.max = rand(1.8, 3); p.s = streamer ? rand(1.5, 2.4) : rand(.7, 1.3); p.w = rand(4, 9); conf.setColorAt(pi, col.set(COLORS[(Math.random() * COLORS.length) | 0])); conf.instanceColor.needsUpdate = true; };
    m.burst = (n = 40, origin, power = 1) => { const o = origin || new T.Vector3(0, 3.1, .4); for (let i = 0; i < n; i++) m.spawn(o.clone().add(new T.Vector3(rand(-.3, .3), rand(-.1, .2), rand(-.2, .3))), new T.Vector3(rand(-2.8, 2.8) * power, rand(3.5, 7.5) * power, rand(-.5, 2) * power), Math.random() < .2); };
    m.set = (state, o = {}) => {
      const c = STATES[state] || STATES.idle; m.state = state; m.cfg = c; clearTimeout(m.timer);
      S.armL.t = c.armL; S.armR.t = c.armR; S.elL.t = c.elL ?? 12; S.elR.t = c.elR ?? -12; S.happy.t = c.happy; S.mouth.t = c.mouth;
      S.waveR.t = c.waveR || 0; S.waveL.t = c.waveL || 0; S.hop.t = (c.hop || c.jump) ? 1 : 0; S.sit.t = c.sit ? 1 : 0;
      PROPS.forEach(p => (S[p].t = c.props.includes(p) ? 1 : 0));
      if (c.burst) m.burst(c.burst);
      if (o.for) m.timer = setTimeout(() => m.set(o.then || 'idle'), o.for);
      return m;
    };

    let W = 0, Hh = 0;
    function resize() {
      const w = el.clientWidth || 100, h = el.clientHeight || 100; if (w === W && h === Hh) return; W = w; Hh = h;
      const d = Math.min(devicePixelRatio || 1, 2);
      renderer.setPixelRatio(d); renderer.setSize(w * SPREAD, h * SPREAD, false);
      const a = w / h, H0 = Math.max(4.2, 3.7 / a), full = H0 * SPREAD;
      cam.aspect = a; const dist = (full / 2) / Math.tan(cam.fov * D2R / 2);
      cam.position.set(0, H0 / 2 - .28, dist); cam.lookAt(0, H0 / 2 - .28, 0); cam.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(el); resize();

    m.step = (dt, t) => {
      resize();
      const c = m.cfg, ph = t + m.phase;
      stepSpring(S.armL, dt, 80, 8.5); stepSpring(S.armR, dt, 80, 8.5); stepSpring(S.elL, dt, 90, 9); stepSpring(S.elR, dt, 90, 9);
      stepSpring(S.happy, dt, 110, 15); stepSpring(S.mouth, dt, 130, 15); stepSpring(S.waveR, dt, 60, 10); stepSpring(S.waveL, dt, 60, 10);
      stepSpring(S.hop, dt, 50, 10); stepSpring(S.sit, dt, 60, 11); PROPS.forEach(p => stepSpring(S[p], dt, 120, 11)); stepSpring(S.look, dt, 45, 9); stepSpring(S.lookY, dt, 45, 9);

      if (m.state === 'idle') {
        if (t > m.nextAuto) { m.autoUntil = t + 1.9; m.nextAuto = t + rand(9, 15); }
        const on = t < m.autoUntil; S.armR.t = on ? -150 : -8; S.elR.t = on ? 35 : -12; S.waveR.t = on ? 1 : 0; S.happy.t = on ? .6 : 0; S.mouth.t = on ? .5 : .22;
      }
      // nhảy / nảy
      let jump = 0, sq = 0; const hop = S.hop.x;
      if (hop > .02) { const rate = c.jump ? 1.5 : 1.1, u = (t * rate) % 1; if (u < .72) jump = Math.sin(u / .72 * Math.PI) * (c.jump ? .5 : .2) * hop; else sq = Math.sin((u - .72) / .28 * Math.PI) * (c.jump ? .1 : .05) * hop; }
      const breath = Math.sin(ph * 2) * .012, sit = S.sit.x;
      R.body.position.y = -jump * -1 + Math.sin(ph * 1.9) * .025 - sit * .36;
      const sx = 1 + sq + breath * .6, sy = 1 - sq - breath; R.body.scale.set(sx, sy, sx);
      R.shadow.scale.setScalar(1 - jump * .5); R.shadow.material.opacity = 1 - jump * .6;
      R.root.rotation.y = Math.sin(ph * .55) * .1 + S.look.x * .12 + (c.jump ? Math.sin(t * 3.2) * .16 : 0);
      // chân
      R.legs.forEach((l, i) => { const s = i ? 1 : -1; l.rotation.x = -sit * 1.5 + (c.jump ? Math.sin(t * 10 + i * 2) * .25 * hop : 0) - (1 - sit) * jump * .6 * 0; l.rotation.z = s * sit * .12; });
      // tay
      const wig = c.wiggle ? Math.sin(t * 13) * 10 : 0;
      let aL = S.armL.x + Math.sin(ph * 1.3 + 1) * 3 + wig + Math.sin(t * 8.5) * 12 * S.waveL.x + jump * 10;
      let aR = S.armR.x - Math.sin(ph * 1.2) * 3 - wig * .9 + Math.sin(t * 9) * 12 * S.waveR.x - jump * 10;
      if (m.state === 'banner') { aL += Math.sin(t * 2.6) * 2; aR -= Math.sin(t * 2.6) * 2; }
      const elL = S.elL.x + Math.sin(t * 9) * 26 * S.waveL.x + (c.wiggle ? Math.sin(t * 13 + 1) * 14 : 0);
      const elR = S.elR.x - Math.sin(t * 9) * 26 * S.waveR.x - (c.wiggle ? Math.sin(t * 13) * 14 : 0);
      R.armL.sh.rotation.z = -aL * D2R; R.armR.sh.rotation.z = -aR * D2R;
      R.armL.sh.rotation.x = R.armR.sh.rotation.x = -.12 - (c.cork ? .0 : 0);
      R.armL.el.rotation.z = -elL * D2R; R.armR.el.rotation.z = -elR * D2R;
      R.armL.hold.rotation.z = (aL + elL) * D2R; R.armR.hold.rotation.z = (aR + elR) * D2R;
      R.armL.hold.rotation.x = R.armR.hold.rotation.x = .12;
      const pv = (o, v) => { o.visible = v > .02; o.scale.setScalar(Math.max(v, .0001) * (o === R.trophy ? .5 : o === R.bottle ? .8 : 1)); };
      pv(R.trophy, S.trophy.x); pv(R.coin, S.coin.x); pv(R.bottle, S.bottle.x); pv(R.horn, S.horn.x); pv(R.mic, S.mic.x);
      R.coin.rotation.y = t * 2.4;
      // băng rôn
      const bs = S.banner.x; R.banner.visible = bs > .02; R.banner.scale.set(Math.max(bs, .001), Math.max(bs, .001), 1);
      { const p = R.bannerGeo.attributes.position, b = R.bannerBase; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 2.2 + t * 3) * .05 + (1 - Math.cos(x * .9)) * -.35); } p.needsUpdate = true; }
      R.banner.rotation.z = Math.sin(t * 2.2) * .03;
      // vương miện
      const cr = S.crown.x; R.crown.visible = cr > .02; R.crown.scale.setScalar(Math.max(cr, .001)); R.crown.position.y = 1.1 + (1 - cr) * .6; R.crown.rotation.z = Math.sin(t * 2.4) * .05;

      // đầu
      let tilt = Math.sin(ph * .7) * .04 + S.look.x * -.05; if (c.jump) tilt += Math.sin(t * 6.5) * .07; else if (c.hop) tilt += Math.sin(t * 4) * .04;
      R.head.rotation.z = tilt; R.head.rotation.y = S.look.x * .38 + Math.sin(ph * .5) * .05; R.head.rotation.x = S.lookY.x * .16 + (c.nod ? Math.sin(t * 6) * .07 : 0) + sit * .02;
      R.head.position.y = R.headY + Math.sin(ph * 1.9 - .55) * .02;
      // tai
      if (t > m.nextTwitch) { m.twitch = 1; m.nextTwitch = t + rand(3, 8); } m.twitch *= Math.pow(.02, dt);
      const flap = c.jump ? Math.sin(t * 14) * .12 : 0, tw = Math.sin(t * 38) * m.twitch * .16;
      R.ears[0].rotation.z = .1 + Math.sin(ph * 1.7) * .03 + tw + flap; R.ears[1].rotation.z = -.1 - Math.sin(ph * 1.7 + 1) * .03 - tw * .4 - flap; R.antenna.rotation.z = Math.sin(ph * 2.3) * .06 + (c.jump ? Math.sin(t * 12) * .12 : 0); R.antenna.visible = S.crown.x < .4; const bp = .75 + .25 * Math.sin(t * 3); R.bulbGlow.material.opacity = .5 + .5 * bp; R.bulbGlow.scale.setScalar(.45 + .25 * bp);

      // ánh nhìn + chớp mắt
      if (t - ptr.t < 4 && ptr.t > 0) { const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .35; S.look.t = clamp((ptr.x - cx) / 300, -1, 1); S.lookY.t = clamp((ptr.y - cy) / 300, -1, 1); }
      else { if (t > m.nextGlance) { m.glX = Math.random() < .35 ? 0 : rand(-1, 1); m.glY = rand(-.4, .5); m.nextGlance = t + rand(1.4, 3.6); } S.look.t = m.glX; S.lookY.t = m.glY; }
      if (t > m.nextBlink) { m.blinkT = t; m.nextBlink = t + (Math.random() < .2 ? .32 : rand(2.2, 5.5)); }
      const b = (t - m.blinkT) / .15, blink = b >= 0 && b <= 1 ? 1 - Math.abs(2 * b - 1) : 0;
      const hp = smooth(.35, .7, S.happy.x), lx = S.look.x * .07, ly = -S.lookY.x * .04;
      for (const [E, s] of [[R.eyeL, -1], [R.eyeR, 1]]) {
        E.g.position.set(s * R.EX + lx, ly, 0);
        E.e.visible = E.hl.visible = hp < .98; E.e.scale.set(1 - hp * .4, Math.max(.05, (1 - blink * .92) * (1 - hp)), .22);
        E.hl.scale.setScalar(1 - hp); E.gl.material.opacity = .45;
        E.hap.visible = hp > .02; E.hap.scale.set(hp, hp, .5); E.hap.position.y = -.02 + Math.sin(t * 9) * .012 * hp;
      }
      const open = clamp(S.mouth.x + (c.jump || c.stream ? (Math.sin(t * 15) * .5 + .5) * .16 : 0), .05, 1.1);
      R.mouth.position.set(lx * .8, R.mY + ly * .5, R.mZ);
      R.mouthOpen.visible = open > .16; R.mouthOpen.scale.set(.75 + open * .45, .35 + open * 1.1, 1);
      R.mouthSmile.visible = open <= .16;

      // hiệu ứng
      m.acc += dt;
      if (c.stream && m.acc > .05 && S.horn.x > .6) { m.acc = 0; R.horn.getWorldPosition(wp); wp.y += .4; m.spawn(wp, new T.Vector3(rand(-1, 1) - .8, rand(4, 6.5), rand(0, 1.5)), true); m.spawn(wp, new T.Vector3(rand(-2, .5), rand(3.5, 6), rand(0, 2))); }
      if (c.sparkle && m.acc > .2) { m.acc = 0; m.spawn(new T.Vector3(rand(-1.3, 1.3), rand(2.6, 3.4), rand(0, .6)), new T.Vector3(rand(-.5, .5), rand(.4, 1.4), 0)); }
      if (c.cork && t > m.nextCork && S.bottle.x > .9) { m.nextCork = t + rand(3.2, 4.8); R.cork.getWorldPosition(wp); m.burst(28, wp.clone(), .8); S.mouth.x = 1; S.armR.v += 90; }
      // vật lý hoa giấy
      for (let i = 0; i < NP; i++) {
        const p = P[i]; p.life += dt;
        if (p.life > p.max) { dum.scale.setScalar(0); dum.updateMatrix(); conf.setMatrixAt(i, dum.matrix); continue; }
        p.v.y -= 9 * dt; p.v.multiplyScalar(1 - 1.4 * dt); p.p.addScaledVector(p.v, dt); p.p.x += Math.sin(p.life * p.w) * .6 * dt;
        p.r.addScaledVector(p.vr, dt); dum.position.copy(p.p); dum.rotation.set(p.r.x, p.r.y, p.r.z);
        const f = p.life > p.max - .5 ? (p.max - p.life) / .5 : 1; dum.scale.set(p.s * f, (p.s > 1.4 ? 1 : 1) * f, f); dum.updateMatrix(); conf.setMatrixAt(i, dum.matrix);
      }
      conf.instanceMatrix.needsUpdate = true;
      renderer.render(scene, cam);
    };

    m.R = R; m.S = S; el.__m = m; io && io.observe(el);
    if (opts.interactive !== false) { el.style.cursor = 'pointer'; el.addEventListener('pointerdown', () => { if (m.state === 'idle' || m.state === 'wave') m.set('cheer', { for: 1900, then: opts.state || 'idle' }); }); }
    insts.add(m); if (!running) { running = true; requestAnimationFrame(loop); }
    return m;
  }

  window.Mascot = { mount, STATES: Object.keys(STATES) };
})();
