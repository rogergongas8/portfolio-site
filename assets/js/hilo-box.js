/* El despiece, 1: la moto. Una moto de circuito, modelada pieza a pieza en código.
   Cada pieza es un grupo independiente con tres posturas: montada, despiezada y ordenada en el suelo.
   Metros. Morro hacia +x, arriba +y, lado derecho +z. */
(function () {
  'use strict';
  const THREE = window.THREE;
  if (!THREE || !document.documentElement.classList.contains('hilo')) return;
  const V3 = THREE.Vector3, PI = Math.PI;
  const v = (x, y, z) => new V3(x, y, z || 0);

  /* ---------- Taller: piezas básicas ---------- */
  /* Texturas pintadas en un lienzo: nada que descargar */
  const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function tex(n, draw, rep, color) {
    const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const carbon = (x, n) => { const q = n / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const up = ((i + j) & 3) < 2, g = up ? x.createLinearGradient(i * q, 0, (i + 1) * q, 0) : x.createLinearGradient(0, j * q, 0, (j + 1) * q); g.addColorStop(0, up ? '#1d2023' : '#141619'); g.addColorStop(0.5, up ? '#2f3338' : '#1b1e21'); g.addColorStop(1, up ? '#1d2023' : '#141619'); x.fillStyle = g; x.fillRect(i * q, j * q, q, q); } };
  const grain = (lo, hi, dots) => (x, n) => { const r = rnd(7), d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const g = lo + r() * (hi - lo); d.data.set([g, g, g, 255], i * 4); } x.putImageData(d, 0, 0); for (let i = 0; i < dots; i++) { const g = lo + r() * (hi - lo); x.fillStyle = `rgba(${g},${g},${g},.5)`; x.beginPath(); x.arc(r() * n, r() * n, 1 + r() * 3, 0, 7); x.fill(); } };
  const brushed = (x, n) => { const r = rnd(5); x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { const g = 90 + r() * 130 | 0; x.fillStyle = `rgba(${g},${g},${g},.22)`; x.fillRect(r() * n - n * 0.3, r() * n, n * (0.3 + r()), 1); } };
  /* Rotulación: dorsal, laterales y flanco del neumático */
  function sign(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  const F = (px, st) => `${st || ''} 800 ${px}px Archivo, system-ui, sans-serif`;

  /* Decoración: una sola lámina proyectada de lado, para que las franjas sigan de un panel al siguiente.
     Arriba el costado derecho, abajo el izquierdo con los textos girados. Se dibuja en metros. */
  const LX = -0.92, LW = 1.7, LY = 0.05, LH = 1.1;
  function livery() {
    const n = window.innerWidth < 768 ? 1536 : 3072, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
    for (const k of [1, -1]) {
      x.save(); x.beginPath(); x.rect(0, k > 0 ? 0 : n / 2, n, n / 2); x.clip();
      x.setTransform(n / LW, 0, 0, -n / 2 / LH, -LX * n / LW, (k > 0 ? n / 2 : n) + LY * n / 2 / LH);
      x.fillStyle = '#e6e8ea'; x.fillRect(-1, 0, 2.2, 1.4);
      const band = (d) => { x.beginPath(); x.moveTo(0.85, 0.672 + d); x.bezierCurveTo(0.66, 0.655 + d, 0.5, 0.53 + d, 0.28, 0.415 + d); x.bezierCurveTo(0.1, 0.325 + d, -0.1, 0.29 + d, -0.5, 0.262 + d); x.lineTo(-0.5, 0); x.lineTo(0.85, 0); x.closePath(); };
      const tail = (d) => { x.beginPath(); x.moveTo(0.35, 0.775 + d); x.bezierCurveTo(0.15, 0.715 + d, 0, 0.69 + d, -0.2, 0.672 + d); x.bezierCurveTo(-0.42, 0.69 + d, -0.6, 0.768 + d, -0.92, 0.862 + d); x.lineTo(-0.92, 0.45); x.lineTo(-0.16, 0.45); x.lineTo(-0.1, 0.64); x.lineTo(0.17, 0.65); x.lineTo(0.35, 0.735); x.closePath(); };
      x.fillStyle = '#c3c8cc'; x.beginPath(); x.moveTo(0.8, 0.745); x.bezierCurveTo(0.62, 0.72, 0.46, 0.6, 0.28, 0.5); x.bezierCurveTo(0.16, 0.44, 0.02, 0.41, -0.16, 0.395); x.lineTo(-0.16, 0.375); x.bezierCurveTo(0.02, 0.388, 0.16, 0.41, 0.28, 0.465); x.bezierCurveTo(0.46, 0.565, 0.62, 0.7, 0.8, 0.73); x.fill();
      for (const [d, f] of [[0.026, '#15181b'], [0.0215, '#e6e8ea'], [0.014, '#ff4a12'], [0, '#15181b']]) { x.fillStyle = f; band(d); x.fill(); }
      for (const [d, f] of [[0.011, '#ff4a12'], [0, '#15181b']]) { x.fillStyle = f; tail(d); x.fill(); }
      const txt = (t, px, py, h, rot, fill, sp, st) => { x.save(); x.translate(px, py); x.rotate(rot); x.scale(k * h / 100, -h / 100); x.fillStyle = fill; x.font = F(100, st); x.letterSpacing = (sp || 0) + 'px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 0); x.restore(); };
      txt('LARAVEL   VUE   PYTHON   SWIFT', 0.045, 0.236, 0.0255, 0.03, '#e6e8ea', 4);
      txt('ROGER GONZALBO', -0.675, 0.846, 0.019, -0.23, '#15181b', 3);
      x.restore();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function mats() {
    const M = (color, metalness, roughness, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness, roughness, side: THREE.DoubleSide }, extra));
    const coat = (color, roughness, extra) => new THREE.MeshPhysicalMaterial(Object.assign({ color, metalness: 0, roughness, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }, extra));
    const cast = tex(256, grain(96, 168, 500), 14), lines = tex(512, brushed, 16), tyre = tex(256, grain(110, 150, 200), 9), decal = { transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
    return {
      steel: M(0xD3D6D9, 1, 0.2), alu: M(0xB4B9BE, 1, 0.62, { roughnessMap: lines }), cast: M(0x7E848A, 0.85, 0.52, { bumpMap: cast, bumpScale: 0.6 }), dark: M(0x24272B, 0.8, 0.38),
      black: M(0x141618, 0.2, 0.5), rubber: M(0x141517, 0, 0.82, { bumpMap: tyre, bumpScale: 0.25 }), white: M(0xF4F5F5, 0.02, 0.26), seat: M(0x1B1D1F, 0, 0.95),
      paint: coat(0xffffff, 0.34, { map: livery() }), carbon: coat(0x8b8f94, 0.6, { map: tex(256, carbon, 22, true), clearcoat: 0.3, clearcoatRoughness: 0.35, specularIntensity: 0.5 }), gold: M(0xB08A45, 1, 0.3), mag: M(0x34383D, 0.9, 0.34),
      glass: new THREE.MeshPhysicalMaterial({ color: 0x1a1e22, metalness: 0, roughness: 0.3, transparent: true, opacity: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.25, side: THREE.DoubleSide, depthWrite: false }),
      ti: M(0xB3AAA2, 1, 0.26, { roughnessMap: lines, roughness: 0.45 }), blue: M(0x6E6C86, 1, 0.3), mark: M(0xFF4A12, 0, 0.5, { emissive: 0xFF4A12, emissiveIntensity: 0.18 }), copper: M(0xB87A55, 1, 0.35), rim: M(0xFF4A12, 0, 0.45),
      wall: M(0xffffff, 0, 0.7, Object.assign({ map: sign(4096, 128, (x, w, h) => { x.fillStyle = '#d9dcde'; x.textBaseline = 'middle'; x.font = F(92); for (let i = 0; i < 2; i++) { x.fillText('SLICK', w * (i / 2) + 60, h / 2 + 6); x.font = F(46); x.fillText('17″  RACING ONLY', w * (i / 2) + 460, h / 2 + 6); x.font = F(92); } }) }, decal))
    };
  }
  const NOCAST = new Set(['mark', 'rim', 'wall', 'glass']);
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
        /* La trama del carbono va en metros: cilindros y tornos traen coordenadas de 0 a 1 */
        if (mat === 'carbon' && /Lathe|Cylinder/.test(geo.type)) { geo.computeBoundingSphere(); const L = geo.boundingSphere.radius, u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L * (geo.type[0] === 'C' ? 1.2 : 1.6), u.getY(i) * L * (geo.type[0] === 'C' ? 2 : 0.55)); }
        if (mtx) g.applyMatrix4(mtx);
        if (mat === 'paint') { const q = g.attributes.position, u = new Float32Array(q.count * 2); for (let i = 0; i < q.count; i += 3) { const left = q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2) < 0; for (let j = i; j < i + 3; j++) { u[j * 2] = (q.getX(j) - LX) / LW; u[j * 2 + 1] = (left ? 0 : 0.5) + (q.getY(j) - LY) / LH / 2; } } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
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
          const mesh = new THREE.Mesh(geo, M[k]); mesh.castShadow = !NOCAST.has(k); mesh.receiveShadow = true; g.add(mesh);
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
  /* Normales suaves salvo en las aristas: sin esto las curvas fundidas se ven a facetas */
  function smooth(g, lim = 0.8) {
    const p = g.attributes.position, n = g.attributes.normal, map = new Map(), N = p.count, key = new Array(N), out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const k = Math.round(p.getX(i) * 2e4) + '_' + Math.round(p.getY(i) * 2e4) + '_' + Math.round(p.getZ(i) * 2e4); key[i] = k; const l = map.get(k); l ? l.push(i) : map.set(k, [i]); }
    for (let i = 0; i < N; i++) { const a = n.getX(i), b = n.getY(i), c = n.getZ(i); let x = 0, y = 0, z = 0; for (const j of map.get(key[i])) { const d = n.getX(j), e = n.getY(j), f = n.getZ(j); if (a * d + b * e + c * f > lim) { x += d; y += e; z += f; } } const L = Math.hypot(x, y, z) || 1; out[i * 3] = x / L; out[i * 3 + 1] = y / L; out[i * 3 + 2] = z / L; }
    g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
  }
  const plate = (shape, t, b, seg) => { const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.0004, t - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: seg || 24 }); g.translate(0, 0, -t / 2 + b); return g; };
  const spline = (pts) => { const s = new THREE.Shape(); const c = new THREE.CatmullRomCurve3(pts.map((p) => v(p[0], p[1])), true, 'centripetal').getPoints(pts.length * 7); c.forEach((p, i) => (i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y))); return s; };
  const holeAt = (x, y, r) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, PI * 2, true); return h; };
  const ring = (R, r) => { const s = new THREE.Shape(); s.absarc(0, 0, R, 0, PI * 2, false); if (r) s.holes.push(holeAt(0, 0, r)); return s; };
  const lathe = (pts, seg, a0, len) => { const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg || 72, a0 || 0, len || PI * 2); g.rotateX(PI / 2); return g; };

  /* Volumen por secciones: depósito, colín, cárter */
  function loft(secs, seg, rad) {
    const N = seg || 36, R = rad || 40, P = [], I = [], UV = [];
    const C = (k) => new THREE.CatmullRomCurve3(secs.map((s, i) => v(i, s[k], 0)));
    const curves = [0, 1, 2, 3, 4].map(C), n = secs[0][5] || 2.6;
    for (let i = 0; i <= N; i++) {
      const t = i / N, [x, y, up, dn, w] = curves.map((c) => c.getPoint(t).y);
      for (let j = 0; j < R; j++) {
        const a = (j / R) * PI * 2, sn = Math.sin(a), cs = Math.cos(a), f = (q) => Math.sign(q) * Math.pow(Math.abs(q), 2 / n);
        P.push(x, y + f(sn) * Math.max(0.0005, sn > 0 ? up : dn), f(cs) * Math.max(0.0005, w)); UV.push(x, (j < R / 2 ? j : R - j) / R * 2 * (w + up));
        if (i < N) { const k = i * R + j, q = i * R + (j + 1) % R; I.push(k, q, k + R, q, q + R, k + R); }
      }
    }
    for (const [i, dir] of [[0, 1], [N, -1]]) {
      const c = P.length / 3, b = i * R; let y = 0; for (let j = 0; j < R; j++) y += P[(b + j) * 3 + 1] / R;
      P.push(P[b * 3], y, 0); UV.push(0, 0); for (let j = 0; j < R; j++) dir > 0 ? I.push(c, b + (j + 1) % R, b + j) : I.push(c, b + j, b + (j + 1) % R);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    /* secciones de x decreciente: la cara mira hacia dentro, se le da la vuelta */
    if (secs[0][0] < secs[secs.length - 1][0]) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); }
    return g;
  }

  /* Chapa de carenado: una superficie que pasa por una malla de puntos, con grosor, canto y aberturas.
     s recorre las filas y t las columnas, de 0 a 1. open(s, t) dice qué trozos se quitan. */
  function sheet(rows) {
    const cr = (l) => new THREE.CatmullRomCurve3(l, false, 'centripetal'), across = rows.map(cr);
    const memo = new Map(), at = (s, t) => { let c = memo.get(t); if (!c) memo.set(t, c = cr(across.map((q) => q.getPoint(t)))); return c.getPoint(s); };
    const nor = (s, t) => { const e = 0.004, a = at(Math.min(1, s + e), t).sub(at(Math.max(0, s - e), t)), b = at(s, Math.min(1, t + e)).sub(at(s, Math.max(0, t - e))); return a.cross(b).normalize(); };
    return { at, nor };
  }
  function skin(part, rows, o) {
    const S = sheet(rows), nu = o.nu || 40, nv = o.nv || 40, th = o.th || 0.0026, sg = o.flip ? -1 : 1, open = o.open || (() => false);
    const A = [], N = []; for (let i = 0; i <= nu; i++) { A[i] = []; N[i] = []; for (let j = 0; j <= nv; j++) { const si = o.warp ? o.warp(i / nu, j / nv) : i / nu; A[i][j] = S.at(si, j / nv); N[i][j] = S.nor(si, j / nv).multiplyScalar(sg); } }
    const on = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && !open((i + 0.5) / nu, (j + 0.5) / nv);
    const mk = () => ({ p: [], n: [], u: [] }), outer = mk(), inner = mk(), edge = mk();
    const put = (g, i, j, d, n) => { const p = A[i][j], q = N[i][j], m = n || q; g.p.push(p.x + q.x * d, p.y + q.y * d, p.z + q.z * d); g.n.push(m.x, m.y, m.z); g.u.push(p.x + p.z * 0.4, p.y + p.z * 0.6); };
    const quad = (g, c, d, k) => { const w = (k > 0) === (sg > 0) ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; w.forEach((q) => put(g, c[q][0], c[q][1], d, k > 0 ? null : N[c[q][0]][c[q][1]].clone().negate())); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      if (!on(i, j)) continue; const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; quad(outer, c, th, 1); quad(inner, c, 0, -1);
      for (const [a, b, x, y] of [[c[0], c[1], 0, -1], [c[1], c[2], 1, 0], [c[2], c[3], 0, 1], [c[3], c[0], -1, 0]]) if (!on(i + x, j + y)) {
        const n = A[a[0]][a[1]].clone().sub(A[c[0][0] + (x > 0 ? 0 : x < 0 ? 1 : a[0] - i)]?.[c[0][1] + (y > 0 ? 0 : y < 0 ? 1 : a[1] - j)] || A[i][j]).normalize();
        for (const [q, d] of [[a, 0], [b, 0], [b, th], [a, 0], [b, th], [a, th]]) put(edge, q[0], q[1], d, n);
      }
    }
    const geo = (g) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); return b; };
    part.add(o.mat || 'paint', geo(outer)); part.add(o.in || 'black', geo(inner)); part.add(o.edge || 'black', geo(edge));
    /* Rotulación pegada a la misma superficie */
    part.decal = (mat, s0, s1, t0, t1, mirror) => {
      const n = 22, p = [], q = [], u = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const s = s0 + (s1 - s0) * i / n, t = t0 + (t1 - t0) * j / n, m = S.nor(s, t).multiplyScalar(sg), x = S.at(s, t).addScaledVector(m, th + 0.0008); p.push(x.x, x.y, x.z); q.push(m.x, m.y, m.z); u.push(mirror ? 1 - j / n : j / n, 1 - i / n); if (i < n && j < n) { const a = i * (n + 1) + j; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(I); part.add(mat, g);
    };
    part.fast = (s, t) => { const m = S.nor(s, t).multiplyScalar(sg), x = S.at(s, t).addScaledVector(m, th); part.cyl('dark', x.clone().addScaledVector(m, -0.001), x.clone().addScaledVector(m, 0.0022), 0.0085, 0.0078, 24); part.cyl('steel', x, x.clone().addScaledVector(m, 0.003), 0.0048, 0.0044, 18); };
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
    part.add('mag', lathe([[ri - 0.022, -w * 0.5], [ri - 0.006, -w * 0.72], [ri + 0.006, -w * 0.84], [ri + 0.006, -w * 0.78], [ri - 0.012, -w * 0.45], [ri - 0.015, 0], [ri - 0.012, w * 0.45], [ri + 0.006, w * 0.78], [ri + 0.006, w * 0.84], [ri - 0.006, w * 0.72], [ri - 0.022, w * 0.5], [ri - 0.026, 0], [ri - 0.022, -w * 0.5]], 110), T);
    for (const q of [-1, 1]) { const f = [[ri - 0.0055, q * (w * 0.722 + 0.0006)], [ri + 0.0015, q * (w * 0.79 + 0.0006)]]; part.add('rim', lathe(q > 0 ? f : f.reverse(), 110), T); }
    /* Letras en los dos flancos, siguiendo la curva del neumático */
    for (const k2 of [-1, 1]) {
      const pr = []; for (let i = 0; i <= 8; i++) { const q = 0.36 + i * 0.036, cs = Math.pow(q, 1 / 0.62), sn = Math.sqrt(1 - cs * cs); pr.push([ri + (R - ri) * q, k2 * (sn * w * (0.86 + 0.14 * (1 - sn)) + 0.0007)]); }
      const g = lathe(k2 > 0 ? pr : pr.reverse(), 120); if (k2 > 0) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } else { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); }
      part.add('wall', g, T);
    }
    /* Seis radios finos, de magnesio forjado */
    for (let i = 0; i < 6; i++) {
      const sh = new THREE.Shape(), e = ri - 0.016; sh.moveTo(0.024, -0.017); sh.quadraticCurveTo(0.05, -0.0085, 0.085, -0.0078); sh.lineTo(e - 0.03, -0.0068); sh.quadraticCurveTo(e - 0.008, -0.0075, e, -0.019); sh.lineTo(e, 0.019); sh.quadraticCurveTo(e - 0.008, 0.0075, e - 0.03, 0.0068); sh.lineTo(0.085, 0.0078); sh.quadraticCurveTo(0.05, 0.0085, 0.024, 0.017); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.004, bevelOffset: -0.002, bevelSegments: 5, curveSegments: 12 }); g.translate(0, 0, -0.006);
      part.add('mag', smooth(g), m4(c, [0, 0, (i / 6) * PI * 2 + 0.3]));
    }
    part.add('mag', lathe([[0.012, -w * 0.75], [0.03, -w * 0.75], [0.036, -w * 0.3], [0.036, w * 0.3], [0.03, w * 0.75], [0.012, w * 0.75]], 48), T);
    part.cyl('steel', c.clone().add(v(Math.cos(0.93) * (ri - 0.05), Math.sin(0.93) * (ri - 0.05), 0.008)), c.clone().add(v(Math.cos(0.93) * (ri - 0.018), Math.sin(0.93) * (ri - 0.018), 0.002)), 0.0032, 0.0042, 14);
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
      p.cyl('gold', at(0.3), at(0.66), 0.0265); p.cyl('dark', at(0.3), at(0.318), 0.0288); p.cyl('dark', at(0.66), at(0.672), 0.021); p.cyl('steel', at(0.672), at(0.682), 0.009, 0.009, 6);
      p.box('dark', FA.x + 0.004, FA.y - 0.004, z, 0.062, 0.05, 0.034, [0, 0, 0], 0.008);
      bolt(p, FA.clone().add(v(0.019, -0.029, z)), v(0, -1, 0), 0.005); done(p);
    }
    p = P('tijas y semimanillares', 0.26, 0.56, 0, 0.26);
    { const at = (t, z) => FA.clone().addScaledVector(FK, t).add(v(0, 0, z)), rz = 0.4;
      for (const [t, h] of [[0.47, 0.034], [0.625, 0.022]]) { const c = at(t, 0).add(v(-0.012, 0, 0)); p.box('alu', c.x, c.y, 0, 0.07, h, 0.262, [0, 0, rz], 0.007); for (const s of [-1, 1]) { const b = at(t, s * 0.128); p.cyl('alu', b.clone().addScaledVector(FK, -h / 2), b.clone().addScaledVector(FK, h / 2), 0.034); bolt(p, at(t, s * 0.098).add(v(0.036 * 0.92, 0.036 * 0.39, 0)), v(0.92, 0.39, 0), 0.0046); } }
      p.cyl('steel', at(0.43, 0).add(v(-0.03, -0.01, 0)), at(0.65, 0).add(v(-0.03, -0.01, 0)), 0.013);
      for (const s of [-1, 1]) {
        const a = at(0.535, s * 0.1), b = a.clone().add(v(-0.085, -0.052, s * 0.215));
        p.cyl('dark', a.clone().addScaledVector(FK, -0.014), a.clone().addScaledVector(FK, 0.014), 0.036); p.cyl('steel', a, b, 0.011);
        const d = b.clone().sub(a).normalize(), g0 = b.clone().addScaledVector(d, -0.125); p.cyl('rubber', g0, b.clone().addScaledVector(d, 0.004), 0.0165); p.cyl('dark', b, b.clone().addScaledVector(d, 0.02), 0.0145);
        p.cyl('black', g0.clone().addScaledVector(d, -0.03), g0, 0.021);
        p.tube('alu', [g0.clone().add(v(0.018, -0.004, 0)), g0.clone().addScaledVector(d, 0.04).add(v(0.05, -0.012, 0)), g0.clone().addScaledVector(d, 0.16).add(v(0.046, -0.02, 0))], 0.0045, 30, 10);
      }
      /* Cuadro de instrumentos */
      p.box('black', 0.435, 0.905, 0, 0.016, 0.06, 0.118, [0, 0, 0.7], 0.005); p.cyl('dark', v(0.385, 0.87, 0), v(0.43, 0.9, 0), 0.007); p.cyl('black', v(0.44, 0.835, 0.13), v(0.44, 0.872, 0.13), 0.0145, 0.0155, 28); p.cyl('dark', v(0.44, 0.87, 0.13), v(0.44, 0.877, 0.13), 0.0168, 0.0168, 28); }
    done(p);
    p = P('guardabarros', 0.62, 0.3, 0, 0.16);
    { const g = lathe(Array.from({ length: 15 }, (_, i) => { const a = -1.22 + (i / 14) * 2.44; return [0.268 + 0.052 * Math.cos(a), 0.066 * Math.sin(a)]; }), 48, 2.45, 1.75), h = g.clone(); h.scale(0.988, 0.988, 0.97);
      const mm = m4(FA); p.add('carbon', g, mm); p.add('black', h, mm); }
    done(p);

    /* Chasis de doble viga */
    p = P('chasis', 0, 0.62, 0, 0.45);
    { const poly = (l, rr) => { const h = new THREE.Shape(), n = l.length, V = l.map((q) => new THREE.Vector2(...q)); V.forEach((q, i) => { const a = V[(i + n - 1) % n].clone().sub(q), b = V[(i + 1) % n].clone().sub(q), d = Math.min(rr, a.length() * 0.45, b.length() * 0.45), A = q.clone().addScaledVector(a.normalize(), d), B = q.clone().addScaledVector(b.normalize(), d); i ? h.lineTo(A.x, A.y) : h.moveTo(A.x, A.y); h.quadraticCurveTo(q.x, q.y, B.x, B.y); }); h.closePath(); return h; };
      const s = poly([[0.425, 0.862], [0.35, 0.862], [0.27, 0.792], [0.08, 0.632], [-0.07, 0.548], [-0.19, 0.515], [-0.2, 0.33], [-0.135, 0.318], [-0.108, 0.39], [-0.09, 0.468], [0.0, 0.502], [0.1, 0.57], [0.3, 0.732], [0.41, 0.735]], 0.04);
      const taper = (x) => 1 - 0.52 * (x + 0.2) / 0.62; /* lineal: las caras siguen siendo planas */
      const pocket = poly([[0.335, 0.828], [0.27, 0.765], [0.09, 0.615], [0.05, 0.585], [0.1, 0.596], [0.29, 0.75], [0.345, 0.775]], 0.012);
      s.holes.push(holeAt(-0.152, 0.425, 0.016));
      for (const k of [-1, 1]) {
        const g = plate(s, 0.036, 0.007, 44); g.translate(0, 0, k * 0.118); const q = g.attributes.position;
        for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) * taper(q.getX(i)));
        p.add('alu', smooth(g, 0.96));
        const f = plate(pocket, 0.003, 0.0008, 20); f.translate(0, 0, k * 0.1362); const fq = f.attributes.position; for (let i = 0; i < fq.count; i++) fq.setZ(i, fq.getZ(i) * taper(fq.getX(i))); p.add('dark', f);
        for (const [x, y] of [[-0.165, 0.36], [-0.15, 0.485], [0.0, 0.54]]) bolt(p, v(x, y, k * 0.136 * taper(x)), v(0, 0, k), 0.0065, true, 'dark');
      }
      const at = (t) => FA.clone().addScaledVector(FK, t).add(v(-0.03, -0.01, 0)); p.cyl('alu', at(0.45), at(0.61), 0.03);
      p.cyl('alu', v(-0.17, 0.47, -0.11), v(-0.17, 0.47, 0.11), 0.018); p.cyl('alu', v(-0.17, 0.345, -0.11), v(-0.17, 0.345, 0.11), 0.014); }
    done(p);
    p = P('subchasis', -0.48, 0.56, 0, 0.5);
    for (const k of [-1, 1]) { p.tube('dark', [v(-0.1, 0.53, k * 0.1), v(-0.28, 0.635, k * 0.085), v(-0.58, 0.79, k * 0.045)], 0.0095, 30, 12); p.tube('dark', [v(-0.17, 0.48, k * 0.1), v(-0.3, 0.57, k * 0.08), v(-0.47, 0.7, k * 0.058)], 0.008, 30, 12); bolt(p, v(-0.1, 0.53, k * 0.128), v(0, 0, k), 0.0055); }
    p.cyl('dark', v(-0.58, 0.79, -0.045), v(-0.58, 0.79, 0.045), 0.0095); p.cyl('dark', v(-0.28, 0.635, -0.085), v(-0.28, 0.635, 0.085), 0.007); done(p);

    /* Motor monocilíndrico */
    p = P('cárter', 0, -0.02, 0, 0.7);
    { /* Dos semicárteres atornillados por la junta, con nervios y el alojamiento de cada eje */
      const body = [[0.252, 0.335], [0.235, 0.4], [0.185, 0.438], [0.08, 0.462], [-0.03, 0.47], [-0.11, 0.452], [-0.142, 0.4], [-0.125, 0.335], [-0.07, 0.285], [0.03, 0.252], [0.15, 0.25], [0.225, 0.278]], C0 = [0.055, 0.36];
      const grow = (k) => spline(body.map(([x, y]) => [C0[0] + (x - C0[0]) * k, C0[1] + (y - C0[1]) * k]));
      const slab = (k, z, t, b2) => { const g = new THREE.ExtrudeGeometry(grow(k), { depth: t - 2 * b2, bevelEnabled: true, bevelThickness: b2, bevelSize: b2, bevelOffset: -b2, bevelSegments: 5, curveSegments: 8 }); g.translate(0, 0, z - t / 2 + b2); p.add('cast', smooth(g)); };
      slab(0.93, 0, 0.17, 0.016); slab(1.0, 0, 0.018, 0.003); for (const k of [-1, 1]) { slab(0.8, k * 0.088, 0.026, 0.008); }
      const rim = grow(1).getPoints(); for (let i = 0; i < 11; i++) { const q = rim[Math.floor((i + 0.4) / 11 * rim.length)], x = C0[0] + (q.x - C0[0]) * 0.985, y = C0[1] + (q.y - C0[1]) * 0.985; p.cyl('cast', v(x, y, -0.02), v(x, y, 0.02), 0.0105, 0.0105, 24); bolt(p, v(x, y, 0.02), v(0, 0, 1), 0.0052, i % 3 === 0); }
      for (const k of [-1, 1]) for (const [x, y, r] of [[0.15, 0.34, 0.05], [-0.075, 0.4, 0.034]]) p.add('cast', lathe([[r * 0.5, 0.004], [r * 0.52, 0.012], [r * 0.9, 0.012], [r, 0.006], [r, -0.012]], 48), m4(v(x, y, k * 0.098), k < 0 ? [0, PI, 0] : [0, 0, 0]));
      for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const a = 0.25 + i * 0.5, x0 = 0.15 + Math.cos(a) * 0.05, y0 = 0.34 + Math.sin(a) * 0.05; p.box('cast', x0 + Math.cos(a) * 0.012, y0 + Math.sin(a) * 0.012, k * 0.099, 0.034, 0.005, 0.012, [0, 0, a], 0.0016); }
      for (let i = 0; i < 9; i++) p.box('cast', 0.0 + i * 0.021, 0.246 + Math.abs(i - 4) * 0.0012, 0, 0.0055, 0.03, 0.15, [0, 0, 0], 0.0018);
      p.cyl('dark', v(0.09, 0.45, 0.055), v(0.095, 0.482, 0.055), 0.016, 0.016, 28); p.cyl('alu', v(0.0953, 0.482, 0.055), v(0.096, 0.488, 0.055), 0.0135, 0.0125, 6);
      p.cyl('steel', v(0.04, 0.232, 0), v(0.04, 0.24, 0), 0.0105, 0.0105, 6);
      p.box('cast', 0.128, 0.455, 0, 0.14, 0.03, 0.135, [0, 0, -0.273], 0.006); }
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
      for (const k of [-1, 1]) for (const a of [-1, 1]) { const q = up(0.212).add(v(a * 0.056, -a * 0.016, k * 0.066)); p.cyl('cast', q.clone().addScaledVector(UPc, -0.075), q, 0.0105, 0.0105, 20); } for (let i = 0; i < 4; i++) { const q = up(0.14 + i * 0.013); p.box('cast', q.x, q.y, 0, 0.146, 0.0042, 0.158, [0, 0, rz], 0.0014); } p.cyl('black', up(0.17).add(v(0.01, 0, 0.082)), up(0.18).add(v(0.012, 0, 0.115)), 0.0105, 0.009, 20); p.tube('black', [up(0.18).add(v(0.012, 0, 0.112)), up(0.2).add(v(-0.01, 0.01, 0.13)), up(0.25).add(v(-0.06, 0.01, 0.11)), up(0.27).add(v(-0.13, 0, 0.07))], 0.0042, 40, 10); p.cyl('dark', up(0.165).add(v(0.05, -0.014, 0)), up(0.165).add(v(0.1, -0.03, 0)), 0.024); p.cyl('black', up(0.17).add(v(-0.05, 0.014, 0)), up(0.18).add(v(-0.12, 0.05, 0)), 0.024); } done(p);
    p = P('tapa de balancines', 0.3, 0.56, 0, 0.52);
    { const c = up(0.226); p.box('dark', c.x, c.y, 0, 0.132, 0.036, 0.15, [0, 0, rz], 0.012); for (const a of [-1, 1]) { const q = up(0.244).add(v(a * 0.03 * 0.963, -a * 0.03 * 0.27, 0)); p.cyl('dark', q.clone().add(v(0, 0, -0.07)), q.clone().add(v(0, 0, 0.07)), 0.022, 0.022, 30); for (const k of [-1, 1]) bolt(p, up(0.244).add(v(a * 0.057, -a * 0.016, k * 0.056)), UPc.clone(), 0.0046); } } done(p);

    p = P('radiador', 0.56, 0.06, 0, 0.35);
    { const R0 = v(0.375, 0.565, 0), rr = [0, 0, 0.3]; p.box('black', R0.x, R0.y, 0, 0.026, 0.235, 0.27, rr, 0.003);
      for (let i = 0; i < 26; i++) { const t = -0.105 + i * 0.0084; p.box('dark', R0.x - Math.sin(0.3) * t + 0.0135, R0.y + Math.cos(0.3) * t, 0, 0.004, 0.0024, 0.262, rr, 0.0006); }
      for (const k of [-1, 1]) p.box('alu', R0.x, R0.y, k * 0.146, 0.034, 0.24, 0.028, rr, 0.009);
      p.tube('black', [v(0.36, 0.67, 0.14), v(0.3, 0.7, 0.12), v(0.22, 0.665, 0.085)], 0.0125, 30, 14); p.tube('black', [v(0.4, 0.46, 0.14), v(0.33, 0.4, 0.135), v(0.24, 0.38, 0.09)], 0.0125, 30, 14); } done(p);
    p = P('escape', 0.12, -0.12, 0.5, 0.4);
    p.tube('ti', [v(0.285, 0.565, 0.0), v(0.335, 0.5, 0.012), v(0.33, 0.33, 0.04), v(0.255, 0.2, 0.06), v(0.05, 0.165, 0.085), v(-0.13, 0.17, 0.108), v(-0.25, 0.192, 0.125)], 0.0195, 130, 22);
    { const c = new THREE.CatmullRomCurve3([v(0.285, 0.565, 0.0), v(0.335, 0.5, 0.012), v(0.33, 0.33, 0.04), v(0.255, 0.2, 0.06), v(0.05, 0.165, 0.085), v(-0.13, 0.17, 0.108), v(-0.25, 0.192, 0.125)], false, 'centripetal'); for (const t of [0.05, 0.2, 0.33, 0.46, 0.62, 0.78, 0.9]) { const q = c.getPointAt(t), d = c.getTangentAt(t), g = new THREE.TorusGeometry(0.0195, 0.0016, 8, 40); p.add(t < 0.3 ? 'blue' : 'steel', g, new THREE.Matrix4().compose(q, aim(v(0, 0, 1), d), v(1, 1, 1))); } }
    { const a = v(-0.23, 0.188, 0.122), b = v(-0.47, 0.25, 0.158), d = b.clone().sub(a).normalize(); const L = a.distanceTo(b), t = (x) => a.clone().addScaledVector(d, x * L);
      p.cyl('ti', t(0), t(0.13), 0.022, 0.0370, 40); p.cyl('carbon', t(0.17), t(0.84), 0.0380, 0.0393, 56); p.cyl('ti', t(0.13), t(0.18), 0.0391, 0.0395, 56); p.cyl('ti', t(0.83), t(0.885), 0.0408, 0.0408, 56); for (let i = 0; i < 6; i++) { const w0 = i / 6 * PI * 2, n1 = v(-d.y, d.x, 0).normalize(), n2 = d.clone().cross(n1), o = n1.multiplyScalar(Math.cos(w0)).addScaledVector(n2, Math.sin(w0)); for (const e of [0.155, 0.857]) p.cyl('steel', t(e).addScaledVector(o, 0.0386), t(e).addScaledVector(o, 0.0424), 0.003, 0.0026, 12); } p.cyl('black', t(0.88), t(0.97), 0.0407, 0.0302, 48); p.cyl('steel', t(0.96), t(1), 0.0202, 0.0202, 40); p.cyl('black', t(0.985), t(1.002), 0.0181, 0.0181, 30); p.cyl('black', t(0.6), t(0.63), 0.0407, 0.0407, 48); } done(p);

    /* Tren trasero */
    p = P('basculante', -0.36, 0.0, -0.06, 0.42);
    { const s = spline([[-0.115, 0.458], [-0.2, 0.478], [-0.33, 0.492], [-0.41, 0.458], [-0.56, 0.372], [-0.665, 0.338], [-0.7, 0.3], [-0.672, 0.266], [-0.56, 0.262], [-0.38, 0.29], [-0.2, 0.348], [-0.12, 0.385]]);
      s.holes.push(holeAt(-0.63, 0.3, 0.013)); const tri = spline([[-0.255, 0.44], [-0.335, 0.455], [-0.4, 0.425], [-0.5, 0.36], [-0.46, 0.325], [-0.36, 0.335], [-0.26, 0.375]]); s.holes.push(new THREE.Path(tri.getPoints().reverse()));
      for (const k of [-1, 1]) { p.add('alu', smooth(plate(s, 0.026, 0.006, 14), 0.96), m4(v(0, 0, k * 0.098))); bolt(p, v(-0.145, 0.42, k * 0.111), v(0, 0, k), 0.012); p.box('dark', -0.662, 0.3, k * 0.113, 0.05, 0.036, 0.006, [0, 0, 0], 0.001); }
      p.box('alu', -0.225, 0.415, 0, 0.075, 0.05, 0.19, [0, 0, 0.12], 0.01); } done(p);
    p = P('amortiguador', -0.2, 0.36, 0.0, 0.48);
    { const a = v(-0.215, 0.44, 0), b = v(-0.135, 0.635, 0), d = b.clone().sub(a), L = d.length(); d.normalize(); const t = (x) => a.clone().addScaledVector(d, x * L), n = v(d.y, -d.x, 0), pts = [];
      for (let i = 0; i <= 150; i++) { const q = i / 150, an = q * PI * 2 * 7; pts.push(t(0.16 + q * 0.5).addScaledVector(n, Math.cos(an) * 0.029).add(v(0, 0, Math.sin(an) * 0.029))); }
      p.tube('white', pts, 0.0052, 420, 10); p.cyl('steel', t(0.05), t(0.6), 0.0075); p.cyl('dark', t(0.55), t(0.95), 0.021); p.cyl('alu', t(0.66), t(0.7), 0.034); p.cyl('alu', t(0.12), t(0.155), 0.034);
      for (const x of [0, 1]) p.cyl('alu', t(x).add(v(0, 0, -0.016)), t(x).add(v(0, 0, 0.016)), 0.0155); p.cyl('dark', t(0.8).add(v(-0.05, 0.02, -0.05)), t(0.8).add(v(-0.05, 0.02, 0.04)), 0.0155); } done(p);
    p = P('rueda trasera', -0.62, 0.02, 0.0, 0.3, { pivot: RA.clone() }); wheel(p, RA, 0.062, 0.303); done(p);
    p = P('disco trasero', -0.62, 0.02, 0.32, 0.26, { pivot: RA.clone() }); disc(p, RA.clone().add(v(0, 0, 0.066)), 0.095, 0.064, 6, 'steel'); done(p);
    p = P('pinza trasera', -0.62, -0.1, 0.5, 0.24);
    { const c = RA.clone().add(v(0.055, 0.082, 0.066)), r = [0, 0, -0.55]; p.box('dark', c.x, c.y, c.z + 0.016, 0.066, 0.038, 0.018, r, 0.005); p.box('dark', c.x, c.y, c.z - 0.015, 0.066, 0.038, 0.014, r, 0.004); p.box('alu', c.x + 0.036, c.y - 0.022, c.z, 0.012, 0.034, 0.042, r, 0.003); for (const k of [-1, 1]) bolt(p, c.clone().add(v(k * 0.022, -k * 0.0135, 0.025)), v(0, 0, 1), 0.0048); p.tube('black', [c.clone().add(v(0.03, 0.01, 0.02)), c.clone().add(v(0.12, 0.06, 0.035)), c.clone().add(v(0.27, 0.07, 0.04))], 0.0034, 30, 8); } done(p);
    p = P('corona', -0.62, 0.02, -0.34, 0.26, { pivot: RA.clone() });
    { const s = new THREE.Shape(), n = 36; for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * PI * 2, q = [0.1, 0.107, 0.107, 0.1][i % 4]; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } s.holes.push(holeAt(0, 0, 0.03));
      for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * PI * 2; s.holes.push(holeAt(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.018)); }
      p.add('alu', plate(s, 0.006, 0.0008, 12), m4(RA.clone().add(v(0, 0, -0.08)))); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; bolt(p, RA.clone().add(v(Math.cos(a) * 0.045, Math.sin(a) * 0.045, -0.083)), v(0, 0, -1), 0.0055); } } done(p);
    p = P('cadena', -0.3, -0.1, -0.52, 0.22);
    { const c0 = v(-0.075, 0.4, -0.08), c1 = v(-0.62, 0.3, -0.08), r0 = 0.034, r1 = 0.104, L = c0.distanceTo(c1), th = Math.atan2(c1.y - c0.y, c1.x - c0.x), al = Math.acos((r0 - r1) / L), pts = [];
      const arc = (c, r, a, b) => { for (let i = 0; i <= 30; i++) { const q = a + (b - a) * i / 30; pts.push(v(c.x + Math.cos(q) * r, c.y + Math.sin(q) * r, c.z)); } };
      arc(c0, r0, th - al + PI * 2, th + al); arc(c1, r1, th + al, th - al); pts.push(pts[0].clone());
      const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i])); const N = 116, S = path.getSpacedPoints(N);
      for (let i = 0; i < N; i++) { const a = S[i], b = S[i + 1], d = b.clone().sub(a), an = Math.atan2(d.y, d.x), o = i % 2 ? 0.0052 : 0.0034; for (const k of [-1, 1]) p.box(i % 2 ? 'gold' : 'steel', (a.x + b.x) / 2, (a.y + b.y) / 2, a.z + k * o, d.length() * 1.35, 0.0088, 0.0016, [0, 0, an], 0.0004); p.cyl('dark', a.clone().add(v(0, 0, -0.004)), a.clone().add(v(0, 0, 0.004)), 0.0036, 0.0036, 8); } } done(p);
    p = P('eje trasero', -0.62, 0.02, 0.58, 0.18); p.cyl('steel', RA.clone().add(v(0, 0, -0.12)), RA.clone().add(v(0, 0, 0.12)), 0.011); bolt(p, RA.clone().add(v(0, 0, 0.12)), v(0, 0, 1), 0.017); done(p);

    /* Carrocería y electrónica */
    p = P('depósito', 0.04, 1.02, 0, 0.36);
    p.add('paint', loft([[0.3, 0.768, 0.012, 0.012, 0.045, 3], [0.284, 0.767, 0.034, 0.036, 0.092], [0.2, 0.757, 0.062, 0.075, 0.134], [0.06, 0.747, 0.088, 0.098, 0.15], [-0.06, 0.747, 0.093, 0.092, 0.143], [-0.155, 0.742, 0.074, 0.07, 0.118], [-0.215, 0.722, 0.045, 0.045, 0.1], [-0.238, 0.705, 0.015, 0.02, 0.06]], 90, 84)); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; p.cyl('steel', v(0.05 + Math.cos(a) * 0.0285, 0.8435, Math.sin(a) * 0.0285), v(0.05 + Math.cos(a) * 0.0285, 0.846, Math.sin(a) * 0.0285), 0.0024, 0.0024, 10); }
    p.add('dark', lathe([[0, 0.012], [0.026, 0.012], [0.032, 0.008], [0.034, 0]], 48), m4(v(0.05, 0.835, 0), [-PI / 2, 0.06, 0])); done(p);
    p = P('colín', -0.46, 0.92, 0, 0.32);
    p.add('paint', loft([[-0.2, 0.655, 0.012, 0.02, 0.09, 3.2], [-0.235, 0.662, 0.022, 0.045, 0.118], [-0.35, 0.69, 0.022, 0.058, 0.124], [-0.455, 0.722, 0.025, 0.066, 0.118], [-0.505, 0.755, 0.05, 0.08, 0.112], [-0.54, 0.8, 0.103, 0.09, 0.104], [-0.63, 0.83, 0.075, 0.078, 0.086], [-0.75, 0.853, 0.04, 0.046, 0.058], [-0.86, 0.862, 0.014, 0.016, 0.028], [-0.885, 0.862, 0.005, 0.006, 0.014]], 80, 60));
    p.box('seat', -0.355, 0.716, 0, 0.22, 0.018, 0.2, [0, 0, -0.29], 0.008); p.box('seat', -0.513, 0.825, 0, 0.018, 0.085, 0.16, [0, 0, 0.36], 0.008); done(p);
    p = P('caja de aire', -0.02, 0.8, 0, 0.4); p.add('carbon', loft([[0.22, 0.73, 0.02, 0.02, 0.04, 3.2], [0.2, 0.73, 0.035, 0.035, 0.08], [0.08, 0.73, 0.05, 0.045, 0.095], [-0.03, 0.73, 0.045, 0.04, 0.09], [-0.06, 0.73, 0.015, 0.015, 0.05]], 30, 36)); done(p);
    p = P('centralita', -0.34, 0.7, 0.2, 0.34);
    p.box('dark', -0.3, 0.6, 0.0, 0.1, 0.028, 0.086, [0, 0, 0], 0.004); for (let i = 0; i < 6; i++) p.box('dark', -0.336 + i * 0.0145, 0.6155, 0, 0.005, 0.006, 0.074, [0, 0, 0], 0.001); p.box('black', -0.243, 0.6, 0, 0.02, 0.02, 0.064, [0, 0, 0], 0.002); for (const [x, z] of [[-0.342, 0.036], [-0.342, -0.036]]) bolt(p, v(x, 0.614, z), v(0, 1, 0), 0.0036); done(p);
    p = P('batería', -0.5, 0.64, -0.2, 0.34); p.box('black', -0.02, 0.59, 0, 0.07, 0.085, 0.1, [0, 0, 0], 0.005); for (const k of [-1, 1]) p.cyl('copper', v(-0.02, 0.63, k * 0.032), v(-0.02, 0.642, k * 0.032), 0.007); done(p);
    for (const k of [1, -1]) {
      p = P(k > 0 ? 'estribera derecha' : 'estribera izquierda', -0.14, -0.06, k * 0.36, 0.24);
      const s = spline([[-0.16, 0.5], [-0.19, 0.5], [-0.25, 0.42], [-0.262, 0.37], [-0.235, 0.355], [-0.205, 0.39], [-0.16, 0.455]]); s.holes.push(holeAt(-0.205, 0.44, 0.01));
      p.add('dark', plate(s, 0.009, 0.0018, 14), m4(v(0, 0, k * 0.152))); p.cyl('alu', v(-0.24, 0.375, k * 0.155), v(-0.24, 0.375, k * 0.235), 0.0105, 0.009, 24); bolt(p, v(-0.172, 0.482, k * 0.157), v(0, 0, k), 0.0056); p.tube('alu', [v(-0.225, 0.4, k * 0.165), v(-0.15, 0.365, k * 0.17), v(-0.09, 0.36, k * 0.172)], 0.005, 24, 10); p.cyl('alu', v(-0.09, 0.36, k * 0.17), v(-0.09, 0.36, k * 0.205), 0.0065); done(p);
    }
    /* Carenado: cuatro piezas. Es lo primero que se quita y lo último que se pone. */
    for (const k of [1, -1]) {
      p = P(k > 0 ? 'carenado derecho' : 'carenado izquierdo', 0, 0, 0, 0, { ex: k > 0 ? v(-1.42, 0.3, 0.6) : v(-1.3, 1.02, -0.5) });
      const z = (l) => l.map(([x, y, q]) => v(x, y, q * k));
      skin(p, [
        z([[0.59, 0.606, 0.135], [0.5, 0.643, 0.17], [0.39, 0.66, 0.189], [0.26, 0.64, 0.198], [0.1, 0.604, 0.196]]),
        z([[0.465, 0.49, 0.152], [0.405, 0.505, 0.187], [0.3, 0.511, 0.208], [0.15, 0.512, 0.215], [-0.02, 0.518, 0.203]]),
        z([[0.372, 0.385, 0.153], [0.325, 0.392, 0.19], [0.225, 0.402, 0.212], [0.06, 0.414, 0.218], [-0.135, 0.436, 0.2]]),
        z([[0.338, 0.27, 0.151], [0.29, 0.271, 0.187], [0.19, 0.275, 0.207], [0.02, 0.284, 0.212], [-0.18, 0.298, 0.198]]),
        z([[0.334, 0.186, 0.145], [0.285, 0.184, 0.18], [0.18, 0.181, 0.2], [-0.01, 0.179, 0.202], [-0.275, 0.176, 0.187]])
      ], { nu: 80, nv: 72, flip: k > 0 });
      for (const [a, b] of [[0.07, 0.42], [0.07, 0.92], [0.5, 0.06], [0.55, 0.95], [0.95, 0.08], [0.95, 0.94]]) p.fast(a, b);
      done(p);
    }
    p = P('quilla', 0, 0, 0, 0.03, { ex: v(0.1, -0.03, 0.85), upright: true });
    { const R = (x, y, z) => [v(x, y, z), v(x, y - (y - 0.105) * 0.45, z * 0.99), v(x, 0.122, z * 0.72), v(x, 0.104, 0), v(x, 0.122, -z * 0.72), v(x, y - (y - 0.105) * 0.45, -z * 0.99), v(x, y, -z)];
      skin(p, [R(0.33, 0.19, 0.141), R(0.283, 0.188, 0.177), R(0.18, 0.185, 0.198), R(-0.01, 0.183, 0.2), R(-0.27, 0.18, 0.185), R(-0.34, 0.17, 0.168)], { nu: 40, nv: 64 }); }
    done(p);
    p = P('cúpula', 0.6, 0.85, 0, 0.02, { ex: v(0.62, 0.42, 0), upright: true });
    { const R = (l) => { const a = l.map((q) => v(...q)); return a.concat(l.slice(0, -1).reverse().map(([x, y, z]) => v(x, y, -z))); };
      const rows = [R([[0.715, 0.648, 0.034], [0.735, 0.66, 0.04], [0.739, 0.675, 0.024], [0.74, 0.68, 0]]), R([[0.686, 0.633, 0.088], [0.712, 0.684, 0.094], [0.71, 0.73, 0.054], [0.708, 0.744, 0]]), R([[0.64, 0.621, 0.124], [0.662, 0.716, 0.134], [0.658, 0.788, 0.076], [0.655, 0.808, 0]]), R([[0.58, 0.614, 0.155], [0.592, 0.748, 0.165], [0.584, 0.852, 0.092], [0.579, 0.876, 0]]), R([[0.5, 0.616, 0.181], [0.504, 0.78, 0.184], [0.494, 0.926, 0.102], [0.486, 0.954, 0]]), R([[0.4, 0.624, 0.197], [0.4, 0.806, 0.19], [0.396, 0.992, 0.106], [0.386, 1.026, 0]])];
      /* Hueco para las manos: abierto por detrás y redondeado por delante */
      const clear = (s1, t) => s1 > 0.5 && Math.abs(t - 0.5) < 0.275, edge = (t) => 0.5 - Math.abs(t - 0.5), hands = (s1, t) => { const q = edge(t); return q > 0.025 && q < 1 / 6 && s1 > 0.66; };
      /* La malla se deforma para que su línea 0,66 sea el contorno del hueco: así el canto sale limpio */
      const warp = (g, t) => { const q = edge(t), e = Math.min(1, Math.abs(q - 0.09583) / 0.07083), s0 = q > 1 / 6 ? 0.76 - 0.1 * Math.min(1, (q - 1 / 6) / 0.0583) : 0.76 - 0.2 * Math.sqrt(1 - e * e); return g < 0.66 ? g / 0.66 * s0 : s0 + (g - 0.66) / 0.34 * (1 - s0); };
      skin(p, rows, { nu: 100, nv: 120, warp, mat: 'glass', in: 'glass', edge: 'glass', flip: true, open: (s1, t) => !clear(s1, t) });
      skin(p, rows, { nu: 100, nv: 120, warp, flip: true, open: (s1, t) => clear(s1, t) || hands(s1, t) });
      for (const k of [0.2, 0.8]) for (const q of [0.62, 0.9]) p.fast(q, k);
      for (const k of [-1, 1]) p.tube('dark', [v(0.41, 0.86, k * 0.04), v(0.48, 0.83, k * 0.05), v(0.56, 0.77, k * 0.07)], 0.006, 24, 10); }
    done(p);
    p = P('caballete', -1.4, 0, 0, 0.9, { stand: true });
    for (const k of [-1, 1]) { p.tube('dark', [v(-0.6, 0.285, k * 0.15), v(-0.62, 0.17, k * 0.17), v(-0.66, 0.045, k * 0.18), v(-0.76, 0.022, k * 0.18), v(-1.04, 0.06, k * 0.16), v(-1.08, 0.065, k * 0.1), v(-1.08, 0.065, 0)], 0.0125, 60, 14); p.cyl('rubber', v(-0.66, 0.032, k * 0.2), v(-0.66, 0.032, k * 0.225), 0.032); p.box('black', -0.6, 0.285, k * 0.142, 0.05, 0.02, 0.03, [0, 0, 0], 0.004); } done(p);

    const root = new THREE.Group(); out.forEach((b) => root.add(b.g));
    const by = {}; out.forEach((b) => { by[b.name] = b; });
    /* Tornillo del primer plano, relativo al chasis */
    const focus = v(0.0, 0.54, 0.117).sub(by.chasis.home);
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
