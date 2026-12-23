// Dựng plan.js (nét mặt bằng + ranh từng căn) từ file xuất SketchUp.
// Chạy:  node build.js <thư mục chứa typical.tsv và site0.tsv>
const fs = require('fs');
const path = require('path');
const src = process.argv[2];
if (!src) throw new Error('Thiếu đường dẫn thư mục dữ liệu xuất từ SketchUp');
const rows = f => fs.readFileSync(path.join(src, f), 'utf8').split(/\r?\n/).filter(Boolean)
  .map(l => { const p = l.split('\t'); return [p[0], +p[1], +p[2], +p[3], +p[4]]; });
const typical = rows('typical.tsv');

/* 1. Ranh căn: dò các mặt kín trên lớp diện tích căn hộ */
function faces(segs) {
  const V = [];
  const vid = (x, y) => {
    let i = V.findIndex(v => Math.abs(v[0] - x) < 0.06 && Math.abs(v[1] - y) < 0.06);
    if (i < 0) { V.push([x, y]); i = V.length - 1; }
    return i;
  };
  const E = segs.map(s => [vid(s[1], s[2]), vid(s[3], s[4])]).filter(e => e[0] !== e[1]);
  const adj = V.map(() => new Set());
  for (const [a, b] of E) {           // chia cạnh tại các đỉnh nằm giữa cạnh
    const [ax, ay] = V[a], [bx, by] = V[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    const on = [[0, a], [1, b]];
    V.forEach(([x, y], i) => {
      if (i === a || i === b) return;
      const t = ((x - ax) * dx + (y - ay) * dy) / (L * L);
      if (t > 0 && t < 1 && Math.abs((x - ax) * dy - (y - ay) * dx) / L < 0.05) on.push([t, i]);
    });
    on.sort((p, q) => p[0] - q[0]);
    for (let i = 1; i < on.length; i++) { adj[on[i - 1][1]].add(on[i][1]); adj[on[i][1]].add(on[i - 1][1]); }
  }
  const ang = (a, b) => Math.atan2(V[b][1] - V[a][1], V[b][0] - V[a][0]);
  const used = new Set(), out = [];
  for (let a = 0; a < V.length; a++) for (const b of adj[a]) {
    if (used.has(a + ',' + b)) continue;
    const face = []; let u = a, v = b;
    while (!used.has(u + ',' + v)) {
      used.add(u + ',' + v); face.push(V[u]);
      const back = ang(v, u);
      let best = null, bd = 99;
      for (const w of adj[v]) {
        let d = back - ang(v, w);
        while (d <= 1e-6) d += 2 * Math.PI;
        if (d < bd) { bd = d; best = w; }
      }
      u = v; v = best;
    }
    out.push(face);
  }
  return out;
}
const area = p => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
const centroid = p => {
  let A = 0, cx = 0, cy = 0;
  p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length], c = x * v - u * y; A += c; cx += (x + u) * c; cy += (y + v) * c; });
  return [cx / (3 * A), cy / (3 * A)];
};
// Ranh căn nằm rải trên 3 lớp diện tích; dò từng lớp rồi bỏ căn trùng
const units = [];
for (const layer of [/A_Area CH$/, /A_Area 3$/, /A_Area DT$/])
  for (const p of faces(typical.filter(r => layer.test(r[0])))) {
    const a = area(p);
    if (a <= 30 || a >= 90) continue;
    const c = centroid(p);
    if (!units.some(u => Math.hypot(u.c[0] - c[0], u.c[1] - c[1]) < 2.5)) units.push({ p, a, c });
  }

