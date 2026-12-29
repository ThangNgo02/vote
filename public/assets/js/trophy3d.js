/* Cúp 3D: Trophy3D.mount(el, 'gold'|'silver'|'bronze', {crown:true, spin:true}) – trả về ngay, render bằng three.js khi sẵn sàng.
   Cần js/mascot.js được nạp trước (dùng chung thư viện three). */
(function () {
  const PAL = {
    gold:   { c: 0xf5bd2e, m: .95, r: .2,  base: 0x4a2c16, num: '#a86b00' },
    silver: { c: 0xe3e9f3, m: 1,   r: .16, base: 0x2d3b57, num: '#6d7a93' },
    bronze: { c: 0xcf8450, m: .95, r: .24, base: 0x4a2a1c, num: '#8a4a1f' },
  };
  function mount(el, kind = 'gold', opts = {}) {
    const ctl = { el };
    if (!window.__three) return ctl;
    window.__three().then(({ T, RoomEnvironment }) => {
      const P = PAL[kind] || PAL.gold, SP = 1.25;
      const canvas = document.createElement('canvas');
      canvas.style.cssText = `position:absolute;left:${-(SP - 1) * 50}%;top:${-(SP - 1) * 50}%;width:${SP * 100}%;height:${SP * 100}%;pointer-events:none`;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.appendChild(canvas);
      const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
      r.setClearColor(0, 0); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
      const sc = new T.Scene(); sc.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(r), .04).texture;
      const key = new T.DirectionalLight(0xfff2dd, 1.6); key.position.set(-3, 5, 5); sc.add(key);
      const rim = new T.DirectionalLight(0x9ac8ff, 1); rim.position.set(4, 3, -3); sc.add(rim);
      const cam = new T.PerspectiveCamera(22, 1, .1, 100); sc.add(cam);
      const metal = new T.MeshPhysicalMaterial({ color: P.c, metalness: P.m, roughness: P.r, clearcoat: .5, clearcoatRoughness: .2, side: T.DoubleSide });
      const dark = new T.MeshPhysicalMaterial({ color: P.base, roughness: .35, clearcoat: 1, clearcoatRoughness: .1 });
      const g = new T.Group(); sc.add(g);
      const pts = [[0, .3], [.5, .3], [.56, .36], [.5, .42], [.14, .5], [.14, .85], [.28, .92], [.18, 1.0], [.42, 1.12], [.74, 1.5], [.86, 1.95], [.84, 2.4], [.78, 2.46], [.72, 2.36], [.74, 1.96], [.6, 1.62], [.14, 1.2], [0, 1.18]].map(p => new T.Vector2(p[0], p[1]));
      g.add(new T.Mesh(new T.LatheGeometry(pts, 56), metal));
      [-1, 1].forEach(s => { const h = new T.Mesh(new T.TorusGeometry(.42, .075, 14, 32, Math.PI), metal); h.position.set(s * .84, 1.95, 0); h.rotation.z = s * Math.PI / -2; h.scale.y = 1.2; g.add(h); });
      // đế
      const b1 = new T.Mesh(new T.CylinderGeometry(.5, .62, .28, 40), dark); b1.position.y = .14; g.add(b1);
      const b2 = new T.Mesh(new T.CylinderGeometry(.66, .7, .12, 40), metal); b2.position.y = .02; g.add(b2);
      const plaque = new T.Mesh(new T.BoxGeometry(.42, .13, .05), metal); plaque.position.set(0, .14, .6); g.add(plaque);
      // số trên thân cúp
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
      x.font = '800 190px "Be Vietnam Pro",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6;
      const num = { gold: '1', silver: '2', bronze: '3' }[kind];
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.strokeText(num, 128, 134); x.fillStyle = P.num; x.globalAlpha = .75; x.fillText(num, 128, 132);
      const nt = new T.CanvasTexture(c); nt.colorSpace = T.SRGBColorSpace;
      const np = new T.Mesh(new T.PlaneGeometry(.95, .95), new T.MeshBasicMaterial({ map: nt, transparent: true, toneMapped: false, depthWrite: false })); np.position.set(0, 1.78, .9); g.add(np);
      // vương miện
      if (opts.crown) {
        const cr = new T.Group(); cr.position.y = 2.5; g.add(cr);
        const cs = new T.Shape(); cs.moveTo(-.55, 0); cs.lineTo(-.62, .62); cs.lineTo(-.3, .34); cs.lineTo(0, .78); cs.lineTo(.3, .34); cs.lineTo(.62, .62); cs.lineTo(.55, 0); cs.closePath();
        const cm = new T.Mesh(new T.ExtrudeGeometry(cs, { depth: .14, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 4 }), metal); cm.position.z = -.07; cr.add(cm);
        const bd = new T.Mesh(new T.BoxGeometry(1.15, .12, .28), metal); bd.position.y = .02; cr.add(bd);
        [[0, .1, 0xe53c3c], [-.3, .08, 0x3c8ef3], [.3, .08, 0x3c8ef3]].forEach(([px, py, col]) => { const j = new T.Mesh(new T.SphereGeometry(.07, 12, 12), new T.MeshStandardMaterial({ color: col, roughness: .2 })); j.position.set(px, py, .15); cr.add(j); });
        [[-.62, .66], [.62, .66], [0, .84]].forEach(([px, py]) => { const j = new T.Mesh(new T.SphereGeometry(.07, 12, 12), metal); j.position.set(px, py, 0); cr.add(j); });
      }
      const top = opts.crown ? 3.5 : 2.55;
      g.position.y = -top / 2 + .05;
      let W = 0, H = 0;
      const fit = () => {
        const w = el.clientWidth || 100, h = el.clientHeight || 100; if (w === W && h === H) return; W = w; H = h;
        r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w * SP, h * SP, false);
        const a = w / h, vis = Math.max(3.0 * (opts.crown ? 1.14 : 1), 2.1 / a) * SP;
        cam.aspect = a; cam.position.set(0, 0, (vis / 2) / Math.tan(cam.fov * Math.PI / 360)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
      };
      new ResizeObserver(fit).observe(el); fit();
      let vis = true; if ('IntersectionObserver' in window) new IntersectionObserver(e => (vis = e[0].isIntersecting)).observe(el);
      const ph = Math.random() * 6;
      (function loop(ms) {
        const t = ms / 1000 + ph;
        if (vis && !document.hidden) { if (opts.spin !== false) g.rotation.y = Math.sin(t * .8) * .45; g.position.y = -top / 2 + .05 + Math.sin(t * 1.6) * .03; r.render(sc, cam); }
        requestAnimationFrame(loop);
      })(performance.now());
      el.classList.add('t3d-ready'); ctl.ready = true; el.dispatchEvent(new Event('t3d-ready'));
    }).catch(e => console.warn('Trophy3D', e));
    return ctl;
  }
  window.Trophy3D = { mount };
})();
