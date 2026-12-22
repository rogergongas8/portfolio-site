/* El despiece, 2: el box. Un solo espacio continuo que la cámara recorre de principio a fin:
   disco de freno → moto montada → despiece → piezas ordenadas en el suelo → mazo de cables →
   monitores (proyectos) → banco de trabajo. Nada corta: cada escena nace de un objeto de la anterior.
   Todo depende de u (alturas de ventana recorridas), así que también funciona hacia atrás. */
(function () {
  'use strict';
  const THREE = window.THREE, X = window.HiloBox;
  if (!THREE || !X) return;
  const { v, m4, Part, rbox, plate, spline, ring } = X;
  const V3 = THREE.Vector3, PI = Math.PI;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const LIGHT = new THREE.Color('#E2E5E7'), DARK = new THREE.Color('#08090A');
  const FOV = 35, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const U = { lights: [3.25, 3.95], asm: [2.0, 3.8], exp: [5.15, 6.15], lay: [7.45, 8.3], proj0: 12.75, projStep: 1.15, end: [19.9, 20.75] };
  const GRID = v(0.15, 0, 0.1), CABLE0 = v(1.5, 0.012, 0.1), PZ = -1.1, PH = 1.18, PX0 = 14.6, PS = 4.1, PW = 1.7;

  /* Luz de box: techo con tubos y dos ventanas laterales. Solo existe como reflejo en el metal. */
  function environment(renderer) {
    const e = new THREE.Scene();
    const B = (c, k, s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); e.add(m); };
    B('#ccd1d6', 0.62, [22, 11, 22], [0, 3.5, 0]);
    for (const z of [-3.6, -1.2, 1.2, 3.6]) B('#ffffff', 11, [11, 0.1, 0.34], [0, 6, z]);
    B('#ffffff', 4, [0.1, 4, 5], [-9, 2.4, 1]); B('#ffffff', 2.6, [0.1, 5, 3], [9, 2, 4]); B('#ffffff', 2.2, [5, 2.4, 0.1], [-2, 3, 9.6]);
    B('#0c0d0f', 1, [14, 1.3, 0.1], [0, 0.1, 9.2]); B('#0c0d0f', 1, [14, 1.0, 0.1], [0, 0.4, -9.2]); B('#b6babd', 0.6, [22, 0.1, 22], [0, -1.9, 0]);
    const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(e, 0.015).texture; p.dispose();
    e.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    return t;
  }

  function label(txt, h, fg, bg) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), fs = 120, font = `640 ${fs}px Archivo, system-ui, sans-serif`;
    x.font = font; c.width = Math.ceil(x.measureText(txt).width) + 110; c.height = 190;
    x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, c.width, c.height, 14); x.fill();
    x.font = font; x.fillStyle = fg; x.textBaseline = 'middle'; x.fillText(txt, 55, 100);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return { map: t, w: h * c.width / c.height, h };
  }

  /* Interpolación cúbica monótona por canal: la cámara nunca rebota al llegar a una parada */
  function track(keys) {
    const n = keys[0].length;
    const sl = keys.map((k, i) => { const a = keys[i - 1], b = keys[i + 1], o = []; for (let c = 1; c < n; c++) { if (!a || !b) { o[c] = 0; continue; } const s1 = (k[c] - a[c]) / (k[0] - a[0]), s2 = (b[c] - k[c]) / (b[0] - k[0]); o[c] = s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2); } return o; });
    const out = new Array(n);
    return (u) => {
      if (u <= keys[0][0]) return keys[0];
      for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i], h = b[0] - a[0], t = (u - a[0]) / h, t2 = t * t, t3 = t2 * t;
        for (let c = 1; c < n; c++) out[c] = (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * sl[i - 1][c] + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * h * sl[i][c];
        return out;
      }
      return keys[keys.length - 1];
    };
  }

  function createWorld(renderer, tier, projects) {
    const shadows = tier > 0;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const scene = new THREE.Scene(), bg = new THREE.Color().copy(DARK);
    scene.background = bg; scene.fog = new THREE.Fog(bg, 7, 19); scene.environment = environment(renderer);
    const cam = new THREE.PerspectiveCamera(FOV, 1, 0.02, 40);

    const sun = new THREE.DirectionalLight(0xffffff, 0); sun.castShadow = shadows;
    sun.shadow.mapSize.setScalar(tier > 1 ? 2048 : 1024); sun.shadow.radius = 7; sun.shadow.normalBias = 0.006; sun.shadow.bias = -0.0002;
    Object.assign(sun.shadow.camera, { near: 1, far: 12 }); scene.add(sun, sun.target);
    /* En la penumbra solo hay un foco rasante sobre el disco */
    const spot = new THREE.PointLight(0xffe2c4, 0, 6, 1.6); spot.position.set(1.15, 0.95, 0.75); scene.add(spot);
    const rim = new THREE.DirectionalLight(0xcfe0f2, 0); rim.position.set(-3, 3, -4); scene.add(rim);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.ShadowMaterial({ color: 0x1c2126, opacity: 0.3 }));
    floor.rotation.x = -PI / 2; floor.position.x = 22; floor.receiveShadow = true; floor.visible = shadows; scene.add(floor);

    /* ---------- La moto y sus posturas ---------- */
    const bike = X.createBike(); scene.add(bike.root);
    const M = bike.M, FA = bike.FA;
    const wheelA = bike.by['rueda delantera'], discA = bike.by['disco delantero'];
    const steelTint = new THREE.Color(0xffffff), irisTint = new THREE.Color(0x8F4E2D), hubTint = new THREE.Color(0x141618), pupil = new THREE.Color(0x000000);
    const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0)), ID = new THREE.Quaternion();
    /* Ordenadas en el suelo: mismo criterio que en un box, por filas y alineadas */
    let gridBox = { w: 1, d: 1 };
    function pack(width) {
      const list = bike.parts.filter((b) => !b.o.stand && b.name !== 'centralita').map((b) => {
        const up = b.size.z > 0.5 || b.name === 'tijas y semimanillares' ? null : FLAT;
        const w = b.size.x, d = up ? b.size.y : b.size.z, h = up ? b.size.z : b.size.y;
        return { b, w, d, h, q: up || ID };
      }).sort((a, b) => b.d - a.d);
      const gap = 0.075, rows = [];
      list.forEach((o) => { let r = rows.find((q) => q.w + o.w + gap <= width); if (!r) { r = { w: 0, d: 0, it: [] }; rows.push(r); } r.it.push(o); r.w += o.w + gap; r.d = Math.max(r.d, o.d); });
      const D = rows.reduce((a, r) => a + r.d + gap, -gap); let z = -D / 2;
      rows.forEach((r) => { const free = (width - r.w + gap) / Math.max(1, r.it.length - 1); let x = -width / 2; if (r.it.length === 1) x = -r.it[0].w / 2; const g = Math.min(free, 0.2); if (r.it.length > 1) x += (free - g) * (r.it.length - 1) / 2;
        r.it.forEach((o) => { o.b.lay = v(GRID.x + x + o.w / 2, o.h / 2 + 0.004, GRID.z + z + r.d / 2); o.b.layQ = o.q; x += o.w + gap + g; }); z += r.d + gap; });
      const ecu = bike.by.centralita; ecu.lay = v(CABLE0.x - 0.09, 0.02, CABLE0.z); ecu.layQ = ID;
      gridBox = { w: width, d: D };
    }
    const q0 = new THREE.Quaternion();
    function pose(u) {
      const again = u > 16;
      const a = again ? 1 : clamp((u - U.asm[0]) / (U.asm[1] - U.asm[0]), 0, 1), e = again ? 1 - clamp((u - U.end[0]) / (U.end[1] - U.end[0]), 0, 1) : clamp((u - U.exp[0]) / (U.exp[1] - U.exp[0]), 0, 1), l = again ? 0 : clamp((u - U.lay[0]) / (U.lay[1] - U.lay[0]), 0, 1);
      bike.root.position.set(again ? END.x - 1.75 : 0, 0, again ? -0.55 : 0); bike.root.rotation.y = again ? -0.42 : 0;
      for (const b of bike.parts) {
        const o = b.o.ord, st = (p) => sstep(o * 0.45, o * 0.45 + 0.55, p), first = b === wheelA || b === discA;
        const pa = first && !again ? 1 : sstep((1 - o) * 0.55, (1 - o) * 0.55 + 0.45, a), pe = st(e), pl = st(l);
        const vis = pa > 0.002; b.g.visible = vis; if (!vis) continue;
        b.g.position.copy(b.home).addScaledVector(b.o.ex, pe + (1 - pa) * 2.4);
        if (pl > 0) { if (b.o.stand) b.g.position.x -= pl * 5; else { b.g.position.lerp(b.lay, pl); b.g.position.y += Math.sin(PI * pl) * 0.18; b.g.quaternion.copy(q0.identity()).slerp(b.layQ, pl); } }
        else b.g.quaternion.identity();
        if (b.o.stand && pl >= 1) b.g.visible = false;
      }
      /* La rueda llega girando y se para al encender las luces */
      if (!again && l === 0) { const spin = -9 * Math.pow(1 - clamp((u - 0.7) / 3.0, 0, 1), 2); wheelA.g.rotation.z = spin; discA.g.rotation.z = spin; }
    }

    /* ---------- Tubos del techo ---------- */
    const tubes = [-1.2, 0, 1.2].map((x, i) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 2.2, 6, 12), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false })); m.rotation.x = PI / 2; m.position.set(x, 2.15, -0.9); m.userData.at = i * 0.16; scene.add(m); return m; });

    /* ---------- Del box a los datos: el mazo de cables de la centralita ---------- */
    const PXE = PX0 + PS * (projects.length - 1), END = v(PXE + 4.6, 0, 0);
    const wires = new THREE.Group(); scene.add(wires);
    const WM = ['#1b1d20', '#2c3034', '#4a5056', '#8b9299', '#c9ced2', '#eef0f1'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0 }));
    const NW = [9, 13, 17][tier], lane = (i) => (i - (NW - 1) / 2);
    const paths = Array.from({ length: NW }, (_, i) => {
      const k = lane(i), s = (n) => Math.sin(i * 12.9 + n * 4.7), pts = [v(CABLE0.x, 0.02, CABLE0.z + k * 0.004), v(CABLE0.x + 0.12, 0.016, CABLE0.z + k * 0.0052)];
      const sp = [[2.3, 0.05, 0.05], [3.4, 0.4, 0.06], [4.7, 0.12, 0.02], [6.0, 0.62, 0.05], [7.4, 0.24, 0.03], [8.9, 0.16, 0.02], [10.6, 0.08, 0.01]];
      const mid = [0.0, 0.1, 0.0, -0.12, -0.45, -1.2, -1.75];
      sp.forEach(([x, w, j], n) => pts.push(v(x, 0.008 + (i % 3) * 0.006, 0.1 + mid[n] + k * w * 0.12 + s(n) * j)));
      pts.push(v(12.4, 0.01 + (i % 3) * 0.008, -1.9 + k * 0.014), v(PXE + 1.5, 0.01 + (i % 3) * 0.008, -1.9 + k * 0.014), v(END.x - 0.5, 0.012, -1.0 + k * 0.012), v(END.x, 0.012, -0.55 + k * 0.01));
      return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    });
    paths.forEach((c, i) => { const m = new THREE.Mesh(new THREE.TubeGeometry(c, [220, 360, 520][tier], 0.0065 + (i % 3) * 0.0016, tier ? 9 : 6), WM[(i * 5) % WM.length]); m.castShadow = m.receiveShadow = true; wires.add(m); });
    /* Bridas y etiquetas: lo que en un mazo de verdad dice adónde va cada cable */
    const tagGeo = new THREE.BoxGeometry(1, 1, 1);
    [['Kestra', 3.3, 0.12], ['Python', 3.72, 0.8], ['SQL', 3.95, 0.34], ['Oracle', 4.35, 0.04], ['Snowflake', 4.75, 0.72], ['Laravel', 5.75, 0.1], ['PHP', 6.1, 0.55], ['Vue.js', 5.82, 0.86], ['LLMs', 6.85, 0.32]].forEach(([t, x, q], n) => {
      const c = paths[Math.round(q * (NW - 1))], pt = c.getPoints(900).reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)), L = label(t, 0.1, n % 3 === 1 ? '#F4F5F6' : '#15181B', n % 3 === 1 ? '#23272B' : '#FBFCFC');
      const g = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(L.w, L.h), new THREE.MeshStandardMaterial({ map: L.map, roughness: 0.6, transparent: true }));
      const back = new THREE.Mesh(tagGeo, WM[n % 3 === 1 ? 1 : 5]); back.scale.set(L.w * 0.97, L.h * 0.92, 0.004); back.position.z = -0.0035; back.castShadow = true;
      g.add(face, back); g.position.set(pt.x, 0.064, pt.z + 0.012); g.rotation.set(-0.62, [0.12, -0.1, 0.2, 0.02, -0.14][n % 5], 0); wires.add(g);
    });
    for (const x of [1.95, 2.55, 7.9, 8.7]) { const c = paths[(NW - 1) / 2 | 0].getPoints(900).reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)); const zt = new THREE.Mesh(rbox(0.02, 0.034, x < 3 ? 0.09 : 0.3, 0.004), WM[0]); zt.position.set(c.x, 0.012, c.z); wires.add(zt); }

    /* ---------- Atrezo de box, entre monitor y monitor ---------- */
    const props = new THREE.Group(); scene.add(props);
    const put = (part, x, z, ry) => { const b = part.build(M); b.g.position.add(v(0, 0, 0)); const h = new THREE.Group(); h.add(b.g); h.position.set(x, 0, z); h.rotation.y = ry || 0; props.add(h); };
    const tyreStack = (n) => { const p = Part('n', { ex: v(0, 0, 0), ord: 0 }); for (let i = 0; i < n; i++) { const w = 0.058, pr = []; for (let k = 0; k <= 16; k++) { const a = -PI / 2 + k / 16 * PI; pr.push([0.212 + 0.088 * Math.pow(Math.cos(a), 0.62), Math.sin(a) * w]); } pr.unshift([0.2, -w * 0.8]); pr.push([0.2, w * 0.8], [0.2, -w * 0.8]); p.add('rubber', X.lathe(pr, 70), m4(v((i % 2) * 0.012, w + i * w * 2.02, 0), [PI / 2, 0, 0])); } return p; };
    const chest = () => { const p = Part('n', { ex: v(0, 0, 0), ord: 0 }); p.box('dark', 0, 0.5, 0, 0.72, 0.8, 0.46, [0, 0, 0], 0.012); for (let i = 0; i < 6; i++) { const h = [0.075, 0.075, 0.09, 0.11, 0.14, 0.17][i], y = 0.855 - [0, 0.085, 0.178, 0.29, 0.427, 0.594][i]; p.box('white', 0, y - 0.01, 0.232, 0.66, h, 0.02, [0, 0, 0], 0.005); p.box('alu', 0, y + h / 2 - 0.022, 0.247, 0.6, 0.012, 0.014, [0, 0, 0], 0.004); } p.box('rubber', 0, 0.91, 0, 0.74, 0.024, 0.48, [0, 0, 0], 0.006); for (const x of [-0.29, 0.29]) for (const z of [-0.17, 0.17]) p.cyl('rubber', v(x - 0.014, 0.05, z), v(x + 0.014, 0.05, z), 0.05); return p; };
    const flight = () => { const p = Part('n', { ex: v(0, 0, 0), ord: 0 }); p.box('black', 0, 0.3, 0, 0.85, 0.46, 0.5, [0, 0, 0], 0.006); for (const y of [0.075, 0.41, 0.425, 0.525]) p.box('alu', 0, y, 0, 0.862, 0.012, 0.512, [0, 0, 0], 0.003); for (const x of [-1, 1]) for (const z of [-1, 1]) p.box('alu', x * 0.421, 0.3, z * 0.246, 0.024, 0.462, 0.024, [0, 0, 0], 0.004); for (const x of [-0.2, 0.2]) p.box('steel', x, 0.417, 0.258, 0.07, 0.07, 0.012, [0, 0, 0], 0.003); return p; };
    const mk = [() => tyreStack(5), chest, () => tyreStack(3), flight, () => tyreStack(4)];
    /* En los huecos con texto, solo algo bajo; el atrezo alto va donde no hay que leer */
    for (let i = -1; i < projects.length; i++) { const gap = PX0 + PS * (i + 0.5); if (i % 2 === 0) put(tyreStack(2), gap + 0.1, -1.5, 0.2); else { const k = (i + 1) / 2; put(mk[[1, 3, 1, 3][k % 4]](), gap + (k % 2 ? 0.3 : -0.25), -1.35, k % 2 ? -0.14 : 0.16); put(tyreStack(k % 2 ? 5 : 4), gap + (k % 2 ? -0.45 : 0.5), -1.3, 0); } }

    /* ---------- Proyectos: monitores con su soporte ---------- */
    const loader = new THREE.TextureLoader();
    const stand = (() => { const p = Part('n', { ex: v(0, 0, 0), ord: 0 }), W = PW + 0.05, H = PW / 1.6 + 0.05;
      p.add('black', rbox(W, H, 0.036, 0.008), m4(v(0, PH, -0.021))); p.box('dark', 0, PH - 0.02, -0.06, 0.5, 0.36, 0.05, [0, 0, 0], 0.014);
      for (const x of [-0.13, 0.13]) p.cyl('alu', v(x, 0.05, -0.08), v(x, PH + 0.08, -0.08), 0.016); p.box('dark', 0, 0.5, -0.08, 0.3, 0.05, 0.03, [0, 0, 0], 0.008);
      for (const x of [-0.42, 0.42]) { p.box('dark', x * 0.74, 0.062, -0.08, 0.045, 0.034, 0.56, [0, 0, 0], 0.01); for (const z of [-0.34, 0.18]) p.cyl('rubber', v(x * 0.74 - 0.014, 0.024, z), v(x * 0.74 + 0.014, 0.024, z), 0.024); } p.box('dark', 0, 0.062, -0.08, 0.64, 0.034, 0.05, [0, 0, 0], 0.01); return p.build(M); })();
    const wireM = WM[1];
    const panels = projects.map((p, i) => {
      const tex = loader.load(p.img, () => p.onReady?.()); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
      const g = new THREE.Group(), body = i ? stand.g.clone() : stand.g;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(PW, PW / 1.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); scr.position.set(0, PH, 0.0005);
      g.add(body, scr); g.position.set(PX0 + PS * i, 0, PZ); scene.add(g);
      const drop = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0.05, PH - 0.12, -0.09), v(0.09, 0.6, -0.17), v(0.05, 0.14, -0.2), v(-0.15, 0.012, -0.42), v(-0.7, 0.012, -0.78)], false, 'centripetal'), 50, 0.009, 9), wireM); drop.castShadow = true; g.add(drop);
      return { p, i, g, scr, tex, video: null, vtex: null };
    });
    function setVideo(o, on) {
      if (on && !o.video && o.p.video) {
        const el = document.createElement('video'); el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto'; el.src = o.p.video; o.video = el;
        el.addEventListener('playing', () => { if (!o.vtex) { o.vtex = new THREE.VideoTexture(el); o.vtex.colorSpace = THREE.SRGBColorSpace; o.vtex.minFilter = THREE.LinearFilter; o.vtex.generateMipmaps = false; } o.scr.material.map = o.vtex; o.scr.material.needsUpdate = true; }, { once: true });
      }
      if (!o.video) return;
      if (on && o.video.paused) o.video.play().catch(() => {}); else if (!on && !o.video.paused) o.video.pause();
    }

    /* ---------- El banco de trabajo, con el portátil encima ---------- */
    const bench = Part('n', { ex: v(0, 0, 0), ord: 0 });
    bench.box('white', 0, 0.86, 0, 1.9, 0.04, 0.8, [0, 0, 0], 0.008); for (const x of [-0.88, 0.88]) for (const z of [-0.33, 0.33]) bench.box('dark', x, 0.42, z, 0.05, 0.84, 0.05, [0, 0, 0], 0.006); bench.box('dark', 0, 0.2, 0, 1.76, 0.026, 0.66, [0, 0, 0], 0.005); bench.box('dark', 0, 0.8, 0.33, 1.76, 0.07, 0.03, [0, 0, 0], 0.005);
    bench.box('dark', 0.02, 0.888, 0.02, 0.34, 0.012, 0.235, [0, 0, 0], 0.003); 
    { const T = m4(v(0.02, 0.894, -0.098), [-0.3, 0, 0]); bench.add('dark', rbox(0.34, 0.224, 0.007, 0.002), T.clone().multiply(m4(v(0, 0.112, 0)))); }
    /* Tres llaves, alineadas */
    [0.24, 0.2, 0.165].forEach((L, i) => { const s = spline([[-L / 2, 0.012], [-L / 2 - 0.012, 0.004], [-L / 2 - 0.008, -0.008], [-L / 2 + 0.012, -0.011], [-L * 0.3, -0.005], [L * 0.3, -0.005], [L / 2 - 0.006, -0.012], [L / 2 + 0.012, 0], [L / 2 - 0.006, 0.012], [L * 0.3, 0.005], [-L * 0.3, 0.005], [-L / 2 + 0.012, 0.011]]); s.holes.push((() => { const h = new THREE.Path(); h.absarc(L / 2 - 0.001, 0, 0.0065, 0, PI * 2, true); return h; })()); bench.add('steel', plate(s, 0.006, 0.0015, 10), m4(v(0.5, 0.884, -0.08 + i * 0.07), [-PI / 2, 0, 0.05], v(1.15, 1.15, 1))); });
    { const b = bench.build(M), h = new THREE.Group(); h.add(b.g); h.position.set(END.x + 0.4, 0, 0.15); scene.add(h); }
    const lapTex = loader.load('./assets/mac/sequoia-wallpaper.webp'); lapTex.colorSpace = THREE.SRGBColorSpace;
    const lap = new THREE.Mesh(new THREE.PlaneGeometry(0.325, 0.208), new THREE.MeshBasicMaterial({ map: lapTex, toneMapped: false }));
    { const T = m4(v(END.x + 0.42, 0.894, 0.052), [-0.3, 0, 0]).multiply(m4(v(0, 0.112, 0.0042))); T.decompose(lap.position, lap.quaternion, lap.scale); scene.add(lap); }

    /* ---------- Cámara ---------- */
    let path, aspect = 1.6, portrait = false, r0 = 0.25, stops = [];
    const bolt0 = bike.by.chasis.home.clone().add(bike.by.chasis.o.ex).add(bike.focus);
    function layout(asp, irisDist) {
      aspect = asp; portrait = asp < 0.9; if (irisDist) r0 = irisDist;
      cam.aspect = asp;
      pack(portrait ? 2.0 : 2.45);
      const wide = asp / 1.6, far = portrait ? 1.95 : clamp(1 / Math.min(1, wide), 1, 1.35);
      /* u, posición (3), punto de mira (3), desplazamiento del encuadre (2). En vertical el sujeto sube y el texto va debajo. */
      const K = (u, p, l, sx, sy, k) => { const f = k === undefined ? far : portrait ? k : Math.min(far, 1.1); return [u, l[0] + (p[0] - l[0]) * f, l[1] + (p[1] - l[1]) * f, l[2] + (p[2] - l[2]) * f, l[0], l[1], l[2], portrait ? 0 : sx, portrait ? 0.24 : sy]; };
      const hub = [FA.x, FA.y, 0.07], top = Math.max(gridBox.d / (2 * TAN * (portrait ? 0.6 : 0.8)), gridBox.w / (2 * TAN * asp * (portrait ? 0.94 : 0.62)));
      const g = [GRID.x, 0, GRID.z], bo = bolt0;
      const keys = [
        [1.6, hub[0], hub[1], hub[2] + r0, ...hub, 0, 0],
        K(2.2, [0.86, 0.4, 0.98], [0.62, 0.32, 0], 0.18, 0.08, 1.15), K(2.95, [1.62, 0.55, 1.5], [0.42, 0.42, 0], 0.26, 0.06, 1.7),
        K(3.9, [1.75, 0.95, 2.75], [0.0, 0.5, 0], 0.24, 0.1), K(4.6, [0.9, 0.85, 3.6], [0.0, 0.5, 0], 0.27, 0.16), K(5.1, [0.35, 0.85, 3.75], [0.0, 0.52, 0], 0.27, 0.16),
        K(5.95, [1.55, 1.4, 4.75], [0.0, 0.7, 0], 0.28, -0.02, 1.75), K(6.35, [1.8, 1.35, 4.55], [0.0, 0.7, 0], 0.28, -0.02, 1.7),
        K(6.95, [bo.x + 0.07, bo.y + 0.045, bo.z + 0.15], [bo.x, bo.y, bo.z], -0.12, 0.22, 1.25), K(7.3, [bo.x - 0.03, bo.y + 0.055, bo.z + 0.14], [bo.x, bo.y, bo.z], -0.12, 0.22, 1.25),
        [8.15, g[0], top, g[2] + top * 0.16, ...g, portrait ? 0 : 0.3, portrait ? 0.26 : 0.0], [8.5, g[0] + 0.03, top * 0.97, g[2] + top * 0.16, ...g, portrait ? 0 : 0.3, portrait ? 0.26 : 0.0],
        K(9.05, [2.75, 0.62, 1.45], [3.55, 0.02, 0.12], 0.05, 0.2, 1.2), K(9.45, [3.2, 0.6, 1.4], [3.95, 0.02, 0.1], 0.05, 0.2, 1.2),
        K(10.2, [5.7, 0.62, 1.42], [6.15, 0.02, 0.1], -0.12, 0.22, 1.2), K(10.75, [5.95, 0.6, 1.4], [6.4, 0.02, 0.05], -0.12, 0.22, 1.2),
        K(11.5, [9.2, 1.25, 3.2], [13.2, 0.95, -1.3], 0.1, 0.12, 1.1), K(11.85, [9.6, 1.25, 3.1], [13.6, 0.98, -1.3], 0.1, 0.12, 1.1)
      ];
      const dist = portrait ? PW * 1.1 / (2 * TAN * asp) : Math.max(PW / (0.5 * 2 * TAN * asp), 2.7), hw = dist * TAN * asp, hh = dist * TAN;
      const off = portrait ? 0 : hw * 0.87 - PW / 2, y = portrait ? PH - (hh * 0.84 - 0.17 * hh - PW / 3.2) : PH - 0.03;
      stops = panels.map((o, i) => {
        const x = o.g.position.x + (i % 2 ? -off : off), a = i % 2 ? 0.1 : -0.1, uu = U.proj0 + U.projStep * i;
        for (const [du, dx] of [[-0.3, -0.07], [0.3, 0.07]]) keys.push([uu + du, x + dx + (portrait ? 0 : a * -1.4), y + (portrait ? 0 : 0.05), PZ + dist, x + dx, y, PZ, 0, 0]);
        return x;
      });
      const B = [END.x + 0.42, 0.98, 0.0];
      keys.push(K(20.45, [B[0] - 0.7, 1.4, 4.7], [B[0] - 1.05, 0.62, -0.2], 0.1, 0.16, 2.2), K(20.95, [B[0] - 0.55, 1.35, 4.3], [B[0] - 0.95, 0.64, -0.2], 0.1, 0.16, 2.2), [21.58, B[0], 1.06, 0.36, B[0], 1.0, 0.0, 0, 0]);
      path = track(keys);
    }

    const pos = new V3(), look = new V3(), mouse = { x: 0, y: 0 };
    let lastU = -1;
    function light(u) {
      const n = (i) => { const t = (u - U.lights[0]) / (U.lights[1] - U.lights[0]) - i * 0.17; if (t <= 0) return 0; if (t > 0.42) return 1; return [0.55, 0.05, 0.8, 0.25, 1][Math.min(4, (t / 0.42) * 5 | 0)]; };
      const a = [n(0), n(1), n(2)], on = (a[0] + a[1] + a[2]) / 3, dim = 1 - on;
      const wake = sstep(0.7, 1.3, u);
      bg.copy(DARK).lerp(LIGHT, on); scene.fog.color.copy(bg);
      const env = lerp(0.16 * wake, 1.0, on); if (env !== light.env) { light.env = env; for (const k in M) M[k].envMapIntensity = env; WM.forEach((m) => { m.envMapIntensity = env; }); }
      sun.intensity = 2.1 * on; spot.intensity = 7.5 * dim * wake; rim.intensity = 2.2 * dim * wake;
      floor.material.opacity = 0.32 * on; tubes.forEach((t, i) => { t.visible = u > 2.2 && u < 5.2; t.material.color.setScalar(lerp(0.05, 1, a[i])); });
      M.disc.color.copy(irisTint).lerp(steelTint, sstep(1.45, 2.3, u));
      const iris = 1 - sstep(1.35, 2.15, u); M.disc.emissive.copy(irisTint); M.disc.emissiveIntensity = 0.95 * iris * iris;
      M.hub.color.copy(hubTint).lerp(pupil, iris); M.hub.envMapIntensity = env * (1 - iris); M.hub.roughness = lerp(0.5, 1, iris);
      return on;
    }

    function update(u, t, still) {
      const k = path(u); let on = 1;
      if (u < 1.6) { cam.position.set(FA.x, FA.y, 0.07 + update.iris); look.set(FA.x, FA.y, 0.07); }
      else { cam.position.set(k[1], k[2], k[3]); look.set(k[4], k[5], k[6]); }
      const near = cam.position.distanceTo(look), am = still || u < 1.6 ? 0 : sstep(1.6, 2.4, u) * near * 0.035;
      cam.position.x += mouse.x * am; cam.position.y -= mouse.y * am * 0.6;
      cam.lookAt(look); cam.updateProjectionMatrix();
      const sx = u < 1.6 ? 0 : k[7], sy = u < 1.6 ? 0 : k[8];
      cam.projectionMatrix.elements[8] = -sx; cam.projectionMatrix.elements[9] = -sy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      if (u !== lastU || update.force) {
        on = light(u); update.on = on;
        const showBike = u < 10.4 || u > 19; bike.root.visible = showBike; if (showBike) pose(u);
        wires.visible = u > 7.3; props.visible = u > 10.4;
        for (const o of panels) o.g.visible = u > 10.4 && Math.abs(o.g.position.x - cam.position.x) < 13;
        /* La sombra sigue a la cámara con un encuadre justo: nítida de cerca, amplia de lejos */
        const R = u > 6.6 && u < 7.4 ? 0.5 : u < 8.8 ? 2.5 : 3.4, cx = u > 10.9 ? clamp(cam.position.x, 0, END.x) + (u < 12.3 ? 3 : 0) : look.x, c = sun.shadow.camera;
        sun.target.position.set(cx, 0.4, u > 10.9 ? -0.7 : look.z); sun.position.copy(sun.target.position).add(v(1.0, 5.4, 2.3)); sun.target.updateMatrixWorld();
        c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = shadows && on > 0;
        lastU = u; update.force = false;
      }
      const cxp = cam.position.x; panels.forEach((o, i) => setVideo(o, !still && u > 11.9 && u < 20.4 && Math.abs(stops[i] - cxp) < 1.6));
      void t;
    }
    update.iris = 0.3; update.on = 0; update.force = true;

    return {
      scene, cam, mouse, layout, update,
      /* Distancia a la que el buje del disco mide r (en medias alturas de ventana) */
      hubDist: (r) => 0.0765 / (r * TAN),
      setIris(d) { update.iris = d; }, refresh() { update.force = true; },
      compile() { bike.parts.forEach((b) => { b.g.visible = true; }); renderer.compile(scene, cam); },
      render() { renderer.render(scene, cam); }, stop() { panels.forEach((o) => setVideo(o, false)); }
    };
  }

  window.HiloScenes = { createWorld, U, clamp, sstep };
})();