/* 2. Gán mã căn theo vị trí (đọc từ bản vẽ TKCS tầng điển hình, 10/2026) */
const AXIS = -49.2 * Math.PI / 180;                       // trục tháp P1
const local = ([x, y]) => [x * Math.cos(AXIS) + y * Math.sin(AXIS), -x * Math.sin(AXIS) + y * Math.cos(AXIS)];
const isP1 = u => u.c[0] > -152;                         // P1 nằm phía đông của P2, P3
const p1 = units.filter(isP1), rest = units.filter(u => !isP1(u));
const p3 = rest.filter(u => u.c[1] > 240), p2 = rest.filter(u => u.c[1] <= 240);
const by = (arr, k, desc) => arr.slice().sort((a, b) => (desc ? -1 : 1) * (k(a) - k(b)));
const X = u => u.c[0], Y = u => u.c[1];
const out = [];
const put = (tower, nos, list, types, facing) => {
  if (list.length !== nos.length) throw new Error(`${tower} ${nos[0]}: cần ${nos.length} căn, dò được ${list.length}`);
  list.forEach((u, i) => out.push({ t: tower, n: nos[i], type: types[i], poly: u.p, a: u.a, c: u.c, face: facing.slice() }));
};
const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + (b > a ? i : -i));
const T = s => s.split(' ');

// P2, P3: dãy ngoài, dãy trong (hai bên hành lang) và cánh đứng phía tây
function blockRows(block, isTop) {
  const ys = block.map(Y);
  const edge = isTop ? Math.max(...ys) : Math.min(...ys);
  const outer = block.filter(u => Math.abs(Y(u) - edge) < 4);
  const others = block.filter(u => !outer.includes(u));
  const wing = others.filter(u => X(u) < -210);
  const inner = others.filter(u => !wing.includes(u));
  const xs = wing.map(X), mx = (Math.max(...xs) + Math.min(...xs)) / 2;
  return { outer, inner, wOut: wing.filter(u => X(u) < mx), wIn: wing.filter(u => X(u) >= mx) };
}
const r3 = blockRows(p3, true);
put('P3', seq(7, 17), by(r3.outer, X), T('C D D B B B B B B1 D C'), [90]);
put('P3', seq(18, 24), by(r3.inner, X, true), T('C D2 B1 B B B A'), [-90]);
put('P3', [6, 5, 4, 3], by(r3.wOut, Y, true), T('B B D E'), [180]);
put('P3', [1, 2], by(r3.wIn, Y, true), T('D1 E'), [0]);
const r2 = blockRows(p2, false);
put('P2', seq(1, 7), by(r2.inner, X), T('A B B B B1 D2 E'), [90]);
put('P2', seq(8, 18), by(r2.outer, X, true), T('E D B1 B B B B B D D E'), [-90]);
put('P2', [19, 20, 21, 22], by(r2.wOut, Y), T('B B D E'), [180]);
put('P2', [23, 24], by(r2.wIn, Y, true), T('E D'), [0]);

// Tháp P1 (mã suy theo thứ tự trong bảng thống kê, chưa thấy nhãn trên bản vẽ)
const lu = u => local(u.c)[0], lv = u => local(u.c)[1];
const vs = p1.map(lv), mv = (Math.max(...vs) + Math.min(...vs)) / 2;
const oRow = by(p1.filter(u => lv(u) > mv), lu), iRow = by(p1.filter(u => lv(u) <= mv), lu);
const NB = 40.8, NN = 220.8;
put('P1.1', [3, 4, 5, 6, 7, 8, 9, 10, 11], oRow.slice(0, 9), T('C A B B D D D D D'), [NB]);
put('P1.1', [2, 1, 15, 14, 13, 12], iRow.slice(0, 6), T('C A D D D D'), [NN]);
put('P1.2', seq(1, 10), oRow.slice(9), Array(10).fill('S'), [NB]);
put('P1.2', [15, 14, 13, 12, 11], iRow.slice(6), T('S1 S1 S1 S1 S'), [NN]);

// Căn đầu hồi có thêm một mặt thoáng
const ends = { P3: { 7: 180, 17: 0, 18: 0, 3: -90 }, P2: { 18: 180, 8: 0, 7: 0, 22: 90 }, 'P1.1': { 3: 130.8, 2: 130.8 }, 'P1.2': { 10: -49.2, 11: -49.2 } };
out.forEach(u => { const e = (ends[u.t] || {})[u.n]; if (e !== undefined) u.face.push(e); });

