// High-craft real-reference personal tool roll, precision hand tools, and ESD bench kit.
// All coordinates in mm, Z up, bench floor at local z = 0. Zero brand names or logos.
;(() => {
'use strict';
const pi = Math.PI, tau = 2 * pi, rad = pi / 180;

function grp(parent, x = 0, y = 0, z = 0, deg = 0) {
 const g = new T.Group();
 g.position.set(x, y, z);
 g.rotation.z = deg * rad;
 parent.add(g);
 return g;
}

function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, cast = true) {
 const m = new T.Mesh(geo, mat);
 m.position.set(x, y, z);
 m.castShadow = cast;
 m.receiveShadow = true;
 m.raycast = () => {};
 parent.add(m);
 return m;
}

function extrude(pts, depth, bev = 0.5, holes = []) {
 const mk = a => new T.Shape(a.map(p => new T.Vector2(p[0], p[1])));
 const sh = mk(pts);
 sh.holes = holes.map(h => {
  const path = new T.Path();
  path.setFromPoints(h.map(p => new T.Vector2(p[0], p[1])));
  return path;
 });
 const b = Math.min(bev, depth * 0.42);
 const geo = new T.ExtrudeGeometry(sh, {
  depth: Math.max(0.2, depth - 2 * b),
  bevelEnabled: b > 0.02,
  bevelThickness: b,
  bevelSize: b * 0.85,
  bevelSegments: 3,
  curveSegments: 16
 });
 if (b > 0.02) geo.translate(0, 0, b);
 return geo;
}

function rrect(w, h, r, n = 4) {
 const pts = [];
 const rr = Math.min(r, w / 2 - 0.1, h / 2 - 0.1);
 for (let j = 0; j < 4; j++) {
  const sx = (j === 0 || j === 3) ? 1 : -1;
  const sy = j < 2 ? 1 : -1;
  for (let i = 0; i <= n; i++) {
   const a = (j + i / n) * pi / 2;
   pts.push([sx * (w / 2 - rr) + rr * Math.cos(a), sy * (h / 2 - rr) + rr * Math.sin(a)]);
  }
 }
 return pts;
}

// Sweep a smooth elliptical cross-section along a 3D CatmullRom curve (for ergonomic S-curved handles & flat leather cords)
function sweepOval(curve, segs, rxFn, rzFn, radialSegs = 14, capEnds = true) {
 const pos = [], uvs = [], idx = [];
 const frames = curve.computeFrenetFrames(segs, false);
 for (let i = 0; i <= segs; i++) {
  const t = i / segs;
  const p = curve.getPointAt(t);
  const tang = frames.tangents[i];
  // Keep local "up" aligned to +Z so handles stay flat on the bench
  const across = new T.Vector3(-tang.y, tang.x, 0);
  if (across.lengthSq() < 1e-6) across.set(1, 0, 0);
  across.normalize();
  const up = new T.Vector3().crossVectors(tang, across).normalize();
  if (up.z < 0) up.negate();
  const rx = typeof rxFn === 'function' ? rxFn(t) : rxFn;
  const rz = typeof rzFn === 'function' ? rzFn(t) : rzFn;
  for (let j = 0; j <= radialSegs; j++) {
   const u = j / radialSegs, a = u * tau;
   const ca = Math.cos(a), sa = Math.sin(a);
   const vx = p.x + across.x * rx * ca + up.x * rz * sa;
   const vy = p.y + across.y * rx * ca + up.y * rz * sa;
   const vz = p.z + across.z * rx * ca + up.z * rz * sa;
   pos.push(vx, vy, vz);
   uvs.push(u, t);
  }
 }
 const stride = radialSegs + 1;
 for (let i = 0; i < segs; i++) {
  for (let j = 0; j < radialSegs; j++) {
   const a = i * stride + j, b = a + 1, c = a + stride, d = c + 1;
   idx.push(a, c, b, b, c, d);
  }
 }
 if (capEnds) {
  for (const end of [0, 1]) {
   const p = curve.getPointAt(end);
   const centerIdx = pos.length / 3;
   pos.push(p.x, p.y, p.z);
   uvs.push(0.5, end);
   const row = end ? segs * stride : 0;
   for (let j = 0; j < radialSegs; j++) {
    if (end) idx.push(centerIdx, row + j, row + j + 1);
    else idx.push(centerIdx, row + j + 1, row + j);
   }
  }
 }
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
 geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
 geo.setIndex(idx);
 geo.computeVertexNormals();
 return geo;
}

// High-craft crimson waxed duck-canvas texture (real twill weave + chalky wax creases + double stitching)
function makeCanvasMaterial(pocket = false, rolled = false) {
 const W = 512, H = 512;
 const colC = document.createElement('canvas'); colC.width = W; colC.height = H;
 const cc = colC.getContext('2d');
 const bmpC = document.createElement('canvas'); bmpC.width = W; bmpC.height = H;
 const bc = bmpC.getContext('2d');

 // Deep raspberry-crimson base matching real waxed duck canvas
 cc.fillStyle = '#9c1733';
 cc.fillRect(0, 0, W, H);
 bc.fillStyle = '#808080';
 bc.fillRect(0, 0, W, H);

 // Subtle organic wax clouding & wear sheen
 const patches = [
  [90, 120, 110, 0.10], [270, 95, 130, 0.08], [410, 210, 120, 0.09],
  [160, 340, 140, 0.09], [360, 390, 125, 0.08], [60, 440, 95, 0.07]
 ];
 for (const [x, y, r, al] of patches) {
  const g = cc.createRadialGradient(x, y, 4, x, y, r);
  g.addColorStop(0, `rgba(225,135,148,${al})`);
  g.addColorStop(1, 'rgba(225,135,148,0)');
  cc.fillStyle = g;
  cc.fillRect(x - r, y - r, 2 * r, 2 * r);
 }

 // Crisp woven canvas warp & weft grain (both albedo and bump!)
 for (let y = 0; y < H; y += 2) {
  const odd = (y >> 1) & 1;
  cc.fillStyle = odd ? 'rgba(42,4,14,0.16)' : 'rgba(255,160,170,0.08)';
  cc.fillRect(0, y, W, 1);
  bc.fillStyle = odd ? '#696969' : '#969696';
  bc.fillRect(0, y, W, 1);
 }
 for (let x = 0; x < W; x += 2) {
  const odd = (x >> 1) & 1;
  cc.fillStyle = odd ? 'rgba(35,3,11,0.13)' : 'rgba(255,155,165,0.07)';
  cc.fillRect(x, 0, 1, H);
  bc.fillStyle = odd ? '#707070' : '#929292';
  bc.fillRect(x, 0, 1, H);
 }

 // Natural soft vertical fold creases (where the roll bends when rolled up)
 const folds = rolled ? [110, 256, 396] : [132, 268, 392];
 for (const fx of folds) {
  const g = cc.createLinearGradient(fx - 26, 0, fx + 26, 0);
  g.addColorStop(0, 'rgba(40,4,12,0)');
  g.addColorStop(0.42, 'rgba(40,4,12,0.22)');
  g.addColorStop(0.54, 'rgba(248,188,192,0.16)');
  g.addColorStop(1, 'rgba(248,188,192,0)');
  cc.fillStyle = g;
  cc.fillRect(fx - 26, 0, 52, H);
 }

 // Fine double-needle crimson/rose topstitching along hem & pocket dividers
 cc.strokeStyle = 'rgba(224,132,146,0.72)';
 cc.lineWidth = 1.4;
 cc.setLineDash([5, 3]);
 bc.strokeStyle = '#c8c8c8';
 bc.lineWidth = 1.6;
 bc.setLineDash([5, 3]);
 if (!rolled) {
  cc.strokeRect(10, 10, W - 20, H - 20);
  bc.strokeRect(10, 10, W - 20, H - 20);
  if (pocket) {
   cc.strokeRect(14, 18, W - 28, H - 30);
   for (let i = 1; i < 6; i++) {
    const x = 14 + (i * (W - 28)) / 6;
    cc.beginPath(); cc.moveTo(x, 18); cc.lineTo(x, H - 12); cc.stroke();
    bc.beginPath(); bc.moveTo(x, 18); bc.lineTo(x, H - 12); bc.stroke();
   }
  }
 } else {
  // Hem stitch along top & bottom edges of rolled pouch
  for (const y of [14, 22, H - 22, H - 14]) {
   cc.beginPath(); cc.moveTo(0, y); cc.lineTo(W, y); cc.stroke();
   bc.beginPath(); bc.moveTo(0, y); bc.lineTo(W, y); bc.stroke();
  }
 }

 const map = new T.CanvasTexture(colC);
 map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 8;
 const bump = new T.CanvasTexture(bmpC);
 bump.anisotropy = 4;
 return new T.MeshStandardMaterial({
  map, bumpMap: bump, bumpScale: 0.42,
  roughness: 0.91, metalness: 0.0
 });
}

// Gently draped cloth panel with subtle organic fabric wave undulations (not a stiff flat brick!)
function makeClothPanel(w, h, thickness, mat, waveAmp = 1.1) {
 const nx = 32, ny = 24;
 const geo = new T.BoxGeometry(w, h, thickness, nx, ny, 1);
 const p = geo.attributes.position;
 for (let i = 0; i < p.count; i++) {
  const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
  const u = x / (w * 0.5), v = y / (h * 0.5);
  // Subtle organic wave along the 3 roll creases + soft corner curl
  const wave = waveAmp * (
   0.45 * Math.sin(u * pi * 2.4 + 0.4) * (1 - 0.35 * v * v) +
   0.28 * Math.cos(v * pi * 1.6 - 0.5) * (0.4 + 0.6 * u * u) +
   0.25 * (u * u * 0.6)
  );
  const dz = Math.max(0, wave + waveAmp * 0.55);
  p.setZ(i, z + dz + thickness * 0.5);
 }
 geo.computeVertexNormals();
 return geo;
}

// Genuine flat leather lacing cord (4.6 mm wide x 1.4 mm thick)
function makeLeatherCord(parent, mat, pts) {
 const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
 return addMesh(parent, sweepOval(curve, 36, 2.3, 0.72, 10, true), mat);
}

// =========================================================================
// TOOL 1: Flat-Plate Precision Wire Stripper (155 mm overall, AWG 18-30)
// Directly proportioned to the user's real matte-black stamped steel stripper
// =========================================================================
function buildWireStripper(parent, x, y, z, deg, alloy) {
 const g = grp(parent, x, y, z, deg);
 g.name = 'wireStripper';
 const plateMat = alloy(0x21252a, 0.42, 0.72);
 const pinMat = alloy(0x3a4048, 0.32, 0.80);
 const gripMat = new T.MeshStandardMaterial({ color: 0x16191e, roughness: 0.78, metalness: 0.04 });
 const springMat = alloy(0x2c3138, 0.36, 0.82);

 // Pivot sits at y = 96 mm; total length 155 mm (y = 0..155)
 const pivY = 96;

 // Left jaw + lower handle plate (stamped matte-black steel, asymmetric rounded nose)
 const leftJawPts = [
  [-0.5, 154.5], [-4.8, 153.5], [-9.2, 146], [-12.5, 128], [-13.2, 108],
  [-11.0, 92], [-7.5, 84], [-1.0, 86], [-0.5, 96]
 ];
 // Right jaw plate (mirror-mated with 7 semi-circular wire stripping notches along the split!)
 const rightJawPts = [
  [0.5, 154.5], [4.8, 153.5], [9.2, 146], [12.5, 128], [13.2, 108],
  [11.0, 92], [7.5, 84], [1.0, 86], [0.5, 96]
 ];
 // Add 7 graduated semi-circular stripping notches along the inner edge (y = 109..147)
 for (const side of [-1, 1]) {
  const arr = side < 0 ? leftJawPts : rightJawPts;
  for (let j = 0; j < 7; j++) {
   const ny = 109 + j * 6.1;
   const nr = 1.95 - j * 0.16;
   for (let k = 0; k <= 5; k++) {
    const a = -pi / 2 + (pi * k) / 5;
    arr.push([side * (0.45 + nr * Math.cos(a)), ny + nr * Math.sin(a)]);
   }
  }
  const jawGeo = extrude(arr, 2.8, 0.32);
  addMesh(g, jawGeo, plateMat, 0, 0, side < 0 ? 1.6 : 4.2);
 }

 // Crisp white laser-etched AWG / mm scale decal right on the top nose plate (ZERO brand text!)
 const noseCan = document.createElement('canvas'); noseCan.width = 256; noseCan.height = 512;
 const nc = noseCan.getContext('2d');
 nc.clearRect(0, 0, 256, 512);
 nc.fillStyle = '#e8ecf0';
 nc.font = 'bold 20px Arial';
 nc.textAlign = 'right';
 const awgs = ['18', '20', '22', '24', '26', '28', '30'];
 const mms = ['1.0', '0.8', '0.65', '0.5', '0.4', '0.3', '0.25'];
 nc.fillText('AWG', 112, 392);
 nc.textAlign = 'left';
 nc.fillText('mm', 146, 392);
 nc.font = 'bold 18px Arial';
 for (let j = 0; j < 7; j++) {
  const py = 352 - j * 45;
  nc.textAlign = 'right'; nc.fillText(awgs[j], 112, py);
  nc.textAlign = 'left'; nc.fillText(mms[j], 146, py);
 }
 const noseTex = new T.CanvasTexture(noseCan);
 noseTex.colorSpace = T.SRGBColorSpace; noseTex.anisotropy = 8;
 const noseDecal = addMesh(
  g, new T.PlaneGeometry(24, 56),
  new T.MeshStandardMaterial({ map: noseTex, transparent: true, depthWrite: false, roughness: 0.5 }),
  0, 127, 7.12, false
 );

 // Flush machined round pivot rivet & safety slide-lock button near shoulder
 addMesh(g, new T.CylinderGeometry(4.8, 4.8, 6.2, 24).rotateX(pi / 2), pinMat, 0, pivY, 4.3);
 addMesh(g, new T.CylinderGeometry(3.2, 3.2, 6.6, 20).rotateX(pi / 2), plateMat, 0, pivY, 4.3);
 addMesh(g, extrude(rrect(5.2, 9.5, 2.2), 2.4, 0.5), pinMat, -8.5, pivY - 12, 6.6);

 // Curved ergonomic stamped handles + molded matte-black grip sleeves
 const leftCurve = new T.CatmullRomCurve3([
  new T.Vector3(-4, pivY - 5, 4.2),
  new T.Vector3(-12.5, pivY - 22, 4.2),
  new T.Vector3(-18.5, 48, 4.2),
  new T.Vector3(-22.5, 22, 4.2),
  new T.Vector3(-23.5, 5, 4.2)
 ]);
 const rightCurve = new T.CatmullRomCurve3([
  new T.Vector3(4, pivY - 5, 4.2),
  new T.Vector3(12.0, pivY - 22, 4.2),
  new T.Vector3(17.5, 48, 4.2),
  new T.Vector3(21.5, 22, 4.2),
  new T.Vector3(22.5, 5, 4.2)
 ]);
 // Inner steel tang
 addMesh(g, sweepOval(leftCurve, 22, 3.2, 1.5, 10, true), plateMat);
 addMesh(g, sweepOval(rightCurve, 22, 3.2, 1.5, 10, true), plateMat);

 // Molded black grip sleeves (starting below the spring pocket down to the curved tips)
 const leftGrip = new T.CatmullRomCurve3([
  new T.Vector3(-15.0, 66, 4.2),
  new T.Vector3(-18.8, 46, 4.2),
  new T.Vector3(-22.6, 22, 4.2),
  new T.Vector3(-23.5, 4, 4.2)
 ]);
 const rightGrip = new T.CatmullRomCurve3([
  new T.Vector3(14.5, 66, 4.2),
  new T.Vector3(17.8, 46, 4.2),
  new T.Vector3(21.6, 22, 4.2),
  new T.Vector3(22.5, 4, 4.2)
 ]);
 addMesh(g, sweepOval(leftGrip, 24, t => 5.6 - 0.6 * t, t => 3.7 - 0.3 * t, 14, true), gripMat);
 addMesh(g, sweepOval(rightGrip, 24, t => 5.6 - 0.6 * t, t => 3.7 - 0.3 * t, 14, true), gripMat);

 // White AWG/mm conversion table decal on the left handle grip (just like real photo, ZERO brand text!)
 const tblC = document.createElement('canvas'); tblC.width = 64; tblC.height = 256;
 const tc = tblC.getContext('2d');
 tc.strokeStyle = '#d8dee6'; tc.lineWidth = 2; tc.strokeRect(4, 4, 56, 248);
 tc.fillStyle = '#e2e7ee'; tc.font = 'bold 12px monospace'; tc.textAlign = 'center';
 for (let r = 0; r < 8; r++) {
  const ry = 18 + r * 30;
  if (r) { tc.beginPath(); tc.moveTo(4, ry - 12); tc.lineTo(60, ry - 12); tc.stroke(); }
  tc.fillText(r === 0 ? 'AWG mm' : `${16 + r * 2} ${(1.2 - r * 0.14).toFixed(1)}`, 32, ry);
 }
 const tblTex = new T.CanvasTexture(tblC); tblTex.colorSpace = T.SRGBColorSpace; tblTex.anisotropy = 4;
 const tblMesh = addMesh(
  g, new T.PlaneGeometry(8.2, 42),
  new T.MeshStandardMaterial({ map: tblTex, transparent: true, depthWrite: false, roughness: 0.6 }),
  -20.5, 32, 8.05, false
 );
 tblMesh.rotation.z = -0.14;

 // Tight black-steel helical return coil spring between handles
 const spPts = [];
 for (let i = 0; i <= 90; i++) {
  const t = i / 90, a = t * tau * 9;
  spPts.push(new T.Vector3(-11.5 + t * 23, pivY - 22 + 3.2 * Math.cos(a), 4.2 + 3.2 * Math.sin(a)));
 }
 addMesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(spPts), 90, 0.58, 6, false), springMat);
 return g;
}

