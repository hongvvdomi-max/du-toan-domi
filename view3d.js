// Khung nhìn 3D: dựng từ số liệu của model.js, mỗi đối tượng là một component Domi có mã và tag riêng.
'use strict';
const TAGS = [
  ['nha', 'Nhà và mái', '#b9bfc4'], ['pv', 'Tấm pin', '#1d3f73'], ['rail', 'Rail, khung đỡ', '#8f9aa3'], ['inv', 'Inverter', '#005bac'], ['tu', 'Tủ điện', '#ff6b00'],
  ['bess', 'Pin lưu trữ', '#6b7785'], ['vach', 'Vách thiết bị', '#cfc8ba'], ['truc', 'Hộp gen, ống xuống', '#8f9aa3'], ['at', 'Thang, lối đi rửa pin', SAFEC], ['mang', 'Máng cáp', '#a6b1b9'], ['dc', 'Cáp DC', LOOK.dc], ['grid', 'Cáp AC GRID', LOOK.grid], ['back', 'Cáp AC Backup', LOOK.back], ['ct', 'Cáp CT, BMS', LOOK.ct], ['pe', 'Tiếp địa', LOOK.pe], ['luoi', 'Công tơ, điện lưới', LOOK.luoi], ['nt', 'Đèn, nội thất', '#e8c26a'], ['nen', 'Ảnh nền, nhà bên', '#7d8f6b'], ['dat', 'Đường, vỉa hè, cổng', '#5d6468'], ['nb', 'Nhà xung quanh', '#b9b4a8'],
];

// Khung thiết kế có thể nằm ở cửa sổ riêng. Trình nghe sự kiện và phép tìm phần tử luôn chạy trên mọi cửa sổ đang mở.
const DOCS = [document], docL = [], docOn = (t, f, o) => { docL.push([t, f, o]); for (const d of DOCS) d.addEventListener(t, f, o); }, qsa = q => DOCS.flatMap(d => [...d.querySelectorAll(q)]), qs = q => { for (const d of DOCS) { const e = d.querySelector(q); if (e) return e; } return null; }, docNow = () => DOCS.find(d => d !== document && d.hasFocus()) ?? document, act = () => docNow().activeElement;
{ const f0 = requestAnimationFrame.bind(window), c0 = cancelAnimationFrame.bind(window), W = () => DOCS[1]?.defaultView; window.requestAnimationFrame = f => W() ? W().requestAnimationFrame(f) + 1e9 : f0(f); window.cancelAnimationFrame = i => i > 1e9 ? W()?.cancelAnimationFrame(i - 1e9) : c0(i); }      // cửa sổ chính bị che khuất thì 3D vẫn chạy
// 'map' là bản vẽ trên ảnh vệ tinh, do ban-do.js dựng. Các góc còn lại do View3D dựng.
const SCENES = [['map', 'Bản đồ'], ['dat', 'Tổng thể'], ['plan', 'Mặt bằng mái'], ['cat', 'Mặt cắt'], ['xray', 'Đường dây'], ['inv', 'Cụm inverter'], ['main', 'Tủ Tổng']];
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
let libs3; const load3 = () => libs3 ??= loadScript('three.min.js').then(() => loadScript('OrbitControls.js'));