/* 3. Nét vẽ mặt bằng, rút gọn */
// A-FLOR-MISC-1: lớp chứa cung mở cửa của một phần căn hộ
const cls = t => /A_Dim|A_Symbol|Defpoints|A_Text|A_Area|A_line|A_Hin|A_K in/.test(t) ? null
  : /TUONG|A_Wall|A_Column|WALL|^Layer0$/.test(t) ? 'w'
  : /CUA|Door|GLAZ|A-FLOR-MISC-1$/i.test(t) ? 'd' : 'f';
const len = s => Math.hypot(s[3] - s[1], s[4] - s[2]);

/* 3a. Nhận ra cửa mở quay: cánh cửa là đoạn thẳng dài bằng bán kính, cung mở là các đoạn ngắn cách bản lề đúng bằng đó */
const doorSegs = typical.filter(r => cls(r[0]) === 'd');
function swingDoors(segs) {
  const pieces = segs.filter(s => len(s) > 0.02 && len(s) < 0.2);
  const points = pieces.flatMap(s => [[s[1], s[2]], [s[3], s[4]]]);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const found = [];
  for (const s of segs) {
    const r = len(s);
    if (r < 0.5 || r > 1.2) continue;
    for (const [c, tip] of [[[s[1], s[2]], [s[3], s[4]]], [[s[3], s[4]], [s[1], s[2]]]]) {
      const open = Math.atan2(tip[1] - c[1], tip[0] - c[0]);
      const on = points.filter(p => Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - r) < 0.025).map(p => wrap(Math.atan2(p[1] - c[1], p[0] - c[0]) - open));
      for (const side of [1, -1]) {
        const angles = on.map(a => a * side).filter(a => a > -0.05 && a < 1.8).sort((a, b) => a - b);
        let reach = 0, n = 0;
        for (const a of angles) { if (a - reach > 0.2) break; reach = Math.max(reach, a); n++; }
        if (n >= 8 && reach > 1.2) found.push({ x: c[0], y: c[1], r, open, side, reach });
      }
    }
  }
  const at = (d, a) => [d.x + d.r * Math.cos(a), d.y + d.r * Math.sin(a)];
  const out = [];
  for (const d of found.sort((a, b) => b.r - a.r)) {
    if (d.reach > 1.35) d.reach = Math.PI / 2;                                    // cửa phòng mở vuông góc
    d.closed = at(d, d.open + d.side * d.reach);
    if (out.some(o => Math.hypot(o.x - d.x, o.y - d.y) < 0.15 && Math.hypot(o.closed[0] - d.closed[0], o.closed[1] - d.closed[1]) < 0.15)) continue;
    d.ends = d.side > 0 ? [at(d, d.open), d.closed] : [d.closed, at(d, d.open)];      // ngược chiều kim đồng hồ từ ends[0] tới ends[1]
    out.push(d);
  }
  return out;
}
const arcs = swingDoors(doorSegs);
const inArc = new Set(doorSegs.filter(s => len(s) < 0.2 && arcs.some(d => [[s[1], s[2]], [s[3], s[4]]].every(p =>
  Math.abs(Math.hypot(p[0] - d.x, p[1] - d.y) - d.r) < 0.03 && Math.cos(Math.atan2(p[1] - d.y, p[0] - d.x) - d.open - d.side * d.reach / 2) > Math.cos(d.reach / 2 + 0.04)))));