// =========================================================================
// TOOL 2: Smoked-Bronze Diagonal Nipper (162 mm overall)
// True S-curved slender ergonomic grips, circular smoked-bronze pivot, angled
// beveled cutting head, inner coil spring, and tiny articulated brass U-bail
// =========================================================================
function buildDiagonalNipper(parent, x, y, z, deg, alloy) {
 const g = grp(parent, x, y, z, deg);
 g.name = 'diagonalNipper';
 const bronze = alloy(0x52463a, 0.30, 0.80);
 const edgeSteel = alloy(0x9a9184, 0.20, 0.88);
 const gripMat = new T.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.76, metalness: 0.04 });
 const brass = alloy(0xc9a34a, 0.28, 0.86);
 const darkPin = alloy(0x3a322a, 0.36, 0.78);

 // Pivot at y = 123, overall 162 mm (y = 0..162)
 const pivY = 123;

 // Asymmetric angled diagonal cutting head (sleek forged 150 mm cutter profile)
 const jawL = [
  [-0.35, 160.5], [-4.2, 158.0], [-9.0, 148], [-10.8, 134],
  [-8.8, 118], [-4.8, 114], [-0.35, 116]
 ];
 const jawR = [
  [0.35, 160.5], [5.0, 156.8], [9.8, 145], [11.2, 132],
  [8.8, 118], [4.8, 114], [0.35, 116]
 ];
 addMesh(g, extrude(jawL, 8.6, 0.8), bronze, 0, 0, 1.5);
 addMesh(g, extrude(jawR, 8.6, 0.8), bronze, 0, 0, 1.5);

 // Bright satin-ground angled cutting bevel planes on top face
 addMesh(g, extrude([[-0.35, 160.0], [-3.6, 157.5], [-4.8, 138], [-0.35, 134]], 0.7, 0.15), edgeSteel, 0, 0, 9.95);
 addMesh(g, extrude([[0.35, 160.0], [4.0, 156.2], [5.2, 138], [0.35, 134]], 0.7, 0.15), edgeSteel, 0, 0, 9.95);

 // Circular machined smoked-bronze pivot boss (iconic round flush joint!)
 addMesh(g, new T.CylinderGeometry(8.2, 8.4, 9.4, 32).rotateX(pi / 2), bronze, 0, pivY, 5.8);
 addMesh(g, new T.CylinderGeometry(4.6, 4.6, 9.8, 24).rotateX(pi / 2), darkPin, 0, pivY, 5.8);

 // Graceful S-curved slender black ergonomic handles (directly traced from photo!)
 for (const s of [-1, 1]) {
  const c = new T.CatmullRomCurve3([
   new T.Vector3(s * 4.8, pivY - 6, 6.0),
   new T.Vector3(s * 11.2, pivY - 22, 6.0),
   new T.Vector3(s * 18.8, 76, 6.0),
   new T.Vector3(s * 24.5, 42, 6.0),
   new T.Vector3(s * 22.8, 16, 6.0),
   new T.Vector3(s * 19.2, 4, 6.0)
  ]);
  // Forged steel inner core emerging from pivot into grip collar
  const neck = new T.CatmullRomCurve3([
   new T.Vector3(s * 4.2, pivY - 4, 6.0),
   new T.Vector3(s * 9.5, pivY - 17, 6.0)
  ]);
  addMesh(g, sweepOval(neck, 8, 3.6, 3.2, 12, true), bronze);
  // Contoured black elastomer sleeve (slim waist, slight ergonomic swell mid-palm, tapered tail)
  const sleeve = new T.CatmullRomCurve3([
   new T.Vector3(s * 10.0, pivY - 18, 6.0),
   new T.Vector3(s * 14.5, pivY - 30, 6.0),
   new T.Vector3(s * 19.6, 74, 6.0),
   new T.Vector3(s * 24.4, 42, 6.0),
   new T.Vector3(s * 22.6, 16, 6.0),
   new T.Vector3(s * 19.2, 4.5, 6.0)
  ]);
  addMesh(g, sweepOval(sleeve, 32,
   t => t < 0.12 ? 5.6 + t * 14 : 7.0 - 1.9 * Math.pow(t, 1.3),
   t => 5.0 - 0.9 * t, 16, true
  ), gripMat);
 }

 // Subtle inner return coil spring tucked cleanly in the throat
 const sp = [];
 for (let i = 0; i <= 54; i++) {
  const t = i / 54, a = t * tau * 6;
  sp.push(new T.Vector3(-8.5 + t * 17, pivY - 17 + 1.8 * Math.cos(a), 6.0 + 1.8 * Math.sin(a)));
 }
 addMesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(sp), 54, 0.42, 6, false), darkPin);

 // Iconic tiny brass wire U-bail hanging loop on right handle tip + lanyard hole on left tip
 const bail = new T.CatmullRomCurve3([
  new T.Vector3(17.5, 5.5, 6.0),
  new T.Vector3(16.8, -1.5, 6.0),
  new T.Vector3(20.2, -3.5, 6.0),
  new T.Vector3(23.2, -0.5, 6.0),
  new T.Vector3(21.4, 5.5, 6.0)
 ]);
 addMesh(g, new T.TubeGeometry(bail, 18, 0.72, 8, false), brass);
 addMesh(g, new T.CylinderGeometry(1.7, 1.7, 9.2, 14).rotateX(pi / 2), brass, 19.5, 5.5, 6.0);
 return g;
}

