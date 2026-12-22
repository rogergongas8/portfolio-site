/* El despiece, 1: la moto. Una moto de competición sin carenado, modelada pieza a pieza en código.
   Cada pieza es un grupo independiente con tres posturas: montada, despiezada y ordenada en el suelo.
   Metros. Morro hacia +x, arriba +y, lado derecho +z. */
(function () {
  'use strict';
  const THREE = window.THREE;
  if (!THREE || !document.documentElement.classList.contains('hilo')) return;
  const V3 = THREE.Vector3, PI = Math.PI;
  const v = (x, y, z) => new V3(x, y, z || 0);

  /* ---------- Taller: piezas básicas ---------- */
  function mats() {
    const M = (color, metalness, roughness, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness, roughness, side: THREE.DoubleSide }, extra));
    return {
      steel: M(0xC9CDD1, 1, 0.24), alu: M(0xA9AEB3, 0.92, 0.42), cast: M(0x83898F, 0.8, 0.56), dark: M(0x2B2E32, 0.75, 0.42),
      black: M(0x141618, 0.2, 0.5), rubber: M(0x17181A, 0, 0.88), white: M(0xF4F5F5, 0.02, 0.26), seat: M(0x1B1D1F, 0, 0.95),
      ti: M(0xB3AAA2, 1, 0.3), mark: M(0xFF4A12, 0, 0.5, { emissive: 0xFF4A12, emissiveIntensity: 0.18 }), copper: M(0xB87A55, 1, 0.35)
    };
  }
  const m4 = (p, r, s) => new THREE.Matrix4().compose(p || v(0, 0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), s || v(1, 1, 1));
  /* Orienta el eje Y (cilindros) o Z (extrusiones) hacia una dirección */
  const aim = (axis, dir) => new THREE.Quaternion().setFromUnitVectors(axis, dir.clone().normalize());

  /* Una pieza acumula geometría por material y acaba en pocas mallas */
  function Part(name, o) {
    const bag = {};
    const self = {
      name, o,
      add(mat, geo, mtx) {
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        if (mtx) g.applyMatrix4(mtx);
        (bag[mat] = bag[mat] || []).push(g);
        return self;
      },
      cyl(mat, a, b, r0, r1, seg) {
        const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1 === undefined ? r0 : r1, r0, d.length(), seg || 28);
        g.applyQuaternion(aim(v(0, 1, 0), d)); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        return self.add(mat, g);
      },
      tube(mat, pts, r, seg, rad, closed) { return self.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!closed, 'centripetal'), seg || 60, r, rad || 14, !!closed)); },
      box(mat, x, y, z, sx, sy, sz, rot, bevel) { return self.add(mat, rbox(sx, sy, sz, bevel === undefined ? Math.min(sx, sy, sz) * 0.16 : bevel), m4(v(x, y, z), rot)); },
      build(M) {
        const g = new THREE.Group(); g.name = name;
        const box = new THREE.Box3();
        for (const k in bag) {
          const list = bag[k]; let n = 0; list.forEach((q) => { n += q.attributes.position.count; });
          const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let at = 0;
          list.forEach((q) => { pos.set(q.attributes.position.array, at * 3); nor.set(q.attributes.normal.array, at * 3); if (q.attributes.uv) uv.set(q.attributes.uv.array, at * 2); at += q.attributes.position.count; q.dispose(); });
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
          geo.computeBoundingBox(); box.union(geo.boundingBox);
          const mesh = new THREE.Mesh(geo, M[k]); mesh.castShadow = k !== 'mark'; mesh.receiveShadow = true; g.add(mesh);
        }
        /* El origen pasa al centro de la pieza: así gira sobre sí misma */
        const c = o.pivot || box.getCenter(new V3());
        g.children.forEach((m) => { m.geometry.translate(-c.x, -c.y, -c.z); m.geometry.computeBoundingSphere(); });
        g.position.copy(c);
        return { name, o, g, home: c.clone(), size: box.getSize(new V3()) };
      }
    };
    return self;
  }
  function rbox(x, y, z, b) {
    const s = new THREE.Shape(), w = x / 2 - b, h = y / 2 - b, r = Math.min(w, h, b * 1.2);
    s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, z - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5 });
    g.translate(0, 0, -z / 2 + b); return g;
  }
  const plate = (shape, t, b, seg) => { const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.0004, t - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: seg || 24 }); g.translate(0, 0, -t / 2 + b); return g; };
  const spline = (pts) => { const s = new THREE.Shape(); const c = new THREE.CatmullRomCurve3(pts.map((p) => v(p[0], p[1])), true, 'centripetal').getPoints(pts.length * 7); c.forEach((p, i) => (i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y))); return s; };
  const holeAt = (x, y, r) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, PI * 2, true); return h; };
  const ring = (R, r) => { const s = new THREE.Shape(); s.absarc(0, 0, R, 0, PI * 2, false); if (r) s.holes.push(holeAt(0, 0, r)); return s; };
  const lathe = (pts, seg, a0, len) => { const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg || 72, a0 || 0, len || PI * 2); g.rotateX(PI / 2); return g; };

  /* Volumen por secciones: depósito, colín, cárter */
  function loft(secs, seg, rad) {
    const N = seg || 36, R = rad || 40, P = [], I = [];
    const C = (k) => new THREE.CatmullRomCurve3(secs.map((s, i) => v(i, s[k], 0)));
    const curves = [0, 1, 2, 3, 4].map(C), n = secs[0][5] || 2.6;
    for (let i = 0; i <= N; i++) {
      const t = i / N, [x, y, up, dn, w] = curves.map((c) => c.getPoint(t).y);
      for (let j = 0; j < R; j++) {
        const a = (j / R) * PI * 2, sn = Math.sin(a), cs = Math.cos(a), f = (q) => Math.sign(q) * Math.pow(Math.abs(q), 2 / n);
        P.push(x, y + f(sn) * Math.max(0.0005, sn > 0 ? up : dn), f(cs) * Math.max(0.0005, w));
        if (i < N) { const k = i * R + j, q = i * R + (j + 1) % R; I.push(k, q, k + R, q, q + R, k + R); }
      }
    }
    for (const [i, dir] of [[0, 1], [N, -1]]) {
      const c = P.length / 3, b = i * R; let y = 0; for (let j = 0; j < R; j++) y += P[(b + j) * 3 + 1] / R;
      P.push(P[b * 3], y, 0); for (let j = 0; j < R; j++) dir > 0 ? I.push(c, b + (j + 1) % R, b + j) : I.push(c, b + j, b + (j + 1) % R);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    /* secciones de x decreciente: la cara mira hacia dentro, se le da la vuelta */
    if (secs[0][0] < secs[secs.length - 1][0]) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); }
    return g;
  }

  /* Tornillo con arandela y su raya de pintura: apretado, revisado, marcado */
  let boltN = 0;
  function bolt(part, p, dir, r, marked, metal) {
    const q = aim(v(0, 0, 1), dir), M = new THREE.Matrix4().compose(p, q, v(1, 1, 1));
    const hex = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i * PI / 3; i ? hex.lineTo(Math.cos(a) * r, Math.sin(a) * r) : hex.moveTo(r, 0); }
    const h = r * 0.95, fl = r * 1.42, ft = r * 0.3;
    part.add(metal || 'steel', lathe([[0, ft], [r * 1.1, ft], [fl * 0.97, ft * 0.7], [fl, ft * 0.35], [fl, 0]], 28), M);
    const hg = new THREE.ExtrudeGeometry(hex, { depth: h - r * 0.12, bevelEnabled: true, bevelThickness: r * 0.12, bevelSize: r * 0.1, bevelOffset: -r * 0.1, bevelSegments: 2 }); hg.translate(0, 0, ft * 0.8);
    part.add(metal || 'steel', hg, M);
    if (marked === false) return;
    const a = 0.5 + (boltN++ % 7) * 0.31, ca = Math.cos(a), sa = Math.sin(a), pos = [], idx = [], S = 46, top = ft * 0.8 + h, lift = r * 0.035;
    for (let i = 0; i <= S; i++) {
      const s = -r * 0.25 + (i / S) * r * 2.45, zz = (s < r * 0.86 ? top : s < r * 0.98 ? top - (s - r * 0.86) / (r * 0.12) * (h - ft * 0.2) : s < fl ? ft : 0) + lift;
      const w = r * (0.25 + 0.03 * Math.sin(i * 0.31) + 0.02 * Math.sin(i * 0.17 + 1)) * Math.min(1, 0.35 + i / 6, 0.3 + (S - i) / 9);
      for (const k of [-1, 1]) pos.push(ca * s - sa * w * k, sa * s + ca * w * k, zz);
      if (i < S) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    part.add('mark', g, M);
  }

  /* ---------- Ruedas y frenos ---------- */
  function wheel(part, c, w, R) {
    const T = m4(c), k = R / 0.3, ri = 0.212 * k;
    /* Neumático slick: perfil muy redondo */
    const prof = []; for (let i = 0; i <= 26; i++) { const a = -PI * 0.5 + (i / 26) * PI, q = Math.abs(Math.sin(a)); prof.push([ri + (R - ri) * Math.pow(Math.cos(a), 0.62), Math.sin(a) * w * (0.86 + 0.14 * (1 - q))]); }
    prof.unshift([ri - 0.004, -w * 0.8]); prof.push([ri - 0.004, w * 0.8]);
    part.add('rubber', lathe(prof, 110), T);
    part.add('dark', lathe([[ri - 0.022, -w * 0.5], [ri - 0.006, -w * 0.72], [ri + 0.006, -w * 0.84], [ri + 0.006, -w * 0.78], [ri - 0.012, -w * 0.45], [ri - 0.015, 0], [ri - 0.012, w * 0.45], [ri + 0.006, w * 0.78], [ri + 0.006, w * 0.84], [ri - 0.006, w * 0.72], [ri - 0.022, w * 0.5], [ri - 0.026, 0], [ri - 0.022, -w * 0.5]], 110), T);
    /* Cinco pares de radios */
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const sh = new THREE.Shape(); sh.moveTo(0.028, s * 0.004); sh.lineTo(0.03, s * 0.019); sh.lineTo(ri - 0.02, s * 0.047 * k); sh.lineTo(ri - 0.018, s * 0.031 * k); sh.closePath();
      const g = plate(sh, 0.026, 0.004, 4);
      part.add('dark', g, m4(c, [0, 0, (i / 5) * PI * 2 + 0.3]));
    }
    part.add('dark', lathe([[0.012, -w * 0.75], [0.03, -w * 0.75], [0.036, -w * 0.3], [0.036, w * 0.3], [0.03, w * 0.75], [0.012, w * 0.75]], 40), T);
  }
  function disc(part, c, R, r, bob, mat, hub) {
    const s = new THREE.Shape(), n = 200;
    /* Canto ondulado, como los discos de carreras */
    for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2, q = R - 0.0028 * Math.pow(0.5 + 0.5 * Math.cos(a * 12), 3); i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); }
    s.holes.push(holeAt(0, 0, r));
    const rows = 4, N = 24;
    for (let i = 0; i < N; i++) for (let j = 0; j < rows; j++) { const a = ((i + j * 0.29) / N) * PI * 2, q = r + (R - r) * (0.2 + 0.2 * j); s.holes.push(holeAt(Math.cos(a) * q, Math.sin(a) * q, 0.0031 * R / 0.148)); }
    const g = plate(s, 0.0055, 0.0006, 9), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.3 + 0.5, p.getY(i) / 0.3 + 0.5);
    part.add(mat, g, m4(c));
    const car = ring(r - 0.004, r * 0.42);
    for (let i = 0; i < bob; i++) { const a = ((i + 0.5) / bob) * PI * 2, q = r * 0.7, h = new THREE.Path(); h.absellipse(Math.cos(a) * q, Math.sin(a) * q, r * 0.17, r * 0.125, 0, PI * 2, true, a); car.holes.push(h); }
    part.add(hub || 'black', plate(car, 0.006, 0.0008, 14), m4(c.clone().add(v(0, 0, 0.0015))));
    for (let i = 0; i < bob; i++) { const a = (i / bob) * PI * 2, b = c.clone().add(v(Math.cos(a) * r, Math.sin(a) * r, 0)); part.cyl('alu', b.clone().add(v(0, 0, -0.005)), b.clone().add(v(0, 0, 0.0062)), 0.0066, 0.0066, 20); }
  }

  /* ---------- La moto ---------- */
  function createBike() {
    boltN = 0;
    const M = mats(), out = [];
    const FA = v(0.63, 0.3, 0), RA = v(-0.62, 0.3, 0), FK = v(-0.39, 0.921, 0); /* ejes y dirección de la horquilla */
    /* Disco de freno: su dibujo radial es el que releva al iris */
    M.hub = new THREE.MeshStandardMaterial({ color: 0x141618, metalness: 0.2, roughness: 0.5, side: THREE.DoubleSide });
    M.disc = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.95, roughness: 0.3, side: THREE.DoubleSide, map: discTexture() });
    M.disc.emissiveMap = M.disc.map;
    const P = (name, x, y, z, ord, extra) => Part(name, Object.assign({ ex: v(x, y > 0.3 ? y * 0.8 : y, z), ord }, extra));
    const done = (p) => { const b = p.build(M); out.push(b); return b; };

    let p = P('rueda delantera', 0.5, 0.02, -0.02, 0.1, { pivot: FA.clone() }); wheel(p, FA, 0.05, 0.3); done(p);
    p = P('disco delantero', 0.5, 0.02, 0.38, 0.05, { pivot: FA.clone() }); disc(p, FA.clone().add(v(0, 0, 0.058)), 0.148, 0.078, 10, 'disc', 'hub');
    p.add('hub', lathe([[0, 0.071], [0.02, 0.071], [0.03, 0.067], [0.032, 0.058], [0.032, 0.05]], 48), m4(FA)); done(p);
    p = P('eje delantero', 0.5, 0.02, 0.62, 0.0);
    p.cyl('steel', FA.clone().add(v(0, 0, -0.115)), FA.clone().add(v(0, 0, 0.118)), 0.0105); bolt(p, FA.clone().add(v(0, 0, 0.118)), v(0, 0, 1), 0.017); done(p);

    p = P('pinza', 0.62, 0.3, 0.34, 0.12);
    { const c = FA.clone().add(v(-0.108, 0.075, 0.062)), rot = [0, 0, 0.98 + PI / 2];
      p.box('alu', c.x, c.y, c.z + 0.021, 0.115, 0.058, 0.024, rot, 0.006); p.box('alu', c.x, c.y, c.z - 0.02, 0.115, 0.058, 0.018, rot, 0.005);
      const d = v(Math.cos(rot[2]), Math.sin(rot[2])), nn = v(-d.y, d.x);
      for (const s of [-1, 1]) { const q = c.clone().addScaledVector(d, s * 0.024); p.cyl('dark', q.clone().add(v(0, 0, 0.03)), q.clone().add(v(0, 0, 0.037)), 0.0165); const e = c.clone().addScaledVector(d, s * 0.05); p.box('alu', e.x, e.y, e.z, 0.014, 0.05, 0.05, rot, 0.003); bolt(p, e.clone().addScaledVector(nn, s * 0.0).add(v(0, 0, 0.034)), v(0, 0, 1), 0.0058); }
      p.tube('black', [c.clone().add(v(-0.01, 0.03, 0.03)), c.clone().add(v(-0.06, 0.13, 0.05)), c.clone().add(v(-0.12, 0.3, 0.05)), c.clone().add(v(-0.13, 0.46, 0.03))], 0.0036, 40, 8); }
    done(p);

    for (const s of [1, -1]) {
      p = P(s > 0 ? 'horquilla derecha' : 'horquilla izquierda', 0.3, 0.3, s * 0.42, 0.2);
      const z = s * 0.098, at = (t) => FA.clone().addScaledVector(FK, t).add(v(0, 0, z));
      p.cyl('dark', at(-0.02), at(0.13), 0.0235, 0.027); p.cyl('steel', at(0.12), at(0.33), 0.0195); p.cyl('black', at(0.285), at(0.3), 0.0285);
      p.cyl('alu', at(0.3), at(0.66), 0.0265); p.cyl('dark', at(0.66), at(0.672), 0.021); p.cyl('steel', at(0.672), at(0.682), 0.009, 0.009, 6);
      p.box('dark', FA.x + 0.004, FA.y - 0.004, z, 0.062, 0.05, 0.034, [0, 0, 0], 0.008);
      bolt(p, FA.clone().add(v(0.019, -0.029, z)), v(0, -1, 0), 0.005); done(p);
    }
    p = P('tijas y semimanillares', 0.26, 0.56, 0, 0.26);
    { const at = (t, z) => FA.clone().addScaledVector(FK, t).add(v(0, 0, z)), rz = 0.4;
      for (const [t, h] of [[0.47, 0.034], [0.625, 0.022]]) { const c = at(t, 0).add(v(-0.012, 0, 0)); p.box('alu', c.x, c.y, 0, 0.07, h, 0.262, [0, 0, rz], 0.007); for (const s of [-1, 1]) { const b = at(t, s * 0.128); p.cyl('alu', b.clone().addScaledVector(FK, -h / 2), b.clone().addScaledVector(FK, h / 2), 0.034); bolt(p, at(t, s * 0.098).add(v(0.036 * 0.92, 0.036 * 0.39, 0)), v(0.92, 0.39, 0), 0.0046); } }
      p.cyl('steel', at(0.43, 0).add(v(-0.03, -0.01, 0)), at(0.65, 0).add(v(-0.03, -0.01, 0)), 0.013);
      for (const s of [-1, 1]) {
        const a = at(0.585, s * 0.1), b = a.clone().add(v(-0.055, -0.03, s * 0.255));
        p.cyl('dark', a.clone().addScaledVector(FK, -0.014), a.clone().addScaledVector(FK, 0.014), 0.036); p.cyl('steel', a, b, 0.011);
        const d = b.clone().sub(a).normalize(), g0 = b.clone().addScaledVector(d, -0.125); p.cyl('rubber', g0, b.clone().addScaledVector(d, 0.004), 0.0165); p.cyl('dark', b, b.clone().addScaledVector(d, 0.02), 0.0145);
        p.cyl('black', g0.clone().addScaledVector(d, -0.03), g0, 0.021);
        p.tube('alu', [g0.clone().add(v(0.018, -0.004, 0)), g0.clone().addScaledVector(d, 0.04).add(v(0.05, -0.012, 0)), g0.clone().addScaledVector(d, 0.16).add(v(0.046, -0.02, 0))], 0.0045, 30, 10);
      }
      /* Cuadro de instrumentos */
      p.box('black', 0.452, 0.945, 0, 0.018, 0.074, 0.135, [0, 0, 0.62], 0.005); p.cyl('dark', v(0.4, 0.86, 0), v(0.45, 0.93, 0), 0.008); }
    done(p);
    p = P('guardabarros', 0.62, 0.3, 0, 0.16);
    { const g = lathe(Array.from({ length: 15 }, (_, i) => { const a = -1.22 + (i / 14) * 2.44; return [0.268 + 0.052 * Math.cos(a), 0.066 * Math.sin(a)]; }), 48, 2.45, 1.75), h = g.clone(); h.scale(0.988, 0.988, 0.97);
      const mm = m4(FA); p.add('white', g, mm); p.add('black', h, mm); }
    done(p);

    /* Chasis de doble viga */
    p = P('chasis', 0, 0.62, 0, 0.45);
    { const s = spline([[0.43, 0.835], [0.375, 0.87], [0.2, 0.825], [0.02, 0.735], [-0.12, 0.62], [-0.185, 0.5], [-0.195, 0.36], [-0.15, 0.325], [-0.112, 0.37], [-0.1, 0.48], [-0.03, 0.59], [0.12, 0.675], [0.28, 0.715], [0.405, 0.72]]);
      s.holes.push(holeAt(-0.145, 0.425, 0.017), holeAt(0.05, 0.695, 0.02), holeAt(0.125, 0.735, 0.017), holeAt(-0.03, 0.645, 0.018));
      for (const k of [-1, 1]) {
        const g = plate(s, 0.036, 0.007, 44); g.translate(0, 0, k * 0.118); const q = g.attributes.position;
        for (let i = 0; i < q.count; i++) { const t = THREE.MathUtils.smoothstep(q.getX(i), 0.1, 0.42); q.setZ(i, q.getZ(i) * (1 - 0.62 * t)); }
        g.computeVertexNormals(); p.add('alu', g);
        for (const [x, y] of [[-0.155, 0.36], [-0.15, 0.51], [0.0, 0.625]]) bolt(p, v(x, y, k * 0.136), v(0, 0, k), 0.0065, true, 'dark');
      }
      const at = (t) => FA.clone().addScaledVector(FK, t).add(v(-0.03, -0.01, 0)); p.cyl('alu', at(0.45), at(0.61), 0.03);
      p.cyl('alu', v(-0.17, 0.47, -0.11), v(-0.17, 0.47, 0.11), 0.018); p.cyl('alu', v(-0.17, 0.345, -0.11), v(-0.17, 0.345, 0.11), 0.014); }
    done(p);
    p = P('subchasis', -0.48, 0.56, 0, 0.5);
    for (const k of [-1, 1]) { p.tube('dark', [v(-0.1, 0.66, k * 0.1), v(-0.3, 0.755, k * 0.075), v(-0.56, 0.86, k * 0.045)], 0.0095, 30, 12); p.tube('dark', [v(-0.17, 0.52, k * 0.1), v(-0.32, 0.67, k * 0.08), v(-0.45, 0.808, k * 0.058)], 0.008, 30, 12); bolt(p, v(-0.1, 0.66, k * 0.11), v(0, 0, k), 0.0055); }
    p.cyl('dark', v(-0.56, 0.86, -0.045), v(-0.56, 0.86, 0.045), 0.0095); p.cyl('dark', v(-0.3, 0.755, -0.075), v(-0.3, 0.755, 0.075), 0.007); done(p);

    /* Motor monocilíndrico */
    p = P('cárter', 0, -0.02, 0, 0.7);
    p.add('cast', loft([[0.255, 0.33, 0.03, 0.03, 0.05, 3.4], [0.235, 0.33, 0.082, 0.082, 0.082], [0.14, 0.345, 0.102, 0.108, 0.098], [0.0, 0.365, 0.1, 0.12, 0.1], [-0.09, 0.385, 0.08, 0.095, 0.09], [-0.125, 0.39, 0.03, 0.04, 0.05]], 40, 44));
    p.add('cast', plate(spline([[0.25, 0.33], [0.2, 0.43], [0.06, 0.475], [-0.08, 0.46], [-0.125, 0.39], [-0.08, 0.29], [0.04, 0.24], [0.2, 0.245]]), 0.012, 0.003, 20));
    for (const [x, y] of [[0.225, 0.4], [0.04, 0.466], [-0.1, 0.44], [-0.05, 0.27], [0.12, 0.242]]) p.cyl('steel', v(x, y, -0.02), v(x, y, 0.02), 0.0062, 0.0062, 6);
    for (let i = 0; i < 5; i++) p.box('cast', 0.075 + i * 0.024, 0.252, 0, 0.006, 0.03, 0.15, [0, 0, 0], 0.0015);
    done(p);
    const CC = v(0.0, 0.375, 0);
    const cover = P('tapa de embrague', 0.02, -0.06, 0.62, 0.55);
    cover.add('dark', lathe([[0, 0.142], [0.03, 0.142], [0.034, 0.139], [0.066, 0.137], [0.074, 0.131], [0.078, 0.112], [0.092, 0.11], [0.094, 0.107], [0.094, 0.095]], 80), m4(CC));
    cover.add('alu', lathe([[0.02, 0.1435], [0.026, 0.1445], [0.029, 0.1425]], 60), m4(CC));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.2; cover.cyl('dark', v(CC.x + Math.cos(a) * 0.0885, CC.y + Math.sin(a) * 0.0885, 0.095), v(CC.x + Math.cos(a) * 0.0885, CC.y + Math.sin(a) * 0.0885, 0.1125), 0.0105); bolt(cover, v(CC.x + Math.cos(a) * 0.0885, CC.y + Math.sin(a) * 0.0885, 0.1125), v(0, 0, 1), 0.0058); }
    done(cover);
    p = P('embrague', 0.02, -0.04, 0.4, 0.6);
    p.add('alu', lathe([[0.01, 0.092], [0.062, 0.092], [0.066, 0.088], [0.066, 0.05], [0.01, 0.05]], 60), m4(CC));
    for (let i = 0; i < 6; i++) p.add(i % 2 ? 'copper' : 'steel', lathe([[0.03, 0.054 + i * 0.006], [0.071, 0.054 + i * 0.006], [0.071, 0.057 + i * 0.006], [0.03, 0.057 + i * 0.006]], 60), m4(CC));
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; bolt(p, v(CC.x + Math.cos(a) * 0.036, CC.y + Math.sin(a) * 0.036, 0.092), v(0, 0, 1), 0.0052, false); } done(p);
    p = P('alternador', 0.06, -0.06, -0.46, 0.55);
    p.add('dark', lathe([[0, -0.135], [0.05, -0.134], [0.058, -0.126], [0.062, -0.1], [0.07, -0.098], [0.07, -0.09]].reverse(), 60), m4(v(0.15, 0.34, 0)));
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; bolt(p, v(0.15 + Math.cos(a) * 0.066, 0.34 + Math.sin(a) * 0.066, -0.099), v(0, 0, -1), 0.005); } done(p);

    const UPc = v(0.27, 0.963, 0), B0 = v(0.135, 0.43, 0), up = (t) => B0.clone().addScaledVector(UPc, t), rz = -0.273;
    p = P('cilindro', 0.16, 0.2, 0, 0.62);
    p.cyl('cast', up(0.02), up(0.115), 0.056, 0.056, 48); for (let i = 0; i < 7; i++) { const c = up(0.03 + i * 0.0125); p.box('cast', c.x, c.y, 0, 0.128, 0.0045, 0.132, [0, 0, rz], 0.0016); }
    { const c = up(0.12); p.box('alu', c.x, c.y, 0, 0.13, 0.009, 0.134, [0, 0, rz], 0.002); } p.cyl('black', up(0.1), up(0.1255), 0.0385, 0.0385, 48); done(p);
    p = P('pistón y biela', 0.105, 0.02, 0, 0.66);
    p.cyl('steel', up(0.055), up(0.1), 0.037, 0.037, 48); for (const t of [0.088, 0.0935]) p.cyl('black', up(t), up(t + 0.0014), 0.0373, 0.0373, 48);
    { const c = up(0.0); p.box('steel', c.x, c.y, 0, 0.018, 0.12, 0.012, [0, 0, rz], 0.004); const e = up(-0.065); p.cyl('steel', e.clone().add(v(0, 0, -0.011)), e.clone().add(v(0, 0, 0.011)), 0.025); p.cyl('black', e.clone().add(v(0, 0, -0.0115)), e.clone().add(v(0, 0, 0.0115)), 0.016); } done(p);
    p = P('culata', 0.22, 0.37, 0, 0.58);
    { const c = up(0.168); p.box('cast', c.x, c.y, 0, 0.135, 0.082, 0.15, [0, 0, rz], 0.01); const e = up(0.205); p.box('cast', e.x, e.y, 0, 0.15, 0.01, 0.165, [0, 0, rz], 0.003);
      for (const k of [-1, 1]) { const f = up(0.165).add(v(k * 0.0, 0, 0)); p.cyl('cast', f.clone().add(v(0, 0, k * 0.07)), f.clone().add(v(0, 0, k * 0.084)), 0.018); }
      p.cyl('dark', up(0.165).add(v(0.05, -0.014, 0)), up(0.165).add(v(0.1, -0.03, 0)), 0.024); p.cyl('black', up(0.17).add(v(-0.05, 0.014, 0)), up(0.18).add(v(-0.12, 0.05, 0)), 0.024); } done(p);
    p = P('tapa de balancines', 0.3, 0.56, 0, 0.52);
    { const c = up(0.226); p.box('dark', c.x, c.y, 0, 0.132, 0.036, 0.15, [0, 0, rz], 0.012); for (const a of [-1, 1]) { const q = up(0.244).add(v(a * 0.03 * 0.963, -a * 0.03 * 0.27, 0)); p.cyl('dark', q.clone().add(v(0, 0, -0.07)), q.clone().add(v(0, 0, 0.07)), 0.022, 0.022, 30); for (const k of [-1, 1]) bolt(p, up(0.244).add(v(a * 0.057, -a * 0.016, k * 0.056)), UPc.clone(), 0.0046); } } done(p);

    p = P('radiador', 0.56, 0.06, 0, 0.35);
    { const R0 = v(0.375, 0.565, 0), rr = [0, 0, 0.3]; p.box('black', R0.x, R0.y, 0, 0.026, 0.235, 0.27, rr, 0.003);
      for (let i = 0; i < 26; i++) { const t = -0.105 + i * 0.0084; p.box('dark', R0.x - Math.sin(0.3) * t + 0.0135, R0.y + Math.cos(0.3) * t, 0, 0.004, 0.0024, 0.262, rr, 0.0006); }
      for (const k of [-1, 1]) p.box('alu', R0.x, R0.y, k * 0.146, 0.034, 0.24, 0.028, rr, 0.009);
      p.tube('black', [v(0.36, 0.67, 0.14), v(0.3, 0.7, 0.12), v(0.22, 0.665, 0.085)], 0.0125, 30, 14); p.tube('black', [v(0.4, 0.46, 0.14), v(0.33, 0.4, 0.135), v(0.24, 0.38, 0.09)], 0.0125, 30, 14); } done(p);
    p = P('escape', 0.12, -0.12, 0.5, 0.4);
    p.tube('ti', [v(0.285, 0.565, 0.0), v(0.335, 0.5, 0.012), v(0.33, 0.33, 0.04), v(0.255, 0.2, 0.06), v(0.05, 0.165, 0.085), v(-0.14, 0.2, 0.128), v(-0.29, 0.32, 0.168), v(-0.36, 0.395, 0.18)], 0.0195, 130, 22);
    { const a = v(-0.34, 0.375, 0.177), b = v(-0.7, 0.62, 0.196), d = b.clone().sub(a).normalize(); const L = a.distanceTo(b), t = (x) => a.clone().addScaledVector(d, x * L);
      p.cyl('ti', t(0), t(0.13), 0.022, 0.044, 40); p.cyl('ti', t(0.13), t(0.88), 0.044, 0.047, 48); p.cyl('black', t(0.88), t(0.97), 0.0485, 0.036, 48); p.cyl('steel', t(0.96), t(1), 0.024, 0.024, 40); p.cyl('black', t(0.985), t(1.002), 0.0215, 0.0215, 30); p.cyl('black', t(0.6), t(0.63), 0.0485, 0.0485, 48);
      p.cyl('dark', t(0.615), v(-0.44, 0.79, 0.07), 0.006); } done(p);

    /* Tren trasero */
    p = P('basculante', -0.36, 0.0, -0.06, 0.42);
    { const s = spline([[-0.115, 0.455], [-0.2, 0.468], [-0.36, 0.42], [-0.56, 0.345], [-0.672, 0.335], [-0.7, 0.3], [-0.672, 0.268], [-0.56, 0.272], [-0.38, 0.315], [-0.2, 0.365], [-0.12, 0.385]]);
      s.holes.push(holeAt(-0.63, 0.3, 0.013)); const tri = spline([[-0.24, 0.415], [-0.34, 0.39], [-0.42, 0.355], [-0.34, 0.355], [-0.24, 0.385]]); s.holes.push(new THREE.Path(tri.getPoints().reverse()));
      for (const k of [-1, 1]) { p.add('alu', plate(s, 0.026, 0.006, 14), m4(v(0, 0, k * 0.098))); bolt(p, v(-0.145, 0.42, k * 0.111), v(0, 0, k), 0.012); p.box('dark', -0.662, 0.3, k * 0.113, 0.05, 0.036, 0.006, [0, 0, 0], 0.001); }
      p.box('alu', -0.225, 0.415, 0, 0.075, 0.05, 0.19, [0, 0, 0.12], 0.01); } done(p);
    p = P('amortiguador', -0.2, 0.36, 0.0, 0.48);
    { const a = v(-0.215, 0.44, 0), b = v(-0.118, 0.7, 0), d = b.clone().sub(a), L = d.length(); d.normalize(); const t = (x) => a.clone().addScaledVector(d, x * L), n = v(d.y, -d.x, 0), pts = [];
      for (let i = 0; i <= 150; i++) { const q = i / 150, an = q * PI * 2 * 7; pts.push(t(0.16 + q * 0.5).addScaledVector(n, Math.cos(an) * 0.029).add(v(0, 0, Math.sin(an) * 0.029))); }
      p.tube('white', pts, 0.0052, 420, 10); p.cyl('steel', t(0.05), t(0.6), 0.0075); p.cyl('dark', t(0.55), t(0.95), 0.021); p.cyl('alu', t(0.66), t(0.7), 0.034); p.cyl('alu', t(0.12), t(0.155), 0.034);
      for (const x of [0, 1]) p.cyl('alu', t(x).add(v(0, 0, -0.016)), t(x).add(v(0, 0, 0.016)), 0.0155); p.cyl('dark', t(0.8).add(v(-0.05, 0.02, -0.05)), t(0.8).add(v(-0.05, 0.02, 0.04)), 0.0155); } done(p);
    p = P('rueda trasera', -0.62, 0.02, 0.0, 0.3, { pivot: RA.clone() }); wheel(p, RA, 0.062, 0.303); done(p);
    p = P('disco trasero', -0.62, 0.02, 0.32, 0.26, { pivot: RA.clone() }); disc(p, RA.clone().add(v(0, 0, 0.066)), 0.095, 0.064, 6, 'steel'); done(p);
    p = P('corona', -0.62, 0.02, -0.34, 0.26, { pivot: RA.clone() });
    { const s = new THREE.Shape(), n = 36; for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * PI * 2, q = [0.1, 0.107, 0.107, 0.1][i % 4]; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } s.holes.push(holeAt(0, 0, 0.03));
      for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * PI * 2; s.holes.push(holeAt(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.018)); }
      p.add('alu', plate(s, 0.006, 0.0008, 12), m4(RA.clone().add(v(0, 0, -0.08)))); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; bolt(p, RA.clone().add(v(Math.cos(a) * 0.045, Math.sin(a) * 0.045, -0.083)), v(0, 0, -1), 0.0055); } } done(p);
    p = P('cadena', -0.3, -0.1, -0.52, 0.22);
    { const c0 = v(-0.075, 0.4, -0.08), c1 = v(-0.62, 0.3, -0.08), r0 = 0.034, r1 = 0.104, L = c0.distanceTo(c1), th = Math.atan2(c1.y - c0.y, c1.x - c0.x), al = Math.acos((r0 - r1) / L), pts = [];
      const arc = (c, r, a, b) => { for (let i = 0; i <= 30; i++) { const q = a + (b - a) * i / 30; pts.push(v(c.x + Math.cos(q) * r, c.y + Math.sin(q) * r, c.z)); } };
      arc(c0, r0, th - al + PI * 2, th + al); arc(c1, r1, th + al, th - al); pts.push(pts[0].clone());
      const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i])); const N = 116, S = path.getSpacedPoints(N);
      for (let i = 0; i < N; i++) { const a = S[i], b = S[i + 1], d = b.clone().sub(a), an = Math.atan2(d.y, d.x), o = i % 2 ? 0.0052 : 0.0034; for (const k of [-1, 1]) p.box('steel', (a.x + b.x) / 2, (a.y + b.y) / 2, a.z + k * o, d.length() * 1.35, 0.0088, 0.0016, [0, 0, an], 0.0004); p.cyl('dark', a.clone().add(v(0, 0, -0.004)), a.clone().add(v(0, 0, 0.004)), 0.0036, 0.0036, 8); } } done(p);
    p = P('eje trasero', -0.62, 0.02, 0.58, 0.18); p.cyl('steel', RA.clone().add(v(0, 0, -0.12)), RA.clone().add(v(0, 0, 0.12)), 0.011); bolt(p, RA.clone().add(v(0, 0, 0.12)), v(0, 0, 1), 0.017); done(p);

    /* Carrocería y electrónica */
    p = P('depósito', 0.04, 1.02, 0, 0.36);
    p.add('white', loft([[0.4, 0.865, 0.012, 0.012, 0.03, 2.5], [0.375, 0.872, 0.055, 0.05, 0.085], [0.27, 0.88, 0.098, 0.075, 0.135], [0.12, 0.872, 0.108, 0.1, 0.148], [-0.02, 0.84, 0.095, 0.105, 0.118], [-0.105, 0.8, 0.06, 0.07, 0.085], [-0.125, 0.79, 0.015, 0.02, 0.05]], 54, 56));
    p.add('dark', lathe([[0, 0.012], [0.026, 0.012], [0.032, 0.008], [0.034, 0]], 48), m4(v(0.19, 0.9815, 0), [-PI / 2, 0.06, 0])); done(p);
    p = P('colín', -0.46, 0.92, 0, 0.32);
    p.add('white', loft([[-0.12, 0.765, 0.012, 0.012, 0.09, 2.9], [-0.17, 0.772, 0.02, 0.022, 0.125], [-0.32, 0.81, 0.022, 0.03, 0.128], [-0.44, 0.868, 0.05, 0.05, 0.108], [-0.56, 0.925, 0.058, 0.048, 0.08], [-0.68, 0.975, 0.03, 0.028, 0.045], [-0.71, 0.985, 0.006, 0.006, 0.02]], 50, 48));
    p.box('seat', -0.27, 0.815, 0, 0.23, 0.022, 0.205, [0, 0, -0.25], 0.008); p.box('seat', -0.418, 0.905, 0, 0.022, 0.075, 0.17, [0, 0, 0.4], 0.008); done(p);
    p = P('caja de aire', -0.02, 0.8, 0, 0.4); p.add('black', loft([[0.3, 0.765, 0.02, 0.02, 0.04, 3.2], [0.27, 0.77, 0.05, 0.045, 0.085], [0.12, 0.77, 0.06, 0.055, 0.1], [0.0, 0.75, 0.05, 0.05, 0.095], [-0.04, 0.745, 0.015, 0.015, 0.05]], 30, 36)); done(p);
    p = P('centralita', -0.34, 0.7, 0.2, 0.34);
    p.box('dark', -0.3, 0.715, 0.0, 0.1, 0.028, 0.086, [0, 0, 0], 0.004); for (let i = 0; i < 6; i++) p.box('dark', -0.336 + i * 0.0145, 0.7305, 0, 0.005, 0.006, 0.074, [0, 0, 0], 0.001); p.box('black', -0.243, 0.715, 0, 0.02, 0.02, 0.064, [0, 0, 0], 0.002); for (const [x, z] of [[-0.342, 0.036], [-0.342, -0.036]]) bolt(p, v(x, 0.729, z), v(0, 1, 0), 0.0036); done(p);
    p = P('batería', -0.5, 0.64, -0.2, 0.34); p.box('black', -0.2, 0.66, 0, 0.07, 0.085, 0.1, [0, 0, 0], 0.005); for (const k of [-1, 1]) p.cyl('copper', v(-0.2, 0.7, k * 0.032), v(-0.2, 0.712, k * 0.032), 0.007); done(p);
    for (const k of [1, -1]) {
      p = P(k > 0 ? 'estribera derecha' : 'estribera izquierda', -0.14, -0.06, k * 0.36, 0.24);
      const s = spline([[-0.16, 0.5], [-0.19, 0.5], [-0.25, 0.42], [-0.262, 0.37], [-0.235, 0.355], [-0.205, 0.39], [-0.16, 0.455]]); s.holes.push(holeAt(-0.205, 0.44, 0.01));
      p.add('dark', plate(s, 0.009, 0.0018, 14), m4(v(0, 0, k * 0.152))); p.cyl('alu', v(-0.24, 0.375, k * 0.155), v(-0.24, 0.375, k * 0.235), 0.0105, 0.009, 24); bolt(p, v(-0.172, 0.482, k * 0.157), v(0, 0, k), 0.0056); p.tube('alu', [v(-0.225, 0.4, k * 0.165), v(-0.15, 0.365, k * 0.17), v(-0.09, 0.36, k * 0.172)], 0.005, 24, 10); p.cyl('alu', v(-0.09, 0.36, k * 0.17), v(-0.09, 0.36, k * 0.205), 0.0065); done(p);
    }
    p = P('caballete', -1.4, 0, 0, 0.9, { stand: true });
    for (const k of [-1, 1]) { p.tube('dark', [v(-0.6, 0.285, k * 0.15), v(-0.62, 0.17, k * 0.17), v(-0.66, 0.045, k * 0.18), v(-0.76, 0.022, k * 0.18), v(-1.04, 0.06, k * 0.16), v(-1.08, 0.065, k * 0.1), v(-1.08, 0.065, 0)], 0.0125, 60, 14); p.cyl('rubber', v(-0.66, 0.032, k * 0.2), v(-0.66, 0.032, k * 0.225), 0.032); p.box('black', -0.6, 0.285, k * 0.142, 0.05, 0.02, 0.03, [0, 0, 0], 0.004); } done(p);

    const root = new THREE.Group(); out.forEach((b) => root.add(b.g));
    const by = {}; out.forEach((b) => { by[b.name] = b; });
    /* Tornillo del primer plano, relativo al chasis */
    const focus = v(0.0, 0.625, 0.14).sub(by.chasis.home);
    return { root, parts: out, by, M, FA, focus };
  }

  /* Acero rectificado: estrías finas en círculo y, encima, el brillo radial que da la luz en un disco */
  function discTexture() {
    const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    x.fillStyle = '#b9bcc0'; x.fillRect(0, 0, n, n); x.translate(n / 2, n / 2);
    for (let i = 0; i < 2600; i++) { const a = r() * PI * 2, w = 0.002 + r() * 0.012, a0 = n * (0.22 + r() * 0.12), a1 = n * (0.36 + r() * 0.15), l = r(); x.fillStyle = l > 0.5 ? `rgba(255,255,255,${0.02 + r() * 0.08})` : `rgba(20,22,26,${0.02 + r() * 0.08})`; x.beginPath(); x.arc(0, 0, a0, a, a + w); x.arc(0, 0, a1, a + w, a, true); x.fill(); }
    for (let i = 0; i < 90; i++) { x.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; x.lineWidth = 1.5 + r() * 3; x.beginPath(); x.arc(0, 0, n * (0.26 + r() * 0.24), 0, PI * 2); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  window.HiloBox = { createBike, Part, mats, lathe, plate, rbox, spline, ring, wheel, bolt, v, m4 };
})();