/* 3b. Cắt nét tường chạy ngang qua lỗ cửa */
function openWalls(s) {
  let parts = [[0, 1]];
  const dx = s[3] - s[1], dy = s[4] - s[2], L = Math.hypot(dx, dy);
  for (const c of arcs) {
    if (!c.closed) continue;
    const ux = (c.closed[0] - c.x) / c.r, uy = (c.closed[1] - c.y) / c.r;
    if (Math.abs(dx / L * uy - dy / L * ux) > 0.06) continue;                       // chỉ nét song song với lỗ cửa
    if (Math.abs((s[1] - c.x) * uy - (s[2] - c.y) * ux) > 0.2) continue;
    const t = d => (d - ((s[1] - c.x) * ux + (s[2] - c.y) * uy)) / (dx * ux + dy * uy);
    const [lo, hi] = [t(0.03), t(c.r - 0.03)].sort((a, b) => a - b);
    parts = parts.flatMap(([a, b]) => [[a, Math.min(b, lo)], [Math.max(a, hi), b]]).filter(([a, b]) => (b - a) * L > 0.03);
  }
  return parts.map(([a, b]) => [s[0], s[1] + dx * a, s[2] + dy * a, s[1] + dx * b, s[2] + dy * b]);
}

const seen = new Set(), lines = { w: [], d: [], f: [] };
const MIN = { w: 0.04, d: 0.03, f: 0.32 }, STEP = { w: 20, d: 100, f: 20 };
for (const row of typical) {
  const c = cls(row[0]);
  if (!c || inArc.has(row)) continue;
  for (const [, x1, y1, x2, y2] of c === 'w' ? openWalls(row) : [row]) {
    if (Math.hypot(x2 - x1, y2 - y1) < MIN[c]) continue;
    // bỏ đường lưới trục (rất dài, nằm ngoài nhà)
    if (c === 'f' && Math.hypot(x2 - x1, y2 - y1) > 12) continue;
    const q = v => Math.round(v * STEP[c]) / STEP[c];
    let a = [q(x1), q(y1)], b = [q(x2), q(y2)];
    if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) [a, b] = [b, a];
    const k = a.join() + ' ' + b.join();
    if (seen.has(k)) continue;
    seen.add(k);
    lines[c].push(`M${a[0]} ${-a[1]}L${b[0]} ${-b[1]}`);
  }
}
const q = v => Math.round(v * 20) / 20;
const n2 = v => Math.round(v * 100) / 100;
for (const c of arcs) lines.d.push(`M${n2(c.ends[0][0])} ${-n2(c.ends[0][1])}A${n2(c.r)} ${n2(c.r)} 0 0 0 ${n2(c.ends[1][0])} ${-n2(c.ends[1][1])}`);   // trục y lật
console.log('cung cửa', arcs.length, 'xác định được lỗ cửa', arcs.filter(c => c.closed).length);
const site = rows('site0.tsv').map(r => `M${q(r[1])} ${-q(r[2])}L${q(r[3])} ${-q(r[4])}`);

const r = v => Math.round(v * 100) / 100;
const data = {
  lines: { w: lines.w.join(''), d: lines.d.join(''), f: lines.f.join(''), site: site.join('') },
  units: out.map(u => ({ t: u.t, n: u.n, type: u.type, face: u.face, a: r(u.a), c: u.c.map(r), poly: u.poly.map(p => p.map(r)) }))
};
fs.writeFileSync(path.join(__dirname, 'plan.js'), 'window.PLAN=' + JSON.stringify(data) + ';\n');

/* Kiểm tra: số căn và diện tích tim tường theo loại */
const count = {}, stat = {};
for (const u of data.units) { count[u.t] = (count[u.t] || 0) + 1; (stat[u.type] = stat[u.type] || []).push(u.a); }
console.log('dò được', units.length, 'mặt; gán', data.units.length, 'căn', JSON.stringify(count));
for (const k of Object.keys(stat).sort()) console.log(k, stat[k].length, 'min', Math.min(...stat[k]).toFixed(1), 'max', Math.max(...stat[k]).toFixed(1));
console.log('nét', lines.w.length, lines.d.length, lines.f.length, 'site', site.length, 'KB', Math.round(fs.statSync(path.join(__dirname, 'plan.js')).size / 1024));