// =========================================================================
// TOOL 3: Smoked-Bronze Long-Nose Pliers (160 mm overall, 40.5 mm tapered jaw)
// Slender S-curved grips, flush box-joint, long conical tapered jaws + wire cutter notch
// =========================================================================
function buildLongNosePliers(parent, x, y, z, deg, alloy) {
 const g = grp(parent, x, y, z, deg);
 g.name = 'longNosePliers';
 const bronze = alloy(0x52463a, 0.28, 0.82);
 const satinEdge = alloy(0x8a7e6e, 0.22, 0.86);
 const gripMat = new T.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.76, metalness: 0.04 });
 const brass = alloy(0xc9a34a, 0.28, 0.86);
 const darkPin = alloy(0x3a322a, 0.36, 0.78);

 // Pivot at y = 115, jaw tip at y = 160 (45 mm from pivot center, ~40.5 mm past shoulder)
 const pivY = 115;

 // Long, razor-tapered half-round conical jaws (swept smoothly from box joint to 1.8 mm needle tip!)
 for (const s of [-1, 1]) {
  // Smoothly tapered half-conical jaw profile
  const jawCurve = new T.CatmullRomCurve3([
   new T.Vector3(s * 4.2, pivY + 2, 5.6),
   new T.Vector3(s * 4.0, pivY + 14, 5.6),
   new T.Vector3(s * 2.5, pivY + 29, 5.6),
   new T.Vector3(s * 1.15, 159.5, 5.6)
  ]);
  addMesh(g, sweepOval(jawCurve, 24,
   t => 4.2 * (1 - 0.76 * t),
   t => 4.6 * (1 - 0.68 * t), 14, true
  ), bronze);
  // Crisp satin chamfer highlight along outer spine
  const rimCurve = new T.CatmullRomCurve3([
   new T.Vector3(s * 7.8, pivY + 4, 8.8),
   new T.Vector3(s * 5.8, pivY + 18, 8.2),
   new T.Vector3(s * 3.4, pivY + 33, 7.2),
   new T.Vector3(s * 1.6, 158.5, 6.4)
  ]);
  addMesh(g, new T.TubeGeometry(rimCurve, 18, 0.45, 6, false), satinEdge);
 }

 // Flush machined smoked-bronze box-joint housing
 addMesh(g, extrude(rrect(16.2, 22, 6.2), 9.2, 0.8), bronze, 0, pivY, 1.0);
 addMesh(g, new T.CylinderGeometry(3.8, 3.8, 9.6, 20).rotateX(pi / 2), darkPin, 0, pivY, 5.6);

 // Slender S-curved ergonomic handles (tighter refined sweep than nipper)
 for (const s of [-1, 1]) {
  const neck = new T.CatmullRomCurve3([
   new T.Vector3(s * 4.2, pivY - 5, 5.6),
   new T.Vector3(s * 8.2, pivY - 18, 5.6)
  ]);
  addMesh(g, sweepOval(neck, 8, 3.2, 3.0, 12, true), bronze);
  const sleeve = new T.CatmullRomCurve3([
   new T.Vector3(s * 8.6, pivY - 18, 5.6),
   new T.Vector3(s * 13.8, 76, 5.6),
   new T.Vector3(s * 19.2, 42, 5.6),
   new T.Vector3(s * 18.2, 16, 5.6),
   new T.Vector3(s * 15.2, 4.5, 5.6)
  ]);
  addMesh(g, sweepOval(sleeve, 32,
   t => t < 0.14 ? 5.0 + t * 11 : 6.4 - 1.6 * Math.pow(t, 1.25),
   t => 4.6 - 0.8 * t, 16, true
  ), gripMat);
 }

 // Tiny brass U-bail on right handle tip
 const bail = new T.CatmullRomCurve3([
  new T.Vector3(13.6, 5.5, 5.6),
  new T.Vector3(13.0, -1.2, 5.6),
  new T.Vector3(16.2, -3.2, 5.6),
  new T.Vector3(19.0, -0.5, 5.6),
  new T.Vector3(17.2, 5.5, 5.6)
 ]);
 addMesh(g, new T.TubeGeometry(bail, 18, 0.70, 8, false), brass);
 addMesh(g, new T.CylinderGeometry(1.6, 1.6, 8.4, 14).rotateX(pi / 2), brass, 15.4, 5.5, 5.6);
 return g;
}