function View3D(stage, on) {
  const coarse = matchMedia('(pointer:coarse)').matches;
  const T3 = THREE, V3 = (...a) => new T3.Vector3(...a), hex = h => new T3.Color(h).convertSRGBToLinear();
  const gl = new T3.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: false});
  gl.outputEncoding = T3.sRGBEncoding; gl.localClippingEnabled = true; gl.shadowMap.enabled = true; gl.shadowMap.type = T3.PCFSoftShadowMap;
  const canvas = gl.domElement, scene = new T3.Scene(), cam = new T3.PerspectiveCamera(32, 1, .1, 4000); cam.up.set(0, 0, 1);
  canvas.tabIndex = 0; canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-label', 'Mô hình 3D. Phím mũi tên để xoay, cộng trừ để phóng to thu nhỏ. Khi đã chọn một thiết bị, phím mũi tên dời thiết bị đó, phím Esc để thôi chọn.');
  stage.prepend(canvas); const labels = stage.querySelector('.v3-labels'), lead = stage.querySelector('.v3-lead path');
  const ctl = new T3.OrbitControls(cam, canvas); ctl.maxPolarAngle = Math.PI; ctl.minDistance = .3; ctl.maxDistance = 1500; ctl.mouseButtons.MIDDLE = T3.MOUSE.ROTATE; ctl.screenSpacePanning = true; ctl.addEventListener('change', () => draw());
  const sky = new T3.HemisphereLight(0xffffff, 0xcfd0cc, .8); scene.add(sky); const sun = new T3.DirectionalLight(0xfffaf2, .55); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
  let R, V, G, D = [], T = [], root, parts = {}, picks = [], sel = null, xray = false, hide = new Set(), mark = null, color, current = 'dat', labelMode = 1, shape = '', kind = 'dat', cutC = null, spot0, anim = 0, mapOn = false;

  // ----- Vật liệu -----
  const mats = {}, mat = (h, o = {}) => mats[h + JSON.stringify(o)] ??= new T3.MeshStandardMaterial({color: hex(h), roughness: .75, metalness: 0, ...o});
  const tex = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T3.RepeatWrapping; return t; };
  const cell = tex(256, 512, (g, w, h) => { g.fillStyle = '#dfe6ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#14305c'; g.fillRect(4, 4, w - 8, h - 8); g.strokeStyle = '#5f7fae'; g.lineWidth = 1.4; g.beginPath(); for (let i = 1; i < 6; i++) { const x = 4 + (w - 8) * i / 6; g.moveTo(x, 4); g.lineTo(x, h - 4); } for (let i = 1; i < 24; i++) { const y = 4 + (h - 8) * i / 24; g.moveTo(4, y); g.lineTo(w - 4, y); } g.stroke(); g.strokeStyle = '#c3d0e2'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, h / 2); g.lineTo(w - 4, h / 2); g.stroke(); });
  const ribs = tex(128, 8, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = i * 32; g.fillStyle = '#c9c9c9'; g.fillRect(x + 20, 0, 4, h); g.fillStyle = '#ececec'; g.fillRect(x + 8, 0, 3, h); } }, true);
  const tiles = tex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = -1; c < 5; c++) { const x = c * 32 + (r % 2) * 16, y = r * 32; const q = g.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, '#c8c8c8'); q.addColorStop(.4, '#fff'); q.addColorStop(1, '#d6d6d6'); g.fillStyle = q; g.fillRect(x, y, 32, 32); g.fillStyle = '#9d9d9d'; g.fillRect(x, y + 28, 32, 4); } }, true);
  const fade = tex(256, 256, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, w * .2, w / 2, w / 2, w / 2); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, w, w); }), shade = new T3.ShadowMaterial({opacity: .28, depthWrite: false}), ground = new T3.MeshStandardMaterial({color: hex('#d3d6d2'), roughness: 1, transparent: true, alphaMap: fade, depthWrite: false});
  const edgeMat = new T3.LineBasicMaterial({color: hex('#5b5348'), transparent: true, opacity: .55});
  const edgeSoft = new T3.LineBasicMaterial({color: hex('#5b5348'), transparent: true, opacity: .3, depthWrite: false});
  // ----- Khối cơ bản -----
  const box = (w, d, h, x = 0, y = 0, z = 0) => { const g = new T3.BoxGeometry(w, d, h); g.translate(x, y, z + h / 2); return g; };
  const quad = (p, uv) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p.flat(), 3)); if (uv) g.setAttribute('uv', new T3.Float32BufferAttribute(uv.flat(), 2)); const ix = []; for (let i = 1; i < p.length - 1; i++) ix.push(0, i, i + 1); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const add = (tag, geo, m, o = {}) => { const e = new T3.Mesh(geo, m); e.castShadow = o.cast !== false; e.receiveShadow = true; (o.to ?? group(tag)).add(e); if (o.edge) (o.to ?? group(tag)).add(new T3.LineSegments(new T3.EdgesGeometry(geo, 25), edgeMat)); return e; };
  const group = tag => { if (!parts[tag]) { parts[tag] = new T3.Group(); parts[tag].userData.tag = tag; root.add(parts[tag]); } return parts[tag]; };
  function many(tag, geo, m, list) {     // list: ma trận
    if (!list.length) return null; const e = new T3.InstancedMesh(geo, m, list.length); list.forEach((q, i) => e.setMatrixAt(i, q)); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; group(tag).add(e); return e;
  }
  const bar = (a, b, w, h, up = V3(0, 0, 1)) => { const A = V3(...a), B = V3(...b), x = B.clone().sub(A), len = x.length(); x.normalize(); const y = up.clone().cross(x); if (y.lengthSq() < 1e-6) y.set(0, 1, 0); y.normalize(); const z = x.clone().cross(y), m = new T3.Matrix4().makeBasis(x.multiplyScalar(len), y.multiplyScalar(w), z.multiplyScalar(h)); m.setPosition(A.add(B).multiplyScalar(.5)); return m; };
  const unit = new T3.BoxGeometry(1, 1, 1);
  function tube(paths, r, slim) {
    const pos = [], nor = [], ix = [], put = (g, m) => { const b = pos.length / 3; g.applyMatrix4(m); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) ix.push(i + b); g.dispose(); };
    const sg = slim ? 5 : 10; for (const pts of paths) pts.forEach((p, i) => { const P = V3(...p); put(new T3.SphereGeometry(r, sg, slim ? 4 : 8), new T3.Matrix4().setPosition(P)); if (!i) return; const Q = V3(...pts[i - 1]), d = P.clone().sub(Q), len = d.length(); if (len < 1e-5) return; const m = new T3.Matrix4().makeRotationFromQuaternion(new T3.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); m.setPosition(P.add(Q).multiplyScalar(.5)); put(new T3.CylinderGeometry(r, r, len, sg, 1), m); });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g;
  }

  // ----- Component Domi: gốc ở giữa đáy, mặt trước hướng ra khỏi tường (y âm) -----
  const textMat = {}, textPlate = (s, light) => textMat[s] ??= new T3.MeshBasicMaterial({transparent: true, map: tex(512, 128, (g, w, h) => { g.fillStyle = light ? '#ffffff' : '#222b31'; g.font = '700 84px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h / 2, w - 20); })});
  const plate = (to, s, w, z, y, light) => { const g = new T3.PlaneGeometry(w, w / 4); g.rotateX(Math.PI / 2); g.translate(0, y, z); const m = new T3.Mesh(g, textPlate(s, light)); to.add(m); };
  const lamp = (to, x, y, z, r, h) => { const g = new T3.CylinderGeometry(r, r, .012, 16); g.translate(x, y, z); add(0, g, mat(h, {roughness: .4}), {to}); };
  function component(q) {
    const o = new T3.Group(), [w, h, d] = q.w3, y0 = -d - .02;
    add(0, box(w * .8, .03, h * .12, 0, -.012, h * .7), mat('#2c3e50'), {to: o});
    if (q.kind === 'inv') {
      add(0, box(w, d, h, 0, -d / 2 - .02), mat('#005bac', {roughness: .5}), {to: o, edge: 1}); add(0, box(w * .95, .012, h * .95, 0, y0 - .006, h * .025), mat('#ffffff', {roughness: .45}), {to: o, edge: 1});
      add(0, box(w * .3, .008, h * .11, 0, y0 - .015, h * .52), mat('#11191e', {roughness: .2}), {to: o}); lamp(o, -.03, y0 - .012, h * .67, .006, '#51b75b'); lamp(o, 0, y0 - .012, h * .67, .006, '#50665a'); lamp(o, .03, y0 - .012, h * .67, .006, '#50665a');
      plate(o, 'INVERTER', w * .62, h * .82, y0 - .014);
      for (let i = 0; i < 6; i++) { const g = new T3.CylinderGeometry(.013, .013, .035, 12); g.rotateX(Math.PI / 2); g.translate(w * (-.32 + i * .128), -d * .55, -.0175); add(0, g, mat('#20262b'), {to: o}); }
    } else if (q.kind === 'cab') {
      add(0, box(w, d, h, 0, -d / 2 - .02), mat(LOOK.cab[q.id], {roughness: .5}), {to: o, edge: 1}); add(0, box(w * .94, .012, h * .94, 0, y0 - .006, h * .03), mat(LOOK.cab[q.id], {roughness: .45}), {to: o, edge: 1});
      ['#c62e32', '#e6ad20', '#149251'].forEach((c, i) => lamp(o, w * (-.2 + .2 * i), y0 - .016, h * .84, .014, c));
      add(0, box(.018, .02, h * .13, w * .38, y0 - .02, h * .42), mat('#353f46'), {to: o}); plate(o, {db: 'DB SOLAR', main: 'TỦ TỔNG', prio: 'TỦ ƯU TIÊN'}[q.id], w * .74, h * .66, y0 - .014, q.id !== 'db');
    } else if (q.kind === 'meter') {
      add(0, box(w, d, h, 0, -d / 2 - .02), mat('#d6dade', {roughness: .5}), {to: o, edge: 1}); add(0, box(w * .7, .01, h * .3, 0, y0 - .005, h * .56), mat('#16222c', {roughness: .2}), {to: o}); plate(o, 'CÔNG TƠ', w * .86, h * .34, y0 - .006);
    } else {
      add(0, box(w, d, h, 0, -d / 2 - .02), mat('#e7e9ea', {roughness: .5}), {to: o, edge: 1}); add(0, box(w * .94, .01, h * .2, 0, y0 - .005, h * .76), mat('#102541'), {to: o}); add(0, box(w * .4, .012, .02, 0, y0 - .012, h * .7), mat('#ffbc51', {emissive: hex('#7a5210')}), {to: o}); plate(o, 'BESS', w * .8, h * .5, y0 - .006);
    }
    if (q.kind === 'bess') {               // sàn đỡ khi pin đặt trên cao
      const s = new T3.Group(), st = mat('#2c3e50', {roughness: .5}), D1 = d + .14; add(0, box(w + .16, D1, .05, 0, -D1 / 2, -.05), st, {to: s, edge: 1});
      for (const x of [-w / 2, w / 2]) { add(0, box(.05, .05, .5, x, -.025, -.55), st, {to: s}); const m = new T3.Mesh(unit, st); m.applyMatrix4(bar([x, -.03, -.52], [x, -D1 + .04, -.06], .04, .04)); s.add(m); } o.userData.shelf = s; o.add(s);
    }
    o.traverse(e => { if (e.isMesh) { e.userData.dev = q.id; picks.push(e); } }); return o;
  }
  const seat = (o, q) => { if (o.userData.shelf) o.userData.shelf.visible = q.z > .25; const [x, y, z] = G.wall(q.w, q.u, q.z); o.position.set(x, y, z); o.rotation.z = wallSide(G, q.w) * Math.PI / 2; };
  const lf = f => lift(fa(R, f)), zoneOf = f => R.zs?.[Math.floor(f / ZF)], spin = b => { if (!R.zs) return null; const o = zOut(b.z, 0, 0), x = zTurn(b.z, [1, 0]), y = zTurn(b.z, [0, 1]); return new T3.Matrix4().set(x[0], y[0], 0, o[0], x[1], y[1], 0, o[1], 0, 0, 1, b.z0, 0, 0, 0, 1); };

  // ----- Nhà -----
  const nearWall = (r, w, b) => { const rect = [], g = b.G;                    // phần tường đã có thiết bị hoặc dây
    for (const h of holesOf(G)) if (h.b === b.i && h.w === w) rect.push([h.u0, h.u1, h.z0, h.z1]); if (G.V?.k === 'vuong') { const s = G.B ? G.walls[G.V.w] : {b, w: G.V.w, a: 0}; if (s.b === b && s.w === w) rect.push([s.a + G.V.u - .12, s.a + G.V.u + .12, 0, G.V.z1]); }
    for (const q of D) if (!onV(G, q.w)) { const s = G.B ? G.walls[q.w] : {b, w: q.w, a: 0}; if (s.b === b && s.w === w) rect.push([s.a + q.u - q.w3[0] / 2, s.a + q.u + q.w3[0] / 2, q.z, q.z + q.w3[1]]); }
    const on = p => { const d = w === 0 ? -p[1] : w === 1 ? p[0] - g.L : w === 2 ? p[1] - g.W : -p[0]; return d > -.02 && d < .3 ? (w === 0 ? p[0] : w === 1 ? p[1] : w === 2 ? g.L - p[0] : g.W - p[1]) : null; };
    for (const t of T) if (t.id !== 'pe') for (const {p: p0} of t.runs) for (let i = 1, p = p0.map(x => blkIn(b, x)); i < p.length; i++) { const a = on(p[i - 1]), b = on(p[i]); if (a != null && b != null) rect.push([Math.min(a, b), Math.max(a, b), Math.min(p[i][2], p[i - 1][2]), Math.max(p[i][2], p[i - 1][2])]); }
    return rect.some(q => q[0] < r[1] + .12 && q[1] > r[0] - .12 && q[2] < r[3] + .12 && q[3] > r[2] - .12); };
  function house() { for (const b of blocksOf(R, G)) block(b); walls(); openings(); onRoof(); }
  // Bốn mặt tường của mỗi khối. Có vách thiết bị thì khoét ô để nhìn vào.
  let wallE = [];
  function walls() {
    for (const e of wallE) { e.parent?.remove(e); e.geometry.dispose(); } wallE = []; const HL = holesOf(G), box0 = group('nha');
    for (const b of blocksOf(R, G)) { const M = spin(b), {L, W, H, rise, flat} = b.G, two = b.R.faces === 2, back = two || flat ? H : H + rise, n0 = box0.children.length, side = flat ? [[0, 0], [W, 0], [W, H], [0, H]] : two ? [[0, 0], [W, 0], [W, H], [W / 2, H + rise], [0, H]] : [[0, 0], [W, 0], [W, H + rise], [0, H]];
      [[[0, 0], [L, 0], [L, H], [0, H]], side, [[0, 0], [L, 0], [L, back], [0, back]], side.map(([y, z]) => [W - y, z]).reverse()].forEach((P, w) => { const to = (u, z) => w === 0 ? [u, 0, z] : w === 1 ? [L, u, z] : w === 2 ? [L - u, W, z] : [0, W - u, z], hs = HL.filter(h => h.b === b.i && h.w === w); let g;
        if (hs.length) { const s = new T3.Shape(P.map(p => new T3.Vector2(...p))); s.holes = hs.map(h => new T3.Path([[h.u0, h.z0], [h.u1, h.z0], [h.u1, h.z1], [h.u0, h.z1]].map(p => new T3.Vector2(...p)))); g = new T3.ShapeGeometry(s); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, ...to(a.getX(i), a.getY(i))); g.computeVertexNormals(); } else g = quad(P.map(p => to(...p)));
        const e = add('nha', M ? g.applyMatrix4(M) : g, mat(LOOK.wall, {side: T3.DoubleSide}), {edge: 1}); if (M) e.userData.zone = b.z.id; });
      wallE.push(...box0.children.slice(n0)); }
  }
  // Vách trong nhà hoặc hốc âm, chỗ treo cả cụm thiết bị.
  function vachMesh() {
    const p = parts.vach; if (p) { picks = picks.filter(e => !e.userData.vach); root.remove(p); free(p); delete parts.vach; } const q = G.V; if (!q) return; const n0 = picks.length, m = mat('#d8d3c8', {side: T3.DoubleSide, roughness: .85}), slab = (u0, u1, o0, o1, z0, z1) => { const g = new T3.BoxGeometry(u1 - u0, Math.abs(o1 - o0), z1 - z0); g.applyMatrix4(new T3.Matrix4().makeBasis(V3(...q.d, 0), V3(...q.N, 0), V3(0, 0, 1)).setPosition(...G.wall(q.pw, (u0 + u1) / 2, (z0 + z1) / 2, (o0 + o1) / 2))); const e = add('vach', g, m, {edge: 1}); e.userData.vach = 1; picks.push(e); };
    if (q.k === 'vuong') { slab(0, q.len, -VT, 0, 0, q.z1); return; } slab(-.05, q.len + .05, -.06, 0, 0, q.z1 + .05); slab(-.05, 0, 0, q.dp - .005, 0, q.z1 + .05); slab(q.len, q.len + .05, 0, q.dp - .005, 0, q.z1 + .05); slab(0, q.len, 0, q.dp - .005, q.z1, q.z1 + .05); slab(0, q.len, 0, q.dp - .005, 0, .02);
  }
  // Hai mặt cắt: phần nhà nằm giữa hai mặt cắt được bỏ đi. Thiết bị, dây và vách không bị cắt.
  const catP = Array.from({length: 4}, () => new T3.Plane(V3(0, 0, 1), 0)), cutOn = () => !xray && (kind === 'cat' || G?.V?.k === 'vuong' && (kind === 'inv' || kind === 'main')), gone = p => cutOn() && !!cutC && catGone(cutC, G, [p.x, p.y, p.z]);
  // Ký hiệu tay nắm: m dời bốn phía, r xoay quanh tâm, l kéo dài hay thu ngắn. Màu xám xanh dịu, nền trắng.
  const icons = {}, gripK = () => Math.max(.12, Math.min(.24, Math.hypot(G.L, G.W) * .011)), catEnd = l => Math.min(l, 4.5); let catHot = null, ntKey = '';
  const iconTex = k => icons[k] ??= tex(128, 128, g => { const C = '#4f6678', head = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(13, 0); g.lineTo(-5, -12); g.lineTo(-5, 12); g.closePath(); g.fill(); g.restore(); }; g.clearRect(0, 0, 128, 128); g.beginPath(); g.arc(64, 64, 57, 0, 7); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill(); g.lineWidth = 6; g.strokeStyle = g.fillStyle = C; g.stroke(); g.lineWidth = 8; g.beginPath(); if (k === 'v') { g.translate(128, 0); g.rotate(Math.PI / 2); }
    if (k === 'r') { g.arc(8, 64, 58, -.5, .5); g.stroke(); head(56, 31, -2.1); head(56, 97, 2.1); } else { g.moveTo(32, 64); g.lineTo(96, 64); if (k === 'm') { g.moveTo(64, 32); g.lineTo(64, 96); } g.stroke(); head(95, 64, 0); head(33, 64, Math.PI); if (k === 'm') { head(64, 95, Math.PI / 2); head(64, 33, -Math.PI / 2); } } });
  const iconMat = (k, hot) => icons[k + (hot ? '1' : '0')] ??= new T3.MeshBasicMaterial({map: iconTex(k), transparent: true, opacity: hot ? 1 : .72, depthTest: false, depthWrite: false, toneMapped: false}), gripMat = k => icons['s' + k] ??= new T3.SpriteMaterial({map: iconTex(k), transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, toneMapped: false});
  function hotCat(id) { if (id === catHot) return; catHot = id; parts.cat?.children.forEach(e => { if (e.userData.icon) e.material = iconMat(e.userData.cat === 'c' ? 'm' : 'r', e.userData.cat === id); }); draw(); }
  function setCut() {
    cutC = catOf(kind === 'cat' ? V : {}, G, D); const L = catPlanes(cutC, G); catP.forEach((p, i) => { const n = L[i] ?? [0, 0, 1, -1e6]; p.normal.set(n[0], n[1], n[2]); p.constant = n[3]; });
    if (parts.cat) { picks = picks.filter(e => e.userData.cat == null); root.remove(parts.cat); free(parts.cat); delete parts.cat; } if (!cutOn()) return; const {bars, far} = catMarks(R, G, cutC);
    if (kind === 'cat') many('cat', unit, mat('#565c62'), bars.map(b => bar(b.a, b.b, .11, b.k === 'san' ? .13 : .11))); if (kind !== 'cat' || still) return;
    // Tay nắm là ký hiệu nhỏ nằm sát nền: tâm để dời cả mặt cắt, hai đầu để xoay từng mặt. Trỏ vào mới đậm lên.
    const k = gripK(), dirs = catDirs(cutC), put = (id, g, m) => { const e = add('cat', g, m, {cast: false}); e.receiveShadow = false; e.renderOrder = 11; e.userData.cat = id; picks.push(e); return e; };
    dirs.forEach((e, i) => { const l = catEnd(far[i]); put('a' + i, new T3.BoxGeometry(1, 1, 1).applyMatrix4(bar([cutC.x, cutC.y, .015], [cutC.x + e[0] * l, cutC.y + e[1] * l, .015], k * .16, .01)), glowMat('#6d8192', .4)); });
    [['c', 0, 0, 0], ...dirs.map((e, i) => ['a' + i, e[0] * catEnd(far[i]), e[1] * catEnd(far[i]), Math.atan2(e[1], e[0])])].forEach(([id, x, y, a]) => { const at = g => g.rotateZ(a).translate(cutC.x + x, cutC.y + y, .02); put(id, at(new T3.CircleGeometry(k * 3.6, 20)), glowMat('#ffffff', 0)); const e = put(id, at(new T3.PlaneGeometry(k * 5, k * 5)), iconMat(id === 'c' ? 'm' : 'r', id === catHot)); e.renderOrder = 12; e.userData.icon = 1; });
  }
  // Nhà xung quanh: có vẽ nhà bên trên bản đồ thì dùng nhà đó, chưa vẽ thì đặt nhà mẫu hai bên và phía sau. Căn nào che công trình thì mờ đi.
  const nbM = []; let nbs = [];
  function neighbors() {
    nbs = []; const d = datOf(V), B = datBox(G, d), own = R.map3?.nb ?? [], road = b => { const k = b.x * B.n[0] + b.y * B.n[1] - B.o; return k >= d.y && k <= d.y + d.h + d.d; };
    const mk = i => nbM[i] ??= [...['#eeedea', '#cdc8c2', '#c3cdd2'].map(c => new T3.MeshStandardMaterial({color: hex(c), roughness: .9, metalness: 0})), new T3.LineBasicMaterial({color: hex('#7d8790'), transparent: true, opacity: .4})], put = (i, g, m) => { const e = add('nb', g, m); e.userData.nb = i; picks.push(e); group('nb').add(new T3.LineSegments(new T3.EdgesGeometry(g, 25), mk(i)[3])); }, end = (i, g, x, y, w, l, a, h) => { g.computeBoundingBox(); const c = Math.cos(a), s = Math.sin(a); nbs[i] = {m: mk(i), h, box: g.boundingBox.clone(), P: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + p * w / 2 * c - q * l / 2 * s, y + p * w / 2 * s + q * l / 2 * c])}; };
    if (own.length) return own.forEach((b, i) => { if (road(b)) return; const g = new T3.BoxGeometry(b.w, b.d, b.h); g.rotateZ(b.a); g.translate(b.x, b.y, b.h / 2 - .1); put(i, g, mk(i)[0]); end(i, g, b.x, b.y, b.w, b.d, b.a, b.h); });
    nearHomes(G, d, V.nbx).forEach((q, i) => {
      const [cx, cy] = B.at((q.s0 + q.s1) / 2, (q.k0 + q.k1) / 2), ra = -rad(q.a), turn = g => q.a ? g.translate(-cx, -cy, 0).rotateZ(ra).translate(cx, cy, 0) : g, a0 = B.at(q.s0, q.k0), b0 = B.at(q.s1, q.k1);
      const [wall, roof, glass] = mk(i), blk = (s0, s1, k0, k1, z0, z1) => { const a = B.at(s0, k0), b = B.at(s1, k1); return turn(box(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), z1 - z0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z0)); }, g = blk(q.s0, q.s1, q.k0, q.k1, -.1, q.h); put(i, g, wall); end(i, g, cx, cy, Math.abs(a0[0] - b0[0]), Math.abs(a0[1] - b0[1]), ra, q.h);
      if (q.roof) { const e = .3, m = (q.k0 + q.k1) / 2, r = q.h + Math.abs(q.k0 - q.k1) * .16, A = [B.at(q.s0 - e, q.k0 + e, q.h), B.at(q.s1 + e, q.k0 + e, q.h), B.at(q.s1 + e, q.k1 - e, q.h), B.at(q.s0 - e, q.k1 - e, q.h), B.at(q.s0 - e, m, r), B.at(q.s1 + e, m, r)], t = new T3.BufferGeometry(); t.setAttribute('position', new T3.Float32BufferAttribute([0, 1, 5, 0, 5, 4, 2, 3, 4, 2, 4, 5, 3, 0, 4, 1, 2, 5].flatMap(j => A[j]), 3)); turn(t); t.computeVertexNormals(); roof.side = T3.DoubleSide; put(i, t, roof); }
      else put(i, blk(q.s0 - .12, q.s1 + .12, q.k0 + .12, q.k1 - .12, q.h, q.h + .25), wall);
      if (!q.back) for (let f = 0; f < q.fl; f++) for (const x of [.28, .72]) { const c = q.s0 + (q.s1 - q.s0) * x; put(i, blk(c - .6, c + .6, q.k0, q.k0 + .04, f * 3.3 + .9, f * 3.3 + 2.4), glass); }
    });
  }
  const nbRay = new T3.Ray(), nbHit = V3();
  function fadeNb() {
    if (!parts.nb?.visible || !nbs.length) return; const db = D[0] && G.wall(D[0].w, D[0].u, D[0].z + .3, .3), P = [[0, 0], [G.L, 0], [G.L, G.W], [0, G.W]].flatMap(([x, y]) => [[x, y, .6], [x, y, G.H * .9]]).concat(db ? [db] : []);
    for (const q of nbs) { if (!q) continue; const f = P.some(p => { const t = V3(...p), l = t.distanceTo(cam.position); nbRay.set(cam.position, t.sub(cam.position).normalize()); const h = nbRay.intersectBox(q.box, nbHit); return h && h.distanceTo(cam.position) < l - .05; }); q.f = f; q.m.forEach((m, i) => { if (i > 2) { m.opacity = f ? .14 : .4; return; } m.transparent = f; m.opacity = f ? .1 : 1; m.depthWrite = !f; }); }
  }
  // Khu đất: sân, vỉa hè, đường hai làn, cổng chính. Chỉ hiện ở góc Tổng thể.
  function land() {
    const d = datOf(V), B = datBox(G, d), mid = (B.a + B.b) / 2, lo = B.a - 1.2, hi = B.b + 1.2, far = Math.max(14, (B.b - B.a) * .9), put = (s0, s1, k0, k1, z0, z1, c, o = {}) => { const p = B.at(s0, k0), q = B.at(s1, k1), e = add('dat', box(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), z1 - z0, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z0), mat(c, o.m), {edge: o.edge, cast: o.cast ?? false}); e.userData.dat = 1; picks.push(e); }, y = d.y, w = y + d.h, r = w + d.d, bk = B.back - B.o - 1.2;
    put(lo, hi, bk, y, -.2, -.1, '#cfcdbf'); put(lo - far, hi + far, y, w - .15, -.2, -.02, '#c4c0b6'); put(lo - far, hi + far, w - .15, w, -.2, 0, '#a7a8a4'); put(lo - far, hi + far, w, r, -.3, -.12, '#5d6468'); put(lo - far, hi + far, r, r + .15, -.2, 0, '#a7a8a4'); put(lo - far, hi + far, r + .15, r + .15 + d.h, -.2, -.02, '#c4c0b6');
    for (let s = lo - far + .6; s < hi + far - 2; s += 5) put(s, s + 2.2, w + d.d / 2 - .06, w + d.d / 2 + .06, -.12, -.112, '#f2f2ec'); for (const k of [w + .3, r - .35]) put(lo - far, hi + far, k, k + .07, -.12, -.114, '#e2e2da');
    put(mid - d.c / 2, mid + d.c / 2, y, w, -.05, -.012, '#b1ada3');
    if (y >= 1) { const wl = '#e4dfd3', c0 = mid - d.c / 2, c1 = mid + d.c / 2, o = {edge: 1, cast: true}; for (const [a, b] of [[lo, c0 - .35], [c1 + .35, hi]]) if (b - a > .2) put(a, b, y - .12, y, -.1, 1.1, wl, o); put(lo, lo + .12, bk, y, -.1, 1.1, wl, o); put(hi - .12, hi, bk, y, -.1, 1.1, wl, o); for (const a of [c0 - .35, c1]) { put(a, a + .35, y - .3, y + .05, -.1, 2.5, wl, o); put(a - .06, a + .41, y - .36, y + .11, 2.5, 2.6, '#8d8577', o); }
      const g = '#39434b'; for (const [a, b] of [[c0 + .03, mid - .02], [mid + .02, c1 - .03]]) { for (const z of [0, 1.95]) put(a, b, y - .16, y - .1, z, z + .08, g, {cast: true}); const n = Math.max(3, Math.round((b - a) / .16)); for (let i = 0; i <= n; i++) { const s = a + (b - a - .035) * i / n; put(s, s + .035, y - .15, y - .11, .05, 2, g, {cast: true}); } } }
  }
  // Một khối nhà với mái của nó, vẽ trong tọa độ riêng rồi đặt vào chỗ.
  function block(b) {
    const {R: Q, G: g0} = b, M = spin(b), color2 = R.zs ? LOOK.roof[zCol(b.z)][1] : color, put = (geo, m, o) => { const e = add('nha', M ? geo.applyMatrix4(M) : geo, m, o); if (M) e.userData.zone = b.z.id; return e; };
    const {L, W, H, fh, rise, flat} = g0, two = Q.faces === 2;
    for (let f = 1; f < Q.floors; f++) put(box(L - .1, W - .1, .12, L / 2, W / 2, f * fh - .12), mat('#d9d0bf'), {edge: 1});
    if (!b.host) put(box(L + .5, W + .5, .12, L / 2, W / 2, -.12), mat('#c9c4b8'));
    if (flat) {
      put(box(L, W, .15, L / 2, W / 2, H - .15), mat(color2), {edge: 1});
      const lip = mat(tint(LOOK.wall, .96)), hL = g0.leg >= 1.2 ? .9 : .25, cut = R.F?.[b.i * ZF].cut ?? [];      // tường lan can, chỗ có khối chồng sát mép thì không có
      for (const [hz, at, n] of [[1, 0, L], [1, W, L], [0, 0, W], [0, L, W]]) { let S = [[hz ? -.06 : 0, hz ? n + .06 : n]]; for (const c of cut) { const [a0, a1, b0, b1] = hz ? [c.u, c.u + c.w, c.v, c.v + c.d] : [c.v, c.v + c.d, c.u, c.u + c.w]; if (b0 > at + .1 || b1 < at - .1) continue; S = S.flatMap(([x, y]) => [[x, Math.min(y, a0)], [Math.max(x, a1), y]].filter(q => q[1] - q[0] > .07)); }
        for (const [x, y] of S) put(hz ? box(y - x, .12, hL, (x + y) / 2, at, H) : box(.12, y - x, hL, at, (x + y) / 2, H), lip, {edge: 1}).userData.lip = 1; }
    } else {
      const map = Q.roofT === 'ton' ? ribs : tiles, rm = mats['roof' + Q.roofT + color2] ??= new T3.MeshStandardMaterial({color: hex(color2), map, side: T3.DoubleSide, roughness: .7}), k = Q.roofT === 'ton' ? 1 : 1.2;
      for (let f = 0; f < Q.faces; f++) { const s = g0.s, p = [[0, 0], [L, 0], [L, s], [0, s]].map(([u, v]) => g0.roof(f, u, v, .012)); put(quad(f ? p.reverse() : p, f ? [[0, s / k], [L / k, s / k], [L / k, 0], [0, 0]] : [[0, 0], [L / k, 0], [L / k, s / k], [0, s / k]]), rm, {edge: 1}); }
      if (two) put(box(L, .22, .05, L / 2, W / 2, H + rise - .02), mat(tint(color2, .85)));
    }
  }
  // Vật cản đứng thẳng trên mái, chân ăn xuống mặt mái dốc.
  function onRoof() {
    for (const [io, o] of (R.obs ?? []).entries()) { const f = o.f || 0, n0 = parts.nha?.children.length ?? 0; if (!faceOK(R, f) || isWalk(o)) continue; const P = [[o.u, o.v], [o.u + o.w, o.v], [o.u + o.w, o.v + o.d], [o.u, o.v + o.d]].map(([u, v]) => deckAt(G, f, u, v)), X = P.map(p => p[0]), Y = P.map(p => p[1]), Z = P.map(p => p[2]), x = (Math.min(...X) + Math.max(...X)) / 2, y = (Math.min(...Y) + Math.max(...Y)) / 2, w = Math.max(...X) - Math.min(...X), d = Math.max(...Y) - Math.min(...Y), lo = Math.min(...Z), hi = Math.max(...Z);
      const sh = obsShape(o, P); if (sh) { const cm = {bon: mat('#cfd7de', {metalness: .6, roughness: .28}), nap: mat('#aab5be', {metalness: .5}), ong: mat('#2b3550', {roughness: .25}), chan: mat('#8f9aa3', {metalness: .4})}; for (const b of sh) { const A = V3(...b.a), B = V3(...b.b), v = B.clone().sub(A), g = new T3.CylinderGeometry(b.r, b.r, v.length(), b.k === 'bon' ? 28 : 8); g.applyMatrix4(new T3.Matrix4().makeRotationFromQuaternion(new T3.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.clone().normalize()))); g.translate(...A.add(B).multiplyScalar(.5).toArray()); add('nha', g, cm[b.k], b.k === 'bon' ? {edge: 1} : {}); } }
      else if (/bồn/i.test(o.n)) { const r = Math.min(w, d) / 2 * .92, b = Math.max(.3, hi - lo + .25), st = mat('#8f9aa3', {metalness: .4}); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add('nha', box(.06, .06, b, x + a * r * .7, y + c * r * .7, lo), st); add('nha', box(r * 1.7, r * 1.7, .05, x, y, lo + b), st); const g = new T3.CylinderGeometry(r, r, o.h * .86, 28); g.rotateX(Math.PI / 2); g.translate(x, y, lo + b + .05 + o.h * .43); add('nha', g, mat('#c5ced6', {metalness: .55, roughness: .35}), {edge: 1}); const t = new T3.CylinderGeometry(r * .3, r * .96, o.h * .14, 28); t.rotateX(Math.PI / 2); t.translate(x, y, lo + b + .05 + o.h * .93); add('nha', t, mat('#b3bec7', {metalness: .55, roughness: .35})); }
      else { const sky = /giếng/i.test(o.n), tum = /tum/i.test(o.n); add('nha', box(w, d, o.h + hi - lo, x, y, lo), mat(sky ? '#f4f1ea' : tum ? LOOK.wall : '#cfd3d2'), {edge: 1}); if (sky) add('nha', box(w * .9, d * .9, .05, x, y, hi + o.h), mat('#a9c9d4', {roughness: .15, metalness: .2})); if (tum) add('nha', box(w + .3, d + .3, .12, x, y, hi + o.h), mat(tint(LOOK.wall, .9)), {edge: 1}); }
      for (const e of parts.nha.children.slice(n0)) if (e.isMesh) { e.userData.ob = io; picks.push(e); } }
  }
  // Thang leo và lối đi rửa pin, sơn vàng an toàn. Dựng lại riêng được, nên kéo dài hay dời thì thấy ngay.
  let ladd = []; const rod = new T3.CylinderGeometry(.5, .5, 1, 12).rotateZ(Math.PI / 2);
  function safety() {
    if (parts.at) { picks = picks.filter(e => e.userData.th == null && !e.userData.wk); root.remove(parts.at); free(parts.at); delete parts.at; } ladd = thangOf(R, G); const y = mat(SAFEC, {roughness: .55}), y2 = mat('#e2a800', {roughness: .6}), put = (g, m, L, o) => { const e = many('at', g, m, L); if (e) { Object.assign(e.userData, o); picks.push(e); } };
    (R.obs ?? []).forEach((o, i) => { if (!isWalk(o) || !faceOK(R, o.f || 0)) return; const by = {ray: [], nan: [], chan: []}, [w, h] = [{ray: .04, nan: .035, chan: .04}, {ray: .04, nan: .02, chan: .04}]; for (const b of wkBars(G, o)) by[b.k].push(bar(b.a, b.b, w[b.k], h[b.k], b.k === 'chan' ? V3(1, .3, 0) : V3(...b.up))); put(unit, y, by.ray, {ob: i, wk: 1}); put(unit, y2, by.nan, {ob: i, wk: 1}); put(unit, y2, by.chan, {ob: i, wk: 1}); });
    for (const q of ladd) { const up = V3(...G.N[q.w], 0), L = k => q.bars.filter(b => b.k === k); put(unit, y, L('ray').map(b => bar(b.a, b.b, TH.hop, TH.hop, up)), {th: q.i}); put(rod, y2, L('bac').map(b => bar(b.a, b.b, TH.tron, TH.tron)), {th: q.i}); put(unit, y, L('do').map(b => bar(b.a, b.b, .05, .02)), {th: q.i}); }
  }
  // Ảnh vệ tinh trải đúng tỷ lệ làm nền, nhà bên cạnh là khối xám.
  let photo3 = null;
  function siteAround() {
    const s = R.map3; if (!s) return; if (s.quad) { if (photo3?.im !== s.img) { photo3?.m.map.dispose(); const t = new T3.Texture(s.img); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true; photo3 = {im: s.img, m: new T3.MeshBasicMaterial({map: t, side: T3.DoubleSide})}; } const e = add('nen', quad(s.quad.map(p => [...p, -.125]), [[0, 0], [1, 0], [1, 1], [0, 1]]), photo3.m, {cast: false}); e.renderOrder = -1; const sh = add('nen', quad(s.quad.map(p => [...p, -.115])), shade, {cast: false}); sh.renderOrder = -.5; }
    for (const b of s.nb) { const g = new T3.BoxGeometry(b.w, b.d, b.h); g.rotateZ(b.a); g.translate(b.x, b.y, b.h / 2 - .1); add('nen', g, mat('#d8d9d6'), {edge: 1}); }
  }
  // Cửa chính ở giữa mặt nhà. Chỗ đó vướng thiết bị hoặc ô khoét thì dời sang bên, tới chỗ trống gần nhất.
  const doorAt = (B, w, b) => { const L = B.G.len[w], m = L / 2; for (let k = 0; k < L / 2; k += .2) for (const u of [m + k, m - k]) if (u - b / 2 > .15 && u + b / 2 < L - .15 && !nearWall([u - b / 2, u + b / 2, .02, 2.72], w, B)) return u; return m; };
  function openings() {
    const old = parts.nha.userData.op; if (old) { parts.nha.remove(old); old.traverse(e => e.geometry?.dispose()); } const o = new T3.Group(); parts.nha.userData.op = o; parts.nha.add(o);
    const rw = V.dat ? roadWall(G, datOf(V)) : -1, gate = (B, w) => rw < 0 ? w === 0 : G.B ? G.walls[rw].b === B && G.walls[rw].w === w : rw === w;      // mặt nhà nhìn ra đường có cổng chính
    const glass = mat('#c4d6d6', {roughness: .25}), fr = mat('#fbf8f1'), all = blocksOf(R, G), hid = (B, w, u, z, h) => all.length > 1 && [-.5, 0, .5].some(k => { const p = B.put(B.G.wall(w, u + k, z, .06)), n = p[2] + h; return all.some(c => { if (c === B) return false; const q = zBox(c.z); return p[0] > q.x && p[0] < q.x + q.w && p[1] > q.y && p[1] < q.y + q.d && n > c.z0 && p[2] < c.z0 + c.G.top; }); });
    const lad = thangOf(R, G).filter(q => q.k !== 'san').map(q => ({...q, p: G.wall(q.w, q.u, 0, 0)}));      // cửa sổ nào vướng thang thì bỏ
    for (const B of all) { const {R: Q, G: g} = B, put = (w, u, z, b, h, m = glass) => { if (lad.length) { const p = B.put(g.wall(w, u, z)); if (lad.some(q => z < q.z1 && z + h > q.z0 && Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < b / 2 + .4)) return; } if (u - b / 2 < .15 || u + b / 2 > g.len[w] - .15 || nearWall([u - b / 2, u + b / 2, z, z + h], w, B) || hid(B, w, u, z, h)) return; const [x, y, z1] = B.put(g.wall(w, u, z)), g1 = box(b + .12, .05, h + .12, 0, -.01, -.06), g2 = box(b, .03, h, 0, -.035), hold = new T3.Group(); add(0, g1, fr, {to: hold, edge: 1}); add(0, g2, m, {to: hold}); if (m === glass && b < 2) add(0, box(.05, .02, h, 0, -.05), fr, {to: hold}); if (R.zs) hold.traverse(e => { e.userData.zone = B.z.id; }); hold.position.set(x, y, z1); hold.rotation.z = (R.zs ? B.rot(w) : w) * Math.PI / 2; o.add(hold); };
    for (let w = 0; w < 4; w++) { const n = Math.max(1, Math.min(12, Math.floor(g.len[w] / 3.2)));
      for (let f = 0; f < Q.floors; f++) for (let i = 0; i < n; i++) { const c = g.len[w] * (i + .5) / n, z = f * g.fh; if (rw >= 0 && R.type !== 'prod' && f === 0 && !B.host && gate(B, w)) { const dw = Math.min(R.type === 'biz' ? 3.2 : 2.6, g.len[w] - .6), mid = doorAt(B, w, dw); if (!i) { put(w, mid, .02, dw, Math.min(2.7, g.fh - .4), R.type === 'biz' ? glass : mat('#7a5a3f')); } else if (Math.abs(c - mid) > dw / 2 + .9) put(w, c, 1, 1.3, 1.3); if (!i && Math.abs(c - mid) > dw / 2 + .9) put(w, c, 1, 1.3, 1.3); continue; }
        if (R.type === 'prod') { if (gate(B, w) && i === n >> 1) put(w, c, 0, 3, Math.min(3.8, g.fh - .3), mat('#a9a194')); else put(w, c, g.fh * .68, 2.2, 1.1); }
        else if (w === 0 && f === 0 && !B.host) R.type === 'biz' ? put(w, c, .1, 2.5, 2.5) : i || B.i ? put(w, c, 1, 1.3, 1.3) : put(w, c, .02, 1.2, 2.25, mat('#8a6a4b'));
        else put(w, c, z + 1, 1.3, 1.3); } } }
  }

  // ----- Đèn và nội thất: chỉ thấy khi nhà trong suốt, vẽ rất nhạt để hệ điện vẫn là chính -----
  const halo = tex(128, 128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,206,110,.85)'); q.addColorStop(.35, 'rgba(255,214,130,.35)'); q.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  const soft = {wood: '#a88b63', cloth: '#7f93a8', white: '#8fa3b3', green: '#7fa084'}, seen = {}, softMat = k => seen[k] ??= new T3.MeshBasicMaterial({color: hex(soft[k]), transparent: true, opacity: .13, depthWrite: false}), softEdge = new T3.LineBasicMaterial({color: hex('#6b6457'), transparent: true, opacity: .3, depthWrite: false}), bulb = new T3.MeshBasicMaterial({color: hex('#ffd27a'), transparent: true, opacity: .95}), glow = new T3.SpriteMaterial({map: halo, transparent: true, opacity: .6, depthWrite: false}), pool = new T3.MeshBasicMaterial({map: halo, transparent: true, opacity: .38, depthWrite: false});
  function interior() {
    const by = {}, lamps = [], lamp4 = [], q = G.V, zone = [], span = (P, z) => { zone.push([Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1])), z]); }; if (q) span([G.wall(q.pw, 0, 0, -.25), G.wall(q.pw, q.len, 0, q.k === 'hoc' ? .2 : 1.3)], q.z1); if (V.truc?.k === 'gen') { const p = trucAt(V, G, D[0]).p; span([[p[0] - .3, p[1] - .3], [p[0] + .3, p[1] + .3]], 1e3); }      // chừa chỗ quanh vách và hộp gen
    // Đồ đạc và đèn nằm phía trước mặt cắt thì bỏ, để nhìn thẳng vào cụm thiết bị.
    const front = ([x, y, z], w, d) => [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].some(([i, j]) => gone({x: x + i * w / 2, y: y + j * d / 2, z}));
    const clash = (p, w, d) => zone.some(z => p[0] + w / 2 > z[0] && p[0] - w / 2 < z[1] && p[1] + d / 2 > z[2] && p[1] - d / 2 < z[3] && p[2] < z[4]);
    for (const B of blocksOf(R, G)) { const {L, W, fh} = B.G, turn = B.z.r % 2, bulbs = {push: ([x, y, a, z]) => { const p = B.put([x, y, a]); if (!gone({x: p[0], y: p[1], z: p[2]})) lamps.push([...p, z + B.z0]); }}, small = Math.min(1, L / 5.5, W / 6.5), c = Math.max(.55, small), put = (k, x, y, z, w, d, h) => { if (x - w / 2 > .06 && x + w / 2 < L - .06 && y - d / 2 > .06 && y + d / 2 < W - .06) { const p = B.put([x, y, z + h / 2]), a = turn ? d : w, b = turn ? w : d; if (!clash(p, a, b) && !front(p, a, b)) (by[k] ??= []).push([...p, a, b, h]); } };
    const ac = (x, y, z, deep) => { put('white', x, y, z, deep ? .24 : .9 * c, deep ? .9 * c : .24, .3); };
    for (let f = 0; f < B.R.floors; f++) { const z = f * fh + .01, top = (f + 1) * fh - .16;
      const nx = Math.max(1, Math.min(5, Math.round(L / (R.type === 'prod' ? 7 : 4)))), ny = Math.max(1, Math.min(R.type === 'home' ? 2 : 4, Math.round(W / (R.type === 'prod' ? 7 : 4)))); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) bulbs.push([L * (i + .5) / nx, W * (j + .5) / ny, top - (R.type === 'prod' ? 1 : .22), z]);
      if (R.type === 'prod') { const a = Math.max(1, Math.min(7, Math.floor(L / 5))), b = Math.max(1, Math.min(4, Math.floor(W / 5))); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const x = L * (i + .5) / a, y = W * (j + .5) / b; put('cloth', x, y, z, 2.4, 1.4, 1.3); put('white', x + .7, y, z + 1.3, .8, 1.1, .6); } continue; }
      if (R.type === 'biz') { const a = Math.max(1, Math.min(7, Math.floor(L / 2.4))), b = Math.max(1, Math.min(5, Math.floor(W / 2.6))); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const x = L * (i + .5) / a, y = W * (j + .5) / b; put('wood', x, y, z, 1.4, .7, .74); put('white', x, y + .15, z + .74, .6, .06, .38); put('cloth', x, y - .65, z, .5, .5, .85); } for (let i = 0; i < Math.max(1, Math.round(L / 6)); i++) put('white', L * (i + .5) / Math.max(1, Math.round(L / 6)), W / 2, top - .14, .85, .85, .14); continue; }
      if (!f) { const kx = L * .34, kl = Math.min(L * .5, 3.2);                    // trệt: phòng khách phía trước, bếp và bàn ăn phía sau
        put('cloth', L * .3, W * .1 + 1.9 * c, z, 2 * c, .85 * c, .42); put('cloth', L * .3, W * .1 + 2.25 * c, z + .42, 2 * c, .2, .4); put('wood', L * .3, W * .1 + 1 * c, z, 1.1 * c, .55 * c, .4); put('wood', L * .3, .35, z, 1.7 * c, .38, .45); put('white', L * .3, .3, z + .55, 1.25 * c, .06, .7);
        put('wood', kx, W - .42, z, kl, .6, .85); put('white', kx, W - .3, z + 1.5, kl, .34, .65); put('white', kx + kl / 2 + .42, W - .45, z, .65, .65, 1.75); put('green', kx - kl * .2, W - .42, z + .85, .55, .42, .04);
        const tx = L * .56, ty = W - .9 - 1.5 * c; put('wood', tx, ty, z + .7, 1.5 * c, .85 * c, .05); put('wood', tx, ty, z, .3, .3, .7); for (const [a, b] of [[-.4, -.7], [.4, -.7], [-.4, .7], [.4, .7]]) put('cloth', tx + a * c, ty + b * c, z, .42 * c, .42 * c, .85);
        ac(.24, W * .3, z + 2.45, true);
      } else for (const [x, y, s] of [[L * .3, W * .24, 1], [L * .62, W * .76, -1]]) { put('wood', x, y, z, 1.65 * c, 2 * c, .3); put('cloth', x, y, z + .3, 1.6 * c, 1.95 * c, .2); put('white', x, y + s * .78 * c, z + .5, 1.3 * c, .35, .1); put('wood', x, y + s * 1.06 * c, z, 1.75 * c, .08, .95); put('wood', x + 1.25 * c, y + s * .8 * c, z, .45, .42, .5); ac(.24, y, z + 2.45, true); }
    } }
    const P = new T3.Matrix4(), lines = [], e0 = new T3.EdgesGeometry(unit).attributes.position.array;
    for (const k in by) { const e = many('nt', unit, softMat(k), by[k].map(([x, y, z, w, d, h]) => { for (let i = 0; i < e0.length; i += 3) lines.push(x + e0[i] * w, y + e0[i + 1] * d, z + e0[i + 2] * h); return new T3.Matrix4().makeScale(w, d, h).setPosition(x, y, z); })); e.castShadow = e.receiveShadow = false; }
    const lg = new T3.BufferGeometry(); lg.setAttribute('position', new T3.Float32BufferAttribute(lines, 3)); group('nt').add(new T3.LineSegments(lg, softEdge));
    const sz = R.type === 'prod' ? 1.6 : 1, a = many('nt', new T3.SphereGeometry(.07 * sz, 12, 8), bulb, lamps.map(([x, y, z]) => new T3.Matrix4().setPosition(x, y, z))), b = many('nt', new T3.PlaneGeometry(1, 1), pool, lamps.map(([x, y, , z]) => new T3.Matrix4().makeScale(3.2 * sz, 3.2 * sz, 1).setPosition(x, y, z + .02))); a.castShadow = a.receiveShadow = b.castShadow = b.receiveShadow = false;
    for (const [x, y, z] of lamps) { const s = new T3.Sprite(glow); s.position.set(x, y, z); s.scale.setScalar(1.5 * sz); group('nt').add(s); }
    group('nt').traverse(e => { e.renderOrder = 2; });
  }

  // ----- Tấm pin, rail -----
  let pvIndex = [], pvMesh = [];
  const pvMatrix = (f, u, v, h, w, l, L) => { const on = G.pl(f, u + w / 2, v + l / 2, L), O = V3(...on(u, v, h)), X = V3(...on(u + 1, v, h)).sub(O), Y = V3(...on(u, v + 1, h)).sub(O), Z = X.clone().cross(Y); if (Z.z < 0) { O.add(X.clone().multiplyScalar(w)); X.negate(); Z.negate(); } const m = new T3.Matrix4().makeBasis(X.multiplyScalar(w), Y.multiplyScalar(l), Z); m.setPosition(O); return m; };
  function panels() {
    shadeOff(); G.re(); for (const e of pvMesh) { e?.parent?.remove(e); if (e && e.geometry !== unit) e.geometry.dispose(); picks = picks.filter(p => p !== e); } pvIndex = []; const m = [], rails = [], legs = [], upr = R.f.w <= R.f.h;
    R.layout.forEach((l, f) => { l.forEach((q, i) => { pvIndex.push([f, i]); m.push(pvMatrix(f, q.u, q.v, lf(f), q.w, q.h)); }); });
    for (const {f, a, b} of railsOf(R)) { const h = lf(f), t0 = mtOf(fa(R, f)), foot = t0 === 'khung' ? .02 : t0 === 'bt' ? -.34 : -.1, len = railLen(R, {f, a, b}), n = Math.max(1, Math.ceil((len - .4) / 1.5)); rails.push(bar(G.roof(f, ...a, h - .025), G.roof(f, ...b, h - .025), .04, .04));
      for (let i = 0; i <= n; i++) { const t = (.2 + (len - .4) * i / n) / len, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; legs.push(bar(G.roof(f, u, v, foot), G.roof(f, u, v, h - .04), .05, .05)); } }
    const g = new T3.BoxGeometry(1, 1, .03); g.translate(.5, .5, .015); const face = new T3.PlaneGeometry(1, 1); face.translate(.5, .5, .032); if (!upr) { const a = face.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getY(i), a.getX(i)); }
    const al = mat('#c9d0d6', {metalness: .3, roughness: .45}), gm = mats.cell ??= new T3.MeshStandardMaterial({map: cell, roughness: .28, metalness: .05});
    pvMesh = [many('pv', g, al, m), many('pv', face, gm, m), many('rail', unit, mat('#aeb8c0', {metalness: .4, roughness: .45}), rails), many('rail', unit, mat('#7f8a93', {metalness: .3}), legs), ...steel()]; if (pvMesh[2]) pvMesh[2].userData.rails = 1; for (const e of pvMesh.slice(0, 3)) if (e) picks.push(e);
  }

  // Khung thép: mỗi loại thanh một màu xám riêng để không lẫn với màu dây điện.
  function steel() {
    const by = {}, of = {}, alu = b => FRAMES[b.z ? R.zs.find(z => z.id === b.z)?.fr : R.fr]?.al, C = {be: '#b9bcbd', keo: '#5a646d', cot: '#5a646d', xago: '#99a5ae', giang: '#77848f', chong: '#77848f'}, F = frameOf(R, G);
    for (const b of F.bars) { const al = alu(b), k = al && b.k !== 'be' ? 'al' : b.k; (by[k] ??= []).push(bar(b.a, b.b, ...(al ? FRA : FRW)[b.k])); (of[k] ??= []).push(b.z ?? '1'); } const plates = F.bars.filter(b => b.k === 'cot' && !alu(b)).map(b => new T3.Matrix4().makeScale(.2, .2, .012).setPosition(b.a[0], b.a[1], b.a[2] + .006));
    return [...Object.entries(by).map(([k, l]) => { const e = many('rail', unit, mat(C[k] ?? '#c3cbd1', {metalness: k === 'be' ? 0 : .3, roughness: .5}), l); if (e) { e.userData.frames = of[k]; picks.push(e); } return e; }), ...(plates.length ? [many('rail', unit, mat('#4a535b', {metalness: .3}), plates)] : [])];
  }

  // ----- Dây và máng -----
  let wires = []; const thru = {};
  function cables() {
    for (const e of wires) { e.parent.remove(e); e.geometry !== unit && e.geometry.dispose(); picks = picks.filter(p => p !== e); } wires = [];
    const size = Math.max(G.L, G.W), big = Math.min(1.6, Math.max(1, size / 14)), tray = [], trayOf = [];
    for (const t of T) { const by = {}; for (const r of t.runs) (by[r.c] ??= []).push(r.p);
      for (const c in by) { const h = LOOK[c], fine = c === 'link', field = t.tray, r = (field ? .019 : t.inner || t.tag === 'dc' || t.tag === 'pe' ? .0095 : .012) * (fine ? .7 : 1) * (field || t.tag === 'ct' ? big : 1) * (xray ? (field || t.tag === 'ct' ? 1.7 : t.inner ? 1.15 : 1.5) : 1);
        const e = add(t.tag, tube(by[c], r, by[c].length > 40), mat(h, {roughness: .5, emissive: hex(h), emissiveIntensity: xray ? .45 : .12})); e.userData.route = t.id; e.renderOrder = 3; wires.push(e); picks.push(e);
        // Chế độ trong suốt: tấm pin vẫn rõ, dây chạy bên dưới hiện mờ qua đúng phần tấm pin che.
        if (xray && (t.tag === 'dc' || t.tag === 'pe')) { const s = new T3.Mesh(e.geometry, thru[h] ??= new T3.MeshBasicMaterial({color: hex(h), transparent: true, opacity: .7, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: T3.EqualStencilFunc})); s.renderOrder = 4; s.userData.copy = true; group(t.tag).add(s); wires.push(s); } }
      if (t.tray) for (const {p: P} of t.runs) for (let i = 1; i < P.length; i++) { const a = V3(...P[i - 1]), b = V3(...P[i]), m = a.clone().add(b).multiplyScalar(.5), w = nearV(G, m.toArray()), n = V3(...G.N[w], 0), s = b.clone().sub(a).normalize().cross(n); if (a.distanceTo(b) < .06) continue; const at = (p, o, q) => p.clone().addScaledVector(n, o).addScaledVector(s, q).toArray();
        tray.push(bar(at(a, -.043, 0), at(b, -.043, 0), .07, .006, n), bar(at(a, -.02, .035), at(b, -.02, .035), .004, .05, n), bar(at(a, -.02, -.035), at(b, -.02, -.035), .004, .05, n)); trayOf.push(t.id, t.id, t.id); } }
    const tr = T.find(t => t.truc)?.truc; if (tr) { const [w, d] = tr.ong ? [.2, .1] : [.34, .28], h = tr.z1 - tr.z0, g = box(w, d, h, 0, 0, 0); if (tr.ong) { const p = G.at(tr.S, tr.z0, .07); g.rotateZ(wallSide(G, nearW(G, p[0], p[1])) * Math.PI / 2); g.translate(...p); } else g.translate(tr.p[0], tr.p[1], tr.z0); const e = add('truc', g, mat('#9aa7b1', {transparent: true, opacity: .38, depthWrite: false}), {edge: 1, cast: false}); e.userData.truc = 1; e.renderOrder = 5; wires.push(e, parts.truc.children[parts.truc.children.length - 1]); picks.push(e); }
    const sv = T.find(t => t.pole); if (sv) { const [x, y] = sv.pole, put = (g, m, id = 'tru') => { const e = add('luoi', g, m); e.userData.route = id; wires.push(e); picks.push(e); }, soft = kind === 'cat' ? {transparent: true, opacity: .2, depthWrite: false} : {}, st = mat('#b9bdb9', soft), dk = mat('#3c4650', soft), cyl = (a, b, h, z, dx = 0) => { const g = new T3.CylinderGeometry(a, b, h, 14); g.rotateX(Math.PI / 2); g.translate(x + dx, y, z); return g; };
      put(cyl(.09, .13, 6.2, 3.1), st); put(box(1.5, .09, .09, x, y, 5.75), dk); for (const k of [-.6, 0, .6]) put(cyl(.045, .045, .16, 5.92, k), mat('#f2f4f5', soft)); const [a, b, c] = G.at(...sv.hook, .06); put(box(.12, .12, .1, a, b, c - .05), mat('#3c4650'), 'svc'); }
    const e = many('mang', unit, mat('#a6b1b9', {metalness: .35, roughness: .5}), tray); if (e) { e.userData.trays = trayOf; wires.push(e); picks.push(e); }
  }

  // ----- Dựng, cập nhật -----
  const free = o => o.traverse(e => { if (e.geometry && e.geometry !== unit) e.geometry.dispose(); });
  function build() {
    if (root) { scene.remove(root); free(root); } root = new T3.Group(); scene.add(root); parts = {}; picks = []; wires = []; pvMesh = [];
    G = geom(R); D = devices(R, V, G); T = routes(R, G, D, V.way);
    const r = Math.hypot(G.L, G.W, G.top), c = [G.L / 2, G.W / 2, G.top / 2]; const gr = new T3.CircleGeometry(r * 1.9, 72); gr.translate(c[0], c[1], -.13); const e = new T3.Mesh(gr, ground); e.receiveShadow = true; root.add(e); siteAround();
    house(); safety(); vachMesh(); ntKey = ''; land(); neighbors(); panels(); for (const q of D) { const o = component(q); o.userData.id = q.id; seat(o, q); group(q.tag).add(o); } cables(); shN++; blk = null; shadeOff(); look();
  }
  // ----- Mặt trời -----
  // Bản vẽ giữ đèn cũ. Trên màn hình thì đèn chiếu đúng hướng mặt trời, hình mặt trời nằm trên đúng tia đó, đặt xa nhất mà còn trong khung.
  let sunQ = null; const WARM = [hex('#ffa95e'), hex('#fffaf2')];
  // Quả cầu mặt trời nằm trên một vòm trời thật quanh nhà, đúng hướng và độ cao. Xoay nhìn thì nó đứng yên, bị nhà che hoặc ra ngoài khung thì khuất.
  const sunG = new T3.Group(), sky3 = new T3.Group(), ball = new T3.Mesh(new T3.SphereGeometry(1, 28, 18), new T3.MeshBasicMaterial({color: hex('#ffcf4a'), toneMapped: false})), glare = new T3.Sprite(new T3.SpriteMaterial({map: tex(256, 256, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,196,70,.85)'); q.addColorStop(.3, 'rgba(255,196,70,.6)'); q.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, toneMapped: false}));
  // Tia nắng: chùm sáng tỏa quanh mặt trời, dải nắng xuống nhà, và tia lướt qua mép nhà tới đúng chỗ bóng chạm đất.
  // Mọi tia chạy thẳng, song song, đúng hướng nắng thật, chỗ nào bị che thì tia tắt. Lên cao thì mờ dần, vì mặt trời được vẽ gần lại cho vừa khung.
  const sunLk = {ray: .5, sha: .6}, burst = new T3.Sprite(new T3.SpriteMaterial({map: tex(512, 512, (g, w) => { g.translate(w / 2, w / 2); for (let i = 0; i < 40; i++) { const a = i * 2.39996, l = w * (.26 + .23 * ((i * 7) % 11) / 10), b = .012 + .02 * ((i * 5) % 7) / 6, q = g.createRadialGradient(0, 0, 0, 0, 0, l); q.addColorStop(0, 'rgba(255,190,60,.55)'); q.addColorStop(.35, 'rgba(255,196,74,.3)'); q.addColorStop(1, 'rgba(255,206,100,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, l, a - b, a + b); g.fill(); } }), transparent: true, depthWrite: false, toneMapped: false}));
  const RN = 46, RE = 18, RS = 17, rayPt = Array.from({length: RN}, (_, i) => { const a = i * 2.39996, k = Math.sqrt((i + .5) / RN); return [k * Math.cos(a), k * Math.sin(a), .1 + .5 * ((i * 13) % 17) / 16, .45 + .55 * ((i * 7) % 13) / 12]; }), rayG = new T3.BufferGeometry(), rayU = {sm: {value: null}, sv: {value: new T3.Matrix4()}, on: {value: 0}, c: {value: hex('#ffdf8a')}, c2: {value: hex('#ffab1a')}, uK: {value: .001}, k: {value: new T3.Vector2(0, 0)}};
  const rayA = {position: 3, dir: 3, prm: 4}; for (const q in rayA) rayG.setAttribute(q, rayA[q] = new T3.BufferAttribute(new Float32Array((RN + RE) * RS * 2 * rayA[q]), rayA[q]).setUsage(T3.DynamicDrawUsage)); { const ix = []; for (let i = 0; i < RN + RE; i++) for (let j = 0; j < RS - 1; j++) { const o = 2 * (i * RS + j); ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } rayG.setIndex(ix); }
  const rayM = new T3.Mesh(rayG, new T3.ShaderMaterial({uniforms: rayU, transparent: true, depthWrite: false, side: T3.DoubleSide, vertexShader: `attribute vec3 dir; attribute vec4 prm; uniform mat4 sv; uniform float uK; varying vec4 vP; varying vec4 vS;
void main() { vec4 w = vec4(position, 1.); float z = max(.1, -(viewMatrix * w).z); vec3 s = cross(dir, cameraPosition - position); s /= max(length(s), 1e-4); w.xyz += s * prm.x * (prm.w > .5 ? prm.y * uK * z : prm.y); vP = prm; vS = sv * w; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `#include <packing>
uniform sampler2D sm; uniform float on; uniform vec3 c; uniform vec3 c2; uniform vec2 k; varying vec4 vP; varying vec4 vS;
void main() { float e = 1. - vP.x * vP.x, a = vP.z * (vP.w > .5 ? smoothstep(0., .6, e) * k.y : e * e * k.x); if (vP.w < .5 && on > .5) { vec3 q = vS.xyz / vS.w; if (all(greaterThan(q, vec3(0.))) && all(lessThan(q, vec3(1.))) && unpackRGBAToDepth(texture2D(sm, q.xy)) < q.z - .0015) a = 0.; } if (a < .004) discard; gl_FragColor = vec4(vP.w > .5 ? c2 : c, a);
#include <encodings_fragment>
}`})); rayM.frustumCulled = false; rayM.renderOrder = 8;
  let rayC = null;
  // Góc ngoài cùng của từng nhà, lấy từ khối 3D thật: mỗi nhà giữ vài chục điểm xa nhất theo mọi phía.
  function rayEdge() {
    const {B, who} = blockers(); if (rayC?.B === B) return rayC.L; const g = {}; B.tag.forEach((t, i) => { if (/^(nha|nb):/.test(who[t])) (g[t] ??= []).push(i); }); const N = []; for (let i = 0; i < 48; i++) { const z = .05 + .95 * (i % 6) / 5, a = i * Math.PI / 24, s = Math.sqrt(1 - Math.min(1, z * z)); N.push([Math.cos(a) * s, Math.sin(a) * s, z]); }
    const L = Object.entries(g).map(([t, l]) => { const p = N.map(() => null), m = N.map(() => -1e9); for (const i of l) for (let v = 0; v < 9; v += 3) { const x = B.tri[9 * i + v], y = B.tri[9 * i + v + 1], z = B.tri[9 * i + v + 2]; for (let j = 0; j < 48; j++) { const d = x * N[j][0] + y * N[j][1] + z * N[j][2]; if (d > m[j] + 1e-4) { m[j] = d; p[j] = [x, y, z]; } } } const P = [...new Map(p.filter(Boolean).map(q => [q.map(x => x.toFixed(2)).join(), q])).values()], h = Math.max(...P.map(q => q[2])); return {t: +t, nb: who[t].startsWith('nb:'), P: P.filter(q => q[2] > h * .55)}; });
    rayC = {B, L}; return L;
  }
  function raysDraw() {
    const d = sunQ.dir, up = d[2], show = sunOn() && !xray && sunLk.ray > .01 && up > .03; rayM.visible = show; if (!show) return;
    const D = V3(...d), r = Math.hypot(G.L, G.W, G.top), fz = Math.min(1, (up - .03) / .12); rayU.k.value.set(.7 * sunLk.ray * fz, Math.min(1, 1.5 * sunLk.ray) * fz); rayU.uK.value = pxK(); rayU.sv.value = sun.shadow.matrix; rayU.sm.value = sun.shadow.map?.texture ?? null; rayU.on.value = rayU.sm.value ? 1 : 0;
    let n = 0; const P = rayA.position.array, T = rayA.dir.array, A = rayA.prm.array, put = (Q, low, w, al, line) => {      // Q: điểm tia đi qua sát nhà, low: từ Q xuống bao xa
      const a = V3(), hi = r * (line ? .75 : 1.15); for (let j = 0; j < RS; j++) { const u = j < 5 ? 0 : (j - 4) / (RS - 5), f = (1 - u) ** (line ? 1.2 : 1.5); a.copy(Q).addScaledVector(D, j < 5 ? -low * (1 - j / 4) : hi * u);
        for (const s of [-1, 1]) { const i = n++; a.toArray(P, 3 * i); D.toArray(T, 3 * i); A[4 * i] = s; A[4 * i + 1] = w; A[4 * i + 2] = al * f; A[4 * i + 3] = line ? 1 : 0; } } };
    const R0 = r * .72, c = [G.L / 2, G.W / 2]; for (const [x, y, w, a] of rayPt) { const Q = V3(c[0] + x * R0, c[1] + y * R0, G.H ?? G.top * .7); put(Q, Math.min(Q.z / up, 2.4 * r), w * r / 17, a, false); }
    const B = blockers().B, e = Math.hypot(d[0], d[1]) || 1, ex = [-d[1] / e, d[0] / e], ey = [-d[0] / e, -d[1] / e]; let k = 0; rayTip = [];
    for (const q of rayEdge().filter(q => !q.nb || parts.nb?.visible).sort((a, b) => a.nb - b.nb)) { if (k >= RE) break; const at = (p, v) => (p[0] - d[0] * p[2] / up) * v[0] + (p[1] - d[1] * p[2] / up) * v[1], pick = f => q.P.reduce((a, b) => f(b) > f(a) ? b : a), S = new Set([pick(p => at(p, ex)), pick(p => -at(p, ex)), pick(p => at(p, ey))]); for (const p of S) { if (k >= RE || p[2] < 1) continue; const o = p.map((x, i) => x + d[i] * .02); if (bvhHit(B, o, d, g => g === q.t) >= 0) continue; let t = p[2] / up; if (bvhHit(B, p, d.map(x => -x), g => g === q.t) >= 0) t = Math.min(t, B.t); t = Math.min(t, 3 * r); put(V3(...p), t, 1.15, .95, true); rayTip.push([p, p.map((x, i) => x - d[i] * t), who1(q.t)]); k++; } }
    rayG.setDrawRange(0, n * 3 - n / RS * 3); for (const q in rayA) rayA[q].needsUpdate = true;
  }
  let rayTip = []; const who1 = t => blockers().who[t];
  // Bầu trời vẽ riêng, trước mọi thứ khác, nên mặt trời luôn ở sau nhà cửa như vật ở rất xa.
  // Máy ảnh của bầu trời đứng yên một chỗ và chỉ quay theo góc nhìn: phóng to, thu nhỏ hay dời khung thì mặt trời không xê dịch. Phía sau lưng người xem thì không vẽ.
  // skyR là bán kính vòng cung, 1 là vừa khít khung hình, mặc định 2.
  const skyS = new T3.Scene(), skyC = new T3.PerspectiveCamera(32, 1, .01, 20); skyC.up.set(0, 0, 1); let skyR = 2, skyRad = .42, skyKey = ''; const SKYQ = .17, skyA = V3(), skyF = V3();
  sunG.add(sky3, burst, glare, ball); sunG.visible = rayM.visible = false; skyS.add(sunG); scene.add(rayM); const sunR = () => Math.hypot(G.L, G.W, G.top) * 1.05, sunP = (d, k = 1) => V3(...d).multiplyScalar(skyRad * k).add(skyA), sunOn = () => !!sunQ?.path && !still, pxK = () => 2 * Math.tan(cam.fov * Math.PI / 360) / canvas.clientHeight;
  const skyIn = d => { const x = (d[0] * skyF.x + d[1] * skyF.y + .5) / .25, k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };      // 1 là trước mặt, 0 là sau lưng
  const skyOne = () => { const tv = Math.tan(cam.fov * Math.PI / 360); return Math.min(.21, tv * cam.aspect * .85); };
  // Xoay quanh nhà ít nhất có thể để mặt trời lúc này nằm gọn trong khung. d là hướng từ nhà tới người xem.
  function sunTurn(d, s) {
    const tv = Math.tan(cam.fov * Math.PI / 360), K = skyOne() * skyR, h = Math.hypot(d.x, d.y), a0 = Math.atan2(d.y, d.x); if (h < .1) return d;
    for (let i = 0; i < 72; i++) { const a = a0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 36, e = V3(Math.cos(a) * h, Math.sin(a) * h, d.z), x = V3(-Math.sin(a), Math.cos(a), 0), u = e.clone().cross(x), S = V3(...s), w = 1 - K * S.dot(e); if (w > .2 && -(s[0] * e.x + s[1] * e.y) > -.1 && Math.abs(K * S.dot(x) / w) < .72 * tv * cam.aspect && (K * S.dot(u) - SKYQ) / w < .8 * tv) return e; } return d;
  }
  function skyTurn() {
    skyC.fov = cam.fov; skyC.aspect = cam.aspect; skyC.quaternion.copy(cam.quaternion); skyC.updateProjectionMatrix(); skyC.updateMatrixWorld(); skyC.matrixWorldInverse.copy(skyC.matrixWorld).invert(); cam.getWorldDirection(skyF); skyA.set(0, -SKYQ, -1).applyQuaternion(cam.quaternion);
    const one = skyOne(), top = Math.max(0, Math.min(1, (-skyF.z - .8) / .17)); skyRad = one * skyR; skyRad += (Math.min(skyRad, one) - skyRad) * top;      // nhìn thẳng từ trên xuống thì thu lại cho thấy đủ vòng
  }
  const skyPx = p => { const q = p.clone().project(skyC); return q.z > 1 ? null : [(q.x + 1) / 2 * canvas.clientWidth, (1 - q.y) / 2 * canvas.clientHeight]; }, sunPx = (d, k) => skyIn(d) > .3 ? skyPx(sunP(d, k)) : null;
  const word = (s, h, c, b) => { const m = new T3.SpriteMaterial({map: tex(256, 128, (g, w, q) => { g.font = `${b ? 700 : 600} 78px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(s, w / 2, q / 2); g.fillStyle = c; g.fillText(s, w / 2, q / 2); }), transparent: true, depthWrite: false, toneMapped: false, sizeAttenuation: false}), e = new T3.Sprite(m); e.userData.px = h; return e; };      // chữ luôn to bằng nhau trên màn hình, lại gần không phình ra
  // Vòng cung cả ngày: vàng là nắng, đỏ là lúc có tấm bị che. Chấm và số là giờ. Vòng chân trời ghi bốn hướng.
  // Vòng cung và chấm giờ luôn mảnh như nhau trên màn hình, lại gần nhà không phình ra che mái.
  const skyK = {value: .001}, skyFw = {value: new T3.Vector2()}, arcW = {value: 2}, slimPx = (m, px, w) => { m.transparent = true; m.depthWrite = false; m.onBeforeCompile = c => { c.uniforms.uK = skyK; c.uniforms.uF = skyFw; c.uniforms.uW = w ?? {value: px}; c.fragmentShader = 'varying float vIn;\n' + c.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.a *= vIn;'); c.vertexShader = 'uniform float uK; uniform float uW; uniform vec2 uF; varying float vIn;\n' + c.vertexShader.replace('#include <begin_vertex>', `vec4 q0 = vec4(position, 1.);
#ifdef USE_INSTANCING
q0 = instanceMatrix * q0;
#endif
vIn = smoothstep(-.5, -.25, dot(q0.xy, uF));
vec3 transformed = position + normal * (uK * uW * max(0., -(modelViewMatrix * q0).z));`); }; m.customProgramCacheKey = () => 'slim' + px; return m; };
  function skyDraw() {
    const Q = sunQ, k = JSON.stringify([Q.path?.[0], Q.path?.length, Q.win, Q.az]), on1 = (d, k) => V3(...d).multiplyScalar(k ?? 1); if (k === skyKey) return; skyKey = k; for (const e of [...sky3.children]) { sky3.remove(e); if (e.isSprite) e.material.map.dispose(); else e.geometry.dispose(); e.material.dispose(); } if (!Q.path) return;
    const P = Q.path, g = new T3.TubeGeometry(new T3.CatmullRomCurve3(P.map(p => on1(p[1]))), 144, 0, 6), n = g.attributes.position.count, C = new Float32Array(3 * n), t0 = P[0][0], t1 = P[P.length - 1][0], cs = [hex('#f5a81c'), hex('#d8402c')]; for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * Math.floor(i / 7) / 144; cs[+(Q.win ?? []).some(([a, b]) => t >= a && t <= b)].toArray(C, 3 * i); } g.setAttribute('color', new T3.BufferAttribute(C, 3)); sky3.add(new T3.Mesh(g, slimPx(new T3.MeshBasicMaterial({vertexColors: true, toneMapped: false}), 2, arcW)));
    const at = t => { const x = (t - t0) / (t1 - t0) * (P.length - 1), i = Math.max(0, Math.min(P.length - 2, Math.floor(x))), a = P[i][1], b = P[i + 1][1]; return a.map((v, j) => v + (b[j] - v) * (x - i)); }, dot = new T3.SphereGeometry(1e-4, 10, 8), H = []; for (let h = Math.ceil(t0); h <= t1; h++) H.push(h); const dots = new T3.InstancedMesh(dot, slimPx(new T3.MeshBasicMaterial({color: 0x102541, toneMapped: false}), 4), H.length); H.forEach((h, i) => { dots.setMatrixAt(i, new T3.Matrix4().setPosition(on1(at(h)))); if (h % 3 === 0) { const e = word(h + 'h', 27, '#102541'); e.position.copy(on1(at(h), 1.1)); sky3.add(e); } }); sky3.add(dots);
    const ring = new T3.Mesh(new T3.TorusGeometry(1, 1e-4, 6, 160), slimPx(new T3.MeshBasicMaterial({color: 0x102541, opacity: .35, toneMapped: false}), 1)); sky3.add(ring);
    [['Bắc', 0], ['Đông', 90], ['Nam', 180], ['Tây', 270]].forEach(([s, a]) => { const e = word(s, 32, a ? '#102541' : '#c8321e', 1); e.position.copy(on1(sunDir({az: a, alt: 0}, Q.az), 1.06)).setZ(.09); sky3.add(e); }); sky3.traverse(e => { e.frustumCulled = false; });
  }
  let still = false, snap = false;      // still: đang chụp hình cho bản vẽ. snap: chụp theo giờ nắng định sẵn.
  function lightUp() {
    if (!G) return; const r = Math.hypot(G.L, G.W, G.top), c = [G.L / 2, G.W / 2, G.top / 2], s = sun.shadow.camera; let k = r * .8, far = r * 4, d = null; if (sunQ && (!still || snap) && !xray) d = sunQ.dir;
    const trk = !!d && (snap || !!sunQ.path), sz = trk && !on.busy?.() && !coarse && gl.capabilities.maxTextureSize >= 4096 ? 4096 : 2048; if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    if (d) {      // Khung đổ bóng ôm vừa nhà mình, sân và nhà bên theo đúng hướng nắng, nên ranh bóng qua mép mái, lan can, bồn, tấm pin gãy rõ từng cạnh.
      const pts = []; for (const x of [-6, G.L + 6]) for (const y of [-6, G.W + 6]) pts.push([x, y, 0], [x, y, 2.2]); for (const x of [-.6, G.L + .6]) for (const y of [-.6, G.W + .6]) pts.push([x, y, G.top + 1.6]); if (parts.nb?.visible) for (const q of nbs) if (q) for (const x of [q.box.min.x, q.box.max.x]) for (const y of [q.box.min.y, q.box.max.y]) if (Math.hypot(x - c[0], y - c[1]) < r * 4) pts.push([x, y, 0], [x, y, q.box.max.z + .6]);
      const D = V3(...d), m = new T3.Matrix4().lookAt(D, V3(), s.up), X = V3().setFromMatrixColumn(m, 0), Y = V3().setFromMatrixColumn(m, 1), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of pts) { const q = V3(p[0] - c[0], p[1] - c[1], p[2] - c[2]); [q.dot(X), q.dot(Y), q.dot(D)].forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); }
      const l = hi[2] + 2; far = l - lo[2] + Math.min(6 * r, r / Math.max(.05, d[2])); sun.position.set(c[0] + d[0] * l, c[1] + d[1] * l, c[2] + d[2] * l); const h = Math.max(0, Math.min(1, sunQ.alt / 25)), v = sunLk.sha; sun.color.copy(WARM[0]).lerp(WARM[1], h); sun.intensity = (trk ? .82 + .45 * v : .9) * Math.min(1, .15 + sunQ.alt / 7); sky.intensity = trk ? .62 - .44 * v : .46; shade.opacity = trk ? .12 + .4 * v : .28;      // bật Sunlight tracker thì nắng và bóng tách rõ hơn, đậm nhạt theo thanh kéo
      sun.target.position.set(...c); s.left = lo[0]; s.right = hi[0]; s.bottom = lo[1]; s.top = hi[1]; s.near = .1; s.far = far; s.updateProjectionMatrix(); const px = Math.max(hi[0] - lo[0], hi[1] - lo[1]) / sz; sun.shadow.normalBias = Math.max(.008, px * 1.3); sun.shadow.bias = -.02 / far; return;
    }
    shade.opacity = .28; sun.shadow.bias = -.0006;
    { sun.position.set(c[0] + r * .5, c[1] - r * .9, r * 1.6); sun.color.copy(WARM[1]); sun.intensity = .55; sky.intensity = .8; }
    sun.target.position.set(...c); s.left = s.bottom = -k; s.right = s.top = k; s.near = .1; s.far = far; s.updateProjectionMatrix(); sun.shadow.normalBias = Math.max(.02, k / 1024 * 1.5);
  }
  function placeSun() {
    sunG.visible = !!sunQ && !still && !(sunQ.alt <= 0 && !sunQ.path) && (sunOn() || !xray && kind === 'dat'); if (!sunG.visible) return void (rayM.visible = false); skyDraw(); skyTurn(); const d = sunQ.dir, k = pxK(), a = skyIn(d), p = sunP(d), z = Math.max(.01, p.dot(skyF)); skyK.value = k / skyRad; skyFw.value.set(skyF.x, skyF.y); sky3.position.copy(skyA); sky3.scale.setScalar(skyRad);
    for (const [e, w, o] of [[ball, .0135, 1], [glare, .085, 1], [burst, .16 + .34 * sunLk.ray, Math.min(1, .35 + .75 * sunLk.ray)]]) { e.position.copy(p); e.scale.setScalar(w * z); e.material.opacity = a * o; e.visible = a > .02; } burst.visible = burst.visible && sunOn() && sunLk.ray > .01;      // mặt trời to bằng nhau ở mọi chỗ trên vòng cung
    for (const e of sky3.children) if (e.isSprite) { e.scale.set(e.userData.px * 2 * k / skyRad, e.userData.px * k / skyRad, 1); e.material.opacity = skyIn(e.position.toArray()); } raysDraw();
  }
  // Con trỏ có đang ở trên mặt trời không, và kéo tới đâu trên vòng cung thì là mấy giờ.
  const overAny = e => { aim(e); return ray.intersectObject(root, true).some(x => x.object.isMesh && x.object.visible && x.object.parent.visible && !x.object.userData.copy); };
  const sunHit = e => { if (!sunOn() || !sunG.visible) return false; const b = canvas.getBoundingClientRect(), p = sunPx(sunQ.dir); return !!p && Math.hypot(e.clientX - b.left - p[0], e.clientY - b.top - p[1]) <= Math.max(e.pointerType === 'touch' ? 26 : 17, .0135 / pxK() + 5) && !overAny(e); };
  // Nắm vòng cung kéo ra hay vào để đổi bán kính: tìm bán kính sao cho chỗ đang nắm chạy sát con trỏ.
  const arcHit = e => { if (!sunOn() || !sunG.visible || skyF.z < -.8) return null; const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let got = null, m = e.pointerType === 'touch' ? 16 : 8; for (let i = 0, a = null; i < sunQ.path.length; i++) { const d = sunQ.path[i][1], q = sunPx(d); if (a && q) { const u = q[0] - a[0], v = q[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))), w = Math.hypot(a[0] + u * k - x, a[1] + v * k - y); if (w < m) { m = w; got = d; } } a = q; } return got && !overAny(e) ? got : null; };
  const arcHot = v => { if ((arcW.value > 2) !== v) { arcW.value = v ? 3.6 : 2; tick(); } };
  function arcTo(e, d) { const b = canvas.getBoundingClientRect(), r0 = skyRad / skyR; let best = skyR, m = 1e9; for (let k = 1; k <= 4.001; k += .02) { const q = skyPx(V3(...d).multiplyScalar(r0 * k).add(skyA)), w = q ? Math.hypot(q[0] - e.clientX + b.left, q[1] - e.clientY + b.top) : 1e9; if (w < m) { m = w; best = k; } } return +best.toFixed(2); }
  function sunT(e, t0) {
    const b = canvas.getBoundingClientRect(), m = [e.clientX - b.left, e.clientY - b.top], P = sunQ.path.filter(p => Math.abs(p[0] - t0) < 1.6).map(p => [p[0], sunPx(p[1])]); let best = t0, d0 = 1e9;
    for (let i = 1; i < P.length; i++) { const [a, p] = P[i - 1], [c, q] = P[i]; if (!p || !q) continue; const x = q[0] - p[0], y = q[1] - p[1], k = Math.max(0, Math.min(1, ((m[0] - p[0]) * x + (m[1] - p[1]) * y) / (x * x + y * y || 1))), d = Math.hypot(p[0] + x * k - m[0], p[1] + y * k - m[1]) + Math.abs(a - t0) * .5; if (d < d0) { d0 = d; best = a + (c - a) * k; } } return best;
  }
  // ----- Bóng che trên tấm pin -----
  let shN = 0, shMesh = null, shL = []; const shBox = document.createElement('div'); shBox.className = 'v3-shl'; stage.append(shBox);
  function shadeOff() { if (shMesh) { shMesh.parent?.remove(shMesh); shMesh.geometry.dispose(); shMesh = null; } shL = []; shBox.textContent = ''; }
  // Gom mọi khối đang dựng thành tam giác, mỗi tam giác mang mã vật: nhà mình, nhà bên, vật cản, tấm pin, khung, tủ, inverter, pin, máng, trụ, tường rào.
  let blk = null; const blockers = () => blk ??= blocks();
  function blocks() {
    const tri = [], tag = [], who = [], idx = {}, code = q => idx[q] ??= who.push(q) - 1, v = V3(), M = new T3.Matrix4(), I = new T3.Matrix4(), one = (g, m, c) => { const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count; for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); tri.push(v.x, v.y, v.z); } for (let i = 0; i < n / 3; i++) tag.push(c); };
    root.updateMatrixWorld(true); const HAS = {nha: 1, nb: 1, pv: 1, rail: 1, inv: 1, tu: 1, bess: 1, mang: 1, luoi: 1, vach: 1, dat: 1};
    for (const t in parts) { if (!HAS[t] || t === 'rail' && !parts.rail.children.some(e => e.userData.frames)) continue; parts[t].traverse(e => { if (!e.isMesh || e.userData.copy || e.isSprite) return; const u = e.userData; if (t === 'luoi' && u.route !== 'tru') return;
      const c = code(u.ob != null ? 'ob:' + u.ob : t === 'nb' ? 'nb:' + u.nb : u.dev ? 'dev:' + u.dev : t === 'nha' ? u.lip ? 'lip' : 'nha:' + (u.zone ?? '') : t === 'rail' ? 'khung' : t === 'luoi' ? 'tru' : t);
      if (e.isInstancedMesh) { if (e.geometry.type === 'PlaneGeometry' || e.count > 6000) return; for (let i = 0; i < e.count; i++) { e.getMatrixAt(i, I); one(e.geometry, M.multiplyMatrices(e.matrixWorld, I), c); } } else one(e.geometry, e.matrixWorld, c); }); }
    return {B: bvhOf(Float32Array.from(tri), tag), who};
  }
  // Tính dần từng tấm để máy không khựng. done nhận danh sách tấm bị che cùng vật che.
  function shadeRun(L, done) {
    const my = ++shN; if (!root || !R.n || !L.length) return done([]); const {B, who} = blockers(), S = R.layout.flatMap((l, f) => l.map(q => [f, q])), g = S.length > 240 ? [[.06, .06], [.94, .06], [.5, .5], [.06, .94], [.94, .94]] : [.06, .5, .94].flatMap(a => [.06, .5, .94].map(b => [a, b])), out = []; let i = 0;
    const step = () => { if (my !== shN) return; const t0 = performance.now(); while (i < S.length && performance.now() - t0 < (on.busy?.() ? 4 : 14)) { const [f, q] = S[i++], m = pvMatrix(f, q.u, q.v, lf(f), q.w, q.h), n = V3().setFromMatrixColumn(m, 2).normalize().toArray(), it = ngItem(B, g.map(([a, b]) => V3(a, b, .06).applyMatrix4(m).toArray()), n, L); out.push({f, id: q.id, u: q.u + q.w / 2, v: q.v + q.h / 2, m, n, np: g.length, hit: it.hit, back: it.back, phut: it.phut, sun: it.sun, lost: it.lost, by: [...it.by].map(([c, k]) => [who[c], k]).sort((a, b) => b[1] - a[1])}); } i < S.length ? requestAnimationFrame(step) : done(out); }; step();
  }
  // Tô vàng, cam, đỏ theo tổng giờ bị che trong ngày. L: tấm bị che, tag: nhãn khung giờ của từng cụm.
  function shadeShow(L, tag) {
    shadeOff(); if (L.length) { const g = new T3.PlaneGeometry(1, 1); g.translate(.5, .5, .04); shMesh = many('pv', g, mats.shade ??= new T3.MeshStandardMaterial({transparent: true, opacity: .6, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), L.map(q => q.m)); L.forEach((q, i) => shMesh.setColorAt(i, hex(q.c ?? NG_MAU[ngMau(q.phut)][0]))); shMesh.castShadow = false; shMesh.renderOrder = 2.6; }
    shL = tag.map(t => { const b = document.createElement('button'); b.type = 'button'; b.dataset.shade = t.i; b.textContent = t.s; b.title = t.title; b.style.setProperty('--c', t.c); shBox.append(b); return {b, p: V3(...G.roof(t.f, t.u, t.v, lf(t.f) + .1))}; }); draw();
  }
  function shadeTags() {
    const on = (kind === 'dat' || kind === 'plan') && !hide.has('pv') && !still, put = []; for (const q of shL) { const a = on && toPx(q.p); q.b.hidden = !a; if (!a) continue; const w = q.w ||= q.b.offsetWidth, h = 24; let x = Math.max(4, Math.min(canvas.clientWidth - w - 4, a[0] - w / 2)), y = a[1] - h / 2; for (const o of put) if (Math.abs(o.x - x) < Math.max(o.w, w) && Math.abs(o.y - y) < h + 2) y = o.y + h + 3; put.push({x, y, w}); q.b.style.left = x.toFixed(1) + 'px'; q.b.style.top = y.toFixed(1) + 'px'; }
  }
  const vKey = () => JSON.stringify([G.V, V.vach, V.truc, V.dat]); let vk0 = '';
  const objOf = id => { for (const t in parts) for (const o of parts[t].children) if (o.userData.id === id) return o; };
  function relayout(end) { D = devices(R, V, G); T = routes(R, G, D, V.way); if (vKey() !== vk0) { vk0 = vKey(); walls(); vachMesh(); if (end) ntKey = ''; } for (const q of D) { const o = objOf(q.id); if (o) seat(o, q); } cables(); if (end) openings(); look(); }
  const cutM = {}, edgeCut = Object.assign(edgeMat.clone(), {clippingPlanes: catP, clipIntersection: true});
  function look(quiet) {
    vk0 = vKey(); setCut(); const cut = cutOn(), vs = parts.vach, nk = JSON.stringify(cut && cutC); if (nk !== ntKey) { ntKey = nk; if (parts.nt) { root.remove(parts.nt); free(parts.nt); delete parts.nt; } interior(); } if (vs) vs.traverse(e => { if (!e.isMesh) return; e.userData.solid ??= e.material; e.material = xray ? (e.userData.ghost ??= Object.assign(e.userData.solid.clone(), {transparent: true, opacity: .3, depthWrite: false})) : e.userData.solid; });
    for (const [t] of TAGS) if (parts[t]) parts[t].visible = !hide.has(t) && (t !== 'nt' || xray || cut || hide.has('nha')) && (t !== 'dat' && t !== 'nb' || kind === 'dat') && (t !== 'nen' || kind !== 'dat'); if (parts.cat) parts.cat.visible = !hide.has('nha');
    // Trong suốt chỉ áp cho nhà. Tấm pin, rail, dây, inverter, tủ và BESS vẫn rõ.
    parts.nha.traverse(e => { if (!e.isMesh) { if (e.isLineSegments) e.material = xray ? edgeSoft : cut ? edgeCut : edgeMat; return; } e.userData.solid ??= e.material; e.material = xray ? (e.userData.ghost ??= Object.assign(e.userData.solid.clone(), {transparent: true, opacity: .07, depthWrite: false})) : cut ? (cutM[e.userData.solid.uuid] ??= Object.assign(e.userData.solid.clone(), {clippingPlanes: catP, clipIntersection: true, clipShadows: true, side: T3.DoubleSide})) : e.userData.solid; e.castShadow = !xray; e.renderOrder = xray ? 1 : 0; });
    parts.pv?.traverse(e => { if (!e.isMesh) return; e.userData.solid ??= e.material; e.material = xray ? (e.userData.ghost ??= Object.assign(e.userData.solid.clone(), {transparent: true, opacity: .9, stencilWrite: true, stencilRef: 1, stencilZPass: T3.ReplaceStencilOp})) : e.userData.solid; e.castShadow = !xray; e.renderOrder = xray ? 2.5 : 0; });
    parts.at?.traverse(e => { if (!e.isMesh) return; e.userData.solid ??= e.material; e.material = cut ? (cutM[e.userData.solid.uuid] ??= Object.assign(e.userData.solid.clone(), {clippingPlanes: catP, clipIntersection: true, clipShadows: true, side: T3.DoubleSide})) : e.userData.solid; });
    lightUp(); outline(); draw(); if (!quiet) on.change?.();
  }
  // Các tấm đang chọn trên mặt mái f, đi cùng nhau khi kéo. Chọn tấm, chuỗi hay Zone do app.js quyết định.
  const group3 = f => R.layout[f]?.flatMap((q, j) => sel?.pvs?.has(q.id) ? [j] : []) ?? [];
  // Phần đang chọn: phủ cam và viền dày theo điểm ảnh, nên nhìn xa hay gần đều rõ. Dây giữ màu của nó, nằm trên nền cam.
  const lit = {}, glowMat = (c, o = 1) => lit[c + o] ??= new T3.MeshBasicMaterial({color: hex(c), depthTest: false, depthWrite: false, transparent: true, opacity: o, toneMapped: false});
  let grips = [];      // tay nắm của vách đang chọn: m dời cả vách, l kéo dài hay thu ngắn
  function outline(bad) {
    grips = []; parts.cat?.children.forEach(e => { if (e.userData.cat != null) e.visible = !sel?.vach; }); if (mark) { scene.remove(mark); mark.traverse(e => { if (e.geometry && e.geometry !== unit) e.geometry.dispose(); e.dispose?.(); }); mark = null; } if (!sel || !root) return;
    const C = bad ? '#d01818' : '#ff9d00', grp = new T3.Group(), sets = [], line = (S, c, px, o) => { if (!S.length) return; const e = new T3.InstancedMesh(unit, glowMat(c, o), S.length); e.frustumCulled = false; e.renderOrder = o < 1 ? 9 : 10; grp.add(e); sets.push({e, S, px}); }, fill = (g, M) => { const e = new T3.InstancedMesh(g, glowMat(C, .13), M.length); M.forEach((m, i) => e.setMatrixAt(i, m)); e.frustumCulled = false; e.renderOrder = 8; grp.add(e); }, wire = P => P.slice(1).map((q, i) => [P[i], q]), dotAt = (id, p, ic = id) => { const e = new T3.Sprite(gripMat(ic)); e.position.set(...p); e.renderOrder = 12; e.userData.grip = id; grp.add(e); e.updateMatrixWorld(); grips.push(e); };
    const cube = c => [0, 1, 2, 3].flatMap(i => { const j = (i + 1) % 4; return [[c[i], c[j]], [c[i + 4], c[j + 4]], [c[i], c[i + 4]]]; });
    if (sel.route === 'tru') { const p = hide.has('luoi') ? null : T.find(t => t.pole)?.pole; if (p) { const S = [[[...p, 0], [...p, 6.2]], [[p[0] - .75, p[1], 5.75], [p[0] + .75, p[1], 5.75]]]; line(S, C, 12, .45); line(S, C, 4, 1); } }
    else if (sel.route) { const L = T.find(t => t.id === sel.route); if (L && !hide.has(L.tag)) { const by = {}; for (const r of L.runs) if (r.c !== 'link' && (!sel.rz || !r.z || r.z === sel.rz)) (by[r.c] ??= []).push(...wire(r.p)); line(Object.values(by).flat(), C, 10, .6); for (const c in by) line(by[c], bad ? C : LOOK[c], 2.6, 1); } }
    else if (sel.rail != null) { if (!hide.has('rail')) { const S = railsOf(R).filter((q, i) => i === sel.rail || i === (sel.rail ^ 1)).map(q => [G.roof(q.f, ...q.a, lf(q.f)), G.roof(q.f, ...q.b, lf(q.f))]); line(S, C, 11, .45); line(S, C, 4, 1); } }
    else if (sel.th != null) { const q = ladd.find(q => q.i === sel.th); if (q && !hide.has('at')) { const h = TH.w / 2, P = (s, z) => G.wall(q.w, q.u + s, z, q.off); line(q.bars.filter(b => b.k !== 'do').map(b => [b.a, b.b]), C, 2.5, 1); if (!still) { dotAt('z1', P(0, q.z1 + .12), 'v'); dotAt('z0', P(0, q.z0 + Math.min(.25, q.len * .2)), 'v'); dotAt('m', P(h + .25, (q.z0 + q.z1) / 2)); } } }
    else if (sel.ob != null && isWalk(R.obs?.[sel.ob])) { const o = R.obs[sel.ob], f = o.f || 0; if (!hide.has('at')) { const at = (u, v, k) => wkPt(G, f, u, v, k), q = [[o.u, o.v], [o.u + o.w, o.v], [o.u + o.w, o.v + o.d], [o.u, o.v + o.d]], hz = o.w >= o.d; line(cube([...q.map(a => at(...a, -.04)), ...q.map(a => at(...a, .06))]), C, 3, 1); if (!still) { dotAt('e0', hz ? at(o.u, o.v + o.d / 2, .1) : at(o.u + o.w / 2, o.v, .1), 'l'); dotAt('e1', hz ? at(o.u + o.w, o.v + o.d / 2, .1) : at(o.u + o.w / 2, o.v + o.d, .1), 'l'); } } }
    else if (sel.ob != null) { const o = R.obs?.[sel.ob], f = o?.f || 0; if (o && !hide.has('nha')) { const at = (u, v, k) => { const p = deckAt(G, f, u, v); return [p[0], p[1], p[2] + k]; }, q = [[o.u, o.v], [o.u + o.w, o.v], [o.u + o.w, o.v + o.d], [o.u, o.v + o.d]], c = [...q.map(a => at(...a, .03)), ...q.map(a => at(...a, o.h))], g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([4, 5, 6, 4, 6, 7, ...[0, 1, 2, 3].flatMap(i => { const j = (i + 1) % 4; return [i, j, j + 4, i, j + 4, i + 4]; })].flatMap(i => c[i]), 3)); fill(g, [new T3.Matrix4()]); line(cube(c), C, 3.5, 1); } }
    else if (sel.vach && G.V && !hide.has('vach')) { const q = G.V, c = (z, o) => [G.wall(q.pw, 0, z, o[0]), G.wall(q.pw, q.len, z, o[0]), G.wall(q.pw, q.len, z, o[1]), G.wall(q.pw, 0, z, o[1])], o = q.k === 'hoc' ? [0, q.dp] : [-VT, 0]; line(cube([...c(.02, o), ...c(q.z1, o)]), C, 2, 1); if (!still) { const y = (o[0] + o[1]) / 2; dotAt('m', G.wall(q.pw, q.len / 2, q.z1, y)); dotAt('l', G.wall(q.pw, q.len, q.z1 / 2, y)); } }
    else if (sel.vach && !G.V && D[0]) { const M = rigDevs(V, G, D), w = D[0].w, m = .08, a = Math.min(...M.map(q => q.u - q.w3[0] / 2)) - m, b = Math.max(...M.map(q => q.u + q.w3[0] / 2)) + m, z0 = Math.min(...M.map(q => q.z)) - m, z1 = Math.max(...M.map(q => q.z + q.w3[1])) + m, d = Math.max(...M.map(q => q.w3[2])) + m, c = z => [G.wall(w, a, z, 0), G.wall(w, b, z, 0), G.wall(w, b, z, d), G.wall(w, a, z, d)]; line(cube([...c(z0), ...c(z1)]), C, 2.5, 1); if (!still) dotAt('m', G.wall(w, (a + b) / 2, z1, d / 2)); }
    else if (sel.truc && !hide.has('truc')) { const e = wires.find(e => e.userData.truc && e.isMesh); if (e) { const a = e.geometry.attributes.position, P = [0, 1].flatMap(top => { const z = [...Array(a.count).keys()].map(i => a.getZ(i)), h = top ? Math.max(...z) : Math.min(...z), L = [...Array(a.count).keys()].filter(i => Math.abs(z[i] - h) < 1e-3).map(i => [a.getX(i), a.getY(i)]), x = L.map(p => p[0]), y = L.map(p => p[1]); return [[Math.min(...x), Math.min(...y), h], [Math.max(...x), Math.min(...y), h], [Math.max(...x), Math.max(...y), h], [Math.min(...x), Math.max(...y), h]]; }); line(cube(P), C, 3.5, 1); } }
    else if (sel.fr && !hide.has('rail')) { const L = frameOf(R, G).bars.filter(b => (b.z ?? '1') === sel.fr && b.k !== 'be'); if (L.length) line(L.map(b => [b.a, b.b]), C, 2.5, 1); }
    else if (sel.dev) { const q = D.find(x => x.id === sel.dev), o = q && objOf(q.id); if (o && !hide.has(q.tag)) { const [w, d, h] = [q.w3[0] + .06, q.w3[2] + .08, q.w3[1] + .06], y = -q.w3[2] / 2 - .02; o.updateMatrix(); fill(box(w, d, h, 0, y, -.03), [o.matrix]); line(cube([-.03, h - .03].flatMap(z => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => V3(a * w / 2, y + b * d / 2, z).applyMatrix4(o.matrix).toArray()))), C, 3.5, 1); } }
    else if (sel.pvs?.size && !hide.has('pv')) { const S = [], M = []; for (let f = 0; f < R.layout.length; f++) for (const j of group3(f)) { const q = R.layout[f][j], m = pvMatrix(f, q.u, q.v, lf(f), q.w, q.h); M.push(m); const c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => V3(x, y, .06).applyMatrix4(m).toArray()); for (let i = 0; i < 4; i++) S.push([c[i], c[(i + 1) % 4]]); } if (M.length) fill(new T3.BoxGeometry(1, 1, .05).translate(.5, .5, .05), M); line(S, C, M.length > 60 ? 2 : 3.5, 1); }
    else if (sel.nb != null && nbs[sel.nb] && parts.nb?.visible) { const {P, h} = nbs[sel.nb]; line(cube([-.05, h].flatMap(z => P.map(p => [...p, z]))), C, 3, 1); }
    else if (sel.dat && parts.dat?.visible) { const d = datOf(V), B = datBox(G, d), a = B.a - 1.2, b = B.b + 1.2, k = d.y + d.h, ring = (k0, k1, z) => { const c = [[a, k0], [b, k0], [b, k1], [a, k1]].map(([s, q]) => B.at(s, q, z)); return c.map((p, i) => [p, c[(i + 1) % 4]]); }; line([...ring(B.back - B.o - 1.2, d.y, -.05), ...ring(k, k + d.d, -.05)], C, 3, 1); }
    else if (sel.zone === '1' && !G.B && current !== 'inv' && current !== 'main') { if (!hide.has('nha')) line(cube([0, G.top ?? G.H].flatMap(h => [[0, 0, h], [G.L, 0, h], [G.L, G.W, h], [0, G.W, h]])), C, 3, 1); }
    else if (sel.zone && G.B && current !== 'inv' && current !== 'main') { const b = G.B.find(x => x.z.id === sel.zone); if (b && !hide.has('nha')) { const z = ghostZ ?? b.z, q = zBox(z), top = b.G.top + .15, c = [0, top].flatMap(h => [[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.d], [q.x, q.y + q.d]].map(p => [...p, b.z0 + h])); if (ghostZ) fill(box(q.w, q.d, top, q.x + q.w / 2, q.y + q.d / 2, b.z0), [new T3.Matrix4()]); line(cube(c), C, 3.5, 1); } }
    if (!grp.children.length) return; grp.userData = {sets, at: null}; mark = grp; scene.add(mark);
  }
  // Giữ bề dày viền theo điểm ảnh khi phóng to, thu nhỏ hay xoay.
  function fitMark() {
    const u = mark?.userData, h = canvas.clientHeight; if (!u || !h || u.at && u.h === h && u.at.distanceTo(cam.position) < cam.position.distanceTo(ctl.target) * .03) return; u.at = cam.position.clone(); u.h = h; const k = Math.tan(cam.fov * Math.PI / 360) * 2 / h, m = V3(), a = V3(), b = V3(), d = V3();
    for (const {e, S, px} of u.sets) { S.forEach(([p, q], i) => { a.set(...p); b.set(...q); const t = Math.max(.004, m.addVectors(a, b).multiplyScalar(.5).distanceTo(cam.position) * k * px); d.subVectors(b, a); if (d.lengthSq() < 1e-10) d.set(1e-3, 0, 0); d.setLength(t / 2); e.setMatrixAt(i, bar(a.sub(d).toArray(), b.add(d).toArray(), t, t)); }); e.instanceMatrix.needsUpdate = true; }
  }

  // ----- Vẽ và nhãn -----
  let ask = 0, full = true; const tick = () => { if (!ask) ask = requestAnimationFrame(() => { ask = 0; const f = full; full = false; paint(f); }); }, draw = () => { full = true; tick(); };      // chỉ mặt trời chạy thì không xếp lại nhãn
  // Nhìn xiên quá, hai tay nắm nằm sát nhau thì chỉ giữ tay nắm dời, khỏi nắm nhầm.
  function gripGap() { const l = grips.find(e => e.userData.grip === 'l'), m = grips.find(e => e.userData.grip === 'm'); if (!l || !m) return; const a = toPx(l.position), b = toPx(m.position); l.visible = drag?.l0 != null || !!a && !!b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 48; }
  const paint3 = () => { if (!sunG.visible) return gl.render(scene, cam); gl.render(skyS, skyC); gl.autoClear = false; gl.clearDepth(); gl.render(scene, cam); gl.autoClear = true; };
  function paint(f = true) { if (!root || !canvas.width) return; if (!f) { placeSun(); return paint3(); } clip(); fitMark(); fadeNb(); placeSun(); shadeTags(); for (const e of grips) { e.scale.setScalar((canvas.clientWidth < 600 ? 38 : 30) / canvas.clientHeight * 2 * Math.tan(cam.fov * Math.PI / 360)); e.updateMatrixWorld(); } gripGap(); paint3(); tags(); dimsDraw(); }
  // ----- Đo kích thước: bấm hai điểm, bắt dính vào góc gần con trỏ -----
  let rule = false, dims = [], dimA = null, dimC = null; const dimE = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); dimE.setAttribute('class', 'v3-lead'); dimE.setAttribute('aria-hidden', 'true'); stage.insertBefore(dimE, labels.nextSibling);
  const toPx = p => { const q = p.clone().project(cam); return q.z > 1 ? null : [(q.x + 1) / 2 * canvas.clientWidth, (1 - q.y) / 2 * canvas.clientHeight]; };
  function dimsDraw() {
    let g = ''; const seg = (a, b, now) => { const p = toPx(a), q = toPx(b); if (p && q) g += dimLine(p, q, a.distanceTo(b), now); }; for (const [a, b] of dims) seg(a, b); if (rule) { if (dimA && dimC) seg(dimA, dimC, 1); const p = (dimC ?? dimA) && toPx(dimC ?? dimA); if (p) g += dimDot(p); } if (dimE.innerHTML || g) dimE.innerHTML = g;
  }
  // Góc mái, chân tường, góc tấm pin. Các khối khác (tủ, inverter, vật cản, máng) lấy đỉnh của chính khối bị bấm trúng.
  const roofCorners = () => { const z = []; for (const b of blocksOf(R, G)) { const g = b.G, add = p => z.push(V3(...b.put(p))), two = !g.flat && b.R.faces === 2; for (const x of [0, g.L]) { for (const y of [0, g.W]) add([x, y, 0]); add(g.roof(0, x, 0, 0)); add(g.roof(0, x, g.s, 0)); if (two) add(g.roof(1, x, 0, 0)); if (g.flat) { add([x, 0, g.H]); add([x, g.W, g.H]); } } } return z; };
  function dimPoint(e) {
    aim(e); const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, h = ray.intersectObject(root, true).find(x => x.object.isMesh && seen(x.object)), b = canvas.getBoundingClientRect(), m = [e.clientX - b.left, e.clientY - b.top], px = h ? h.distance * Math.tan(cam.fov * Math.PI / 360) * 2 / canvas.clientHeight : 0, C = roofCorners(), k = h && h.instanceId != null && pvMesh.indexOf(h.object) < 2 && pvMesh.includes(h.object) ? pvIndex[h.instanceId] : null;
    if (parts.pv?.visible !== false) R.layout.forEach((l, f) => { for (const q of l) for (const [x, y] of [[0, 0], [q.w, 0], [q.w, q.h], [0, q.h]]) C.push(V3(...G.roof(f, q.u + x, q.v + y, lf(f)))); });
    if (h && !k) { const o = h.object, a = o.geometry.attributes.position, X = o.matrixWorld.clone(); if (h.instanceId != null) { const I = new T3.Matrix4(); o.getMatrixAt(h.instanceId, I); X.multiply(I); } if (a.count < 3000) for (let i = 0; i < a.count; i++) C.push(V3().fromBufferAttribute(a, i).applyMatrix4(X)); }
    let r = e.pointerType === 'touch' ? 20 : 11, z = h?.point ?? null; for (const c of C) { if (h && c.distanceTo(h.point) > px * 45) continue; const q = toPx(c), d = q ? Math.hypot(q[0] - m[0], q[1] - m[1]) : 1e9; if (d < r - .01) { r = d; z = c; } } return z;
  }
  function dimTap(e) { const p = dimPoint(e); if (!p) return; if (!dimA) dimA = p; else if (p.distanceTo(dimA) > .002) { dims.push([dimA, p]); dimA = null; } dimC = null; draw(); on.dims?.(); }
  const clip = () => { const r = Math.hypot(G.L, G.W, G.top), d = cam.position.distanceTo(V3(G.L / 2, G.W / 2, G.top / 2)); cam.near = Math.max(.05, (d - r * .75) * .6); if (sunOn()) cam.near = Math.min(cam.near, Math.max(.25, (d - r * 1.35) * .6)); cam.far = d + r * 4; cam.updateProjectionMatrix(); };
  // Nhãn: spots tìm điểm neo và chướng ngại, arrange chọn chỗ thoáng nhất quanh điểm neo. Dùng chung cho màn hình và ảnh xuất ra bản vẽ.
  // mode 1: chỉ tên ngắn. mode 2: thêm quy cách, khối lượng.
  const TAGH = 20, seer = new T3.Raycaster(), last = {};
  function spots(w, h, mode) {
    const p = V3(), px = at => { p.set(...at).project(cam); return p.z > 1 ? null : [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; }, inn = a => a && a[0] > 6 && a[1] > 6 && a[0] < w - 6 && a[1] < h - 6;
    const solid = [...(xray || hide.has('nha') ? [] : parts.nha.children.filter(e => e.isMesh)), ...(xray || hide.has('vach') || !parts.vach ? [] : parts.vach.children.filter(e => e.isMesh))], seenAt = at => { if (!solid.length) return true; const t = V3(...at), d = t.clone().sub(cam.position), l = d.length(); seer.set(cam.position, d.normalize()); seer.near = 0; seer.far = l - .12; return !seer.intersectObjects(solid, false).some(h => h.object.userData.vach || !gone(h.point)); };
    const out = [], boxes = [], dots = [], few = w < 480, put = (id, cand, s, more, c, o) => { for (const at of cand) { const a = px(at); if (inn(a) && seenAt(at)) { out.push({id, x: a[0], y: a[1], s: mode === 2 && more ? `${s} ${more}` : s, c, ...o}); return; } } };
    for (const q of D) { if (hide.has(q.tag)) continue; const [bw, bh, bd] = q.w3, P = [-1, 1].flatMap(a => [0, 1].flatMap(b => [0, bd].map(o => px(G.wall(q.w, q.u + a * bw / 2, q.z + b * bh, o))))); if (P.some(a => !a)) continue; const X = P.map(a => a[0]), Y = P.map(a => a[1]), b = {id: q.id, x: Math.min(...X), y: Math.min(...Y), w: Math.max(...X) - Math.min(...X), h: Math.max(...Y) - Math.min(...Y)}; boxes.push(b); }
    const n = k => D.filter(o => o.kind === k).length, many = k => n(k) > (few ? 2 : 6), x2 = q => many(q.kind) ? ` × ${n(q.kind)}` : n(q.kind) > 1 ? ' ' + q.id.replace(/\D/g, '') : '';
    for (const q of D) { if (hide.has(q.tag) || many(q.kind) && !/^(inv|bess)1$/.test(q.id) && q.kind !== 'cab') continue; const col = LOOK.cab[q.id] ?? TAGS.find(t => t[0] === q.tag)[2], [s, more] = {db: ['DB Solar', `${R.phase} pha, ${VN(q.w3[0] * 100)} × ${VN(q.w3[1] * 100)} cm`], main: ['Tủ Tổng', ''], prio: ['Tủ Ưu Tiên', ''], meter: ['Công tơ', ''], inv: ['Inverter' + x2(q), `${VN(R.kw)} kW`], bess: ['BESS' + x2(q), `${VN(R.batt / (many('bess') ? 1 : n('bess')), 1)} kWh`]}[q.kind === 'cab' ? q.id : q.kind];
      if (few && q.id === 'meter') continue; put(q.id, [G.wall(q.w, q.u, q.z + q.w3[1] / 2, q.w3[2] + .04)], s, more, col, {box: boxes.find(b => b.id === q.id)}); }
    if (!hide.has('pv') && R.n) { const c = R.layout.flatMap((l, f) => { const m = l.map(q => [q.u + q.w / 2, q.v + q.h / 2]); if (!m.length) return []; const u = m.reduce((t, q) => t + q[0], 0) / m.length, k = Math.max(...m.map(q => q[1])); return m.sort((a, b) => Math.hypot(a[0] - u, a[1] - k) - Math.hypot(b[0] - u, b[1] - k)).slice(0, 3).map(q => G.roof(f, ...q, lf(f) + .06)); }); put('pv', c, 'PV', `${VN(R.n)} tấm, ${VN(R.kwp, 2)} kWp`, '#1d3f73', {on: 1}); }
    if (mode === 2 && G.B && !hide.has('nha')) for (const b of G.B) put('z' + b.z.id, [[.12, .3], [.88, .3], [.5, .12]].map(([a, v]) => G.roof(b.i * ZF, b.G.L * a, b.G.s * v, .15)), b.z.name, zText(b.z), LOOK.roof[zCol(b.z)][1]);
    const m1 = t => `${VN(t.len, 1)} m`, name = {grid: ['Grid', t => `${R.run} × ${R.grid.s} mm², ${m1(t)}`], back: ['Backup', t => `${R.run} × ${R.back.s} mm², ${m1(t)}`], dc: ['DC', t => `${R.strings} chuỗi, TB ${m1(t)}`], pe: ['PE', m1], ct: ['CT', m1], svc: ['Điện lưới', () => '']};
    for (const t of T) { if (hide.has(t.tag)) continue; for (const r of t.inner ? [] : t.runs) for (let i = 1; i < r.p.length; i++) { const a = px(r.p[i - 1]), b = px(r.p[i]); if (!a || !b) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(40, Math.ceil(l / 12)); for (let q = 0; q <= k; q++) dots.push([a[0] + (b[0] - a[0]) * q / k, a[1] + (b[1] - a[1]) * q / k]); }
      if (!name[t.id] || few && ['pe', 'ct', 'svc'].includes(t.id)) continue; const P = t.pts?.length > 1 ? t.pts : t.runs[0]?.p; if (!P) continue; const seg = P.slice(1).map((e, i) => [P[i], e, dist(P[i], e)]).sort((a, b) => b[2] - a[2]).slice(0, 5), f0 = {grid: .5, back: .32, dc: .5, pe: .74, ct: .66}[t.id] ?? .5;
      put(t.id, seg.flatMap(([a, e]) => [f0, .5, .2, .85].map(f => a.map((x, j) => x + (e[j] - x) * f))), name[t.id][0], name[t.id][1](t), LOOK[t.tag]); }
    return {out, boxes, dots};
  }
  function arrange({out, boxes, dots}, w, h, busy, keep) {
    const done = [], cut = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)), grow = (r, k) => ({x: r.x - k, y: r.y - k, w: r.w + 2 * k, h: r.h + 2 * k});
    const DIR = [[1, -.35], [-1, -.35], [1, .35], [-1, .35], [0, -1], [0, 1], [.8, -1], [-.8, -1], [.8, 1], [-.8, 1]];
    return out.map(o => { let best = null; const lw = o.w, b = o.box, hx = b ? b.w / 2 : 0, hy = b ? b.h / 2 : 0;
      const spot = (key, x, y, far) => { const r = {x, y, w: lw, h: TAGH}; if (x < 3 || y < 3 || x + lw > w - 3 || y + TAGH > h - 3 || busy.some(q => cut(r, grow(q, 3))) || done.some(q => cut(r, grow(q, 2)))) return; let s = far; for (const q of boxes) s += cut(r, q) / (lw * TAGH) * 160; for (const d of dots) if (d[0] > x - 1 && d[0] < x + lw + 1 && d[1] > y - 1 && d[1] < y + TAGH + 1) s += 7; for (const q of out) if (q !== o && q.x > x - 3 && q.x < x + lw + 3 && q.y > y - 3 && q.y < y + TAGH + 3) s += 25; if (b) { const gap = q => Math.hypot(Math.max(0, q.x - x - lw, x - q.x - q.w), Math.max(0, q.y - y - TAGH, y - q.y - q.h)), g = gap(b); for (const q of boxes) if (q !== b && gap(q) < g + 4) s += 45; } if (keep && last[o.id] === key) s -= 22; if (!best || s < best.s) best = {s, key, ...r}; };
      if (o.on) spot('on', o.x - lw / 2, o.y - TAGH / 2, 2);
      for (const k of [8, 20, 34, 52, 74, 100]) DIR.forEach(([a, c], i) => { const x = o.x + a * (hx + k) + (a > .5 ? 0 : a < -.5 ? -lw : -lw / 2), y = o.y + c * (hy + k) - TAGH / 2; spot(k + '-' + i, x, y, k * .55 + i * .4); });
      if (!best || best.s > 170) { delete last[o.id]; return {...o, off: true}; } if (keep) last[o.id] = best.key; done.push(best);
      // Đường dẫn chạm mép thiết bị, không đâm vào giữa.
      const lx = Math.max(best.x, Math.min(best.x + lw, o.x)), ly = Math.max(best.y, Math.min(best.y + TAGH, o.y)); let ax = o.x, ay = o.y; if (b) { ax = Math.max(b.x, Math.min(b.x + b.w, lx)); ay = Math.max(b.y, Math.min(b.y + b.h, ly)); } return {...o, x: ax, y: ay, bx: best.x, by: best.y, lx, ly, h: TAGH}; });
  }
  function tags() {
    const w = canvas.clientWidth, h = canvas.clientHeight, S = labelMode ? spots(w, h, labelMode) : {out: [], boxes: [], dots: []}, out = S.out, L = [], rig = sel?.vach ? rigDevs(V, G, D).map(q => q.id) : [];
    while (labels.children.length > out.length) labels.lastChild.remove(); while (labels.children.length < out.length) labels.append(document.createElement('span'));
    out.forEach((o, i) => { const e = labels.children[i]; e.id0 = o.id; e.classList.toggle('on', !!sel && (sel.vach ? rig.includes(o.id) : o.id === (sel.dev ?? sel.route))); if (e.dataset.s !== o.s) { e.dataset.s = o.s; e.textContent = o.s; e.w = 0; } e.style.setProperty('--c', o.c); e.hidden = false; o.w = e.w ||= e.offsetWidth; });
    arrange(S, w, h, [...stage.querySelectorAll('.v3-bar,.v3-kit,.v3-zoom,.v3-lab,.v3-sun,.v3-shl button:not([hidden])')].map(e => ({x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight})).concat(grips.filter(e => e.visible).map(e => toPx(e.position)).filter(Boolean).map(([x, y]) => ({x: x - 17, y: y - 17, w: 34, h: 34}))), true).forEach((o, i) => { const e = labels.children[i]; e.hidden = !!o.off; if (o.off) return; e.style.transform = `translate(${o.bx.toFixed(1)}px,${o.by.toFixed(1)}px)`; if (Math.hypot(o.x - o.lx, o.y - o.ly) > 5) L.push(`M${o.x.toFixed(1)} ${o.y.toFixed(1)}L${o.lx.toFixed(1)} ${o.ly.toFixed(1)}`); });
    lead.setAttribute('d', L.join(''));
  }
  function resize() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setPixelRatio(Math.min((stage.ownerDocument.defaultView ?? window).devicePixelRatio, 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
  new ResizeObserver(() => { const a = cam.aspect; resize(); if (root && Math.abs(a - cam.aspect) > .3 && current && SCENES.some(s => s[0] === current)) go(current, true); }).observe(stage);

  // ----- Góc nhìn -----
  function fit(pts, dir, pad = 1.06) {                 // khoảng cách vừa đủ thấy hết các điểm
    const d = V3(...dir).normalize(), bb = new T3.Box3().setFromPoints(pts.map(p => V3(...p))), c = bb.getCenter(V3()), r = V3(0, 0, 1).cross(d); if (r.lengthSq() < 1e-6) r.set(1, 0, 0); r.normalize(); const u = d.clone().cross(r), tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect; let k = 0;
    for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { const p = V3(x, y, z).sub(c); k = Math.max(k, Math.abs(p.dot(r)) / th + p.dot(d), Math.abs(p.dot(u)) / tv + p.dot(d)); }
    return {pos: c.clone().addScaledVector(d, k * pad).toArray(), target: c.toArray()};
  }
  const shell = () => [[0, 0, 0], [G.L, G.W, G.top + .1]], around3 = ids => D.filter(ids).flatMap(q => [[-1, 0], [1, 1]].flatMap(([a, b]) => [G.wall(q.w, q.u + a * (q.w3[0] / 2 + .2), q.z + b * q.w3[1] - .25 + b * .7, 0), G.wall(q.w, q.u, q.z, q.w3[2])]));
  const facing = q => { const n = G.N[q.w], s = onV(G, q.w) && G.V.k === 'vuong' ? G.V.n : [-n[1], n[0]]; return [n[0] + s[0] * (onV(G, q.w) ? .2 : .38), n[1] + s[1] * (onV(G, q.w) ? .2 : .38), .28]; };
  function view(id) {
    const SD = {truoc: [0, -1, .1], phai: [1, 0, .1], sau: [0, 1, .1], trai: [-1, 0, .1]}[id]; if (SD) return fit(shell(), SD, 1.1);
    if (id === 'plan') return fit([[0, 0, G.top], [G.L, G.W, G.top]], [0, -.0012, 1], 1.1);
    if (id === 'inv') { const db = D[0]; return fit([...around3(q => q.id === 'db' || q.kind === 'inv' || q.kind === 'bess'), G.wall(db.w, db.u, Math.min(db.z + db.w3[1] + 1, G.top))], facing(db)); }
    if (id === 'main') { const m = D.find(q => q.id === 'main'), t = D.find(q => q.id === 'meter'); return fit(around3(q => ['main', 'prio', 'meter'].includes(q.id)), t.w === m.w ? facing(m) : [G.N[m.w][0] * 1.25 + G.N[t.w][0], G.N[m.w][1] * 1.25 + G.N[t.w][1], .35]); }
    if (id === 'cat') { const c = cutC ?? catOf(V, G, D), q = G.V, n = q?.k !== 'vuong' && c.auto && G.N[q ? q.w : D[0]?.w ?? 1], dir = [Math.cos(rad(c.a)) + (n ? n[0] * .7 : 0), Math.sin(rad(c.a)) + (n ? n[1] * .7 : 0), .42]; const far = catMarks(R, G, c).far, E = [[c.x, c.y], ...catDirs(c).map((e, i) => [c.x + e[0] * catEnd(far[i]), c.y + e[1] * catEnd(far[i])])]; return fit([...E.flatMap(p => [[...p, 0], [...p, Math.min(G.H, 7) + .4]]), ...around3(q => q.kind !== 'meter')], dir, 1.2); }
    const side = G.V?.k === 'vuong' ? [G.V.N[0] + G.V.n[0] * .72, G.V.N[1] + G.V.n[1] * .72] : [[.55, -1], [1, -.75], [.7, 1], [-1, -.6]][wallSide(G, D[0].w)];      // phía nhìn thấy cụm thiết bị
    // Các góc chỉ dùng cho bản vẽ: hai phía mái, thang và lối đi, bóng nắng theo giờ
    if (id === 'thang') { const q = ladd[0], o = (R.obs ?? []).find(isWalk); if (q) { const n = G.N[q.w], t = [-n[1], n[0]], zb = Math.max(q.z0, q.z1 - 5); const far = s => { const p = G.wall(q.w, q.u + s, 0, 0); return Math.hypot(p[0] - G.L / 2, p[1] - G.W / 2); }, k = far(1) < far(-1) ? 1 : -1; return fit([-.9 * k, 2.6 * k].flatMap(s => [zb, q.z1].map(z => G.wall(q.w, q.u + s, z, .6))), [n[0] + t[0] * .7, n[1] + t[1] * .7, .55], 1.4); } if (o) return fit([[0, 0], [o.w, 0], [o.w, o.d], [0, o.d]].map(([a, b]) => wkPt(G, o.f || 0, o.u + a, o.v + b, .1)), [side[0], side[1], .8], 1.25); }
    if (/^mai[12]$/.test(id)) { const P = R.layout.flatMap((l, f) => l.flatMap(q => [[0, 0], [q.w, q.h]].map(([a, b]) => G.roof(f, q.u + a, q.v + b, .1)))), k = id === 'mai1' ? 1 : -1, up = R.layout.findIndex(l => l.length), a = up < 0 ? null : G.roof(up, 0, 0, 0), b = up < 0 ? null : G.roof(up, 0, 1, 0), s = a && Math.hypot(b[0] - a[0], b[1] - a[1]) > .1 ? [a[0] - b[0], a[1] - b[1]] : side, l = Math.hypot(...s), e = [s[0] / l, s[1] / l]; return fit(P.length ? P : shell(), [e[0] * .8 - e[1] * .75 * k, e[1] * .8 + e[0] * .75 * k, k > 0 ? 1.15 : 1.5], 1.16); }
    if (id.startsWith('sun-')) return fit(shell(), [...side, 1.05], 1.3);
    if (id === 'dat') { const d = datOf(V), B = datBox(G, d), h = side[0] * B.t[0] + side[1] * B.t[1] < 0 ? -.62 : .62, k = cam.aspect < 1 ? d.y + d.h * .5 : d.y + d.h + d.d * .55; return fit([[0, 0, 0], [G.L, G.W, G.top], B.at(B.a, k), B.at(B.b, k)], [B.n[0] + B.t[0] * h, B.n[1] + B.t[1] * h, .62], 1.02); }
    const pole = T.find(t => t.pole)?.pole; return fit([...shell(), ...(pole ? [[...pole, 0]] : [])], [...side, id === 'xray' ? .42 : .62], 1.12);
  }
  let eye0 = null; function sunFit() { const d = cam.position.clone().sub(ctl.target).normalize(), h = Math.hypot(d.x, d.y), up = kind === 'plan' && d.z > .98; if (!up) { const a = Math.max(.24, Math.min(.5, d.z)), k = h > 1e-3 ? Math.sqrt(1 - a * a) / h : 0; d.set(k ? d.x * k : 0, k ? d.y * k : -Math.sqrt(1 - a * a), a); d.copy(sunTurn(d, sunQ.dir)); }
    const r = sunR(), P = [...[[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => V3(G.L / 2 + x * r * .8, G.W / 2 + y * r * .8, 0)), V3(0, 0, G.top), V3(G.L, G.W, G.top)]; fly(fitP(P, d.toArray(), .3)); }
  // Như fit nhưng tính theo từng điểm chứ không theo hộp bao. sky: phần khung phía trên để trống cho bầu trời.
  function fitP(P, dir, sky = 0) { const d = V3(...dir), x = V3(0, 0, 1).cross(d); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); const u = d.clone().cross(x), tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect, c = V3(G.L / 2, G.W / 2, sunR() * .3), H = canvas.clientHeight, bar = stage.querySelector('.v3-sun'), y1 = 1 - 2 * 62 / H, yb = Math.min(y1 - .8, bar?.offsetTop ? 1 - 2 * (bar.offsetTop - 8) / H : -.8), yt = y1 - (y1 - yb) * sky, half = (yt - yb) / 2; let k = 0;      // chừa hàng scene phía trên và bảng giờ phía dưới
    for (const p of P) { const q = p.clone().sub(c), z = q.dot(d); k = Math.max(k, Math.abs(q.dot(x)) / (th * .94) + z, (q.dot(u) / tv + yt * z) / half, (-q.dot(u) / tv - yb * z) / half); } c.addScaledVector(u, -(yt + yb) / 2 * tv * k); return {pos: c.clone().addScaledVector(d, k).toArray(), target: c.toArray()}; }
  function fly(to, now) {
    cancelAnimationFrame(anim); const a = cam.position.clone(), b = ctl.target.clone(), P = V3(...to.pos), Q = V3(...to.target), set = k => { cam.position.lerpVectors(a, P, k); ctl.target.lerpVectors(b, Q, k); const R0 = a.distanceTo(b), R1 = P.distanceTo(Q), d = cam.position.clone().sub(ctl.target); if (d.lengthSq() > 1e-6) cam.position.copy(ctl.target).add(d.setLength(R0 + (R1 - R0) * k)); ctl.update(); draw(); };
    if (now || matchMedia('(prefers-reduced-motion:reduce)').matches) return set(1); const t0 = performance.now(), step = t => { const k = Math.min(1, (t - t0) / 550); set(k * k * (3 - 2 * k)); if (k < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step);
  }
  function go(id, now) { current = kind = id; xray = id === 'xray'; hide = new Set(on.hide?.(id) ?? []); cables(); look(); if (sel?.zone) outline(); fly(view(id), now); }

  // ----- Chọn và kéo -----
  const ray = new T3.Raycaster(), aim = e => { const b = canvas.getBoundingClientRect(); ray.setFromCamera({x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2}, cam); return ray; };
  // Dây mảnh khó bấm trúng, nên bấm lệch vài điểm ảnh vẫn nhận dây.
  // Bấm vào nhãn cũng là bấm vào vật mang nhãn đó.
  function labelHit(e) { for (const s of labels.children) { if (s.hidden || s.id0 == null) continue; const b = s.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) continue; const q = D.find(d => d.id === s.id0); return q ? {dev: q.id, at: V3(...G.wall(q.w, q.u, q.z + q.w3[1] / 2, q.w3[2] / 2))} : T.some(t => t.id === s.id0) ? {route: s.id0} : null; } return null; }
  function hit(e, tap) { const h = hit1(e); if (h?.grip) return h; const lb = labelHit(e); if (lb && (tap || lb.dev)) return lb; if (h?.grip || h?.dev || h?.route || h?.ob != null || h?.th != null || h?.cat != null) return h; const k = e.pointerType === 'touch' ? 11 : 5; for (const [x, y] of [[k, 0], [-k, 0], [0, k], [0, -k]]) { const q = hit1({clientX: e.clientX + x, clientY: e.clientY + y}); if (q?.route) return q; }
    // Tủ, inverter, pin nhìn nhỏ khi ở xa: bấm lệch một chút vẫn nhận.
    if (!h || h.zone || h.nb != null || h.dat) { const m = e.pointerType === 'touch' ? 17 : 9; for (const [x, y] of [[m, 0], [-m, 0], [0, m], [0, -m]]) { const q = hit1({clientX: e.clientX + x, clientY: e.clientY + y}); if (q?.dev) return q; } } return h; }
  function hit1(e) {
    aim(e); const gr = grips.length && ray.intersectObjects(grips.filter(g => g.visible))[0]; if (gr) return {...(sel?.th != null ? {th: sel.th} : sel?.ob != null ? {ob: sel.ob} : {vach: 1}), grip: gr.object.userData.grip, at: gr.point};
    const list = ray.intersectObjects(picks.filter(p => { if (nbs[p.userData.nb]?.f) return false; for (let o = p; o; o = o.parent) if (!o.visible) return false; return true; })), solid = xray || hide.has('nha') ? null : ray.intersectObjects(parts.nha.children, true).find(h => h.object.isMesh && !gone(h.point)), pickOf = h => { const d = h.object.userData; return d.cat != null ? {cat: d.cat} : d.vach ? {vach: 1} : d.truc ? {truc: 1} : d.dat ? {dat: 1} : d.nb != null ? {nb: d.nb} : d.th != null ? {th: d.th} : d.ob != null ? {ob: d.ob} : d.dev ? {dev: d.dev} : d.route ? {route: d.route} : d.frames ? {fr: d.frames[h.instanceId]} : d.trays ? {route: d.trays[h.instanceId]} : d.rails ? {rail: h.instanceId} : {pv: pvIndex[h.instanceId]}; };
    // Trụ điện mờ ở Mặt cắt: có gì phía sau thì nhận thứ phía sau.
    if (kind === 'cat') { const r = list.filter(h => h.object.userData.route !== 'tru'); if (r.length && (!solid || r[0].distance < solid.distance + .08)) list.splice(0, list.length, ...r); }
    const kc = list.find(h => h.object.userData.cat != null); if (kc) return {cat: kc.object.userData.cat, at: kc.point};
    const h = (xray ? list.find(h => { const q = pickOf(h); return !q.pv && q.rail == null && !q.fr && !q.vach && !q.truc; }) : null) ?? list[0]; return h && (!solid || h.distance < solid.distance + .08) ? {...pickOf(h), at: h.point} : solid && (solid.object.userData.zone || !R.zs) ? {zone: solid.object.userData.zone ?? '1', at: solid.point} : null;
  }
  const wallHit = (w, any) => { const n = V3(...G.N[w], 0), o = V3(...G.wall(w, 0, 0)), dn = ray.ray.direction.dot(n); if (dn > -1e-3) return null; const t = o.sub(ray.ray.origin).dot(n) / dn; if (t < 0) return null; const p = ray.ray.at(t, V3()), a = V3(...G.wall(w, 0, 0)), u = p.clone().sub(a).dot(V3(...G.wall(w, 1, 0)).sub(a)); return any || u > -.2 && u < G.len[w] + .2 && p.z > -.3 && p.z < G.H + .6 ? {w, u, z: p.z, t} : null; };
  // Khung nghiêng từng dãy: kéo trên mặt phẳng ngang ở đúng cao độ điểm đang nắm (z), vì dãy đi tới đâu cũng cao như cũ.
  const roofHit = (f, z) => { const flat = fa(R, f).f.ct, at = (u, v) => { if (!flat) return V3(...G.roof(f, u, v, lf(f))); const p = deckAt(G, f, u, v); return V3(p[0], p[1], z ?? p[2] + .06); }, O = at(0, 0), X = at(1, 0).sub(O), Y = at(0, 1).sub(O), n = X.clone().cross(Y), t = O.clone().sub(ray.ray.origin).dot(n) / ray.ray.direction.dot(n); if (!(t > 0)) return null; const p = ray.ray.at(t, V3()).sub(O); return [p.dot(X), p.dot(Y)]; };
  const keepUndo = () => on.mark?.();
  let drag = null, down = null;
  const place3 = (q, n) => { const c = clampDev({...q, ...n}, G), t = {...q, ...n, ...c}; if (hits(t, D)) return false; (V.pos ??= {})[q.id] = saveWall(G, t); return true; };
  const placePV = (f, du, dv) => { const L = dragPV(R, f, group3(f), du, dv, mates(R, f, sel.pvs)); if (L) on.put?.(L); return !!L; };
  // Kéo ở đâu cũng là xoay. Chỉ khi một thiết bị hoặc tấm pin đã được chọn, kéo đúng vào nó mới dời.
  const same = h => h && sel && (sel.fr ? false : sel.vach ? h.vach || h.dev && rigDevs(V, G, D).some(q => q.id === h.dev) : sel.truc ? h.truc : sel.dat || sel.nb != null ? false : sel.dev ? h.dev === sel.dev : sel.pvs ? h.pv && sel.pvs.has(R.layout[h.pv[0]][h.pv[1]].id) : sel.rail != null ? h.rail != null : sel.th != null ? h.th === sel.th : sel.ob != null ? h.ob === sel.ob : sel.route ? WAYS[sel.route] && h.route === sel.route : sel.zone ? (h.zone ?? (h.pv && R.zs?.[Math.floor(h.pv[0] / ZF)]?.id)) === sel.zone : false);
  // Mặt đứng gần điểm bấm nhất, và mặt phẳng ngang ở cao độ z: để dời tuyến cáp và dời bản đồ.
  const wallNear = p => nearV(G, p.toArray()), flatHit = z => { const k = (z - ray.ray.origin.z) / ray.ray.direction.z; return k > 0 && isFinite(k) ? ray.ray.at(k, V3()) : null; };
  const overHouse = e => { aim(e); return parts.nha.visible && ray.intersectObjects(parts.nha.children, true).some(h => h.object.isMesh); };
  const movable = () => sel && (sel.vach || sel.truc || sel.dev || sel.pvs?.size || sel.ob != null || sel.th != null || sel.rail != null || WAYS[sel.route] || sel.zone && R.zs);
  // Kéo phần dây trên mái: tìm đúng làn dây của mái đang nắm. Nhà kết hợp thì mỗi Zone có làn riêng.
  const roofLane = h => { const t = T.find(q => q.id === h.route); if (!G.B) { const {x, y, z} = h.at; if (!(z > G.H - .5 && x > -.025 && x < G.L + .025 && y > -.025 && y < G.W + .025) || !t?.roof) return null; const f = t.roof; return {...f, g: f.side && R.faces === 2 && !G.flat && h.at.y > G.W / 2 !== !!f.f ? 1 - f.f : f.f}; }
    const b = blockAt(G, h.at.x, h.at.y), f = b && h.at.z > b.H - .5 && t?.roofs?.[b.z.id]; if (!f) return null; const y = blkIn(b, h.at.toArray())[1], g = f.side && b.R.faces === 2 && y > b.G.W / 2 !== !!f.f ? 1 - f.f : f.f; return {...f, g: b.i * ZF + g, f: b.i * ZF + f.f, key: b.z.id}; };
  // Đoạn dây DC hoặc PE đang trỏ là của nhà nào. Đoạn chung xuống tủ DB tính cho cả bó (all). keep: nhà đang chọn, được ưu tiên khi các dây nằm sát nhau.
  const laneAt = (h, keep) => { const t = T.find(q => q.id === h.route); if (!t?.drop) return null; let best = null; const p = h.at, S = V3(), E = V3(), c = V3(); for (const r of t.runs) if (G.B ? r.z : r.drop) for (let i = 1; i < r.p.length; i++) { S.set(...r.p[i - 1]); E.set(...r.p[i]); const d = E.clone().sub(S), k = Math.max(0, Math.min(1, c.copy(p).sub(S).dot(d) / (d.lengthSq() || 1))), m = S.addScaledVector(d, k).distanceTo(p) - (r.z === keep ? .22 : 0); if (!best || m < best.m) best = {m, z: r.z, up: Math.abs(d.z) > Math.hypot(d.x, d.y), end: i > r.p.length - 2 || i < 2}; } if (!best || best.m > .3) return null;
    const f = t.roofs?.[best.z], q = G.at(t.drop.S, 0, 0), db = G.wall(D[0].w, D[0].u, 0), near = q => Math.hypot(p.x - q[0], p.y - q[1]) < .6; return {z: best.z, up: best.up, all: !f || f.home || p.z < f.dz - .1 && (near(q) || near(db) || Math.abs(p.z - t.drop.dz) < .2)}; };
  // Vị trí con trỏ trên vòng tường: lấy mặt tường đang nằm dưới con trỏ, của nhà nào cũng được. Ra ngoài mặt tường thì tính tiếp quanh góc theo mặt tường vừa đi qua.
  const loopHit = (k, e) => { const c = G.len.slice(0, G.nw).map((_, w) => wallHit(w)).filter(Boolean).sort((a, b) => a.t - b.t)[0], p = c ?? wallHit(k.w, true); if (!p) return null; k.w = p.w; let S = G.start[p.w] + Math.max(-G.P / 2, Math.min(G.P / 2, p.u));
    // Ngoài mặt tường thì chỉ đi nhanh bằng tay kéo, kẻo mặt tường nhìn xiên làm dây vọt sang phía khuất.
    const m = [e.clientX, e.clientY]; if (!c && k.at) { const px = Math.hypot(m[0] - k.at[0], m[1] - k.at[1]), far = cam.position.distanceTo(V3(...G.at(k.S, p.z, 0))), lim = px * 2 * far * Math.tan(cam.fov * Math.PI / 360) / canvas.clientHeight; S = k.S + Math.max(-lim, Math.min(lim, S - k.S)); } k.S = S; k.at = m; return {S, z: p.z}; };
  // Mặt mái dưới con trỏ, khác mặt đang giữ tấm: để kéo tấm thả sang mái khác, nhà khác.
  // Trỏ vào tấm trên giàn cao của mái bằng thì tính theo độ cao tấm đó, không theo sàn mái.
  const otherRoof = (f0, e) => { let best = null; const h = hit(e); if (h?.pv && h.pv[0] !== f0) { const p = roofHit(h.pv[0], h.at.z); aim(e); if (p) return {f: h.pv[0], u: p[0], v: p[1]}; } aim(e); R.layout.forEach((_, f) => { if (!faceOK(R, f)) return; const p = roofHit(f), Q = fa(R, f); if (!p || p[0] < 0 || p[1] < 0 || p[0] > Q.len || p[1] > Q.s) return; const d = V3(...G.roof(f, p[0], p[1], .05)).distanceTo(ray.ray.origin); if (!best || d < best.d) best = {f, u: p[0], v: p[1], d}; }); return best && best.f !== f0 ? best : null; };
  let ghostZ = null;
  stage.addEventListener('pointerdown', e => {
    if (e.target !== canvas || !root) return; cancelAnimationFrame(anim); down = {x: e.clientX, y: e.clientY}; if (e.button || !e.isPrimary || rule) return; if (e.shiftKey) { ctl.enabled = false; drag = {box: boxAt(e), b0: boxAt(e)}; canvas.setPointerCapture?.(e.pointerId); return; } if (sunHit(e)) { ctl.enabled = false; drag = {sun: sunQ.t}; canvas.style.cursor = 'grabbing'; canvas.setPointerCapture?.(e.pointerId); return; } const arc = arcHit(e); if (arc) { ctl.enabled = false; drag = {arc}; canvas.style.cursor = 'grabbing'; canvas.setPointerCapture?.(e.pointerId); return; } const h = hit(e);
    if (mapOn && parts.nen?.visible && !same(h) && !h && !overHouse(e)) { aim(e); const p = flatHit(-.12); if (p) { ctl.enabled = false; drag = {map: p}; canvas.setPointerCapture?.(e.pointerId); return; } }
    if (h?.cat != null) { ctl.enabled = false; hotCat(h.cat); aim(e); drag = {cat: h.cat, from: flatHit(.05), c0: cutC}; canvas.setPointerCapture?.(e.pointerId); return; }
    if (!movable() || !same(h)) return; ctl.enabled = false; aim(e); if (h.truc && V.truc?.k === 'ong') h.route = 'dc';
    if (sel.vach) {
      // Kéo cả cụm. Tường nhìn rõ mặt thì cụm chạy theo mặt tường dưới con trỏ. Nhìn từ trên xuống thì theo mặt bằng. Nhìn ngang và xiên thì theo hướng chạy của tường trên màn hình.
      const {w, u} = rigAt(G, D), W0 = G.wall0 ?? G.wall, d = ray.ray.direction, n = G.N[w], by = G.V?.k !== 'vuong' && d.x * n[0] + d.y * n[1] < -.35 ? 'mat' : Math.abs(d.z) > .22 ? 'bang' : 'xien', p = by === 'mat' ? wallHit(w, true) : null, t = V3(-n[1], n[0], 0), a = toPx(h.at), b = toPx(h.at.clone().addScaledVector(t, .5));
      drag = {vach: 1, tap: h.dev, z: h.at.z, from: flatHit(h.at.z), g0: W0(w, u, 0), w0: w, u0: u, w, by: by === 'mat' && !p ? 'bang' : by, du: p ? u - p.u : 0, dir: a && b ? [(b[0] - a[0]) * 2, (b[1] - a[1]) * 2] : [40, 0], ...(h.grip === 'l' ? {l0: G.V.len} : {})};
    }
    else if (h.th != null) { const q = ladd.find(q => q.i === h.th), p = wallHit(q.w, true); drag = {th: h.th, end: /^z/.test(h.grip) ? h.grip : null, w: q.w, du: p ? q.u - p.u : 0, dz: p ? (h.grip === 'z0' ? q.z0 : q.z1) - p.z : 0, t0: {...R.th[h.th]}, L0: R.th}; }
    else if (h.truc && !h.route) drag = {truc: 1, z: h.at.z, from: flatHit(h.at.z), p0: trucAt(V, G, D[0]).p};
    else if (h.dev) { const q = D.find(x => x.id === h.dev), p = wallHit(q.w, true); drag = {dev: h.dev, du: p ? q.u - p.u : 0, dz: p ? q.z - p.z : 0, w: q.w}; }
    else if (h.route) { const dn = h.route === 'dc' || h.route === 'pe', sv = h.route === 'svc', mt = D.find(q => q.kind === 'meter'), RF = dn && !h.truc && roofLane(h), roof = h.route === 'tru', low = h.at.z < (sv ? mt.z - .02 : D[0].z - .32), ln = h.truc ? {z: null, up: true, all: true} : dn && !RF && !(h.route === 'pe' && low) ? laneAt(h, sel.rz) : null, w = ln ? nearW(G, h.at.x, h.at.y) : !dn && !sv ? wallNear(h.at) : dn ? G.V?.w ?? D[0].w : low ? wallNear(h.at) : mt.w; drag = {route: h.route, w, z: h.at.z, from: roof ? h.at : wallHit(w, true), roof, ...(RF ? {top: RF} : {}), low, s: wayStart(R, V, D, T)}; if (ln) { const t0 = T.find(q => q.id === h.route), k = {w, z: ln.all ? null : ln.z, up: ln.up || !ln.all && Math.abs(h.at.z - t0.roofs[ln.z].dz) > .15, t0, way0: {...V.way}}; k.p0 = {S: G.start[w] + (drag.from?.u ?? 0), z: h.at.z}; k.S = k.p0.S; k.at = [e.clientX, e.clientY]; drag.wire = k; } }
    else if (h.rail != null) { const L = railsOf(R), q = L[h.rail], o = L[h.rail ^ 1], k = q.h ? 1 : 0; drag = {rail: h.rail, z: h.at.z, f: q.f, k, mid: (q.a[k] + o.a[k]) / 2}; }
    else if (sel.zone && R.zs) drag = {zone: sel.zone, z: h.at.z, from: h.at, z0: {...R.zs.find(z => z.id === sel.zone)}};
    else if (h.ob != null) { const o = R.obs[h.ob], p = roofHit(o.f || 0); drag = {ob: h.ob, p, o0: {...o}, end: h.grip ? +h.grip[1] : null}; }
    else { const p = roofHit(h.pv[0], h.at.z), q = R.layout[h.pv[0]][h.pv[1]]; drag = {pv: h.pv, z: h.at.z, du: p ? q.u - p[0] : 0, dz: p ? q.v - p[1] : 0}; }
    canvas.setPointerCapture?.(e.pointerId); canvas.focus({preventScroll: true});
  }, true);
  stage.addEventListener('pointermove', e => {
    if (drag?.arc) { if (!drag.on && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 4) return; drag.on = true; skyR = arcTo(e, drag.arc); tick(); on.sunR?.(skyR); return; }
    if (drag?.sun != null) { drag.on = true; drag.sun = sunT(e, drag.sun); on.sun?.(drag.sun); return; }
    if (rule && !drag) { if (e.pointerType === 'mouse' && !e.buttons && root && e.target === canvas) { dimC = dimPoint(e); canvas.style.cursor = 'crosshair'; draw(); } return; }
    if (!drag) { if (e.pointerType === 'mouse' && !e.buttons && root && e.target === canvas) { if (sunHit(e)) { canvas.style.cursor = 'grab'; arcHot(false); return; } const ar = !!arcHit(e); arcHot(ar); if (ar) { canvas.style.cursor = 'ns-resize'; return; } const h = hit1(e); hotCat(h?.cat ?? null); canvas.style.cursor = same(h) || h?.cat != null ? 'move' : h && !h.zone ? 'pointer' : 'grab'; } return; }
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 4 && !drag.on) return; if (!drag.on) { if (!drag.map && !drag.box) keepUndo(); drag.on = true; } aim(e); let ok = false;
    if (drag.map) { const p = flatHit(-.12); if (p) { drag.d = [p.x - drag.map.x, p.y - drag.map.y]; parts.nen.position.set(...drag.d, 0); draw(); } return; }
    if (drag.box) { drag.box = boxAt(e); return frame(drag.b0, drag.box); }
    if (drag.zone) { const p = flatHit(drag.z); if (p) { drag.zs = zPut(R.zs, drag.zone, {x: drag.z0.x + p.x - drag.from.x, y: drag.z0.y + p.y - drag.from.y}); const q = drag.zs.zs.find(z => z.id === drag.zone); ghostZ = {...q, x: q.x + drag.zs.dx, y: q.y + drag.zs.dy}; outline(); draw(); } return; }
    if (drag.th != null) { const c = !drag.end && G.len.slice(0, G.nw).map((_, w) => wallHit(w)).filter(Boolean).sort((a, b) => a.t - b.t)[0], p = c || wallHit(drag.w, true); if (!p) return;
      if (!drag.end && p.w !== drag.w) { drag.w = p.w; drag.du = 0; } const n = thPull(R, G, drag.t0, drag.end ? {[drag.end]: p.z + drag.dz} : {w: p.w, u: p.u + drag.du}); drag.ths = drag.L0.map((t, i) => i === drag.th ? n : t); R.th = drag.ths; safety(); look(true); draw(); return; }
    if (drag.ob != null) { const f = drag.o0.f || 0, F = fa(R, f), p = roofHit(f); if (p && drag.p) { const wk = isWalk(drag.o0); drag.obs = R.obs.map((o, i) => i === drag.ob ? drag.end != null ? wkPull(R, drag.o0, drag.end, p[0] - drag.p[0], p[1] - drag.p[1]) : {...o, u: +Math.max(0, Math.min(F.len - o.w, drag.o0.u + p[0] - drag.p[0])).toFixed(2), v: +Math.max(0, Math.min(F.s - o.d, drag.o0.v + p[1] - drag.p[1])).toFixed(2)} : o); R.obs = drag.obs; if (wk) { safety(); look(true); } outline(); draw(); } return; }
    if (drag.cat != null) { const p = flatHit(.05); if (!p || !drag.from) return; const c = drag.c0, r = x => +x.toFixed(2); let n;
      if (drag.cat === 'c') n = {x: r(Math.max(-1, Math.min(G.L + 1, c.x + p.x - drag.from.x))), y: r(Math.max(-1, Math.min(G.W + 1, c.y + p.y - drag.from.y))), a: r(c.a), g: r(c.g)};
      else { const th = Math.atan2(p.y - c.y, p.x - c.x) * 180 / Math.PI, up = drag.cat === 'a0', o = up ? c.a - c.g / 2 : c.a + c.g / 2, k = (((up ? th - o : o - th) % 360) + 360) % 360, g = Math.max(30, Math.min(180, k > 270 ? 30 : k)); n = {x: r(c.x), y: r(c.y), a: r(up ? o + g / 2 : o - g / 2), g: Math.round(g)}; }
      V.cat = {...V.cat, ...n}; setCut(); draw(); on.cat?.(cutC); return; }
    if (drag.vach) { const p = flatHit(drag.z); if (p && drag.l0) { const q = G.V, t = (p.x - drag.from.x) * q.d[0] + (p.y - drag.from.y) * q.d[1], n = Math.max(q.need, drag.l0 + t * (q.k === 'hoc' ? 2 : 1)); V.vach = {...V.vach, len: +n.toFixed(2)}; V.use = true; relayout(); draw(); on.live?.(T, true); return; } if (drag.l0) return; let w = drag.w, u = null;
      if (drag.by === 'mat') { const c = G.len.slice(0, G.nw).map((_, i) => G.len[i] > 1 && wallHit(i)).filter(Boolean).sort((a, b) => a.t - b.t)[0], q = c ?? wallHit(w, true); if (q) { if (q.w !== w) { w = drag.w = q.w; drag.du = 0; } u = q.u + drag.du; } }
      else if (drag.by === 'bang') { if (p && drag.from) { const P = [drag.g0[0] + p.x - drag.from.x, drag.g0[1] + p.y - drag.from.y]; w = nearW(G, ...P); const o = (G.wall0 ?? G.wall)(w, 0, 0), n = G.N[w]; u = (P[0] - o[0]) * -n[1] + (P[1] - o[1]) * n[0]; } }
      else { const [x, y] = drag.dir, m = Math.max(900, x * x + y * y); u = drag.u0 + ((e.clientX - down.x) * x + (e.clientY - down.y) * y) / m; }
      if (u == null || !isFinite(u)) return; const old = [V.vach, V.pos, V.cat]; rigTo(V, G, D, w, u); relayout(); ok = !!G.V || !D.some(q => hits(q, D));
      if (!ok) { [V.vach, V.pos, V.cat] = old; for (const k of ['vach', 'pos', 'cat']) if (V[k] === undefined) delete V[k]; relayout(); } outline(!ok); draw(); on.live?.(T, ok); return; }
    if (drag.truc) { const p = flatHit(drag.z); if (p && drag.from) { const {b, g} = trucAt(V, G, D[0]), P = [drag.p0[0] + p.x - drag.from.x, drag.p0[1] + p.y - drag.from.y], l = b ? zIn(b.z, ...P) : P; V.truc = {...V.truc, x: +Math.max(.22, Math.min(g.L - .22, l[0])).toFixed(2), y: +Math.max(.22, Math.min(g.W - .22, l[1])).toFixed(2)}; V.use = true; relayout(); draw(); on.live?.(T, true); } return; }
    if (drag.dev) { const q = D.find(x => x.id === drag.dev), pv = G.V && wallHit(G.V.pw), c = onV(G, q.w) && pv ? pv : onV(G, q.w) && q.id === 'db' ? wallHit(q.w, true) : G.len.map((_, w) => wallHit(w)).filter(Boolean).sort((a, b) => a.t - b.t)[0] ?? wallHit(q.w, true); if (c) { if (c.w !== drag.w) { drag.w = c.w; drag.du = 0; } ok = place3(q, {w: c.w, u: c.u + drag.du, z: c.z + drag.dz}); if (ok) { V.use = true; relayout(); } } }
    else if (drag.top) { const k = drag.top, p = roofHit(k.g); if (p) { k.p0 ??= p; const d = [p[0] - k.p0[0], (p[1] - k.p0[1]) * (k.g === k.f ? 1 : -1)]; const w = wayRoof(k, d[k.side ? 1 : 0], d[k.side ? 0 : 1] * k.out); V.way = {...V.way, ...(k.key ? {['rob@' + k.key]: w.rob, ['rop@' + k.key]: w.rop} : w)}; V.use = true; T = routes(R, G, D, V.way); cables(); look(true); ok = true; } }
    else if (drag.wire) { const k = drag.wire, p = loopHit(k, e); if (p) {
      // Đoạn đang nắm chạy sát con trỏ. Chiều còn lại chỉ chạy khi kéo lệch hẳn, để tay hơi run không làm đổi cả hai.
      const P = G.P, d0 = (((p.S - k.p0.S) % P) + P) % P, dS = d0 > P / 2 ? d0 - P : d0, dz = p.z - k.p0.z, soft = x => Math.sign(x) * Math.max(0, Math.abs(x) - .25);
      V.way = {...k.way0, ...wayHouse(k.t0, k.z, k.up ? dS : soft(dS), k.up ? soft(dz) : dz)}; V.use = true; T = routes(R, G, D, V.way); cables(); look(true); ok = true; } }
    else if (drag.route) { const p = drag.roof ? flatHit(drag.z) : wallHit(drag.w, true); if (p && drag.from) { const a = V3(...G.wall(drag.w, 0, 0)), x = V3(...G.wall(drag.w, 1, 0)).sub(a), tru = drag.route === 'tru', du = tru ? p.x - drag.from.x : drag.roof ? p.clone().sub(drag.from).dot(x) : p.u - drag.from.u; V.way = {...V.way, ...wayMove(drag.route, drag.s, du, tru ? p.y - drag.from.y : drag.roof ? 0 : p.z - drag.from.z, drag.low)}; V.use = true; T = routes(R, G, D, V.way); cables(); look(true); ok = true; } }
    else if (drag.rail != null) { const p = roofHit(drag.f, drag.z); if (p) { const Q = fa(R, drag.f).f, ct = drag.k && Q.ct || 1, len = (drag.k ? Q.h : Q.w) / ct; let g = Math.max(.4, Math.min(len - .2, Math.abs(p[drag.k] - drag.mid) * 2 / ct)); if (Math.abs(g - railGap(len)) < .04) g = 0; if (g) V.rail = +g.toFixed(2); else delete V.rail; for (const q of R.F ?? [R]) q.f.rail = V.rail; panels(); T = routes(R, G, D, V.way); cables(); look(true); ok = true; } }
    else if (drag.to = group3(drag.pv[0]).length === sel.pvs.size && otherRoof(drag.pv[0], e)) { const L = on.shift?.(drag.to.f, [drag.to.u, drag.to.v]); drag.cells = L; ghost(L); ok = !!L; }
    else { ghost(); const p = roofHit(drag.pv[0], drag.z); if (p) { const [f, i] = drag.pv, q = R.layout[f][i]; ok = placePV(f, p[0] + drag.du - q.u, p[1] + drag.dz - q.v); if (ok) { V.use = true; panels(); T = routes(R, G, D, V.way); cables(); look(); } } }
    outline(!ok); draw(); on.live?.(T, ok);
  });
  const stop = e => { if (down && !drag?.on && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && e.target === canvas && e.type === 'pointerup' && (!drag || !drag.on)) { if (rule) dimTap(e); else if (drag?.tap) select({dev: drag.tap}); else if (drag?.box || !drag) select(hit(e, true), e.shiftKey || e.ctrlKey || e.metaKey); else if (drag.pv) select(hit(e), e.ctrlKey || e.metaKey); } down = null; if (!drag) return; if (drag.cat != null && e.pointerType !== 'mouse') hotCat(null); const g = drag, moved = drag.on, by = drag.map && drag.d; drag = null; ctl.enabled = true; if (g.arc) { canvas.style.cursor = 'ns-resize'; return on.sunR?.(skyR, true, !moved); } if (g.sun != null) { canvas.style.cursor = 'grab'; return on.sun?.(g.sun, true); } if (g.box) { frame(); if (moved) on.pickMany?.(inBox(g.b0, g.box), e.ctrlKey || e.metaKey); return; } if (g.ob != null) { if (g.obs) on.obs?.(g.obs); return; } if (g.th != null) { if (g.ths) on.th?.(g.ths); return; } if (g.zone) { ghostZ = null; if (moved && g.zs) on.zones?.(g.zs, g.zone); return; } if (by) return on.slide?.(...by); if (g.to) { ghost(); return on.drop?.(g.to.f, [g.to.u, g.to.v]); } if (moved) { relayout(true); on.moved?.(); if (g.vach && rigAt(G, D).w !== g.w0) seeRig(); } };
  docOn('pointerup', stop); docOn('pointercancel', stop);
  canvas.addEventListener('keydown', e => {
    const a = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key]; if (e.ctrlKey || e.metaKey) return; if (!a && !'+=-'.includes(e.key)) return; e.preventDefault(); if (!a) return zoom(e.key === '-' ? 1.2 : 1 / 1.2);
    if (sel?.vach || sel?.truc || sel?.th != null) return on.nud?.(...a);
    if (sel?.route && WAYS[sel.route]) { keepUndo(); V.way = {...V.way, ...wayStep(T, sel.route, sel.rz, wayStart(R, V, D, T), a[0] * .1, a[1] * .1)}; V.use = true; relayout(true); return on.moved?.(); }
    if (sel?.dev || sel?.pvs?.size) { keepUndo(); const q = sel.dev && D.find(x => x.id === sel.dev), F = R.layout.map((_, f) => f).filter(f => group3(f).length), k = e.shiftKey ? .01 : .1, done = q ? place3(q, {u: q.u + a[0] * k, z: q.z + a[1] * k}) : F.length && (F.length === 1 || !a[1]) && F.every(f => groupOK(R, f, group3(f), a[0] * k, a[1] * k)) && F.every(f => placeRaw(f, a[0] * k, a[1] * k)); if (!done) return on.unmark?.(); V.use = true; if (!q) panels(); relayout(true); return on.moved?.(); }
    const d = cam.position.clone().sub(ctl.target), s = new T3.Spherical().setFromVector3(V3(d.x, d.z, -d.y)); s.theta += a[0] * .15; s.phi = Math.max(.02, Math.min(Math.PI - .02, s.phi - a[1] * .12)); const n = V3().setFromSpherical(s); cam.position.copy(ctl.target).add(V3(n.x, -n.z, n.y)); ctl.update(); draw();
  });
  // Lăn chuột thì phóng về phía con trỏ, giống SketchUp.
  stage.addEventListener('wheel', e => { if (e.target !== canvas || !root) return; e.preventDefault(); e.stopImmediatePropagation(); cancelAnimationFrame(anim); aim(e); const d = cam.position.distanceTo(ctl.target), k = Math.pow(1.0016, Math.max(-160, Math.min(160, e.deltaMode ? e.deltaY * 30 : e.deltaY))); if (d * k < ctl.minDistance || d * k > ctl.maxDistance) return;
    const h = ray.intersectObject(root, true).find(x => x.object.visible && x.object.isMesh && x.object.parent.visible), dir = cam.getWorldDirection(V3()), P = h ? h.point : ray.ray.at(d / Math.max(.2, ray.ray.direction.dot(dir)), V3()); cam.position.sub(P).multiplyScalar(k).add(P); ctl.target.sub(P).multiplyScalar(k).add(P); ctl.update(); draw(); }, {capture: true, passive: false});
  function zoom(k) { cancelAnimationFrame(anim); cam.position.sub(ctl.target).multiplyScalar(k).add(ctl.target); ctl.update(); draw(); }
  const placeRaw = (f, du, dv) => { const L = group3(f).map(i => R.layout[f][i] = {...R.layout[f][i], u: +(R.layout[f][i].u + du).toFixed(3), v: +(R.layout[f][i].v + dv).toFixed(3)}); on.put?.(L); return true; };
  // Bấm chọn: app.js giữ danh sách đang chọn, dùng chung cho bản đồ và 3D.
  // Vách sang tường khác thì xoay góc nhìn theo, để vẫn thấy thiết bị.
  function seeRig() { if (['cat', 'inv', 'main'].includes(kind)) fly(view(kind)); }
  function select(h, add) { const ln = h?.route && h.at && (h.route === 'dc' || h.route === 'pe') ? (roofLane(h)?.key ?? (l => l && !l.all ? l.z : null)(laneAt(h, sel?.rz))) : null; on.pick?.(h ? {dev: h.dev, route: h.route, rz: ln, rail: h.rail, ob: h.ob, th: h.th, zone: h.zone, vach: h.vach, truc: h.truc, fr: h.fr, dat: h.dat, nb: h.nb, pv: h.pv && R.layout[h.pv[0]][h.pv[1]].id} : null, !!add); }
  const boxAt = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, boxE = document.createElement('div'); boxE.className = 'v3-box'; boxE.hidden = true; stage.append(boxE);
  function frame(a, b) { boxE.hidden = !a; if (a) boxE.style.cssText = `left:${canvas.offsetLeft + Math.min(a[0], b[0])}px;top:${canvas.offsetTop + Math.min(a[1], b[1])}px;width:${Math.abs(a[0] - b[0])}px;height:${Math.abs(a[1] - b[1])}px`; }
  function inBox(a, b) { const w = canvas.clientWidth, h = canvas.clientHeight, p = V3(), out = []; R.layout.forEach((l, f) => { for (const q of l) { p.set(...G.roof(f, q.u + q.w / 2, q.v + q.h / 2, lf(f))).project(cam); const x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h; if (p.z < 1 && x > Math.min(a[0], b[0]) && x < Math.max(a[0], b[0]) && y > Math.min(a[1], b[1]) && y < Math.max(a[1], b[1])) out.push(q.id); } }); return out; }
  // Hình mờ của phương án PV Auto, để xem trước khi áp dụng.
  let ghostM = null; function ghost(L) { if (ghostM) { ghostM.parent?.remove(ghostM); ghostM.geometry.dispose(); ghostM = null; } if (L?.length && root) { const by = {}; ghostM = many('ghost', new T3.BoxGeometry(1, 1, .05).translate(.5, .5, .06), new T3.MeshBasicMaterial({color: 0x1d9a4a, transparent: true, opacity: .55, depthWrite: false}), L.map(q => pvMatrix(q.f, q.u, q.v, lf(q.f), q.w, q.h, by[q.f] ??= racksOf(L.filter(p => p.f === q.f))))); ghostM.renderOrder = 8; } draw(); }

  return {
    update(r, v, c) {                    // gọi mỗi khi số liệu đổi
      const s = JSON.stringify([r.len, r.s, r.faces, r.roofT, r.type, r.floors, r.floorH, r.leg, r.pitch, r.f?.tl, r.f?.low, r.zs?.map(z => [z.leg, z.tilt, z.id, z.roofT, z.len, z.w, z.faces, z.floors, z.floorH, z.pitch, z.on])]), at = JSON.stringify(r.zs?.map(z => [z.x, z.y, z.r])), first = !root, fresh = s !== shape; R = r; V = v; color = c; shape = s; ghostM = ghostZ = null; if (fresh || at !== spot0) { dims = []; dimA = dimC = null; } spot0 = at; build(); outline(); if (first) resize(); if (fresh) { if (!SCENES.some(q => q[0] === current)) current = 'all'; if (first) { hide = new Set(on.hide?.(current) ?? []); look(); } fly(view(current), true); }
    },
    ruler(v) { rule = v; dimA = dimC = null; canvas.style.cursor = v ? 'crosshair' : ''; draw(); }, dims: {list: () => dims.map(([a, b]) => ({d: a.distanceTo(b), ngang: Math.hypot(b.x - a.x, b.y - a.y), cao: Math.abs(b.z - a.z)})), draw, del(i) { i == null ? dims = [] : dims.splice(i, 1); if (i == null) dimA = dimC = null; draw(); }},
    // Bấm phải: vật dưới con trỏ, và bỏ lần kéo đang dở.
    under(e) { const h = hit(e, true); return h && {...h, rz: h.route && h.at && (h.route === 'dc' || h.route === 'pe') ? (roofLane(h)?.key ?? (l => l && !l.all ? l.z : null)(laneAt(h, sel?.rz))) : null, pv: h.pv && R.layout[h.pv[0]][h.pv[1]].id}; }, cancel() { down = drag = null; ctl.enabled = true; }, isCanvas: e => e.target === canvas,
    go, zoom, seeRig, setSel(q) { sel = q; outline(); draw(); }, ghost, resize, fit: () => sunOn() && kind !== 'inv' && kind !== 'main' ? sunFit() : fly(view(SCENES.some(s => s[0] === current) ? current : kind)), sunFit,
    // Mở Sunlight tracker thì lùi ra vừa trọn vòng cung, giữ hướng đang nhìn. Đóng thì về góc cũ.
    sunEye(v) { if (v) { eye0 = {pos: cam.position.toArray(), target: ctl.target.toArray(), c: current}; sunFit(); } else { const e = eye0; eye0 = null; if (e?.c === current) fly(e); } },
    // Trong hai hướng nắng, hướng nào nằm phía trước ống kính ở scene Tổng thể.
    sunSee(L) { if (!G) return 0; const v = view('dat'), f = v.target.map((x, i) => x - v.pos[i]), k = L.map(d => d[0] * f[0] + d[1] * f[1]); return k.indexOf(Math.max(...k)); },
    restore(s) { current = s.id; kind = s.kind ?? 'all'; xray = s.xray; labelMode = s.labels === true ? 1 : +s.labels || 0; hide = new Set(s.hide); cables(); look(); fly(s.cam); },
    save: () => ({cam: {pos: cam.position.toArray().map(x => +x.toFixed(2)), target: ctl.target.toArray().map(x => +x.toFixed(2))}, xray, labels: labelMode, hide: [...hide], ...(kind === 'cat' || kind === 'dat' ? {kind} : {})}),
    cat(c) { V.cat = c; kind === 'cat' && (setCut(), draw()); }, get cut() { return cutC; },
    tag(t, show) { show ? hide.delete(t) : hide.add(t); on.hid?.(current, [...hide]); look(); }, hides(l) { hide = new Set(l); on.hid?.(current, l); look(); },
    mapMode(v) { mapOn = v; canvas.style.cursor = ''; on.change?.(); }, xray(v) { xray = v; cables(); look(); }, labels(v) { labelMode = v; draw(); on.change?.(); },
    // Ảnh một góc nhìn cho bản vẽ: rộng w, cao h theo đơn vị bản vẽ, k lần điểm ảnh. Trả về ảnh và nhãn để ghi thành chữ thật.
    shot(id, w, h, k, bg, opt = {}) {
      const o = {p: cam.position.clone(), t: ctl.target.clone(), x: xray, h: hide, c: current, l: labelMode}, gc = ground.color.clone(), mc = document.createElement('canvas').getContext('2d'); mc.font = "600 12px 'Be Vietnam Pro',Arial,sans-serif";
      const k0 = kind, q0 = sunQ, sh0 = shMesh?.visible; still = true; if (opt.sun) { sunQ = opt.sun; snap = true; } if (shMesh) shMesh.visible = false; current = id; kind = id.startsWith('sun-') ? 'dat' : /^(truoc|sau|trai|phai|mai[12]|thang)$/.test(id) ? 'all' : id; hide = new Set(); xray = id === 'xray'; cables(); look(true); if (mark) mark.visible = false; gl.setPixelRatio(1); gl.setSize(Math.round(w * k), Math.round(h * k), false); cam.aspect = w / h; cam.updateProjectionMatrix();
      const v = view(id); cam.position.set(...v.pos); cam.lookAt(...v.target); cam.updateMatrixWorld(); scene.background = new T3.Color(bg); ground.color.copy(hex(tint(bg, .9))); clip(); gl.render(scene, cam); const url = canvas.toDataURL('image/jpeg', .9);
      const sp = id === 'all' && w < 700 ? null : spots(w, h, 1); sp?.out.forEach(q => { q.w = mc.measureText(q.s).width + 20; }); const lab = sp ? arrange(sp, w, h, [], false).filter(q => !q.off) : [];
      scene.background = null; ground.color.copy(gc); still = snap = false; sunQ = q0; if (shMesh) shMesh.visible = sh0; kind = k0; current = o.c; hide = o.h; xray = o.x; labelMode = o.l; cam.position.copy(o.p); ctl.target.copy(o.t); cables(); look(true); resize(); ctl.update(); return {url, labels: lab, w, h};
    },
    sunLook(o) { Object.assign(sunLk, o); if (o.rad) skyR = o.rad; if (sunQ) { lightUp(); tick(); } }, get rays() { return rayM.visible && sunG.visible ? rayTip : []; },
    sun(q, lite) { sunQ = {...(lite && sunQ), ...q}; lightUp(); lite ? tick() : draw(); }, shade: shadeRun, shadeShow, get shadeLive() { return !!shMesh; }, shadeStop() { shN++; shadeOff(); draw(); }, get sunW() { return sunQ ? [...sunQ.dir] : null; }, get sunPic() { return sunG.visible ? sunPx(sunQ.dir) : null; }, get sunArcs() { return sunG.visible ? (sunQ.path ?? []).map(p => sunPx(p[1])) : []; }, get skyR() { return skyR; },
    get state() { return {mapOn, current, kind, xray, labels: labelMode, hide, sel, D, T, G}; },
  };
}
