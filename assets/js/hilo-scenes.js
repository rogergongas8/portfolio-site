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
  const U = { lights: [3.2, 4.0], asm: [2.0, 3.8], exp: [5.15, 6.15], lay: [7.45, 8.3], proj0: 12.75, projStep: 1.15, wallStep: 0.8, end: [19.9, 20.75] };
  /* Cuándo para la cámara en cada proyecto. Los del muro (wall) van seguidos y acortan el recorrido:
     extra es lo que se corre todo lo que viene después. */
  const schedule = (list) => {
    const at = []; let t = U.proj0;
    list.forEach((p, i) => { at.push(t); t += p.wall && list[i + 1]?.wall ? U.wallStep : U.projStep; });
    const f = (i) => at[i]; f.extra = t - U.proj0 - U.projStep * list.length; return f;
  };
  /* La persiana del box: parte de la ventana, desde abajo, a la que ya le da la luz */
  const shutter = (u) => { const t = clamp((u - U.lights[0]) / (U.lights[1] - U.lights[0]), 0, 1); return lerp(t, sstep(0, 1, t), 0.5); };
  const GRID = v(0.15, 0, 0.1), CABLE0 = v(1.5, 0.012, 0.1), PZ = -1.1, PH = 1.18, PX0 = 14.6, PS = 4.1, PW = 1.7;

  /* Luz de box: techo con tubos y dos ventanas laterales. Solo existe como reflejo en el metal. */
  function environment(renderer) {
    const e = new THREE.Scene();
    const B = (c, k, s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); e.add(m); };
    B('#ccd1d6', 0.62, [22, 11, 22], [0, 3.5, 0]);
    for (const z of [-3.6, -1.2, 1.2, 3.6]) B('#ffffff', 11, [11, 0.1, 0.34], [0, 6, z]);
    B('#ffffff', 4, [0.1, 4, 5], [-9, 2.4, 1]); B('#ffffff', 2.6, [0.1, 5, 3], [9, 2, 4]); B('#ffffff', 2.2, [5, 2.4, 0.1], [-2, 3, 9.6]);
    B('#0c0d0f', 1, [14, 1.3, 0.1], [0, 0.1, 9.2]); B('#0c0d0f', 1, [14, 1.0, 0.1], [0, 0.4, -9.2]); B('#6d7276', 0.42, [22, 0.1, 22], [0, -1.9, 0]);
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
    const projAt = schedule(projects), X0 = projAt.extra;
    /* Los monitores del muro se tocan; los demás dejan sitio para el texto */
    const px = []; projects.forEach((p, i) => px.push(i ? px[i - 1] + (p.wall && projects[i - 1].wall ? PW + 0.1 : PS) : PX0));
    const shadows = tier > 0;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const scene = new THREE.Scene(), bg = new THREE.Color().copy(DARK);
    scene.background = bg; scene.fog = new THREE.Fog(bg, 7, 19); scene.environment = environment(renderer);
    const cam = new THREE.PerspectiveCamera(FOV, 1, 0.02, 40);

    const sun = new THREE.DirectionalLight(0xffffff, 0); sun.castShadow = shadows;
    sun.shadow.mapSize.setScalar(tier > 1 ? 2048 : 1024); sun.shadow.radius = 7; sun.shadow.normalBias = 0.014; sun.shadow.bias = -0.0006;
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
        const up = b.o.upright || b.size.z > 0.5 || b.name === 'tijas y semimanillares' ? null : FLAT;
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
      const again = u > 16 + X0;
      const a = again ? 1 : clamp((u - U.asm[0]) / (U.asm[1] - U.asm[0]), 0, 1), e = again ? 1 - clamp((u - X0 - U.end[0]) / (U.end[1] - U.end[0]), 0, 1) : clamp((u - U.exp[0]) / (U.exp[1] - U.exp[0]), 0, 1), l = again ? 0 : clamp((u - U.lay[0]) / (U.lay[1] - U.lay[0]), 0, 1);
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
    const PXE = px[px.length - 1], END = v(PXE + 4.6, 0, 0);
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
    const flight = () => { const p = Part('n', { ex: v(0, 0, 0), ord: 0 }); p.box('black', 0, 0.3, 0, 0.85, 0.46, 0.5, [0, 0, 0], 0.006); for (const y of [0.075, 0.41, 0.425, 0.525]) p.box('alu', 0, y, 0, 0.862, 0.012, 0.512, [0, 0, 0], 0.003); for (const x of [-1, 1]) for (const z of [-1, 1]) p.box('alu', x * 0.421, 0.3, z * 0.246, 0.024, 0.462, 0.024, [0, 0, 0], 0.004); for (const x of [-0.2, 0.2]) p.box('steel', x, 0.417, 0.258, 0.07, 0.07, 0.012, [0, 0, 0], 0.003); return p; };
    /* La cuadrilla de AgentWorld: los personajes de la app, en bloques, sobre una caja de transporte junto a su monitor */
    const CREW = [
      { c: { o: '#CC7D5E', l: '#D98F77', d: '#A0614A', k: '#1B1B1D' }, g: ['..llllllllllll..', '..oooooooooooo..', '..oookooookooo..', 'oooookooookooooo', 'oooooooooooooooo', '..oooooooooooo..', '..oooooooooooo..', '..dddddddddddd..', '...d.d....d.d...', '...d.d....d.d...'] },
      { c: { n: '#22365A', s: '#EBC384', w: '#FFFFFF', k: '#1B1F28', b: '#6CB4DC', m: '#4B7F9C', a: '#9AA3B2', f: '#1B2F45' }, g: ['....w...', '....a...', 'nnnnnnnn', 'nssssssn', 'swwkwwks', 'ssssssss', 'ssssssss', '.bbbbbb.', 'bbbwwbbb', 'bbbbbbbb', '.mmmmmm.', '.bbbbbb.', '..f..f..', '..f..f..'] },
      { c: { g: '#6DCB6A', a: '#9CA3B0', h: '#6C7280', l: '#CAD0DA', k: '#23262C', f: '#565B66' }, g: ['....g...', '....a...', 'hhhhhhhh', 'hllllllh', 'lggkggkl', 'llllllll', 'llllllll', '.aaaaaa.', 'aaaggaaa', 'aaaaaaaa', '.hhhhhh.', '.aaaaaa.', '..f..f..', '..f..f..'] }
    ];
    const vox = (def, s) => {
      const cells = []; def.g.forEach((row, r) => [...row].forEach((ch, c) => { if (def.c[ch]) cells.push([c - row.length / 2 + 0.5, def.g.length - r - 0.5, ch]); }));
      const thin = def.g[0].replace(/\./g, '').length < 2, deepOf = (y) => (y < 2 ? 2 : thin && y > def.g.length - 2 ? 1 : 5), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0 }), cells.length), T = new THREE.Matrix4(), col = new THREE.Color();
      cells.forEach(([x, y, ch], i) => { T.makeScale(1, 1, deepOf(y)); T.setPosition(x, y, 0); m.setMatrixAt(i, T); m.setColorAt(i, col.set(def.c[ch])); });
      m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; WM.push(m.material); return m;
    };
    /* Junto a cada monitor, un objeto que cuenta de qué va el proyecto */
    const paint = (c, r, m) => { const x = new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.5 : r, metalness: m || 0 }); WM.push(x); return x; };
    const P = { red: paint('#C8321E', 0.35), mark: paint('#FF4A12', 0.4), white: paint('#F2F4F5', 0.35), glass: paint('#15191D', 0.12, 0.3), dark: paint('#23272B', 0.6), steel: paint('#C3C9CE', 0.28, 1), brass: paint('#B99A5B', 0.35, 1), base: paint('#EDEFF1', 0.7) };
    const kit = (x, y, z, ry) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; props.add(g); return (geo, mat, X, Y, Z, rx, ryy, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(X || 0, Y || 0, Z || 0); m.rotation.set(rx || 0, ryy || 0, rz || 0); m.castShadow = m.receiveShadow = true; g.add(m); return m; }; };
    const cyl = (r, h, r2) => new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, h, 40);
    const TOP = 0.532;
    const beside = {
      agentworld(x) {
        put(flight(), x + 1.52, -1.36, -0.06);
        [[0, 1.27, -1.27, -0.16], [2, 1.57, -1.4, -0.26], [1, 1.79, -1.3, -0.34]].forEach(([k, dx, z, ry]) => { const m = vox(CREW[k], 0.0205); m.position.set(x + dx, TOP, z); m.rotation.y = ry; props.add(m); });
      },
      /* Seguridad: un candado cerrado y el extintor que tiene todo box */
      qstack(x) {
        put(flight(), x - 1.52, -1.36, 0.08);
        const l = kit(x - 1.68, TOP, -1.25, 0.28), arc = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-0.075, 0.12, 0), v(-0.075, 0.24, 0), v(-0.053, 0.293, 0), v(0, 0.315, 0), v(0.053, 0.293, 0), v(0.075, 0.24, 0), v(0.075, 0.12, 0)]), 48, 0.017, 16);
        l(rbox(0.25, 0.19, 0.095, 0.02), P.brass, 0, 0.095, 0); l(arc, P.steel); l(cyl(0.02, 0.006), P.dark, 0, 0.108, 0.048, PI / 2); l(rbox(0.013, 0.05, 0.006, 0.002), P.dark, 0, 0.08, 0.048);
        const e = kit(x - 1.36, TOP, -1.4, -0.1);
        e(cyl(0.068, 0.27), P.red, 0, 0.145, 0); e(new THREE.SphereGeometry(0.068, 40, 20, 0, PI * 2, 0, PI / 2), P.red, 0, 0.28, 0); e(cyl(0.07, 0.014), P.dark, 0, 0.007, 0); e(cyl(0.069, 0.085), P.white, 0, 0.155, 0); e(cyl(0.02, 0.05), P.steel, 0, 0.365, 0);
        e(rbox(0.1, 0.012, 0.022, 0.004), P.dark, 0.03, 0.4, 0, 0, 0, 0.22); e(rbox(0.09, 0.01, 0.022, 0.004), P.dark, 0.03, 0.378, 0); e(cyl(0.015, 0.014), P.white, -0.004, 0.366, 0.024, PI / 2);
        e(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-0.02, 0.37, 0), v(-0.075, 0.37, 0.01), v(-0.1, 0.3, 0.02), v(-0.092, 0.17, 0.03), v(-0.085, 0.09, 0.03)]), 40, 0.0085, 12), P.dark); e(cyl(0.017, 0.06, 0.009), P.dark, -0.085, 0.07, 0.03);
      },
      /* Transporte: un bus y la chincheta del mapa */
      bcnmap(x) {
        const b = kit(x + 1.5, 0, -1.34, -0.14); b(rbox(0.86, TOP, 0.44, 0.012), P.base, 0, TOP / 2, 0);
        const c = kit(x + 1.46, TOP, -1.27, -0.3);
        c(rbox(0.6, 0.11, 0.145, 0.018), P.red, 0, 0.087, 0); c(rbox(0.594, 0.085, 0.139, 0.014), P.glass, 0, 0.165, 0); c(rbox(0.6, 0.034, 0.145, 0.014), P.white, 0, 0.213, 0); c(rbox(0.2, 0.024, 0.09, 0.008), P.white, -0.08, 0.238, 0);
        for (const X of [-0.29, -0.15, 0, 0.15, 0.29]) c(rbox(0.012, 0.09, 0.1445, 0.002), P.red, X, 0.163, 0);
        for (const X of [-0.19, 0.18]) for (const Z of [-0.062, 0.062]) { c(cyl(0.037, 0.026), P.dark, X, 0.037, Z, PI / 2); c(cyl(0.018, 0.03), P.steel, X, 0.037, Z, PI / 2); }
        for (const Z of [-0.045, 0.045]) c(rbox(0.006, 0.02, 0.03, 0.002), P.white, 0.3, 0.07, Z);
        const n = kit(x + 1.8, TOP, -1.45, 0); n(new THREE.SphereGeometry(0.072, 40, 28), P.mark, 0, 0.27, 0); n(new THREE.ConeGeometry(0.064, 0.27, 40), P.mark, 0, 0.138, 0, PI); n(new THREE.SphereGeometry(0.03, 28, 18), P.white, 0, 0.275, 0.052); n(cyl(0.05, 0.005), P.dark, 0, 0.0025, 0);
      },
      /* Coches: uno sobre su plataforma de concesionario */
      aisearch(x) {
        const b = kit(x - 1.5, 0, -1.36, 0); b(cyl(0.43, TOP - 0.03), P.dark, 0, (TOP - 0.03) / 2, 0); b(cyl(0.44, 0.03), P.steel, 0, TOP - 0.015, 0);
        const c = kit(x - 1.5, TOP, -1.36, 0.42);
        const ext = (pts, w, bv) => { const sh = new THREE.Shape(new THREE.CatmullRomCurve3(pts.map((q) => v(q[0], q[1], 0)), true, 'centripetal').getPoints(pts.length * 26).map((q) => new THREE.Vector2(q.x, q.y))), g = new THREE.ExtrudeGeometry(sh, { depth: w - bv * 2, bevelSize: bv, bevelThickness: bv, bevelSegments: 12 }); g.translate(0, 0, -(w - bv * 2) / 2); return g; };
        c(ext([[-0.285, 0.075], [-0.3, 0.12], [-0.292, 0.165], [-0.255, 0.182], [-0.1, 0.178], [0.09, 0.172], [0.21, 0.158], [0.285, 0.132], [0.3, 0.1], [0.285, 0.07], [0.2, 0.062], [-0.2, 0.062]], 0.262, 0.018), P.white);
        c(ext([[-0.25, 0.165], [-0.215, 0.212], [-0.15, 0.24], [-0.05, 0.248], [0.03, 0.232], [0.1, 0.194], [0.14, 0.16], [0, 0.15], [-0.15, 0.15]], 0.214, 0.022), P.glass);
        c(rbox(0.36, 0.03, 0.27, 0.008), P.dark, 0, 0.056, 0);
        for (const Z of [-0.1345, 0.1345]) { c(rbox(0.0035, 0.085, 0.004, 0.001), P.dark, 0.075, 0.122, Z - Math.sign(Z) * 0.003); c(rbox(0.0035, 0.085, 0.004, 0.001), P.dark, -0.065, 0.122, Z - Math.sign(Z) * 0.003); }
        for (const X of [-0.19, 0.192]) for (const Z of [-1, 1]) {
          c(cyl(0.073, 0.012), P.dark, X, 0.071, Z * 0.127, PI / 2); c(cyl(0.061, 0.046), P.glass, X, 0.061, Z * 0.119, PI / 2); c(cyl(0.012, 0.012), P.steel, X, 0.061, Z * 0.141, PI / 2);
          c(new THREE.TorusGeometry(0.043, 0.0035, 10, 48), P.steel, X, 0.061, Z * 0.142); for (let k = 0; k < 5; k++) { const t = k / 5 * PI * 2 + 0.3; c(rbox(0.034, 0.009, 0.007, 0.002), P.steel, X + Math.cos(t) * 0.026, 0.061 + Math.sin(t) * 0.026, Z * 0.142, 0, 0, t); }
        }
        for (const Z of [-0.088, 0.088]) c(rbox(0.01, 0.01, 0.06, 0.003), P.glass, 0.311, 0.128, Z, 0, 0, 0.25);
        c(rbox(0.01, 0.01, 0.21, 0.003), P.mark, -0.314, 0.15, 0);
      },
      /* Recambios: la rueda de la moto que se desmontó al principio */
      kpg(x) {
        put(flight(), x + 1.42, -1.3, -0.12);
        const w = wheelA.g.clone(true), d = discA.g.clone(true), g = new THREE.Group(); w.position.set(0, 0, 0); d.position.copy(discA.home).sub(wheelA.home); for (const o of [w, d]) { o.visible = true; o.rotation.set(0, 0, 0); g.add(o); }
        g.position.set(x + 1.3, TOP + 0.297, -1.2); g.rotation.set(-0.1, 0.35, 0); props.add(g);
      }
    };
    projects.forEach((p, i) => beside[p.key]?.(px[i]));

    /* ---------- Proyectos: monitores con su soporte ---------- */
    const loader = new THREE.TextureLoader();
    const stand = (() => { const p = Part('n', { ex: v(0, 0, 0), ord: 0 }), W = PW + 0.05, H = PW / 1.6 + 0.05;
      p.add('black', rbox(W, H, 0.036, 0.008), m4(v(0, PH, -0.021))); p.box('dark', 0, PH - 0.02, -0.06, 0.5, 0.36, 0.05, [0, 0, 0], 0.014);
      for (const x of [-0.13, 0.13]) p.cyl('alu', v(x, 0.05, -0.08), v(x, PH + 0.08, -0.08), 0.016); p.box('dark', 0, 0.5, -0.08, 0.3, 0.05, 0.03, [0, 0, 0], 0.008);
      for (const x of [-0.42, 0.42]) { p.box('dark', x * 0.74, 0.062, -0.08, 0.045, 0.034, 0.56, [0, 0, 0], 0.01); for (const z of [-0.34, 0.18]) p.cyl('rubber', v(x * 0.74 - 0.014, 0.024, z), v(x * 0.74 + 0.014, 0.024, z), 0.024); } p.box('dark', 0, 0.062, -0.08, 0.64, 0.034, 0.05, [0, 0, 0], 0.01); return p.build(M); })();
    const wireM = WM[1];
    const panels = projects.map((p, i) => {
      const tex = loader.load(p.img, () => p.onReady?.()); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const g = new THREE.Group(), body = i ? stand.g.clone() : stand.g;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(PW, PW / 1.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); scr.position.set(0, PH, 0.0005);
      g.add(body, scr); g.position.set(px[i], 0, PZ); scene.add(g);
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
      const fit = (f) => { const dist = portrait ? PW * 1.1 / (2 * TAN * asp) : Math.max(PW / (f * 2 * TAN * asp), 2.7 * 0.5 / f), hw = dist * TAN * asp, hh = dist * TAN; return { dist, off: portrait ? 0 : hw * (f > 0.52 ? 0.93 : 0.87) - PW / 2, y: portrait ? PH - (hh * 0.84 - 0.17 * hh - PW / 3.2) : PH - 0.03 }; };
      stops = panels.map((o, i) => {
        const { dist, off, y } = fit(0.575);
        const wall = projects[i].wall;
        if (wall && !portrait) {
          /* El muro: pantalla casi a lo ancho y el texto en una franja debajo */
          const vh = Math.max(520, renderer.domElement.clientHeight || 900), d3 = Math.max(PW / 1.6 / ((1 - 318 / vh) * 2 * TAN), PW / (0.84 * 2 * TAN * asp)), y3 = PH - 0.018 - 50 / vh * 2 * d3 * TAN, x3 = px[i], w = U.wallStep;
          for (const [du, dx] of [[-0.17, -0.02], [0.17, 0.02]]) keys.push([projAt(i) + du * w / 0.8, x3 + dx, y3, PZ + d3, x3 + dx, y3, PZ, 0, 0]);
          return x3;
        }
        const x = o.g.position.x + (i % 2 && !wall ? -off : off), a = i % 2 ? 0.1 : -0.1, uu = projAt(i);
        for (const [du, dx] of wall ? [[-0.2, -0.03], [0.2, 0.03]] : [[-0.3, -0.07], [0.3, 0.07]]) keys.push([uu + du, x + dx + (portrait ? 0 : a * -1.4), y + (portrait ? 0 : 0.05), PZ + dist, x + dx, y, PZ, 0, 0]);
        return x;
      });
      const B = [END.x + 0.42, 0.98, 0.0];
      keys.push(K(20.45 + X0, [B[0] - 0.7, 1.4, 4.7], [B[0] - 1.05, 0.62, -0.2], 0.1, 0.16, 2.2), K(20.95 + X0, [B[0] - 0.55, 1.35, 4.3], [B[0] - 0.95, 0.64, -0.2], 0.1, 0.16, 2.2), [21.58 + X0, B[0], 1.06, 0.36, B[0], 1.0, 0.0, 0, 0]);
      path = track(keys);
    }

    const pos = new V3(), look = new V3(), mouse = { x: 0, y: 0 };
    let lastU = -1;
    /* Dos estados, penumbra y box encendido. Nunca hay un intermedio: donde llega la luz, llega entera. */
    function light(on, wake) {
      const dim = 1 - on, env = lerp(0.16 * wake, 1.0, on);
      bg.copy(on ? LIGHT : DARK); scene.fog.color.copy(bg);
      if (env !== light.env) { light.env = env; for (const k in M) M[k].envMapIntensity = env; WM.forEach((m) => { m.envMapIntensity = env; }); M.hub.envMapIntensity = env * light.hub; }
      sun.intensity = 2.1 * on; spot.intensity = 7.5 * dim * wake; rim.intensity = 2.2 * dim * wake;
      floor.material.opacity = 0.32 * on; tubes.forEach((t) => { t.visible = light.u > 2.2 && light.u < 5.2; t.material.color.setScalar(on ? 1 : 0.05); });
    }
    function iris(u) {
      const k = 1 - sstep(1.35, 2.15, u); light.u = u; light.hub = 1 - k; light.env = -1;
      M.disc.color.copy(irisTint).lerp(steelTint, sstep(1.45, 2.3, u)); M.disc.emissive.copy(irisTint); M.disc.emissiveIntensity = 0.95 * k * k;
      M.hub.color.copy(hubTint).lerp(pupil, k); M.hub.roughness = lerp(0.5, 1, k);
    }

    function update(u, t, still) {
      const k = path(u);
      if (u < 1.6) { cam.position.set(FA.x, FA.y, 0.07 + update.iris); look.set(FA.x, FA.y, 0.07); }
      else { cam.position.set(k[1], k[2], k[3]); look.set(k[4], k[5], k[6]); }
      const near = cam.position.distanceTo(look), am = still || u < 1.6 ? 0 : sstep(1.6, 2.4, u) * near * 0.035;
      cam.position.x += mouse.x * am; cam.position.y -= mouse.y * am * 0.6;
      cam.lookAt(look); cam.updateProjectionMatrix();
      const sx = u < 1.6 ? 0 : k[7], sy = u < 1.6 ? 0 : k[8];
      cam.projectionMatrix.elements[8] = -sx; cam.projectionMatrix.elements[9] = -sy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      if (u !== lastU || update.force) {
        const on = shutter(u); update.edge = on; iris(u); update.wake = sstep(0.7, 1.3, u); light(on < 1 ? 0 : 1, update.wake);
        const showBike = u < 10.4 || u > 19 + X0; bike.root.visible = showBike; if (showBike) pose(u);
        wires.visible = u > 7.3; props.visible = u > 10.4;
        for (const o of panels) o.g.visible = u > 10.4 && Math.abs(o.g.position.x - cam.position.x) < 13;
        /* La sombra sigue a la cámara con un encuadre justo: nítida de cerca, amplia de lejos */
        const R = u > 6.6 && u < 7.4 ? 0.5 : u < 8.8 ? 2.5 : 3.4, cx = u > 10.9 ? clamp(cam.position.x, 0, END.x) + (u < 12.3 ? 3 : 0) : look.x, c = sun.shadow.camera;
        sun.target.position.set(cx, 0.4, u > 10.9 ? -0.7 : look.z); sun.position.copy(sun.target.position).add(v(1.0, 5.4, 2.3)); sun.target.updateMatrixWorld();
        c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = shadows && on > 0;
        lastU = u; update.force = false;
      }
      const cxp = cam.position.x; panels.forEach((o, i) => setVideo(o, !still && u > 11.9 && u < 20.4 + X0 && Math.abs(stops[i] - cxp) < 2.1));
      void t;
    }
    update.iris = 0.3; update.edge = 0; const size = new THREE.Vector2(); update.force = true;

    return {
      scene, cam, mouse, layout, update,
      /* Distancia a la que el buje del disco mide r (en medias alturas de ventana) */
      hubDist: (r) => 0.0765 / (r * TAN),
      setIris(d) { update.iris = d; }, refresh() { update.force = true; },
      compile() { bike.parts.forEach((b) => { b.g.visible = true; }); renderer.compile(scene, cam); },
      render() {
        const e = update.edge;
        if (e <= 0 || e >= 1) { renderer.render(scene, cam); return; }
        /* Mientras sube la persiana se pinta dos veces: arriba en penumbra, abajo con luz */
        renderer.getSize(size); const y = Math.round(size.y * e);
        renderer.setScissorTest(true);
        renderer.setScissor(0, y, size.x, size.y - y); light(0, update.wake); renderer.render(scene, cam);
        renderer.setScissor(0, 0, size.x, y); light(1, update.wake); renderer.render(scene, cam);
        renderer.setScissorTest(false);
      }, stop() { panels.forEach((o) => setVideo(o, false)); }
    };
  }

  window.HiloScenes = { createWorld, U, schedule, shutter, clamp, sstep };
})();