// =========================================================================
// TOOLS 4 & 5: Precision Micro Drivers (PH1 = 157 mm red ring, 0.4x2.5 = 147 mm yellow ring)
// Directly traced from user's photo: fluted rotating butt cap, crisp color ring,
// slender waisted barrel with emerald-teal H-chevron grip texture, hex anti-roll collar,
// mirror-chrome round shaft, and matte black-oxide precision tip!
// =========================================================================
function buildMicroDriver(parent, x, y, z, deg, ph, alloy) {
 const g = grp(parent, x, y, z + 6.3, deg);
 g.name = ph ? 'microDriverPH1' : 'microDriverSlot';
 const endLen = ph ? 157 : 147;
 const shaftR = ph ? 1.5 : 1.25;

 // High-res wrap texture for the iconic matte-black + emerald-teal H-chevron soft-grip zones (ZERO brand logos!)
 const c = document.createElement('canvas'); c.width = 512; c.height = 512;
 const ctx = c.getContext('2d');
 ctx.fillStyle = '#181b20';
 ctx.fillRect(0, 0, 512, 512);
 // Subtle fine polymer grain
 for (let i = 0; i < 600; i++) {
  ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
  ctx.fillRect((i * 73) % 512, (i * 137) % 512, 3, 2);
 }
 // Iconic sculpted emerald-teal H-shaped soft-grip zones around the waisted mid-section (y = 210..395 in V)
 ctx.fillStyle = '#25b592';
 for (let lobe = 0; lobe < 3; lobe++) {
  const cx = 85 + lobe * 170;
  // Two linked rounded chevron bars forming the unmistakable H-grip zone
  for (const dx of [-24, 24]) {
   ctx.beginPath();
   ctx.roundRect(cx + dx - 11, 215, 22, 165, 10);
   ctx.fill();
  }
  ctx.fillRect(cx - 24, 286, 48, 22);
 }
 // Subtle clean technical size marking (no brand text!)
 ctx.fillStyle = '#dfe5ec';
 ctx.font = 'bold 24px monospace';
 ctx.textAlign = 'center';
 ctx.fillText(ph ? 'PH 1' : '0.4×2.5', 256, 130);
 const handleTex = new T.CanvasTexture(c);
 handleTex.colorSpace = T.SRGBColorSpace;
 handleTex.wrapS = T.RepeatWrapping;
 handleTex.anisotropy = 8;

 const capMat = new T.MeshStandardMaterial({ color: 0x16191e, roughness: 0.58, metalness: 0.08 });
 const ringMat = new T.MeshStandardMaterial({ color: ph ? 0xb8222a : 0xd6a41c, roughness: 0.44, metalness: 0.08 });
 const barrelMat = new T.MeshStandardMaterial({ map: handleTex, roughness: 0.68, metalness: 0.05 });
 const chrome = alloy(0xd2d8df, 0.16, 0.92);
 const tipBlack = alloy(0x1b1e23, 0.52, 0.65);

 // 1. Rotating fluted butt cap (y = 0..17)
 const capPts = [[0, 0], [5.1, 0.4], [6.2, 2.2], [6.2, 10.5], [5.2, 14.5], [4.7, 16.8]];
 const capGeo = new T.LatheGeometry(capPts.map(p => new T.Vector2(...p)), 24);
 const cp = capGeo.attributes.position;
 for (let i = 0; i < cp.count; i++) {
  const yy = cp.getY(i);
  if (yy > 1.5 && yy < 12) {
   const f = 0.95 + 0.05 * Math.cos(6 * Math.atan2(cp.getX(i), cp.getZ(i)));
   cp.setX(i, cp.getX(i) * f); cp.setZ(i, cp.getZ(i) * f);
  }
 }
 capGeo.computeVertexNormals();
 addMesh(g, capGeo, capMat);

 // 2. Crisp color-coded collar ring (y = 16.5..20.5)
 const ringGeo = new T.LatheGeometry([[4.6, 16.5], [5.2, 17.0], [5.2, 20.2], [4.6, 20.6]].map(p => new T.Vector2(...p)), 24);
 addMesh(g, ringGeo, ringMat);

 // 3. Slender contoured fast-turning + soft-grip barrel (y = 20.2..89)
 const barPts = [
  [4.6, 20.2], [4.9, 25], [4.7, 42], [4.4, 52],
  [5.4, 60], [5.9, 68], [5.6, 76], [4.8, 82], [5.8, 86], [5.8, 90]
 ];
 const barGeo = new T.LatheGeometry(barPts.map(p => new T.Vector2(...p)), 30);
 const bp = barGeo.attributes.position, buv = barGeo.attributes.uv;
 for (let i = 0; i < bp.count; i++) {
  const yy = bp.getY(i);
  buv.setY(i, 1 - (yy - 20.2) / 70);
  if (yy > 54 && yy < 80) {
   const f = 0.94 + 0.06 * Math.cos(6 * Math.atan2(bp.getX(i), bp.getZ(i)));
   bp.setX(i, bp.getX(i) * f); bp.setZ(i, bp.getZ(i) * f);
  }
 }
 barGeo.computeVertexNormals();
 addMesh(g, barGeo, barrelMat);

 // 4. Hexagonal anti-roll shoulder (y = 89..96.5)
 const hexPts = [[5.5, 89], [6.3, 90.5], [6.3, 94.5], [4.2, 96.5], [shaftR + 0.3, 97]];
 addMesh(g, new T.LatheGeometry(hexPts.map(p => new T.Vector2(...p)), 6), capMat);

 // 5. Mirror-chrome slender blade + matte black-oxide Black-Point tip
 addMesh(g, new T.CylinderGeometry(shaftR, shaftR, endLen - 104, 18), chrome, 0, 97 + (endLen - 104) * 0.5, 0);
 const tipGeo = new T.LatheGeometry([
  [shaftR, endLen - 7], [shaftR, endLen - 4.5], [ph ? 0.4 : 0.3, endLen], [0, endLen]
 ].map(p => new T.Vector2(...p)), 14);
 addMesh(g, tipGeo, tipBlack);
 if (ph) {
  addMesh(g, new T.BoxGeometry(shaftR * 1.9, 5.0, 0.55), tipBlack, 0, endLen - 2.6, 0);
  addMesh(g, new T.BoxGeometry(0.55, 5.0, shaftR * 1.9), tipBlack, 0, endLen - 2.6, 0);
 } else {
  addMesh(g, new T.BoxGeometry(2.5, 4.5, 0.45), tipBlack, 0, endLen - 2.2, 0);
 }
 return g;
}

// =========================================================================
// TOOL 6: Anodized Matte-Black Folding Aluminum Ruler (165 x 28 x 4.0 mm)
// Twin beveled aluminum blades, hairline center gap, machined silver pivot disc,
// razor-sharp 1024px white laser-etched metric graduations (ZERO brand logo)
// =========================================================================
function buildFoldingRuler(parent, x, y, z, deg, alloy) {
 const g = grp(parent, x, y, z, deg);
 g.name = 'foldingRuler';
 const aluMat = alloy(0x1a1e24, 0.34, 0.78);
 const silver = alloy(0xd2d8df, 0.22, 0.90);
 const pivotCore = alloy(0x525963, 0.34, 0.80);

 // Twin anodized aluminum blades separated by crisp 0.7 mm center seam
 for (const s of [-1, 1]) {
  addMesh(g, extrude(rrect(164, 13.4, 1.4, 3), 3.6, 0.45), aluMat, 0, s * 7.05, 0);
 }
 // Machined brushed-silver circular click-stop pivot disc at left end
 addMesh(g, new T.CylinderGeometry(4.8, 4.8, 4.1, 28).rotateX(pi / 2), silver, -75.5, 0, 2.05);
 addMesh(g, new T.CylinderGeometry(2.0, 2.0, 4.3, 18).rotateX(pi / 2), pivotCore, -75.5, 0, 2.05);

 // Crisp 1024x192 white laser-etched metric graduations (0-15 bottom, 16-30 top)
 const c = document.createElement('canvas'); c.width = 1024; c.height = 192;
 const ctx = c.getContext('2d');
 ctx.clearRect(0, 0, 1024, 192);
 ctx.fillStyle = '#edf1f5';
 ctx.font = 'bold 17px Arial';
 ctx.textAlign = 'center';
 ctx.textBaseline = 'middle';
 // Subtle hairline center shadow line
 ctx.fillStyle = 'rgba(0,0,0,0.45)';
 ctx.fillRect(0, 94, 1024, 4);
 ctx.fillStyle = '#edf1f5';
 for (let mm = 0; mm <= 150; mm++) {
  const px = 42 + mm * 6.26;
  const h = mm % 10 === 0 ? 32 : mm % 5 === 0 ? 22 : 12;
  ctx.fillRect(px, 2, 1.6, h);
  ctx.fillRect(px, 190 - h, 1.6, h);
  if (mm % 10 === 0) {
   const cm = mm / 10;
   ctx.fillText(String(15 - cm), px, 142);
   if (cm > 0) ctx.fillText(String(15 + cm), px, 50);
  }
 }
 const tex = new T.CanvasTexture(c);
 tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
 addMesh(
  g, new T.PlaneGeometry(162, 27.2),
  new T.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.45 }),
  0, 0, 3.68, false
 );
 return g;
}

// =========================================================================
// UNROLLED CRIMSON WAXED-CANVAS TOOL ROLL (Oak Bench)
// Draped woven cloth + pocket flap + 7 domed brass rivets + gunmetal grommets
// + twin genuine dark-brown leather lacing straps + all 6 real-reference tools!
// =========================================================================
function buildOpenRoll(parent, alloy) {
 const roll = grp(parent, -680, -210, 0, -2);
 roll.name = 'openPouch';
 const brass = alloy(0xc9a34a, 0.30, 0.85);
 const gun = alloy(0x464b52, 0.38, 0.78);
 const leather = new T.MeshStandardMaterial({ color: 0x4b2f21, roughness: 0.74, metalness: 0.02 });

 const baseMat = makeCanvasMaterial(false, false);
 const pockMat = makeCanvasMaterial(true, false);

 // Softly undulating main canvas sheet (284 x 342 x 2.8 mm)
 addMesh(roll, makeClothPanel(284, 342, 2.8, baseMat, 1.0), baseMat, 0, 0, 0);
 // Sewn lower pocket strip (276 x 122 x 3.2 mm)
 addMesh(roll, makeClothPanel(276, 122, 3.2, pockMat, 0.8), pockMat, 0, -104, 2.6);

 // 7 domed antique-brass mushroom rivets along the pocket mouth seam (raised cleanly above cloth wave)
 const rivetGeo = new T.LatheGeometry([[0, 2.0], [2.1, 1.6], [2.9, 0.8], [2.9, 0]].map(p => new T.Vector2(...p)), 18).rotateX(pi / 2);
 for (let i = -3; i <= 3; i++) {
  addMesh(roll, rivetGeo, brass, 42.5 * i, -46, 7.6);
 }

 // 3 gunmetal eyelets/grommets along the right/lower edge
 const gromGeo = new T.LatheGeometry([[2.7, 0], [5.1, 0], [5.1, 1.0], [4.1, 1.7], [2.7, 1.7], [2.7, 0]].map(p => new T.Vector2(...p)), 22).rotateX(pi / 2);
 const holeMat = new T.MeshStandardMaterial({ color: 0x1a0c10, roughness: 0.9 });
 for (const [gx, gy] of [[-126, -142], [-126, -106], [122, 134]]) {
  addMesh(roll, gromGeo, gun, gx, gy, 5.8);
  addMesh(roll, new T.CylinderGeometry(2.6, 2.6, 0.6, 16).rotateX(pi / 2), holeMat, gx, gy, 6.2);
 }

 // Twin flat dark-brown leather tie straps looped out of the grommets onto the Oak bench
 makeLeatherCord(roll, leather, [
  [-126, -142, 7.2], [-146, -138, 6.8], [-162, -150, 2.2],
  [-173, -172, 1.2], [-156, -187, 1.0], [-128, -192, 0.9]
 ]);
 makeLeatherCord(roll, leather, [
  [-126, -106, 7.2], [-142, -104, 7.6], [-159, -98, 2.4],
  [-174, -88, 1.2], [-182, -68, 1.0], [-171, -48, 0.9]
 ]);

 // Lay out all 6 photo-accurate personal tools neatly across the crimson canvas roll!
 buildWireStripper(roll, -103, -24, 4.2, 3, alloy);
 buildDiagonalNipper(roll, -38, -22, 4.2, -3, alloy);
 buildLongNosePliers(roll, 26, -24, 4.2, 2, alloy);
 buildMicroDriver(roll, 78, -24, 4.2, -2.5, true, alloy);
 buildMicroDriver(roll, 110, -14, 4.2, 2.5, false, alloy);
 buildFoldingRuler(roll, 2, -106, 7.2, 3, alloy);
 return roll;
}

// =========================================================================
// ROLLED-UP CRIMSON WAXED-CANVAS TOOL POUCH (ESD Bench)
// Directly modeled on uploaded_media_0: FLATTENED OVAL layered cloth bundle
// (NOT a round sausage!), raised stitched overlapping front flap seam, peeking
// antique-brass rivet, gunmetal eyelet, and twin dark-brown leather cords
// wrapped TWICE around the upper third with a natural slip-loop bow & tails!
// =========================================================================
function buildClosedRoll(parent, alloy) {
 const roll = grp(parent, -420, -640, 0, -5);
 roll.name = 'rolledPouch';
 const clothMat = makeCanvasMaterial(false, true);
 const darkFoldMat = new T.MeshStandardMaterial({ color: 0x6b1024, roughness: 0.94, metalness: 0 });
 const leather = new T.MeshStandardMaterial({ color: 0x4b2f21, roughness: 0.72, metalness: 0.02 });
 const brass = alloy(0xc9a34a, 0.30, 0.85);
 const gun = alloy(0x464b52, 0.38, 0.78);

 // Flattened oval bundle (82 mm wide x 192 mm long x 44 mm thick, gently cinched at y = +38 mm where leather wraps!)
 const segU = 44, segV = 36;
 const pos = [], uvs = [], idx = [];
 const halfL = 96;
 for (let iv = 0; iv <= segV; iv++) {
  const v = iv / segV;
  const y = -halfL + v * 2 * halfL;
  // Soft cinch waist around y = +38 mm + slight organic pillowing at ends
  const dy = (y - 38) / 22;
  const cinch = 1 - 0.095 * Math.exp(-dy * dy);
  const endRound = Math.abs(y) > 84 ? Math.sqrt(Math.max(0.12, 1 - Math.pow((Math.abs(y) - 84) / 14, 2))) : 1;
  const rx = 40.5 * cinch * (0.92 + 0.08 * endRound);
  const rz = 21.5 * cinch * (0.85 + 0.15 * endRound);
  for (let iu = 0; iu <= segU; iu++) {
   const u = iu / segU, a = u * tau;
   // Flatten the bottom slightly so it sits naturally on the ESD mat with real gravity!
   let px = rx * Math.cos(a);
   let pz = rz * Math.sin(a);
   if (pz < -17.5) pz = -17.5 + (pz + 17.5) * 0.25;
   // Subtle organic fabric crease ripple
   const crease = 0.7 * Math.sin(a * 3 + y * 0.04) * Math.sin(v * pi);
   pos.push(px + crease * Math.cos(a), y, pz + 21.5 + crease * Math.sin(a));
   uvs.push(u * 1.4, v);
  }
 }
 const stride = segU + 1;
 for (let iv = 0; iv < segV; iv++) {
  for (let iu = 0; iu < segU; iu++) {
   const a = iv * stride + iu, b = a + 1, c = a + stride, d = c + 1;
   idx.push(a, c, b, b, c, d);
  }
 }
 const bodyGeo = new T.BufferGeometry();
 bodyGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
 bodyGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
 bodyGeo.setIndex(idx);
 bodyGeo.computeVertexNormals();
 addMesh(roll, bodyGeo, clothMat);

 // Layered folded spiral end caps (top & bottom open ends of the rolled cloth)
 for (const sy of [-1, 1]) {
  const capG = grp(roll, 0, sy * (halfL - 2), 21.5);
  for (let layer = 0; layer < 3; layer++) {
   const sc = 0.88 - layer * 0.22;
   const ring = new T.TorusGeometry(20 * sc, 2.4, 8, 28);
   ring.scale(1.68, 0.82, 1);
   ring.rotateX(pi / 2);
   addMesh(capG, ring, layer % 2 ? darkFoldMat : clothMat, 0, sy * (layer * 0.9), 0);
  }
 }

 // Iconic vertical overlapping stitched front flap seam (slightly right of center, just like uploaded_media_0!)
 const flapPts = [];
 for (let i = 0; i <= 20; i++) {
  const t = i / 20, y = -91 + t * 183;
  const dy = (y - 38) / 22;
  const cinch = 1 - 0.095 * Math.exp(-dy * dy);
  flapPts.push(new T.Vector3(6.5 - t * 2.5, y, 21.5 + 21.2 * cinch));
 }
 addMesh(roll, sweepOval(new T.CatmullRomCurve3(flapPts), 24, 5.2, 1.8, 10, true), clothMat);

 // Iconic peeking antique-brass dome rivet just under the front flap edge!
 const rivet = new T.SphereGeometry(2.8, 16, 12);
 rivet.scale(1, 1, 0.55);
 addMesh(roll, rivet, brass, 9.5, 22, 42.2);

 // Gunmetal grommet peeking by the knot on the front-left
 const grom = new T.TorusGeometry(4.4, 1.15, 10, 22);
 addMesh(roll, grom, gun, -12, 37, 42.6);

 // Twin flat dark-brown leather cords wrapped TWICE around the cinched waist (y = 35 and y = 41)
 for (const wy of [35.5, 41.0]) {
  const wrapPts = [];
  for (let i = 0; i <= 36; i++) {
   const a = (i / 36) * tau;
   const wx = 39.2 * Math.cos(a);
   let wz = 20.6 * Math.sin(a);
   if (wz < -17.0) wz = -17.0 + (wz + 17.0) * 0.25;
   wrapPts.push(new T.Vector3(wx, wy + 1.2 * Math.sin(a), 21.5 + wz));
  }
  addMesh(roll, sweepOval(new T.CatmullRomCurve3(wrapPts, true), 44, 2.3, 0.85, 8, false), leather);
 }

 // Natural flat reef/slip-loop knot + two trailing leather tails draped diagonally right onto the ESD mat
 makeLeatherCord(roll, leather, [
  [-12, 38, 43.2], [-2, 44, 44.5], [10, 41, 44.0], [-4, 34, 43.8]
 ]);
 makeLeatherCord(roll, leather, [
  [-6, 39, 44.5], [8, 33, 43.5], [26, 18, 36.0], [42, -4, 14.0], [54, -34, 1.5], [64, -72, 1.0]
 ]);
 makeLeatherCord(roll, leather, [
  [-3, 37, 44.2], [11, 26, 42.0], [28, 4, 31.0], [40, -24, 9.0], [48, -56, 1.4], [55, -88, 1.0]
 ]);
 return roll;
}

// =========================================================================
// JAPANESE BALL-GRIP STEALTH SCREWDRIVERS (ESD Bench, 200 mm overall)
// True catalog silhouette: fluted Ø39 mm cushion sphere, recessed rear palm cap,
// smoked-bronze/crimson metallic collar ferrule, satin chrome blade, black-oxide tip
// =========================================================================
function buildBallGripDriver(parent, x, y, z, deg, ph, alloy) {
 const g = grp(parent, x, y, z + 19.5, deg);
 g.name = ph ? 'ballGripPH2' : 'ballGripSlot';
 const gripMat = new T.MeshStandardMaterial({ color: 0x181c22, roughness: 0.76, metalness: 0.04 });
 const capMat = alloy(0x2d323a, 0.42, 0.65);
 const ringMat = alloy(ph ? 0x9e222a : 0x6b5842, 0.30, 0.78);
 const chrome = alloy(0xcad2da, 0.18, 0.90);
 const tipBlack = alloy(0x1b1e23, 0.50, 0.68);

 // Sculpted Ø39 mm spherical ball grip with 8 ergonomic longitudinal flutes (y = 0..98)
 const prof = [
  [0, 0], [11.5, 0.8], [16.8, 5.5], [19.5, 14], [19.5, 25],
  [17.4, 36], [13.2, 47], [10.4, 58], [10.0, 74], [11.2, 86], [9.6, 94], [6.2, 98]
 ];
 const gripGeo = new T.LatheGeometry(prof.map(p => new T.Vector2(...p)), 40);
 const gp = gripGeo.attributes.position;
 for (let i = 0; i < gp.count; i++) {
  const yy = gp.getY(i);
  if (yy > 6 && yy < 52) {
   const w = Math.sin(((yy - 6) / 46) * pi);
   const flute = 1 - 0.055 * w * (0.5 + 0.5 * Math.cos(8 * Math.atan2(gp.getX(i), gp.getZ(i))));
   gp.setX(i, gp.getX(i) * flute);
   gp.setZ(i, gp.getZ(i) * flute);
  }
 }
 gripGeo.computeVertexNormals();
 addMesh(g, gripGeo, gripMat);

 // Recessed satin gunmetal palm cap at butt end
 addMesh(g, new T.LatheGeometry([[0, -0.3], [10.5, 0.2], [11.2, 1.5]].map(p => new T.Vector2(...p)), 24), capMat);
 // Metallic smoked-bronze / deep-crimson collar band at front of grip
 addMesh(g, new T.LatheGeometry([[9.8, 86], [11.5, 87], [11.5, 92.5], [9.4, 93.5]].map(p => new T.Vector2(...p)), 28), ringMat);

 // Slender Ø6.0 mm x 100 mm satin-chrome shaft (y = 98..198)
 addMesh(g, new T.CylinderGeometry(3.0, 3.0, 92, 20), chrome, 0, 144, 0);
 // Black-oxide precision tip
 addMesh(g, new T.LatheGeometry([[3.0, 190], [3.0, 193], [ph ? 0.7 : 0.4, 200], [0, 200]].map(p => new T.Vector2(...p)), 16), tipBlack);
 if (ph) {
  addMesh(g, new T.BoxGeometry(5.6, 8.5, 1.15), tipBlack, 0, 195.5, 0);
  addMesh(g, new T.BoxGeometry(1.15, 8.5, 5.6), tipBlack, 0, 195.5, 0);
 } else {
  addMesh(g, new T.BoxGeometry(5.5, 7.5, 0.9), tipBlack, 0, 196, 0);
 }
 return g;
}

window._evBenchPersonalKit = {
 buildOpenRoll,
 buildClosedRoll,
 buildMicroDriver,
 buildBallGripDriver
};
})();
