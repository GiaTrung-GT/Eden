// Bộ hiển thị dùng chung cho mọi dự án: 3D (WebGL thuần), mặt bằng (SVG), mô phỏng nắng.
(function () {
  const projectId = (new URLSearchParams(location.search).get('p') || 'picity-eden-park').replace(/[^\w-]/g, '');
  const P = window.PROJECT, PLAN = window.PLAN, ROADS = window.ROADS, LOW = window.LOWRISE, AMEN = window.AMENITIES, LOC = window.LOCATION, RAIL = window.RAIL, FL = window.FLOORPLANS, MAU = window.MAU, WAYS = window.NEARWAYS || {}, F = P.floors;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const [CX, CY] = P.center;
  const isPhone = () => matchMedia('(max-width:720px)').matches;

  document.title = P.name;
  $('#pName').textContent = $('#hName').textContent = P.name;
  $('#pAddr').textContent = P.address;
  $('#hLegal').textContent = 'Tên pháp lý: ' + P.legalName;
  $('#facts').innerHTML = P.facts.map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join('');
  $('#hIntro').textContent = P.intro || '';
  if (P.hero) {                              // ảnh phối cảnh đầu bảng giới thiệu và nền lúc đang tải (khai trong project.js)
    const src = 'projects/' + projectId + '/' + P.hero;
    $('#hero img').src = src; $('#hero img').alt = 'Phối cảnh tổng thể ' + P.name; $('#hero button').hidden = false;
    $('#hero').onclick = () => openViewer(src, $('#hero img').alt, 'Phối cảnh tổng thể · hình minh họa');
    $('#loading').style.backgroundImage = `linear-gradient(#06211ea6, #06211ea6), url("${src}")`;
  } else $('#hero').classList.add('plain');

  /* ---------- Mặt trời ---------- */
  function sunAt(month, minutes) {
    const d = (Date.UTC(new Date().getFullYear(), month, 21, 0, 0) + (minutes - P.timezone * 60) * 60000) / 86400000 - 10957.5;
    const g = rad(357.529 + 0.98560028 * d), q = 280.459 + 0.98564736 * d;
    const L = rad(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)), e = rad(23.439 - 0.00000036 * d);
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
    const H = rad((18.697374558 + 24.06570982441908 * d) * 15 + P.lon) - ra, lat = rad(P.lat);
    const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
    const az = (deg(Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(H))) + 360) % 360;
    return { alt, az };
  }
  const modelDir = bearing => { const a = rad(P.xBearing - bearing); return [Math.cos(a), Math.sin(a)]; };
  const sunVec = s => { const [x, y] = modelDir(s.az), c = Math.cos(s.alt); return [x * c, y * c, Math.sin(s.alt)]; };
  const DIRS = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];
  const dirName = b => DIRS[Math.round((((b % 360) + 360) % 360) / 45) % 8];
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

  /* ---------- Hình khối ---------- */
  const B = P.buildings;
  const houseBox = h => {
    const c = Math.cos(rad(h.a)), s = Math.sin(rad(h.a));
    // nhà dãy ngang quay mặt theo trục Y, dãy dọc quay theo trục X
    const [w, d] = h.a ? [h.d, h.w] : [h.w, h.d];
    return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]
      .map(([x, y]) => [h.x + x * c - y * s, h.y + x * s + y * c]);
  };
  const podium = B.podium.map(k => ({ id: k.id, p: k.p, z0: k.z0 || 0, z1: k.z1 || F.podium }));
  const roofs = podium.filter(k => k.z1 === F.podium).map(k => k.p);      // mái khối đế
  const solids = podium.map(k => ({ p: k.p, z0: k.z0, h: k.z1 }))
    .concat(B.towers.map(t => ({ p: t.p, id: t.id, z0: F.podium, h: F.top, tower: true })))
    .concat(B.houses.map(h => ({ p: houseBox(h), h: 14, house: true, id: h.code })));

  function triangulate(poly) {                 // ear clipping
    const a = poly.reduce((s, [x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; return s + x * v - u * y; }, 0);
    const idx = poly.map((_, i) => i);
    if (a < 0) idx.reverse();
    const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
    const tris = [];
    let guard = 500;
    while (idx.length > 3 && guard--) {
      for (let i = 0; i < idx.length; i++) {
        const A = poly[idx[(i + idx.length - 1) % idx.length]], Bp = poly[idx[i]], C = poly[idx[(i + 1) % idx.length]];
        if (cross(A, Bp, C) <= 0) continue;
        const inside = idx.some(k => { const p = poly[k]; return p !== A && p !== Bp && p !== C && cross(A, Bp, p) >= 0 && cross(Bp, C, p) >= 0 && cross(C, A, p) >= 0; });
        if (inside) continue;
        tris.push([A, Bp, C]); idx.splice(i, 1); break;
      }
    }
    if (idx.length === 3) tris.push(idx.map(i => poly[i]));
    return tris;
  }

  /* ---------- WebGL ---------- */
  const canvas = $('#gl');
  const gl = canvas.getContext('webgl', { antialias: true, stencil: true, alpha: false });
  const view = { yaw: rad(-62), pitch: rad(34), dist: 430, tz: 25, tx: 0, ty: 0 };
  const FAR = 2000, MAX_DIST = 34000;          // trên FAR là nhìn cấp khu vực
  const state = { month: new Date().getMonth(), minutes: 540, tab: 'home' };
  let prog, loc, meshes, mvp, queued = false;

  function compile() {
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram();
    ['p', 'n', 'c'].forEach((a, i) => gl.bindAttribLocation(prog, i, a));
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec3 p,n,c;uniform mat4 m;uniform vec3 sun;uniform float lit,hot,shade,grow,unit;uniform vec4 rect;varying vec3 v;varying vec2 uv;varying float f,h;void main(){h=p.z*unit;uv=vec2((p.x-rect.x)/rect.z,(rect.y-p.y)/rect.w);gl_Position=m*vec4(p*unit+n*grow,1.);float d=max(dot(n,sun),0.);float amb=sun.z>0.?.76:.42;vec3 k=hot>.5?vec3(.25,.55,.98)*(dot(c,vec3(.3,.6,.1))*.6+.55):c;f=lit>.5?amb+.3*d*step(0.,sun.z):shade;v=k*f;}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 v;varying vec2 uv;varying float f,h;uniform float a,tex;uniform vec2 band,band2;uniform sampler2D map;void main(){vec3 k=v;if(tex>.5&&uv.x>=0.&&uv.x<=1.&&uv.y>=0.&&uv.y<=1.)k=texture2D(map,uv).rgb*f;vec3 sky=vec3(.25,.55,.98)*(dot(v,vec3(.3,.6,.1))*.6+.55*f);if(h>band.x&&h<band.y)k=sky;else if(h>band2.x&&h<band2.y)k=mix(k,sky,.55);gl_FragColor=vec4(k,a);}'));
    gl.linkProgram(prog); gl.useProgram(prog);
    loc = { p: gl.getAttribLocation(prog, 'p'), n: gl.getAttribLocation(prog, 'n'), c: gl.getAttribLocation(prog, 'c') };
    for (const u of ['m', 'sun', 'lit', 'a', 'hot', 'shade', 'grow', 'unit', 'tex', 'rect', 'band', 'band2']) loc[u] = gl.getUniformLocation(prog, u);
    gl.uniform1f(loc.unit, 1);
    MAIN = { prog, loc };
    sunSetup(sh);
  }

  /* ---------- Nắng và bóng râm (thẻ Hướng nắng) ----------
     Vẽ công trình một lượt nhìn từ phía mặt trời để biết chỗ nào bị che, rồi tô hai màu tách bạch:
     vàng = đang có nắng, xanh = trong bóng râm (mặt tường quay lưng với nắng hoặc bị khối khác che). */
  let MAIN, SUN, DEPTH, smap, smapKey;
  function sunSetup(sh) {
    const make = (vs, fs, names) => {
      const p = gl.createProgram(); ['p', 'n', 'c'].forEach((a, i) => gl.bindAttribLocation(p, i, a));
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;' + fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;           // máy quá cũ: giữ cách đổ bóng đơn giản
      const l = { p: 0, n: 1, c: 2 }; for (const u of names) l[u] = gl.getUniformLocation(p, u);
      return { prog: p, loc: l };
    };
    const BOX = 'uniform vec3 lu,lv,ld,lo,ls;vec3 box(vec3 q){return (vec3(dot(q,lu),dot(q,lv),dot(q,ld))-lo)*ls;}';
    DEPTH = make('attribute vec3 p;uniform float unit;varying float d;' + BOX + 'void main(){vec3 t=box(p*unit);d=t.z;gl_Position=vec4(t*2.-1.,1.);}',
      'varying float d;void main(){float x=d*255.;gl_FragColor=vec4(floor(x)/255.,fract(x),0.,1.);}', ['unit', 'lu', 'lv', 'ld', 'lo', 'ls']);
    SUN = make('attribute vec3 p,n,c;uniform mat4 m;uniform float lit,grow,unit;uniform vec4 rect;varying vec3 v,w,nn;varying vec2 uv;void main(){uv=vec2((p.x-rect.x)/rect.z,(rect.y-p.y)/rect.w);w=p*unit+n*grow;gl_Position=m*vec4(w,1.);nn=lit>.5?n:vec3(0.,0.,1.);v=c;}',
      'varying vec3 v,w,nn;varying vec2 uv;uniform float a,tex,px;uniform vec3 sun,eye;uniform sampler2D map,smap;' + BOX
      + 'float open(vec2 t,float z){vec4 k=texture2D(smap,t);float s=k.r+k.g/255.;return s>.999||z<=s+.001?.25:0.;}'
      + 'void main(){vec3 k=v;if(tex>.5&&uv.x>=0.&&uv.x<=1.&&uv.y>=0.&&uv.y<=1.)k=texture2D(map,uv).rgb;'
      + 'vec3 N=normalize(nn);if(dot(N,eye-w)<0.)N=-N;float nd=dot(N,sun),L=0.;'          // mặt vẽ ngược trong mô hình: lấy phía đang nhìn thấy
      + 'if(nd>.02){vec3 t=box(w+N*.45+sun*.3);if(t.x<0.||t.x>1.||t.y<0.||t.y>1.)L=1.;else L=open(t.xy+vec2(px,px),t.z)+open(t.xy+vec2(-px,px),t.z)+open(t.xy+vec2(px,-px),t.z)+open(t.xy-vec2(px,px),t.z);}'
      + 'float g=dot(k,vec3(.3,.6,.1));float land=step(w.z,.2);vec3 warm=mix(k,vec3(1.,.70,.10),mix(.15,.04,land))*(.96+.08*max(nd,0.));vec3 cold=mix(vec3(g),vec3(.17,.29,.62),.62)*.86;'
      + 'gl_FragColor=vec4(mix(cold,warm,L),a);}',
      ['m', 'sun', 'lit', 'a', 'hot', 'shade', 'grow', 'unit', 'tex', 'rect', 'eye', 'lu', 'lv', 'ld', 'lo', 'ls', 'px', 'map', 'smap']);
    smap = null; smapKey = '';
    if (!SUN || !DEPTH) return;
    const size = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    const tex = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
    for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) smap = { fb, size };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // khung nhìn từ mặt trời: vừa khít khu đất, cao hơn đỉnh tháp
  function sunBox(s) {
    const flatLen = Math.hypot(s[0], s[1]), right = flatLen > 1e-4 ? [-s[1] / flatLen, s[0] / flatLen, 0] : [1, 0, 0];
    const up = cross(s, right), away = s.map(v => -v), axes = [right, up, away];
    const corners = P.site.flatMap(([x, y]) => [-1, F.top + 12].map(z => [x - CX, y - CY, z]));
    const lo = axes.map(a => Math.min(...corners.map(q => dot(q, a))) - 4), hi = axes.map(a => Math.max(...corners.map(q => dot(q, a))) + 4);
    return { lu: right, lv: up, ld: away, lo, ls: lo.map((v, i) => 1 / (hi[i] - v)) };
  }
  const sunUniforms = b => { for (const k of ['lu', 'lv', 'ld', 'lo', 'ls']) gl.uniform3fv(loc[k], b[k]); };
  // chỉ vẽ lại khi mặt trời đổi (xoay mô hình thì dùng lại)
  function shadowMap(box, s) {
    const key = s.map(v => v.toFixed(4)).join() + (meshes.model ? 'm' : 'k');
    if (key === smapKey && smap.of === meshes) return;
    smapKey = key; smap.of = meshes;
    loc = DEPTH.loc; gl.useProgram(DEPTH.prog);
    gl.bindFramebuffer(gl.FRAMEBUFFER, smap.fb); gl.viewport(0, 0, smap.size, smap.size);
    gl.clearColor(1, 1, 1, 1); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(loc.unit, 1); sunUniforms(box);
    if (meshes.model) drawModel(); else { draw(meshes.solid); meshes.towers.forEach(t => draw(t)); }
    draw(meshes.decor);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // ảnh nền sân vườn (đường dạo, cây, nước); chưa tải xong hoặc dự án không có thì hiện màu trơn
  const maps = {};
  function loadMaps() {
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    for (const [key, m] of Object.entries(window.SITE3D || {})) {
      const img = new Image();
      img.onload = () => {                                   // cạnh ảnh phải là luỹ thừa của 2
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        const [x, y, w, h] = m.rect; maps[key] = { t, rect: [x - CX, y - CY, w, h] }; redraw();
      };
      img.src = m.img;
    }
  }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  function push(out, pt, z, n, c) { out.push(pt[0] - CX, pt[1] - CY, z, n[0], n[1], n[2], c[0], c[1], c[2]); }
  function flat(out, poly, z, color) { const c = rgb(color); for (const t of triangulate(poly)) for (const p of t) push(out, p, z, [0, 0, 1], c); }
  function prism(out, poly, z0, z1, wall, roof) {
    const area = poly.reduce((s, [x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; return s + x * v - u * y; }, 0);
    const c = rgb(wall);
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const n = area > 0 ? [dy / L, -dx / L, 0] : [-dy / L, dx / L, 0];
      for (const [p, z] of [[a, z0], [b, z0], [b, z1], [a, z0], [b, z1], [a, z1]]) push(out, p, z, n, c);
    });
    flat(out, poly, z1, roof);
  }
  function outline(out, poly, z, color) {
    const c = rgb(color);
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; push(out, a, z, [0, 0, 1], c); push(out, b, z, [0, 0, 1], c); });
  }
  const inPoly = (x, y, poly) => poly.reduce((r, [ax, ay], i) => {
    const [bx, by] = poly[(i + 1) % poly.length];
    return (ay > y) !== (by > y) && x < ax + (y - ay) / (by - ay) * (bx - ax) ? !r : r;
  }, false);
  // Cửa sổ theo từng nhịp tường, và gờ sàn (nếu có) ở mỗi tầng
  function facade(out, poly, opt) {
    const area = poly.reduce((s, [x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; return s + x * v - u * y; }, 0);
    const glass = rgb(opt.glass || '#8c949a'), ledge = rgb('#d8d0bd');
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 2.6) return;
      const ux = dx / L, uy = dy / L, n = area > 0 ? [uy, -ux, 0] : [-uy, ux, 0];
      const mx = (a[0] + b[0]) / 2 + n[0] * 0.6, my = (a[1] + b[1]) / 2 + n[1] * 0.6;
      if (opt.skip && opt.skip(mx, my)) return;                 // tường giáp khối bên cạnh
      const quad = (s0, s1, z0, z1, off, color) => {
        const at = s => [a[0] + ux * s + n[0] * off, a[1] + uy * s + n[1] * off];
        for (const [s, z] of [[s0, z0], [s1, z0], [s1, z1], [s0, z0], [s1, z1], [s0, z1]]) push(out, at(s), z, n, color);
      };
      const bays = Math.max(1, Math.round(L / opt.bay)), step = L / bays;
      for (let f = 0; f < opt.floors; f++) {
        const z = opt.z + f * opt.height;
        if (opt.ledge) quad(0, L, z, z + 0.35, 0.12, ledge);
        for (let k = 0; k < bays; k++) {
          const c = (k + 0.5) * step;
          for (const s of step >= 3.6 ? [c - step * 0.2, c + step * 0.2] : [c])
            quad(s - 0.55, s + 0.55, z + 1.05, z + 2.55, 0.1, glass);
        }
      }
    });
  }
  // Chi tiết cảnh quan dựng khối (B.decor): bậc, sàn, cây cọ, dù, dải mặt đứng
  function decorMesh(out, simple) {                // simple: chỉ các mục riêng của khối đơn giản
    const ring = (x, y, r, z, k) => Array.from({ length: k }, (_, i) => [x + r * Math.cos(i * 2 * Math.PI / k), y + r * Math.sin(i * 2 * Math.PI / k), z]);
    const tri = (a, b, c, color) => { for (const [x, y, z] of [a, b, c]) push(out, [x, y], z, [0, 0, 1], rgb(color)); };
    for (const d of B.decor || []) {
      if (!!d.simple !== simple) continue;
      if (d.type === 'slab') prism(out, d.p, d.z0 || 0, d.z1, d.wall, d.top);
      else if (d.type === 'palm') {
        const { x, y, z = 0, h = 6 } = d, top = [x, y, z + h];
        prism(out, ring(x, y, .22, 0, 5).map(p => p.slice(0, 2)), z, z + h, '#8d7357', '#8d7357');
        ring(x, y, 2.6, z + h - .7, 8).forEach((tip, i) => {
          const a = i * Math.PI / 4, side = [Math.cos(a + Math.PI / 2) * .55, Math.sin(a + Math.PI / 2) * .55];
          const mid = s => [x + Math.cos(a) * 1.3 + side[0] * s, y + Math.sin(a) * 1.3 + side[1] * s, z + h + .25];
          const color = i % 2 ? '#4f8a3f' : '#66a04a';
          tri(top, mid(1), tip, color); tri(top, tip, mid(-1), color);
        });
      } else if (d.type === 'umbrella') {
        const { x, y, z } = d, pts = ring(x, y, 1.7, z + 2.3, 8);
        prism(out, ring(x, y, .09, 0, 4).map(p => p.slice(0, 2)), z, z + 2.6, '#8d8a84', '#8d8a84');
        pts.forEach((p, i) => tri([x, y, z + 2.95], p, pts[(i + 1) % 8], i % 2 ? '#f3ead8' : '#e6d9bf'));
      }
    }
  }
  const buffer = data =>{ const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { b, n: data.length / 9 }; };

  // Tim đường -> dải tam giác; n giữ nửa bề rộng để shader nới ra khi nhìn xa
  function strip(out, pts, half, color) {
    const dirs = pts.slice(1).map((b, i) => { const a = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; });
    const side = pts.map((_, i) => {                       // pháp tuyến tại mỗi đỉnh (nối vát)
      const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(dirs.length - 1, i)];
      let mx = -a[1] - b[1], my = a[0] + b[0]; const L = Math.hypot(mx, my) || 1; mx /= L; my /= L;
      const k = half / Math.max(0.5, -mx * b[1] + my * b[0]);
      return [mx * k, my * k, 0];
    });
    for (let i = 0; i < dirs.length; i++) {
      const l0 = side[i], l1 = side[i + 1], r0 = [-l0[0], -l0[1], 0], r1 = [-l1[0], -l1[1], 0];
      for (const [p, n] of [[pts[i], l0], [pts[i], r0], [pts[i + 1], r1], [pts[i], l0], [pts[i + 1], r1], [pts[i + 1], l1]]) push(out, p, 0, n, color);
    }
  }
  function roadMesh(minor) {
    const out = [], white = [1, 1, 1];
    for (const g of ROADS ? ROADS.groups : []) if (!!g.minor === minor) for (const d of g.lines) {
      const pts = []; let x = 0, y = 0;
      for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; pts.push([x, y]); }
      strip(out, pts, g.w / 2, white);
    }
    return buffer(out);
  }

  // Metro dự kiến: nét đứt theo màu từng tuyến
  const metroLine = name => LOC && LOC.metro.find(m => name.includes(m.osm));
  function railMesh() {
    const out = [], DASH = 150, GAP = 90, half = 9;
    for (const l of RAIL ? RAIL.lines : []) {
      const m = metroLine(l.name); if (!m) continue;
      const c = rgb(m.color); let pos = 0;
      for (let i = 1; i < l.pts.length; i++) {
        const [ax, ay] = l.pts[i - 1], [bx, by] = l.pts[i], L = Math.hypot(bx - ax, by - ay); if (!L) continue;
        const ux = (bx - ax) / L, uy = (by - ay) / L, n = [-uy * half, ux * half, 0], r = [uy * half, -ux * half, 0];
        for (let s = 0; s < L;) {
          const phase = (pos + s) % (DASH + GAP), end = Math.min(L, s + (phase < DASH ? DASH - phase : DASH + GAP - phase) + 1e-6);
          if (phase < DASH) {
            const a = [ax + ux * s, ay + uy * s], b = [ax + ux * end, ay + uy * end];
            for (const [p, nn] of [[a, n], [a, r], [b, r], [a, n], [b, r], [b, n]]) push(out, p, 0, nn, c);
          }
          s = end;
        }
        pos += L;
      }
    }
    return buffer(out);
  }

  function houseSolid(out, h) {
    const box = houseBox(h);
    prism(out, box, 0, 11, '#f1e6d4', '#8f8a84');
    prism(out, houseBox({ ...h, w: h.w * 0.8, d: h.d * 0.55 }), 11, 14, '#d9c7ab', '#6f6a66');
    facade(out, box, { z: 3.4, height: 3.4, floors: 2, bay: 4.8 });
  }
  const lotMeshes = new Map();            // nhà liền kề đang chỉ/đang chọn, vẽ lại bằng màu xanh

  /* ---------- Mô hình chi tiết xuất từ SketchUp (model3d.js) ----------
     Mỗi đỉnh 12 byte: toạ độ cm (Int16 x3), pháp tuyến (Int8 x3), màu (Uint8 x3). Tách riêng từng tháp,
     từng căn liền kề để tô xanh khi khách chỉ vào. */
  function buildModel(done, fail) {
    const M3 = window.MODEL3D, bin = atob(M3.data), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const dv = new DataView(bytes.buffer); let o = 0;
    const u32 = () => { o += 4; return dv.getUint32(o - 4, true); }, f32 = () => { o += 4; return dv.getFloat32(o - 4, true); }, u16 = () => { o += 2; return dv.getUint16(o - 2, true); };
    const rots = Array.from({ length: u32() }, () => Array.from({ length: 9 }, f32));
    const defs = Array.from({ length: u32() }, () => {
      const origin = [f32(), f32(), f32()], step = f32(), nv = u32(), nt = u32();
      const verts = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) verts[i] = origin[i % 3] + u16() * step;
      const idx = new Uint16Array(nt * 3); for (let i = 0; i < nt * 3; i++) idx[i] = u16();
      const col = bytes.subarray(o, o + nt); o += nt;
      const kids = Array.from({ length: u32() }, () => { const id = u16(), c = bytes[o++], r = u32(); return { id, c, m: rots[r].concat(f32(), f32(), f32()) }; });
      return { verts, idx, col, kids };
    });
    const colors = M3.colors.map(h => rgb(h).map(v => Math.round(v * 255)));
    const apply = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]];
    const mul = (A, C) => [0, 3, 6].flatMap(j => [0, 1, 2].map(r => A[r] * C[j] + A[r + 3] * C[j + 1] + A[r + 6] * C[j + 2])).concat(apply(A, C[9], C[10], C[11]));
    const parts = new Map();
    const part = key => { if (!parts.has(key)) parts.set(key, { n: 0, buf: new ArrayBuffer(36 * 256) }); return parts.get(key); };
    const lots = B.houses.map(h => ({ h, c: Math.cos(rad(h.a)), s: Math.sin(rad(h.a)), W: (h.a ? h.d : h.w) / 2, D: (h.a ? h.w : h.d) / 2 }));
    const near = (poly, x, y) => inPoly(x, y, poly) ? 0 : Math.min(...poly.map((a, i) => {
      const e = poly[(i + 1) % poly.length], dx = e[0] - a[0], dy = e[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy);
    }));
    const ownerAt = (x, y, z) => {
      if (z > F.podium + 0.6) { let best = 'other', d = 4; for (const t of B.towers) { const k = near(t.p, x, y); if (k < d) { d = k; best = t.id; } } return best; }
      if (z < 19) {
        let best = 'other', d = 1.15;
        for (const l of lots) {
          const dx = x - l.h.x, dy = y - l.h.y; if (Math.abs(dx) > 16 || Math.abs(dy) > 16) continue;
          const k = Math.max(Math.abs(dx * l.c + dy * l.s) / l.W, Math.abs(dy * l.c - dx * l.s) / l.D);
          if (k < d) { d = k; best = l.h.code; }
        }
        if (best === 'other' && B.podium.some(k => near(k.p, x, y) < 1.2)) best = 'podium';
        return best;
      }
      return 'other';
    };
    const cells = new Map();               // nhớ chủ sở hữu theo ô nửa mét, khỏi tính lại cho từng tam giác
    const owner = (x, y, z) => {
      const key = ((Math.floor(x * 2) + 4096) * 8192 + Math.floor(y * 2) + 4096) * 4 + (z > F.podium + 0.6 ? 2 : z < 19 ? 1 : 0);
      let id = cells.get(key); if (id === undefined) cells.set(key, id = ownerAt(x, y, z));
      return id;
    };
    const stack = [[defs.length - 1, [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], M3.fallback]];
    function emit([id, m, inherit]) {
      const d = defs[id];
      for (let i = d.kids.length - 1; i >= 0; i--) { const k = d.kids[i]; stack.push([k.id, mul(m, k.m), k.c === 255 ? inherit : k.c]); }
      if (!d.col.length) return;
      const det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[3] * (m[1] * m[8] - m[2] * m[7]) + m[6] * (m[1] * m[5] - m[2] * m[4]);
      const world = new Float32Array(d.verts.length), v = d.verts;
      for (let i = 0; i < v.length; i += 3) {
        const x = v[i], y = v[i + 1], z = v[i + 2];
        world[i] = m[0] * x + m[3] * y + m[6] * z + m[9];
        world[i + 1] = m[1] * x + m[4] * y + m[7] * z + m[10];
        world[i + 2] = m[2] * x + m[5] * y + m[8] * z + m[11] + M3.zoff;
      }
      for (let t = 0; t < d.col.length; t++) {
        const a = d.idx[t * 3] * 3, e = d.idx[t * 3 + (det < 0 ? 2 : 1)] * 3, g = d.idx[t * 3 + (det < 0 ? 1 : 2)] * 3;
        if (world[a + 2] < 0.3 && world[e + 2] < 0.3 && world[g + 2] < 0.3) continue;     // mặt đất: đã có nền sân vườn
        const ux = world[e] - world[a], uy = world[e + 1] - world[a + 1], uz = world[e + 2] - world[a + 2];
        const vx = world[g] - world[a], vy = world[g + 1] - world[a + 1], vz = world[g + 2] - world[a + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const L = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= L; ny *= L; nz *= L;
        const P = part(owner((world[a] + world[e] + world[g]) / 3, (world[a + 1] + world[e + 1] + world[g + 1]) / 3, (world[a + 2] + world[e + 2] + world[g + 2]) / 3));
        if ((P.n + 3) * 12 > P.buf.byteLength) { const more = new ArrayBuffer(P.buf.byteLength * 2); new Uint8Array(more).set(new Uint8Array(P.buf)); P.buf = more; P.s = null; }
        if (!P.s) { P.s = new Int16Array(P.buf); P.i = new Int8Array(P.buf); P.u = new Uint8Array(P.buf); }
        const c = colors[d.col[t] === 255 ? inherit : d.col[t]];
        for (let k = 0; k < 3; k++) {
          const q = k === 0 ? a : k === 1 ? e : g, at = P.n++ * 12;
          P.s[at / 2] = Math.round((world[q] - CX) * 100); P.s[at / 2 + 1] = Math.round((world[q + 1] - CY) * 100); P.s[at / 2 + 2] = Math.round(world[q + 2] * 100);
          P.i[at + 6] = nx; P.i[at + 7] = ny; P.i[at + 8] = nz;
          P.u[at + 9] = c[0]; P.u[at + 10] = c[1]; P.u[at + 11] = c[2];
        }
      }
    }
    (function slice() { try {
      const until = performance.now() + 14;
      while (stack.length && performance.now() < until) emit(stack.pop());
      if (stack.length) return setTimeout(slice);
      done([...parts].map(([id, P]) => {
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(P.buf, 0, P.n * 12), gl.STATIC_DRAW);
        return { id, b, n: P.n };
      }));
    } catch (e) { fail(e); } })();
  }
  function showModel() {
    const into = meshes;                  // nếu trình duyệt dựng lại cảnh giữa chừng thì bỏ kết quả cũ
    try { buildModel(model => { if (into === meshes) { into.model = model; canvas.dataset.model = 'ready'; redraw(); } }, modelError); }
    catch (e) { modelError(e); }
  }
  function paint(id) {                  // khối đang chỉ tô xanh; tháp đã bấm giữ màu thật, chỉ tô tầng đang chỉ
    const sel = picked();
    gl.uniform1f(loc.hot, (id === hot && id !== sel) || (id === card && !sel) ? 1 : 0);
    const range = n => sel && n && (n >= L3first ? id === sel : id === 'podium') ? floorRange(n) : [0, 0];
    gl.uniform2f(loc.band, ...range(chosen || level3d));
    gl.uniform2f(loc.band2, ...range(chosen && level3d !== chosen ? level3d : 0));
  }
  const noBand = () => { gl.uniform2f(loc.band, 0, 0); gl.uniform2f(loc.band2, 0, 0); };
  function drawModel(list = meshes.model) {
    gl.uniform1f(loc.unit, 0.01);
    for (const m of list) {
      paint(m.id);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
      gl.vertexAttribPointer(loc.p, 3, gl.SHORT, false, 12, 0);
      gl.vertexAttribPointer(loc.n, 3, gl.BYTE, true, 12, 6);
      gl.vertexAttribPointer(loc.c, 3, gl.UNSIGNED_BYTE, true, 12, 9);
      gl.drawArrays(gl.TRIANGLES, 0, m.n);
    }
    gl.uniform1f(loc.unit, 1); gl.uniform1f(loc.hot, 0); noBand();
  }
  // tải sau khi trang đã hiện; trong lúc chờ chỉ hiện nền dự án và dòng "Đang tải", tải lỗi mới dùng hình khối đơn giản
  let modelAsked = false, modelFailed = false;
  const modelPending = () => !!(P.model3d && window.ASSET && !meshes.model && !modelFailed);
  function modelError(e) { console.error('Không tải được mô hình 3D, dùng hình khối đơn giản', e); modelFailed = true; canvas.dataset.model = 'failed'; redraw(); }
  function loadModel() {
    if (!P.model3d || !window.ASSET || modelAsked) return;
    modelAsked = true;
    const s = document.createElement('script'); s.src = ASSET.dir + 'model3d.js' + ASSET.v;
    s.onload = showModel; s.onerror = modelError;
    document.body.append(s);
  }

  function build() {
    lotMeshes.clear(); if (route) route.mesh = null;
    const ground = [], plate = [], solid = [], lines = [], roof = [];
    flat(ground, [[-40000, -40000], [40000, -40000], [40000, 40000], [-40000, 40000]], -0.3, '#faf6ec');
    flat(plate, P.site, -0.1, '#e6ebd6');
    for (const r of P.roads) {
      if (!r.poly && !r.line) continue;            // chỉ có nhãn
      if (r.poly) { flat(plate, r.poly, 0, '#ffffff'); if (r.planned) outline(lines, r.poly, 0.1, '#a9762c'); continue; }
      r.line.slice(1).forEach((b, i) => {         // đường vẽ theo tim đường + bề rộng
        const a = r.line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), h = r.w / 2;
        const ux = (b[0] - a[0]) / L * h, uy = (b[1] - a[1]) / L * h;
        flat(plate, [[a[0] - ux + uy, a[1] - uy - ux], [b[0] + ux + uy, b[1] + uy - ux], [b[0] + ux - uy, b[1] + uy + ux], [a[0] - ux - uy, a[1] - uy + ux]], 0, '#ffffff');
      });
    }
    outline(lines, P.site, 0.15, '#c0472f');
    for (const k of podium) {
      prism(solid, k.p, k.z0, k.z1, '#ebe5d6', '#9db985');
      if (k.z0) flat(solid, k.p, k.z0, '#cfc8ba');          // trần của phần gác trên cột
      facade(solid, k.p, { z: k.z0 || 0.3, height: 4.3, floors: Math.round((k.z1 - k.z0) / 4.4), bay: 4.6, ledge: true, glass: '#7f8a92',
        skip: (x, y) => podium.some(o => o !== k && o.z0 < k.z1 && k.z0 < o.z1 && inPoly(x, y, o.p)) });
    }
    for (const [x, y] of B.columns || []) prism(solid, [[x - .45, y - .45], [x + .45, y - .45], [x + .45, y + .45], [x - .45, y + .45]], 0, 4.6, '#e4ded0', '#e4ded0');
    decorMesh(solid, true);
    const decor = []; decorMesh(decor, false);      // bậc khán đài, cọ... vẽ cả khi dùng mô hình SketchUp
    for (const p of B.pools || []) flat(roof, p, F.podium + 0.25, '#4fb3d0');
    const towers = B.towers.map(t => {             // mỗi tháp một khối riêng để tô màu khi chỉ chuột
      const out = [];
      prism(out, t.p, F.podium, F.top - 4, '#f4efe2', '#e4ddcd');
      prism(out, t.p, F.top - 4, F.top, '#d3cab6', '#e4ddcd');
      facade(out, t.p, { z: F.podium, height: F.height, floors: F.to - 4, bay: 4.8, ledge: true,
        skip: (x, y) => B.towers.some(o => o !== t && inPoly(x, y, o.p)) });
      return { id: t.id, ...buffer(out) };
    });
    for (const h of B.houses) houseSolid(solid, h);
    const site = [], deck = [];
    flat(site, P.site, -0.05, '#e6ebd6');
    for (const p of roofs) flat(deck, p, F.podium + (P.model3d ? 0.3 : 0.12), '#9db985');
    meshes = { decor: buffer(decor), ground: buffer(ground), plate: buffer(plate), site: buffer(site), deck: buffer(deck), solid: buffer(solid), roof: buffer(roof), lines: buffer(lines), towers, major: roadMesh(false), minor: roadMesh(true), rail: railMesh() };
    meshes.shadow = gl.createBuffer(); meshes.shadowRoof = gl.createBuffer(); meshes.mark = gl.createBuffer();
    if (window.MODEL3D) showModel(); else loadModel();
  }

  function bind(b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    [loc.p, loc.n, loc.c].forEach((l, i) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, i * 12); });
  }
  const draw = (m, mode = gl.TRIANGLES) => { bind(m.b); gl.drawArrays(mode, 0, m.n); };
  function drawMapped(mesh, map) {
    if (map) { gl.bindTexture(gl.TEXTURE_2D, map.t); gl.uniform4fv(loc.rect, map.rect); gl.uniform1f(loc.tex, 1); }
    draw(mesh); gl.uniform1f(loc.tex, 0);
  }
  function drawData(buf, data) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW); bind(buf); gl.drawArrays(gl.TRIANGLES, 0, data.length / 9); }

  function shadowTris(list, plane, s) {
    const out = [], c = [0.05, 0.1, 0.15];
    for (const o of list) {
      const k = (o.h - plane) / s[2];
      if (k <= 0) continue;
      const moved = o.p.map(([x, y]) => [x - s[0] * k, y - s[1] * k]);
      for (const t of triangulate(moved)) for (const p of t) push(out, p, plane + 0.12, [0, 0, 1], c);
      o.p.forEach((a, i) => {
        const j = (i + 1) % o.p.length;
        for (const p of [a, o.p[j], moved[j], a, moved[j], moved[i]]) push(out, p, plane + 0.12, [0, 0, 1], c);
      });
    }
    return out;
  }

  /* ma trận */
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  function camera(aspect) {
    const dist = view.dist * Math.max(1, 1.15 / aspect);
    const t = [view.tx, view.ty, view.tz];
    const eye = [t[0] + Math.cos(view.pitch) * Math.cos(view.yaw) * dist, t[1] + Math.cos(view.pitch) * Math.sin(view.yaw) * dist, view.tz + Math.sin(view.pitch) * dist];
    const z = norm(sub(eye, t)), x = norm(cross([0, 0, 1], z)), y = cross(z, x);
    const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
    const f = 1 / Math.tan(rad(32) / 2), near = Math.max(5, dist * 0.02), far = dist * 2 + 30000;
    const Pm = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    // đẩy tâm hình lên để bảng thông tin không che công trình
    Pm[9] = -(isPhone() ? 0.32 : 0); Pm[8] = isPhone() ? 0 : -0.18;
    const out = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += Pm[k * 4 + r] * V[c * 4 + k];
    return { m: out, right: x, up: y, back: z, eye, f, aspect, shift: [Pm[8], Pm[9]] };
  }

  function render() {
    queued = false;
    if (state.tab === 'plan' || state.tab === 'amen' || state.tab === 'mau') return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const cam = camera(w / h); mvp = cam.m;
    const sun = sunAt(state.month, state.minutes), s = sunVec(sun), day = s[2] > 0;
    const wait = modelPending(); $('#loading').hidden = !wait;
    const sunMode = !wait && !!smap && state.tab === 'sun' && s[2] > 0.03 && view.dist < FAR, box = sunMode && sunBox(s);
    if (sunMode) shadowMap(box, s);
    ({ prog, loc } = sunMode ? SUN : MAIN); gl.useProgram(prog);
    if (sunMode) {
      sunUniforms(box); gl.uniform3fv(loc.eye, cam.eye); gl.uniform1f(loc.px, 0.6 / smap.size); gl.uniform1i(loc.map, 0); gl.uniform1i(loc.smap, 1); gl.uniform1f(loc.unit, 1);
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(...(day ? [0.98, 0.965, 0.925, 1] : [0.16, 0.2, 0.28, 1]));
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.uniformMatrix4fv(loc.m, false, new Float32Array(mvp));
    gl.uniform3fv(loc.sun, s); gl.uniform1f(loc.a, 1); gl.uniform1f(loc.lit, 0); gl.uniform1f(loc.grow, 0); gl.uniform1f(loc.hot, 0); gl.uniform1f(loc.shade, day ? 1 : 0.34);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST);

    gl.depthMask(false); draw(meshes.ground); draw(meshes.plate); drawMapped(meshes.site, maps.ground);
    const widen = Math.max(1, view.dist / 4500), shade = day ? 1 : 0.34;
    for (const [grow, tone] of [view.dist < FAR ? [1.45, 0.9] : [1.8, 0.8], [1, 1]]) {      // viền nhạt rồi lòng đường trắng
      gl.uniform1f(loc.grow, widen * grow); gl.uniform1f(loc.shade, shade * tone);
      if (view.dist < 3200) draw(meshes.minor);
      draw(meshes.major);
    }
    gl.uniform1f(loc.grow, widen * 1.3); gl.uniform1f(loc.shade, day ? 1 : 0.7); if (meshes.rail.n) draw(meshes.rail);
    gl.uniform1f(loc.grow, 0); gl.uniform1f(loc.shade, shade);
    gl.depthMask(true);
    gl.uniform1f(loc.lit, 1);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    const sel = picked(), ghost = id => !!sel && id !== sel && isTower(id);      // tháp khác vẽ sau cùng, mờ
    if (meshes.model) drawModel(meshes.model.filter(m => !ghost(m.id))); else if (!wait) {
    draw(meshes.solid);
    for (const t of meshes.towers) if (!ghost(t.id)) { paint(t.id); draw(t); }
    noBand();
    for (const id of new Set([hot, card])) {
      const h = id && B.houses.find(o => o.code === id); if (!h) continue;
      if (!lotMeshes.has(id)) { const out = []; houseSolid(out, h); lotMeshes.set(id, buffer(out)); }
      gl.uniform1f(loc.hot, 1); draw(lotMeshes.get(id));
    }
    }
    gl.uniform1f(loc.hot, 0);
    if (!wait) draw(meshes.decor);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (!wait) {
      drawMapped(meshes.deck, maps.roof);
      if (!maps.roof) draw(meshes.roof);                 // không có ảnh nền thì chỉ vẽ hồ bơi
    }
    gl.uniform1f(loc.lit, 0); draw(meshes.lines, gl.LINES);

    if (s[2] > 0.03 && !sunMode && !wait) {                       // bóng đổ đơn giản ở các thẻ khác
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.STENCIL_TEST); gl.depthMask(false); gl.uniform1f(loc.a, 0.3);
      gl.stencilFunc(gl.NOTEQUAL, 1, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      drawData(meshes.shadow, shadowTris(solids.filter(o => !(o.tower && ghost(o.id))), 0, s));
      // bóng tháp trên mái khối đế
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.colorMask(false, false, false, false); gl.stencilFunc(gl.ALWAYS, 2, 0xff);
      const mask = []; for (const p of roofs) flat(mask, p, F.podium + (P.model3d ? 0.33 : 0.15), '#000000'); drawData(meshes.mark, mask);
      gl.colorMask(true, true, true, true); gl.stencilFunc(gl.EQUAL, 2, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      drawData(meshes.shadowRoof, shadowTris(solids.filter(o => o.tower && !ghost(o.id)), F.podium + (P.model3d ? 0.38 : 0.2), s));
      gl.depthMask(true); gl.disable(gl.STENCIL_TEST);
    }
    if (sel && !wait) {                                   // các tháp còn lại: hiện mờ 30%, chỉ vào thì xanh nhạt
      const list = (meshes.model || meshes.towers).filter(m => ghost(m.id));
      const put = () => { if (meshes.model) drawModel(list); else list.forEach(t => { paint(t.id); draw(t); }); };
      gl.uniform1f(loc.lit, 1);
      gl.colorMask(false, false, false, false); put(); gl.colorMask(true, true, true, true);     // lấy độ sâu trước để chỉ thấy lớp ngoài cùng
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      for (const m of list) { gl.uniform1f(loc.a, m.id === hot ? 0.55 : 0.3); if (meshes.model) drawModel([m]); else { paint(m.id); draw(m); } }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.uniform1f(loc.a, 1); gl.uniform1f(loc.lit, 0);
    }
    if (route) {                                          // tuyến đang chọn: nổi trên mọi thứ, rộng đều ở mọi mức phóng
      if (!route.mesh) { const out = []; for (const l of route.lines) strip(out, l, 1, rgb(route.color)); route.mesh = buffer(out); }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.uniform1f(loc.lit, 0); gl.uniform1f(loc.a, 1); gl.uniform1f(loc.shade, 1);
      gl.uniform1f(loc.grow, view.dist * 0.0038 * Math.max(1, 1.15 * canvas.clientHeight / canvas.clientWidth));
      draw(route.mesh); gl.uniform1f(loc.grow, 0); gl.enable(gl.DEPTH_TEST);
    }
    overlay(cam); drawSun(cam);
  }
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };

  /* nhãn và la bàn */
  const labelBox = $('#labels');
  const addLabel = (tag, text, x, y, z, show, cls, id) => {
    const el = document.createElement(tag); el.textContent = text; if (cls) el.className = cls;
    labelBox.append(el); return { el, id, p: [x - CX, y - CY, z], show };
  };
  const me = addLabel('button', P.name, CX, CY, F.top, d => d >= FAR, 'me');
  me.el.onclick = () => goScope('site');
  const towerLabels = P.labels.map(([id, x, y]) => {
    const l = addLabel('button', 'Tháp ' + id, x, y, F.top + 4, d => d < FAR && !modelPending(), '', id);
    l.el.onclick = () => { if (state.tab !== 'home') show('home'); openTower(id); };
    l.el.onmouseenter = () => setHot(id); l.el.onmouseleave = () => setHot(null);
    return l;
  });
  const own = P.roads.filter(r => r.name);
  const metroLabels = [];
  if (LOC && RAIL) {
    for (const s of RAIL.stations) {
      const l = addLabel('span', s.name + ' (dự kiến)', s.x, s.y, 1, d => d > 500 && d < 40000, 'metro');
      metroLabels.push(l);
    }
    for (const m of LOC.metro) {          // tên tuyến đặt trên tuyến, cách dự án chừng labelAt mét
      let pts = RAIL.lines.filter(l => l.name.includes(m.osm)).flatMap(l => l.pts);
      if (m.labelSouth) { const [sx, sy] = modelDir(180); const south = pts.filter(q => (q[0] - CX) * sx + (q[1] - CY) * sy > 0); if (south.length) pts = south; }
      if (!pts.length) continue;
      const off = q => Math.abs(Math.hypot(q[0] - CX, q[1] - CY) - m.labelAt);
      const q = pts.reduce((a, b) => off(b) < off(a) ? b : a);
      const l = addLabel('span', m.label, q[0], q[1], 1, d => d >= FAR, 'metro');
      l.el.style.background = m.color; metroLabels.push(l);
    }
  }
  let route = null;                                   // { key, lines, color, name, mesh }
  const routeLabel = addLabel('span', '', 0, 0, 1, () => !!route && !route.pin, 'route');
  const poiLabel = addLabel('span', '', 0, 0, 1, () => !!(route && route.pin), 'poi');
  const labels = [me, routeLabel, poiLabel, ...towerLabels, ...metroLabels,
    ...own.map(r => addLabel('span', r.name, r.label[0], r.label[1], 1, d => d < FAR && state.tab !== 'sun', r.planned ? 'planned' : '')),     // xem nắng: ẩn tên đường cho đỡ rối
    ...(ROADS ? ROADS.near.map(r => addLabel('span', r.name, r.x, r.y, 1, d => d < FAR && state.tab !== 'sun')) : []),
    ...(ROADS ? ROADS.mid.map(r => addLabel('span', r.name, r.x, r.y, 1, d => d >= FAR && d < 10000)) : []),
    ...(ROADS ? ROADS.far.map(r => addLabel('span', r.name, r.x, r.y, 1, d => d >= 10000)) : [])];
  function overlay(cam) {
    const placed = [], cw = canvas.clientWidth, ch = canvas.clientHeight;
    for (const { el, p, show } of labels) {
      const m = cam.m, v = [0, 1, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
      const x = (v[0] / v[2] + 1) / 2 * cw, y = (1 - v[1] / v[2]) / 2 * ch;
      el.hidden = !show(view.dist) || v[2] <= 0 || x < 0 || x > cw || y < 0 || y > ch;
      if (el.hidden) continue;
      el.style.left = x + 'px'; el.style.top = y + 'px';
      if (el === poiLabel.el) {                             // địa điểm đang chọn luôn hiện, tên không tràn mép
        const b = el.firstElementChild, half = b.offsetWidth / 2 + 6;
        b.style.transform = `translateX(${Math.max(half - x, 0) + Math.min(cw - half - x, 0)}px)`;
        continue;
      }
      if (el.tagName === 'SPAN') {
        const w = el.offsetWidth / 2, h = el.offsetHeight / 2;
        if (placed.some(b => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < b[3] + h)) {
          if (el !== routeLabel.el) { el.hidden = true; continue; }
          el.style.top = y + 34 + 'px'; placed.push([x, y + 34, w, h]); continue;   // tên tuyến đang chọn luôn hiện
        }
        placed.push([x, y, w, h]);
      } else {
        const h = el.offsetHeight, low = Math.max(y, h + 20);       // nhãn nút dựng lên từ điểm neo: sát mép trên thì hạ xuống, khỏi lấn thanh tiêu đề
        el.style.top = low + 'px';
        placed.push([x, low - h / 2, el.offsetWidth / 2, h / 2]);
      }
    }
    placeTag(cam);
    const n = [...modelDir(0), 0];
    $('#needle').setAttribute('transform', `rotate(${deg(Math.atan2(dot(n, cam.right), dot(n, cam.up)))})`);
  }

  /* ---------- Tháp đã bấm: chọn từng tầng ---------- */
  const isTower = id => B.towers.some(t => t.id === id);
  const picked = () => state.tab === 'home' && view.dist < FAR && isTower(card) ? card : null;
  let level3d = 0, chosen = 0, focused = null;                 // tầng đang chỉ; tầng đã bấm; tháp đang đưa vào giữa khung
  // cao độ sàn thật trong mô hình: các tầng khối đế, rồi từ tầng 5 cách đều nhau
  const L3 = P.floors3d || { podium: Array.from({ length: F.from - 1 }, (_, i) => i * F.podium / (F.from - 2)), step: F.height };
  const L3top = L3.podium[L3.podium.length - 1], L3first = L3.podium.length;   // số hiệu tầng đầu tiên của thân tháp
  const floorRange = n => n < L3first ? [L3.podium[n - 1], L3.podium[n]] : [L3top + (n - L3first) * L3.step, L3top + (n - L3first + 1) * L3.step];
  function floorAt(z) {
    if (z < L3top) return Math.max(1, L3.podium.findIndex(v => z < v));
    const n = L3first + Math.floor((z - L3top) / L3.step);
    return n <= F.to ? n : 0;                                   // đỉnh mái không tính là tầng
  }
  const makeTag = cls => { const el = document.createElement('div'); el.className = 'floorTag ' + cls; el.hidden = true; el.append(document.createElement('b')); labelBox.append(el); return el; };
  const overTag = makeTag('over'), pinTag = makeTag('pin'), pinGo = document.createElement('button');
  pinGo.textContent = 'Xem mặt bằng ›'; pinGo.onclick = () => goFloor(chosen); pinTag.append(pinGo);
  function tagSpot(t, n, cam) {                                 // mép phải nhất của tầng trên màn hình
    const [z0, z1] = floorRange(n), m = cam.m, cw = canvas.clientWidth, ch = canvas.clientHeight;
    let best = null;
    for (const [px, py] of t.p) {
      const q = [px - CX, py - CY, (z0 + z1) / 2], v = [0, 1, 3].map(r => m[r] * q[0] + m[4 + r] * q[1] + m[8 + r] * q[2] + m[12 + r]);
      const x = (v[0] / v[2] + 1) / 2 * cw, y = (1 - v[1] / v[2]) / 2 * ch;
      if (v[2] > 0 && (!best || x > best[0])) best = [x, y];
    }
    return best;
  }
  function putTag(el, n, spot) {
    el.hidden = !spot; if (!spot) return;
    el.firstChild.textContent = 'Tầng ' + n;
    el.style.left = Math.max(4, Math.min(spot[0] + 14, canvas.clientWidth - el.offsetWidth - 4)) + 'px';
    el.style.top = Math.max(20, Math.min(spot[1], canvas.clientHeight - 20)) + 'px';
  }
  function placeTag(cam) {
    const t = picked() && B.towers.find(o => o.id === card);
    const pin = t && chosen ? tagSpot(t, chosen, cam) : null;
    let over = t && level3d && level3d !== chosen ? tagSpot(t, level3d, cam) : null;
    if (pin && over && Math.abs(over[1] - pin[1]) < 36) over = [over[0], pin[1] + (level3d > chosen ? -36 : 36)];   // hai nhãn không đè nhau
    putTag(pinTag, chosen, pin); putTag(overTag, level3d, over);
  }
  function chooseFloor(n) { chosen = n; level3d = 0; redraw(); }
  function setLevel(n) { if (n !== level3d) { level3d = n; redraw(); } }
  function goFloor(n) {                                         // sang mục Mặt bằng đúng tầng, đúng tháp
    const id = card;
    show('plan'); floor = n; $('#floor').value = n; setKind('apt'); if (!(FL && FL.levels[n])) zoomTo(id);
  }
  // đưa tháp đã bấm vào giữa khung nhìn cho dễ chọn tầng; bỏ chọn thì trở lại toàn cảnh
  const focusXY = () => { const t = B.towers.find(o => o.id === focused); return t ? [t.p.reduce((s, q) => s + q[0], 0) / t.p.length - CX, t.p.reduce((s, q) => s + q[1], 0) / t.p.length - CY] : [0, 0]; };
  function focusOn(id) {
    if (!isTower(id)) { if (focused) { focused = null; flyTo({ dist: 430, pitch: rad(34), yaw: view.yaw, tx: 0, ty: 0 }, 'site'); } return; }
    focused = id;
    const [tx, ty] = focusXY(), t = B.towers.find(o => o.id === id);
    const R = Math.max(...t.p.map(([x, y]) => Math.hypot(x - CX - tx, y - CY - ty)));
    const aspect = canvas.clientWidth / canvas.clientHeight, pitch = rad(24), free = isPhone() ? [0.95, 0.44] : [0.6, 0.76];
    const tall = F.top * Math.cos(pitch) + 2 * R * Math.sin(pitch);
    const dist = Math.max(2 * R / (aspect * free[0]), tall / free[1]) / (2 * Math.tan(rad(16))) / Math.max(1, 1.15 / aspect);
    const to = { dist: Math.max(160, Math.min(600, dist)), pitch, yaw: view.yaw, tx, ty, tz: F.top / 2 };
    if (isPhone()) fitAbove(t, to);
    flyTo(to, 'site');
  }
  // bảng chiếm 48% phía dưới: đo tháp trên khung hình rồi chỉnh khoảng cách và điểm nhìn cho thấy từ đế tới đỉnh
  function fitAbove(t, to) {
    const keep = { ...view }, cw = canvas.clientWidth, ch = canvas.clientHeight, top = 40, bottom = ch * 0.52 - 8;
    for (let i = 0; i < 6; i++) {
      Object.assign(view, to);
      const m = camera(cw / ch).m;
      const seen = t.p.flatMap(([x, y]) => [0, F.top].map(z => {
        const q = [x - CX, y - CY, z], v = [0, 1, 3].map(r => m[r] * q[0] + m[4 + r] * q[1] + m[8 + r] * q[2] + m[12 + r]);
        return [(v[0] / v[2] + 1) / 2 * cw, (1 - v[1] / v[2]) / 2 * ch];
      }));
      const xs = seen.map(p => p[0]), ys = seen.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
      const metres = 2 * to.dist * Math.max(1, 1.15 * ch / cw) * Math.tan(rad(16)) / ch / Math.cos(to.pitch);   // mét trên một điểm ảnh
      to.tz -= ((lo + hi) / 2 - (top + bottom) / 2) * metres;
      const k = Math.max((hi - lo) / (bottom - top), (Math.max(...xs) - Math.min(...xs)) / (cw * 0.96));
      to.dist = Math.max(160, Math.min(900, to.dist * Math.sqrt(k)));
    }
    Object.assign(view, keep);
  }

  /* tô xanh tháp đang chỉ: bắn tia từ mắt nhìn, lấy khối gần nhất */
  let hot = null;
  function setHot(id) {
    if (id === hot) return;
    hot = id;
    markTower();
  }
  function markTower() {
    const sel = picked();
    for (const l of labels) if (l.id) { l.el.classList.toggle('hot', (l.id === hot && l.id !== sel) || (l.id === card && !sel)); l.el.classList.toggle('dim', !!sel && l.id !== sel); }
    redraw();
  }

  /* ---------- Số căn từng tháp ---------- */
  let card = null;                             // tháp đang mở bảng số liệu
  const towerOf = t => (P.towerOf || {})[t] || t;
  // đếm theo dữ liệu căn: tầng điển hình, còn tầng đặc biệt chỉ tính căn có mã ở tầng đó
  function towerCount(id) {
    const floors = floorList.filter(f => !(FL && FL.levels[f])), types = {}; let total = 0, office = 0;
    for (const u of PLAN.units) {
      if (towerOf(u.t) !== id) continue;
      const n = floors.filter(f => { const sp = FL && FL.apartment[f]; return !sp || (sp.codes[u.t] || {})[u.n] !== undefined; }).length;
      const kind = P.types[u.type][0];
      types[kind] = (types[kind] || 0) + n; total += n;
      if ((P.officetel || []).includes(u.t)) office += n;
    }
    return { total, office, types, floors };
  }
  const lotOf = code => { for (const b of LOW ? LOW.blocks : []) { const lot = b.lots.find(l => l.code === code); if (lot) return { block: b, lot }; } return null; };
  function openTower(id) {                        // id: mã tháp hoặc mã nhà liền kề
    card = id; level3d = 0; chosen = 0; focusOn(id);
    const panel = $('#towerPanel'), low = id && lotOf(id), c = id && !low && towerCount(id), vn = n => n.toLocaleString('vi-VN');
    if (low) {
      const { block, lot } = low, m = LOW.types[lot.type];
      panel.innerHTML = `<button class="close" aria-label="Đóng">×</button><h2>Căn ${id}</h2><p class="muted">Nhà liền kề dãy ${block.id} · mẫu ${lot.type}</p>`
        + `<ul class="counts"><li>Diện tích đất<b>${vn(lot.land)} m²</b></li><li>Tổng diện tích sàn<b>${vn(m.gfa)} m²</b></li>`
        + `<li>Quy mô<b>3 tầng + tum</b></li><li>Phòng ngủ<b>${m.bed}</b></li><li>Mặt tiền hướng<b>${block.front}</b></li></ul>`
        + '<button class="primary">Xem mặt bằng căn này</button><p class="note">Theo hồ sơ thiết kế cơ sở, mang tính tham khảo.</p>';
      panel.querySelector('.close').onclick = () => openTower(null);
      panel.querySelector('.primary').onclick = () => { show('plan'); setKind('low'); pickLot(id); };
    } else if (c) {
      panel.innerHTML = `<button class="close" aria-label="Đóng">×</button><h2>Tháp ${id}</h2>`
        + `<p class="muted">${c.office ? `<b>${vn(c.total)} căn</b>: ${vn(c.total - c.office)} căn hộ, ${vn(c.office)} officetel` : `<b>${vn(c.total)} căn hộ</b>`} · tầng ${c.floors[0]}–${c.floors[c.floors.length - 1]}</p>`
        + '<ul class="counts">' + Object.keys(COLORS).filter(k => c.types[k]).map(k => `<li><i style="background:${COLORS[k]}"></i>${k}<b>${vn(c.types[k])}</b></li>`).join('') + '</ul>'
        + `<p class="tip">${matchMedia('(hover: none)').matches ? 'Chạm vào một tầng trên mô hình, rồi bấm “Xem mặt bằng” cạnh tên tầng.' : 'Rê chuột lên tháp để xem số tầng. Bấm vào tầng, rồi bấm “Xem mặt bằng” cạnh tên tầng.'}</p>`
        + `<button class="primary">Xem mặt bằng tháp ${id}</button>`
        + '<p class="note">Số căn đếm theo mặt bằng hồ sơ thiết kế cơ sở, mang tính tham khảo.</p>';
      panel.querySelector('.close').onclick = () => openTower(null);
      panel.querySelector('.primary').onclick = () => { show('plan'); if (FL && FL.levels[floor]) $('#floor').value = floor = 7; setKind('apt'); zoomTo(id); };
    }
    panels(view.dist >= FAR); markTower();
  }
  function rayHit(clientX, clientY, skip) {
    const r = canvas.getBoundingClientRect(), cam = camera(r.width / r.height);
    const nx = ((clientX - r.left) / r.width * 2 - 1 + cam.shift[0]) * cam.aspect / cam.f;
    const ny = (1 - (clientY - r.top) / r.height * 2 + cam.shift[1]) / cam.f;
    const d = [0, 1, 2].map(i => cam.right[i] * nx + cam.up[i] * ny - cam.back[i]);
    const ox = cam.eye[0] + CX, oy = cam.eye[1] + CY, oz = cam.eye[2];
    let best = Infinity, found = null;
    for (const o of solids) {
      if (skip && skip(o)) continue;
      const hit = (t, top) => { if (t > 0 && t < best) { best = t; found = { o, z: oz + d[2] * t, top }; } };
      if (d[2] < 0) { const t = (o.h - oz) / d[2]; if (inPoly(ox + d[0] * t, oy + d[1] * t, o.p)) hit(t, true); }
      o.p.forEach(([ax, ay], i) => {
        const [bx, by] = o.p[(i + 1) % o.p.length], ex = bx - ax, ey = by - ay, den = d[0] * ey - d[1] * ex;
        if (Math.abs(den) < 1e-9) return;
        const t = ((ax - ox) * ey - (ay - oy) * ex) / den, u = ((ax - ox) * d[1] - (ay - oy) * d[0]) / den, z = oz + d[2] * t;
        if (u >= 0 && u <= 1 && z >= (o.z0 || 0) && z <= o.h) hit(t);
      });
    }
    return found;
  }
  const towerAt = (x, y) => { const h = rayHit(x, y); return h && h.o.id || null; };
  // khi đã bấm một tháp: trả về tầng đang chỉ, hoặc khối khác (tháp mờ chỉ tính khi không vướng gì phía sau)
  function floorHit(x, y) {
    const sel = picked(), h = rayHit(x, y, o => o.tower && o.id !== sel) || rayHit(x, y);
    if (!h) return null;
    if (h.o.house || (h.o.tower && h.o.id !== sel)) return { id: h.o.id };
    return { floor: h.top ? 0 : floorAt(h.z) };            // mái (sân vườn, đỉnh tháp) không phải một tầng
  }

  /* chuyển giữa nhìn dự án và nhìn khu vực */
  function markChips(name) { $$('#scope button').forEach(b => b.classList.toggle('on', b.dataset.scope === name)); }
  function markScope() {
    const area = view.dist >= FAR;
    if (!area) [view.tx, view.ty] = focusXY();
    markChips(area ? 'area' : state.tab === 'sun' ? 'sun' : 'site');
    panels(area);
  }
  // Mục Tổng thể: xem dự án thì hiện số liệu, xem khu vực thì hiện đường đi và metro
  function panels(area) {
    $('#homePanel').hidden = state.tab !== 'home' || (!!LOC && area) || (!!card && !area);
    $('#towerPanel').hidden = state.tab !== 'home' || area || !card;
    $('#areaPanel').hidden = state.tab !== 'home' || !LOC || !area;
  }
  const setDist = d => {
    // đang xem bản đồ và đã kéo đi chỗ khác hoặc đang xem đường đi: phóng gần mấy cũng ở lại bản đồ, không nhảy về dự án
    const stay = state.tab !== 'sun' && view.dist >= FAR && (route || Math.hypot(view.tx, view.ty) > 300);
    view.dist = Math.min(state.tab === 'sun' ? FAR - 1 : ROADS ? MAX_DIST : 900, Math.max(stay ? FAR : 160, d)); markScope();
  };
  let flying = 0;
  function goScope(name) {
    if (name !== 'area') selectRoute(null);
    if (isTower(card)) openTower(null);
    flyTo(name === 'area' ? { dist: 24000, pitch: rad(88), yaw: rad(P.xBearing + 180), tx: 0, ty: 0 } : { dist: 430, pitch: rad(34), yaw: rad(-62), tx: 0, ty: 0 }, name);
  }
  function flyTo(to, name) {
    const from = { ...view }, start = performance.now(), turn = ((to.yaw - from.yaw) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    cancelAnimationFrame(flying);
    $$('#scope button').forEach(b => b.classList.toggle('on', b.dataset.scope === name));   // ghi ngay đích đến, nút Back đọc theo đây
    const step = now => {
      const k = Math.min(1, Math.max(0, (now - start) / 900)), e = k * k * (3 - 2 * k);
      view.dist = from.dist * Math.pow(to.dist / from.dist, e); view.pitch = from.pitch + (to.pitch - from.pitch) * e;
      view.tz = from.tz + ((to.tz === undefined ? 25 : to.tz) - from.tz) * e;
      view.yaw = from.yaw + turn * e; view.tx = from.tx + (to.tx - from.tx) * e; view.ty = from.ty + (to.ty - from.ty) * e;
      if (k < 1) flying = requestAnimationFrame(step);
      $$('#scope button').forEach(b => b.classList.toggle('on', b.dataset.scope === name));
      panels(name === 'area');
      render();
    };
    flying = requestAnimationFrame(step);
  }
  // ba cách xem trong mục Tổng thể: dự án, hướng nắng, khu vực
  $$('#scope button').forEach(b => b.onclick = () => {
    const name = b.dataset.scope, sun = name === 'sun', was = state.tab === 'sun';
    if (sun !== was) { show(sun ? 'sun' : 'home'); trail.length = 0; if (sun) trail.push({ tab: 'home', n: 0 }); }
    if (!sun && !(was && name === 'site')) goScope(name);        // tắt nắng thì giữ nguyên góc đang xem
  });
  $('#sunClose').onclick = () => $('#scope button[data-scope=site]').click();
  $('#scope').hidden = false; $('#scope [data-scope=area]').hidden = !ROADS;
  if (ROADS) $('#credit').hidden = false;

  function selectRoute(key, lines, color, name, pin) {       // pin: địa điểm cuối đường { at, html }
    const off = !key || (route && route.key === key);
    route = off ? null : { key, lines, color, name, pin, mesh: null };
    $$('#areaPanel .route').forEach(b => b.classList.toggle('on', !off && b.dataset.key === key));
    if (!off) {
      const east = modelDir(90), north = modelDir(0), en = ([x, y]) => [(x - CX) * east[0] + (y - CY) * east[1], (x - CX) * north[0] + (y - CY) * north[1]];
      // lấy phần tuyến trong vòng 4 km (xa hơn thì nới ra) cùng với dự án để khách định vị
      const all = lines.flatMap(l => l.slice(1).flatMap((q, i) => Array.from({ length: 21 }, (_, k) => [l[i][0] + (q[0] - l[i][0]) * k / 20, l[i][1] + (q[1] - l[i][1]) * k / 20]))).map(en);
      const closest = Math.min(...all.map(q => Math.hypot(...q))), reach = Math.max(4000, closest * 1.5);
      const near = pin ? all : all.filter(q => Math.hypot(...q) < reach);       // đường tới địa điểm: phải thấy trọn
      const xs = near.map(q => q[0]).concat(0), ys = near.map(q => q[1]).concat(0);
      const W = Math.max(...xs) - Math.min(...xs), H = Math.max(...ys) - Math.min(...ys);
      const ex = (Math.max(...xs) + Math.min(...xs)) / 2, ny = (Math.max(...ys) + Math.min(...ys)) / 2;
      const aspect = canvas.clientWidth / canvas.clientHeight, mult = Math.max(1, 1.15 / aspect);
      // phần màn hình không bị bảng che; đường tới địa điểm chừa thêm chỗ cho ghim, tên và nút ở góc
      const [freeX, freeY] = isPhone() ? (pin ? [0.68, 0.26] : [0.9, 0.42]) : (pin ? [0.44, 0.68] : [0.62, 0.8]);
      const dist = Math.max(W / (aspect * freeX), H / freeY) / (2 * Math.tan(rad(16))) / mult;
      const mid = near.reduce((best, q) => Math.hypot(q[0] - ex, q[1] - ny) < Math.hypot(best[0] - ex, best[1] - ny) ? q : best);
      if (pin) { poiLabel.el.innerHTML = pin.html; poiLabel.p = [pin.at[0] - CX, pin.at[1] - CY, 1]; }
      routeLabel.el.textContent = name;
      routeLabel.p = [mid[0] * east[0] + mid[1] * north[0], mid[0] * east[1] + mid[1] * north[1], 1];
      flyTo({ dist: Math.min(MAX_DIST, Math.max(FAR + 200, dist)), pitch: rad(88), yaw: rad(P.xBearing + 180), tx: ex * east[0] + ny * north[0], ty: ex * east[1] + ny * north[1] }, 'area');
    }
    redraw();
  }

  /* xoay, phóng */
  const pts = new Map(); let pinch = 0, travel = 0;
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); if (!pts.size) travel = 0; else travel = 99; pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; };
  function tap(e) {
    if (picked()) {
      const hit = floorHit(e.clientX, e.clientY);
      if (!hit) return openTower(null);
      if (hit.id) { setHot(hit.id); return openTower(hit.id); }
      if (hit.floor) chooseFloor(hit.floor);              // chỉ giữ tầng; sang mặt bằng bằng nút cạnh tên tầng
      return;
    }
    const id = towerAt(e.clientX, e.clientY); setHot(id); if (state.tab === 'home' && view.dist < FAR) openTower(id);
  }
  canvas.onpointerup = e => { pts.delete(e.pointerId); pinch = 0; if (!pts.size && travel < 8) tap(e); };
  const hover = (x, y) => {
    if (!picked()) { const id = towerAt(x, y); setHot(id); canvas.style.cursor = id ? 'pointer' : ''; return; }
    const hit = floorHit(x, y);
    setHot(hit && hit.id || null); setLevel(hit && hit.floor || 0); canvas.style.cursor = hit ? 'pointer' : '';
  };
  canvas.onpointercancel = e => { pts.delete(e.pointerId); pinch = 0; };
  canvas.onpointerleave = e => { if (e.pointerType === 'mouse' && !pts.size) { setHot(null); setLevel(0); } };
  canvas.onpointermove = e => {
    const last = pts.get(e.pointerId);
    if (!last) { if (e.pointerType === 'mouse') hover(e.clientX, e.clientY); return; }
    travel += Math.abs(e.clientX - last[0]) + Math.abs(e.clientY - last[1]);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1 && view.dist >= FAR && !e.shiftKey) {          // nhìn xa: kéo bản đồ
      const k = 2 * view.dist * Math.max(1, 1.15 * canvas.clientHeight / canvas.clientWidth) * Math.tan(rad(16)) / canvas.clientHeight;
      const dx = (e.clientX - last[0]) * k, dy = (e.clientY - last[1]) * k / Math.sin(view.pitch), c = Math.cos(view.yaw), s = Math.sin(view.yaw);
      view.tx = Math.max(-10000, Math.min(10000, view.tx + dx * s - dy * c));
      view.ty = Math.max(-10000, Math.min(10000, view.ty - dx * c - dy * s));
    } else if (pts.size === 1) {
      view.yaw -= (e.clientX - last[0]) * 0.006;
      view.pitch = Math.min(rad(88), Math.max(rad(8), view.pitch + (e.clientY - last[1]) * 0.005));
    } else {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) setDist(view.dist * pinch / d);
      pinch = d;
    }
    redraw();
  };
  canvas.addEventListener('wheel', e => { e.preventDefault(); setDist(view.dist * Math.pow(1.14, Math.sign(e.deltaY))); redraw(); }, { passive: false });

  /* ---------- Bảng nắng ---------- */
  $('#month').innerHTML = Array.from({ length: 12 }, (_, i) => `<option value="${i}">Tháng ${i + 1}</option>`).join('');
  $('#month').value = state.month;
  let dayCache = null;
  function sunDay() {                          // giờ mọc, giờ lặn và đường đi của mặt trời trong tháng đang chọn
    if (dayCache && dayCache.month === state.month) return dayCache;
    let rise, set;
    for (let m = 240; m < 1200; m++) if (sunAt(state.month, m).alt > rad(-0.83)) { rise = rise || m; set = m; }
    const path = Array.from({ length: 49 }, (_, i) => sunVec(sunAt(state.month, rise + (set - rise) * i / 48)));
    return dayCache = { month: state.month, rise, set, path, lo: Math.ceil(rise / 5) * 5, hi: Math.floor(set / 5) * 5 };   // thanh giờ chạy từ lúc mọc tới lúc lặn
  }
  function sunText() {
    const day = sunDay(), range = $('#time');
    range.min = day.lo; range.max = day.hi;
    state.minutes = Math.min(day.hi, Math.max(day.lo, state.minutes)); range.value = state.minutes;
    const s = sunAt(state.month, state.minutes), side = m => dirName(sunAt(state.month, m).az);
    $('#timeOut').textContent = hhmm(state.minutes);
    $('#sunInfo').innerHTML = `Nắng từ hướng <b>${dirName(s.az)}</b>, cao ${Math.max(0, Math.round(deg(s.alt)))}°`;
    $('#sunRise').innerHTML = `Mọc <b>${hhmm(day.rise)}</b><br>${side(day.rise)}`;
    $('#sunSet').innerHTML = `Lặn <b>${hhmm(day.set)}</b><br>${side(day.set)}`;
    $$('#sunQuick [data-t]').forEach(b => b.classList.toggle('on', +b.dataset.t === state.minutes));
  }
  const setTime = m => { state.minutes = m; sunText(); redraw(); };
  $('#month').onchange = e => { state.month = +e.target.value; sunText(); redraw(); };
  $('#time').oninput = e => { stop(); setTime(+e.target.value); };
  let timer = null;
  const stop = () => { clearInterval(timer); timer = null; $('#play').textContent = '▶ Cả ngày'; };
  $$('#sunQuick [data-t]').forEach(b => b.onclick = () => { stop(); setTime(+b.dataset.t); });
  $('#play').onclick = () => {
    if (timer) return stop();
    if (state.minutes >= sunDay().hi - 10) state.minutes = sunDay().lo;
    $('#play').textContent = '❚❚ Dừng';
    timer = setInterval(() => {
      setTime(state.minutes + 10);
      if (state.minutes >= sunDay().hi) stop();
    }, 80);
  };

  /* ---------- Đường đi của mặt trời vẽ trên mô hình ---------- */
  const sunSvg = $('#sunPath'), SITE_R = Math.max(...P.site.map(([x, y]) => Math.hypot(x - CX, y - CY)));
  sunSvg.innerHTML = '<path class="ring"/><path class="arc"/><line class="ray"/>'
    + '<text/><text/><text/><text/><text class="end"/><text class="end"/><g class="sun"><circle class="halo" r="19"/><circle r="10"/></g>';
  function drawSun(cam) {
    const on = state.tab === 'sun' && view.dist < FAR && !modelPending();
    sunSvg.style.display = on ? '' : 'none';
    if (!on) return;
    const cw = canvas.clientWidth, ch = canvas.clientHeight, m = cam.m, day = sunDay();
    const at = q => { const v = [0, 1, 3].map(r => m[r] * q[0] + m[4 + r] * q[1] + m[8 + r] * q[2] + m[12 + r]); return [(v[0] / v[2] + 1) / 2 * cw, (1 - v[1] / v[2]) / 2 * ch, v[2]]; };
    // vòng và đường đi giữ cỡ gần như không đổi trên màn hình khi phóng to, thu nhỏ
    const R = Math.min(SITE_R * 1.1, view.dist * (isPhone() ? 0.26 : 0.29));
    // mặt trời đi vòng phía ngoài công trình (cao thì nhích vào một chút) nên không đè lên tháp
    const sky = s => { const c = Math.hypot(s[0], s[1]) || 1, r = R * (0.55 + 0.45 * c); return [s[0] / c * r, s[1] / c * r, Math.max(0, s[2]) * R * 0.3]; };
    const flat = (bearing, r) => { const [x, y] = modelDir(bearing); return [x * r, y * r, 0]; };
    const seg = (a, b) => a[2] > 1 && b[2] > 1 ? `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}` : '';
    const ring = Array.from({ length: 65 }, (_, i) => at(flat(i * 360 / 64, R)));
    const arc = day.path.map(s => at(sky(s))), line = pts => pts.slice(1).map((b, i) => seg(pts[i], b)).join('');
    const [ringEl, arcEl] = sunSvg.querySelectorAll('path');
    ringEl.setAttribute('d', line(ring)); arcEl.setAttribute('d', line(arc));
    const top = isPhone() ? 70 : 62, bottom = isPhone() ? Math.max(top + 40, ch - $('#sunPanel').offsetHeight - 16) : ch - 24;
    const keep = ([x, y]) => [Math.max(24, Math.min(cw - 24, x)), Math.max(top, Math.min(bottom, y))];      // ra ngoài khung thì nép vào mép
    const texts = [['Bắc', flat(0, R * 1.14)], ['Đông', flat(90, R * 1.14)], ['Nam', flat(180, R * 1.14)], ['Tây', flat(270, R * 1.14)],
      ['Mọc ' + hhmm(day.rise), sky(day.path[0])], ['Lặn ' + hhmm(day.set), sky(day.path[48])]];
    sunSvg.querySelectorAll('text').forEach((el, i) => {
      const p = at(texts[i][1]), [x, y] = keep(i < 4 ? p : [p[0], p[1] + 24]);      // giờ mọc, lặn ghi dưới đầu đường đi để mặt trời không che
      el.textContent = texts[i][0]; el.setAttribute('x', x.toFixed(1)); el.setAttribute('y', y.toFixed(1));
    });
    const [sx, sy] = keep(at(sky(sunVec(sunAt(state.month, state.minutes))))), [ox, oy] = at([0, 0, 20]);
    sunSvg.querySelector('.sun').setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
    const ray = sunSvg.querySelector('.ray');                      // tia nắng chỉ từ mặt trời về phía dự án
    for (const [k, v] of [['x1', sx], ['y1', sy], ['x2', sx + (ox - sx) * 0.6], ['y2', sy + (oy - sy) * 0.6]]) ray.setAttribute(k, v.toFixed(1));
  }

  /* nắng chiếu vào một căn: tính cả bóng các khối trong dự án */
  function shaded(x, y, z, s) {
    const l = Math.hypot(s[0], s[1]); if (l < 1e-6) return false;
    const dx = s[0] / l, dy = s[1] / l, slope = s[2] / l;
    for (const o of solids) for (let i = 0; i < o.p.length; i++) {
      const [ax, ay] = o.p[i], [bx, by] = o.p[(i + 1) % o.p.length], ex = bx - ax, ey = by - ay;
      const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
      const t = ((ax - x) * ey - (ay - y) * ex) / den, u = ((ax - x) * dy - (ay - y) * dx) / den;
      if (t > 0.5 && u >= 0 && u <= 1 && z + t * slope < o.h) return true;
    }
    return false;
  }
  function sunHours(u, floor) {
    const z = F.podium + (floor - 5) * F.height + 1.5, spans = [];
    let start = null, last = null;
    for (let m = 300; m <= 1140; m += 10) {
      const s = sunAt(state.month, m);
      const lit = s.alt > rad(3) && u.face.some(f => {
        const bearing = P.xBearing - f, diff = Math.abs(((s.az - bearing + 540) % 360) - 180);
        if (diff > 82) return false;
        const a = rad(f);
        return !shaded(u.c[0] + Math.cos(a) * 5.2, u.c[1] + Math.sin(a) * 5.2, z, sunVec(s));
      });
      if (lit) { start = start === null ? m : start; last = m; }
      else if (start !== null) { spans.push([start, last]); start = null; }
    }
    if (start !== null) spans.push([start, last]);
    return spans.filter(([a, b]) => b > a);
  }

  /* ---------- Mặt bằng ---------- */
  const svg = $('#plan'), NS = 'http://www.w3.org/2000/svg';
  const COLORS = { Studio: '#f6dfae', '1 phòng ngủ': '#cfe3b4', '2 phòng ngủ': '#bfdcea', '2 phòng ngủ +': '#e3c9e4' };
  let floor = 7, selected = null, filter = null, box = null, beforePick = null;
  // điện thoại cầm dọc: xoay mặt bằng 90° để dãy căn dài chạy theo chiều dọc màn hình, ô căn to gần gấp đôi
  const turnQuery = matchMedia('(max-width:720px) and (orientation:portrait)');
  const layer = document.createElementNS(NS, 'g'); svg.append(layer);
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); layer.append(n); return n; };
  const turnBox = ([x, y, w, h]) => turnQuery.matches ? [-(y + h), x, h, w] : [x, y, w, h];
  function setLabel(n, no, type) {
    n.textContent = '';
    if (no === undefined) return;
    if (!turnQuery.matches) { n.textContent = no + ' · ' + type; return; }
    for (const [text, cls, dy] of [[no, 'no', -1.2], [type, 'ty', 2.5]]) {       // ô hẹp: số căn một dòng, loại căn một dòng to
      const t = document.createElementNS(NS, 'tspan'); t.setAttribute('x', n.getAttribute('x')); t.setAttribute('dy', dy); t.setAttribute('class', cls); t.textContent = text; n.append(t);
    }
  }
  // tầng đặc biệt (ví dụ tầng 5) có mã căn riêng và một số chỗ không bố trí căn hộ
  const special = () => FL && FL.apartment[floor];
  const unitNo = u => special() ? (special().codes[u.t] || {})[u.n] : String(u.n).padStart(2, '0');
  const code = u => `${String(floor).padStart(2, '0')}.${unitNo(u)}-${u.t}`;
  const typeName = u => (P.typeName || {})[u.type] || u.type;     // nhiều mẫu gần giống nhau có thể gộp chung một tên
  const shapes = PLAN.units.map(u => el('polygon', { class: 'u', points: u.poly.map(([x, y]) => x + ',' + -y).join(' '), fill: COLORS[P.types[u.type][0]] }));
  for (const [k, w, c] of [['f', 0.025, '#8b979c'], ['d', 0.035, '#34464d'], ['w', 0.07, '#1d2b30'], ['site', 0.2, '#c0472f']])
    el('path', { d: PLAN.lines[k], stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' });
  const texts = PLAN.units.map(u => { const n = el('text', { x: u.c[0], y: -u.c[1] }); setLabel(n, unitNo(u), typeName(u)); return n; });
  const areaGroups = {};          // phủ lên những chỗ không phải căn hộ
  for (const f in FL ? FL.apartment : {}) {
    const g = areaGroups[f] = el('g', { style: 'display:none' });
    for (const [t, nos, name] of FL.apartment[f].areas) {
      const us = PLAN.units.filter(u => u.t === t && nos.includes(u.n)); if (!us.length) continue;
      for (const u of us) g.append(el('polygon', { class: 'area', points: u.poly.map(([x, y]) => x + ',' + -y).join(' ') }));
      const mid = i => us.reduce((s, u) => s + u.c[i], 0) / us.length;
      const label = el('text', { x: mid(0), y: -mid(1) }); label.textContent = name; g.append(label);
    }
  }

  const floorList = [...new Set([...Object.keys(FL ? { ...FL.levels, ...FL.apartment } : {}).map(Number),
    ...Array.from({ length: F.to - F.from + 1 }, (_, i) => F.from + i)])].sort((a, b) => a - b);
  $('#floor').innerHTML = floorList.map(f => `<option value="${f}">${f}${FL && FL.levels[f] ? ' · ' + FL.levels[f].short : ''}</option>`).join('');
  $('#floor').value = floor;
  $('#floor').onchange = e => { floor = +e.target.value; applyFloor(); };
  $('#floorList').innerHTML = floorList.map(f => `<button data-f="${f}" title="${FL && FL.levels[f] ? FL.levels[f].short : 'Tầng ' + f}"${FL && (FL.levels[f] || FL.apartment[f]) ? ' class="sp"' : ''}>${f}</button>`).join('');
  $$('#floorList button').forEach(b => b.onclick = () => { $('#floor').value = floor = +b.dataset.f; applyFloor(); });
  function markFloor() {
    $$('#floorList button').forEach(b => { const on = +b.dataset.f === floor; b.classList.toggle('on', on); if (on) b.scrollIntoView({ block: 'nearest' }); });
  }
  markFloor();
  // chú thích kèm chữ cái mẫu căn ghi trên sơ đồ, để khách biết A, B, C… là loại nào
  const SHORT = { '1 phòng ngủ': '1PN', '2 phòng ngủ': '2PN', '2 phòng ngủ +': '2PN+' };
  const letters = bed => [...new Set(Object.keys(P.types).filter(k => P.types[k][0] === bed).map(k => (P.typeName || {})[k] || k))];
  $('#filters').innerHTML = Object.entries(COLORS).map(([k, c]) => `<button data-f="${k}" title="${k}"><i style="background:${c}"></i><span class="lg">${k}</span><span class="sm">${SHORT[k] || k}</span> <b>${letters(k).join(' ')}</b></button>`).join('');
  $$('#filters button').forEach(b => b.onclick = () => {
    pick(null);                                  // khách chuyển sang xem thứ khác: đóng bảng của căn đang mở
    filter = filter === b.dataset.f ? null : b.dataset.f;
    $$('#filters button').forEach(x => x.classList.toggle('on', x.dataset.f === filter));
    PLAN.units.forEach((u, i) => shapes[i].classList.toggle('dim', !!filter && P.types[u.type][0] !== filter));
  });

  function setBox(b) { box = b.slice(); svg.setAttribute('viewBox', box.join(' ')); }
  function zoomTo(z) { beforePick = null; setBox(turnBox(P.zoom[z])); $$('#zooms button').forEach(b => b.classList.toggle('on', b.dataset.z === z)); }
  $$('#zooms button').forEach(b => b.onclick = () => { pick(null); zoomTo(b.dataset.z); });     // bấm tháp khác thì đóng bảng căn cũ
  function turnPlan() {
    const on = turnQuery.matches;
    layer.setAttribute('transform', on ? 'rotate(90)' : '');
    layer.querySelectorAll('text').forEach(t => on ? t.setAttribute('transform', `rotate(-90 ${t.getAttribute('x')} ${t.getAttribute('y')})`) : t.removeAttribute('transform'));
  }
  turnPlan();
  zoomTo(isPhone() ? 'P3' : 'all');
  turnQuery.addEventListener('change', () => { turnPlan(); zoomTo(isPhone() ? 'P3' : 'all'); applyFloor(); });   // khi xoay điện thoại

  function pick(i) {
    if (selected !== null) shapes[selected].classList.remove('sel');
    selected = i;
    const panel = $('#unitPanel');
    if (i === null) { panel.hidden = true; if (beforePick) { setBox(beforePick); beforePick = null; } return; }
    const u = PLAN.units[i], [bed, usable, gross] = P.types[u.type];
    if (isPhone()) {                        // bảng thông tin chiếm nửa dưới màn hình: phóng tới căn đang chọn
      beforePick = beforePick || box.slice();
      const [cx, cy] = turnQuery.matches ? [u.c[1], u.c[0]] : [u.c[0], -u.c[1]];
      setBox([cx - 20, cy - 18, 40, 36]);
    }
    shapes[i].classList.add('sel');
    const spans = sunHours(u, floor);
    const vn = n => n.toLocaleString('vi-VN');
    const type = typeName(u), plan = (P.unitPlans || {})[type];
    const planSrc = view => `projects/${projectId}/mb/${plan}${view}.jpg`;
    const tour = MAU && plan ? MAU.types.findIndex(t => t.id === plan) : -1;
    panel.innerHTML = `<button class="close" aria-label="Đóng">×</button><h2>Căn ${code(u)}</h2><p class="muted">${P.towerNote[u.t]} · tầng ${floor}</p>`
      + (!special() && P.unconfirmed.includes(u.t) ? '<p class="warn">Mã căn tạm, đang đối chiếu với bản vẽ.</p>' : '')
      + (tour >= 0 ? '<button class="primary b360 top">Xem hình 360°</button>' : '')
      + (plan ? `<figure class="mb">`
        + [['', 'Mặt bằng'], ['-3d', 'Phối cảnh']].map(([v, t]) => `<button><img src="${planSrc(v)}" alt="${t} mẫu căn ${type}"><span>${t}</span></button>`).join('')
        + '<figcaption>Bấm vào ảnh để phóng to. Hình minh họa mẫu căn, căn thực tế có thể lật hoặc xoay theo vị trí.</figcaption></figure>' : '')
      + `<div class="info"><dl><dt>Loại căn</dt><dd>${type} · ${bed}</dd><dt>Diện tích thông thủy</dt><dd>${vn(usable)} m²</dd><dt>Diện tích tim tường</dt><dd>${vn(gross)} m²</dd>`
      + `<dt>Hướng mặt thoáng</dt><dd>${[...new Set(u.face.map(f => dirName(P.xBearing - f)))].join(', ')}</dd>`
      + `<dt>Nắng trực tiếp</dt><dd>${spans.length ? spans.map(([a, b]) => hhmm(a) + '–' + hhmm(b)).join('<br>') : 'Không có'}</dd></dl>`
      + '<p class="note">Giờ nắng ước tính, chưa tính công trình ngoài dự án và ban công, lam che.</p>'
      + (tour >= 0 ? '<button class="primary b360 side">Xem hình 360°</button>' : '<button class="primary toSun">Xem nắng trên mô hình</button>') + '</div>';   // mẫu chưa có ảnh 360 thì giữ nút nắng
    panel.classList.toggle('wide', !!plan);
    panel.hidden = false;
    panel.querySelector('.close').onclick = () => pick(null);
    panel.querySelectorAll('.toSun').forEach(b => b.onclick = () => show('sun'));
    panel.querySelectorAll('.b360').forEach(b => b.onclick = () => { mauWant = tour; mauSel.mode = 'pano'; show('mau'); });
    panel.querySelectorAll('.mb button').forEach(b => b.onclick = () => {
      const img = b.querySelector('img');
      openViewer(img.getAttribute('src'), img.alt, img.alt + ' · hình minh họa, nội thất tham khảo');
    });
    panel.scrollTop = 0;
  }

  const planPts = new Map(); let moved = 0, gap = 0, downUnit = -1;
  const scale = () => { const r = svg.getBoundingClientRect(); return Math.max(box[2] / r.width, box[3] / r.height); };
  function zoomAt(cx, cy, k) {
    const r = svg.getBoundingClientRect(), s = scale();
    const x = box[0] + box[2] / 2 + (cx - r.left - r.width / 2) * s, y = box[1] + box[3] / 2 + (cy - r.top - r.height / 2) * s;
    k = Math.min(Math.max(k, 14 / box[2]), 320 / box[2]);
    setBox([x + (box[0] - x) * k, y + (box[1] - y) * k, box[2] * k, box[3] * k]);
  }
  svg.onpointerdown = e => {
    if (!planPts.size) { moved = 0; downUnit = shapes.indexOf(e.target); }
    planPts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = e => {
    const last = planPts.get(e.pointerId); if (!last) return;
    planPts.set(e.pointerId, [e.clientX, e.clientY]);
    const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (planPts.size === 1) { const s = scale(); setBox([box[0] - dx * s, box[1] - dy * s, box[2], box[3]]); }
    else {
      const [a, b] = [...planPts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, gap / d);
      gap = d; moved = 99;
    }
  };
  svg.onpointerup = e => { planPts.delete(e.pointerId); gap = 0; if (!planPts.size && moved < 8) pick(downUnit >= 0 ? downUnit : null); };
  svg.onpointercancel = e => { planPts.delete(e.pointerId); gap = 0; };
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, 1 + Math.sign(e.deltaY) * 0.12); }, { passive: false });

  /* ---------- Tầng khối đế (ảnh) và tầng đặc biệt ---------- */
  function applyFloor() {
    markFloor();
    const level = FL && FL.levels[floor], sp = special();
    $('#planWrap').hidden = !!level; $('#lvlWrap').hidden = !level;
    $('#zooms').hidden = $('#filters').hidden = $('#planTip').hidden = !!level;
    $('#floor').classList.toggle('wide', !!level);      // điện thoại: ô chọn tầng gọn để còn chỗ cho nút P1, P2, P3
    for (const f in areaGroups) areaGroups[f].style.display = +f === floor ? '' : 'none';
    $('#planNote').hidden = !sp; $('#planNote').textContent = sp ? sp.note : '';
    if (level) { pick(null); return showLevel(level); }
    PLAN.units.forEach((u, i) => {
      const no = unitNo(u);
      shapes[i].style.display = no === undefined ? 'none' : '';
      setLabel(texts[i], no, typeName(u));
    });
    if (selected !== null) pick(unitNo(PLAN.units[selected]) === undefined ? null : selected);
  }
  function showLevel(level) {
    const vn = n => n.toLocaleString('vi-VN', { minimumFractionDigits: 2 });
    $('#lvlBox').classList.remove('zoom');
    $('#lvlMap').style.setProperty('--ratio', FL.ratio);
    $('#lvlMap img').src = 'projects/' + projectId + '/' + level.img;
    $('#lvlMap img').alt = 'Mặt bằng tầng ' + floor;
    const shops = level.shops || [];
    $('#lvlPins').innerHTML = shops.map(([no, , x, y]) => `<button style="left:${x}%;top:${y}%" aria-label="Shophouse ${no}">${+no.slice(-2)}</button>`).join('');
    $('#lvlSide').innerHTML = `<h2>Tầng ${floor}</h2><p class="muted">${level.title}</p>`
      + '<ul class="legend">' + level.legend.map(([c, t]) => `<li><i style="background:${c}"></i>${t}</li>`).join('') + '</ul>'
      + (shops.length ? `<h3>${shops.length} shophouse</h3><div class="shops">` + shops.map(([no, area]) => `<button><b>${no}</b>${vn(area)} m²</button>`).join('') + '</div>' : '')
      + '<h3>Trong tầng này</h3><ul>' + level.items.map(t => `<li>${t}</li>`).join('') + '</ul>'
      + `<p class="note">${level.note ? level.note + ' ' : ''}Mặt bằng theo hồ sơ thiết kế, mang tính tham khảo và có thể điều chỉnh.</p>`;
    $$('#lvlPins button').forEach((b, i) => b.onclick = e => { e.stopPropagation(); shopPick(i, false); });
    $$('#lvlSide .shops button').forEach((b, i) => b.onclick = () => shopPick(i, true));
    $('#lvlSide').scrollTop = 0;
  }
  // chọn shophouse: tô ghim và dòng tương ứng; bấm từ danh sách thì phóng ảnh tới căn đó
  function shopPick(k, zoom) {
    $$('#lvlPins button').forEach((b, i) => b.classList.toggle('on', i === k));
    $$('#lvlSide .shops button').forEach((b, i) => b.classList.toggle('on', i === k));
    if (!zoom) return;
    const box = $('#lvlBox'); box.classList.add('zoom');
    const pin = $$('#lvlPins button')[k];
    box.scrollLeft = pin.offsetLeft - box.clientWidth / 2; box.scrollTop = pin.offsetTop - box.clientHeight / 2;
    if (isPhone()) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  $('#lvlBox').onclick = e => {
    const box = $('#lvlBox'), img = $('#lvlMap img'), r = img.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    if (box.classList.toggle('zoom')) { box.scrollLeft = fx * img.offsetWidth - box.clientWidth / 2; box.scrollTop = fy * img.offsetHeight - box.clientHeight / 2; }
  };

  /* ---------- Nhà liền kề ---------- */
  const lowSel = { code: null, floor: 0 };
  function setKind(kind) {
    const low = kind === 'low' && !!LOW;
    $$('#kind button').forEach(b => b.classList.toggle('on', (b.dataset.kind === 'low') === low));
    $('#aptBody').hidden = low; $('#planWrap').hidden = low; $('#lowWrap').hidden = !low;
    $$('.tools > label, #zooms, #filters, #planTip').forEach(n => { n.hidden = low; });
    if (low) { $('#lvlWrap').hidden = true; $('#planNote').hidden = true; pickLot(lowSel.code || LOW.blocks[0].lots[0].code); }
    else applyFloor();
  }
  function pickLot(code) {
    const block = LOW.blocks.find(b => b.lots.some(l => l.code === code)); if (!block) return;
    const lot = block.lots.find(l => l.code === code), t = LOW.types[lot.type], vn = n => n.toLocaleString('vi-VN');
    lowSel.code = code;
    $$('#lowLots button, #lowMap [data-code]').forEach(n => n.classList.toggle('sel', n.dataset.code === code));
    const btn = $(`#lowLots button[data-code="${code}"]`), row = btn.parentNode;   // điện thoại: cuộn hàng tới căn đang chọn
    row.scrollLeft += btn.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - btn.offsetWidth) / 2;
    $('#lowHead').innerHTML = `<h2>Căn ${code} <small>Mẫu ${lot.type}</small></h2><dl>`
      + `<div><dt>Diện tích đất</dt><dd>${vn(lot.land)} m²</dd></div><div><dt>Tổng diện tích sàn</dt><dd>${vn(t.gfa)} m²</dd></div>`
      + `<div><dt>Quy mô</dt><dd>3 tầng + tum</dd></div><div><dt>Phòng ngủ</dt><dd>${t.bed}</dd></div><div><dt>Mặt tiền hướng</dt><dd>${block.front}</dd></div></dl>`;
    $$('#lowFloors button').forEach((b, i) => b.classList.toggle('on', i === lowSel.floor));
    const img = $('#lowImg img');
    img.src = 'projects/' + projectId + '/' + LOW.image.replace('{type}', lot.type).replace('{floor}', lowSel.floor + 1);
    img.alt = 'Mặt bằng ' + LOW.floors[lowSel.floor] + ', mẫu ' + lot.type;
  }
  if (LOW) {
    $('#kind').hidden = false;
    $$('#kind button').forEach(b => b.onclick = () => { pick(null); setKind(b.dataset.kind); });
    $('#lowFloors').innerHTML = LOW.floors.map(f => `<button>${f}</button>`).join('');
    $$('#lowFloors button').forEach((b, i) => b.onclick = () => { lowSel.floor = i; pickLot(lowSel.code); });
    $('#lowImg').onclick = () => $('#lowImg').classList.toggle('zoom');
    $('#lowLots').innerHTML = LOW.blocks.map(b => `<h3>Dãy ${b.id} · ${b.lots.length} căn</h3><div class="lots">`
      + b.lots.map((l, i) => `<button data-code="${l.code}" style="--c:${LOW.types[l.type].color}"><b>${l.code.slice(-2)}</b>${l.type}</button>`
        + (b.gaps.includes(i + 1) ? '<i title="Lối đi"></i>' : '')).join('') + '</div>').join('');
    $$('#lowLots button').forEach(b => b.onclick = () => pickLot(b.dataset.code));
    // sơ đồ vị trí, hướng Bắc ở trên
    const map = $('#lowMap'), up = ([x, y]) => { const e = modelDir(90), n = modelDir(0), dx = x - CX, dy = y - CY; return [dx * e[0] + dy * e[1], -(dx * n[0] + dy * n[1])]; };
    const shape = (poly, attrs) => {
      const n = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      n.setAttribute('points', poly.map(q => up(q).map(v => v.toFixed(1)).join(',')).join(' '));
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      map.append(n); return n;
    };
    shape(P.site, { class: 'land' });
    B.towers.forEach(t => shape(t.p, { class: 'tower' }));
    const types = Object.fromEntries(LOW.blocks.flatMap(b => b.lots.map(l => [l.code, l.type])));
    for (const h of B.houses) if (types[h.code]) shape(houseBox(h), { 'data-code': h.code, fill: LOW.types[types[h.code]].color }).onclick = () => pickLot(h.code);
    const all = P.site.map(up), xs = all.map(q => q[0]), ys = all.map(q => q[1]);
    map.setAttribute('viewBox', [Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) - Math.min(...xs) + 8, Math.max(...ys) - Math.min(...ys) + 8].join(' '));
  }

  /* ---------- Vị trí và kết nối ---------- */
  // biểu tượng địa điểm (nét trắng trên nền màu theo loại)
  const ICONS = {
    school: ['#2563b8', '<path d="M3 21h18M5 21V10l7-4 7 4v11M9.5 21v-5h5v5M12 6V2.5h4.5v3H12"/>'],
    uni: ['#5b4db2', '<path d="M2 9l10-5 10 5-10 5zM6 11.5V16c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.5M22 9v6"/>'],
    hospital: ['#d23b3b', '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="#fff"/>'],
    market: ['#d9771f', '<path d="M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M9 13.5v3M15 13.5v3"/>'],
    mall: ['#c2417a', '<path d="M5 8h14l1 13H4zM9 10.5V6.5a3 3 0 0 1 6 0v4"/>'],
    super: ['#0e8a6d', '<path d="M2 4h3l2.5 11h11L21 7H6"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>']
  };
  const icon = kind => `<i class="ico" style="--c:${(ICONS[kind] || ICONS.school)[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${(ICONS[kind] || ICONS.school)[1]}</svg></i>`;

  if (LOC) {
    // đổi GPS sang toạ độ mô hình (mét) để tính khoảng cách và đánh dấu trên bản đồ
    const offset = (lat, lon) => [(lon - P.geo.lon) * 111320 * Math.cos(rad(P.geo.lat)), (lat - P.geo.lat) * 110574];
    const away = (lat, lon) => (WAYS[lat + ',' + lon] || {}).km || Math.hypot(...offset(lat, lon)) / 1000;   // km theo đường đi
    const spot = (lat, lon) => { const [e, n] = offset(lat, lon), east = modelDir(90), north = modelDir(0); return [P.geo.x + e * east[0] + n * north[0], P.geo.y + e * east[1] + n * north[1]]; };
    $('#areaPanel').innerHTML = `<button class="fold" aria-expanded="true">Vị trí và kết nối <i>▾</i></button><div>`
      + `<a class="primary" href="${LOC.directions}" target="_blank" rel="noopener noreferrer">Chỉ đường đến dự án</a>`
      + (LOC.near ? '<h3>Quanh dự án</h3><p class="src">Bấm vào tên để xem đường đi trên bản đồ. Quãng đường xe máy gợi ý từ cổng dự án.</p>'
        + LOC.near.map(([group, items], g) => `<h5>${group}</h5><ul class="near">` + items.map(([name, lat, lon, kind], k) => [name, away(lat, lon), k, kind]).sort((a, b) => a[1] - b[1])
          .map(([name, d, k, kind]) => `<li><button class="route" data-key="near${g}_${k}">${icon(kind)}<span>${name}</span><b>${d.toLocaleString('vi-VN', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km</b></button></li>`).join('') + '</ul>').join('') : '')
      + (LOC.trips ? '<h3>Đi về trung tâm</h3><table class="trips">' + LOC.trips.map(([to, km, min]) => `<tr><th>${to}</th><td>${km}</td><td>${min}</td></tr>`).join('') + '</table>'
        + '<p class="note">Đường bộ, thời gian ước tính khi đường vắng; giờ cao điểm lâu hơn nhiều.</p>' : '')
      + `<h3>Đường tiếp giáp và hướng đi</h3><p class="src">Bấm vào tên đường để xem vị trí trên bản đồ.</p><ul class="roads">` + LOC.roads.map((r, i) => `<li><button class="route" data-key="road${i}"><b>${r.name}</b></button>${r.text}</li>`).join('') + '</ul>'
      + '<h3>Metro dự kiến / quy hoạch</h3>' + LOC.metro.map((m, i) => `<section style="--c:${m.color}"><h4><button class="route" data-key="metro${i}">${m.title}<small>Bấm để xem tuyến trên bản đồ</small></button></h4><ul>`
        + m.points.map(t => `<li>${t}</li>`).join('') + '</ul><p class="src">Nguồn: '
        + m.sources.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`).join(' · ') + '</p></section>').join('')
      + `<p class="note">${LOC.note} Cập nhật ${LOC.checked}.</p></div>`;
    $('#areaPanel .fold').onclick = e => {
      const min = $('#areaPanel').classList.toggle('min');
      e.currentTarget.setAttribute('aria-expanded', !min);
    };
    $$('#areaPanel .route').forEach(btn => btn.onclick = () => {
      const near = btn.dataset.key.match(/^near(\d+)_(\d+)$/);
      if (near) {                                   // địa điểm: đường đi từ cổng dự án, ghim biểu tượng ở cuối đường
        const [name, lat, lon, kind] = LOC.near[near[1]][1][near[2]], way = WAYS[lat + ',' + lon];
        const pts = way ? way.pts.map(([a, b]) => spot(a, b)) : [], at = spot(lat, lon);
        if (pts.length) pts.push(at);                 // nối đoạn cuối từ mặt đường vào đúng địa điểm
        return selectRoute(btn.dataset.key, pts.length ? [pts] : [[at, at]], '#ff7a00', name, { at, html: `<b>${name}</b>` + icon(kind) });
      }
      const [, kind, i] = btn.dataset.key.match(/(road|metro)(\d+)/);
      if (kind === 'road') selectRoute(btn.dataset.key, (window.ROADSEL || [])[i] || [], '#ff7a00', LOC.roads[i].name);
      else selectRoute(btn.dataset.key, RAIL.lines.filter(l => l.name.includes(LOC.metro[i].osm)).map(l => l.pts), LOC.metro[i].color, LOC.metro[i].label);
    });
    $('#toArea').hidden = !ROADS;
    $('#toArea').onclick = () => goScope('area');
  }

  /* ---------- Tiện ích ---------- */
  const amSel = { level: -1, item: -1 };
  const amPath = f => 'projects/' + projectId + '/' + f;
  // ba loại ảnh: tk-* chụp công trình khác, pc-* phối cảnh phương án ý tưởng (bản cũ), còn lại phối cảnh thiết kế
  const amKind = f => /^tk-/.test(f) ? 'Ảnh tham khảo từ công trình khác, không phải Picity Eden Park'
    : /^pc-/.test(f) ? 'Phối cảnh ý tưởng, thiết kế có thể thay đổi' : 'Phối cảnh minh hoạ';
  function amLevel(i) {
    const lv = AMEN.levels[i], [x0, y0, x1, y1] = lv.box;
    if (i === amSel.level) return;
    amSel.level = i; amSel.item = -1; $('#amCard').hidden = true;
    $$('#amLevels button').forEach((b, k) => b.classList.toggle('on', k === i));
    const map = $('#amMap'), img = $('#amMap img');
    map.classList.remove('zoom'); map.style.setProperty('--ratio', (x1 - x0) / (y1 - y0));
    img.src = amPath(lv.image); img.alt = 'Sơ đồ tiện ích ' + lv.name;
    $('#amPins').innerHTML = lv.items.map((it, k) => `<button style="left:${(it.at[0] - x0) / (x1 - x0) * 100}%;top:${(it.at[1] - y0) / (y1 - y0) * 100}%" title="${it.name}">${k + 1}</button>`).join('');
    $('#amList').innerHTML = lv.items.map(it => `<li><button><b>${it.name}</b><span>${it.note}</span></button>`
      + (it.photo ? `<button class="pic${/^tk-/.test(it.photo) ? ' ref' : ''}" aria-label="Xem ảnh ${it.name}"><img loading="lazy" src="${amPath('am/' + it.photo + '-nho.jpg')}" alt=""></button>` : '') + '</li>').join('');
    $$('#amPins button').forEach((b, k) => b.onclick = e => { e.stopPropagation(); amPick(k, 'list'); });
    $$('#amList button:not(.pic)').forEach((b, k) => b.onclick = () => amPick(k, 'map'));
    $$('#amList li').forEach((li, k) => { const b = li.querySelector('.pic'); if (b) b.onclick = () => amView(lv.items[k].photo, lv.items[k].name); });
    const photos = AMEN.photos.filter(p => p.level === undefined || p.level === i);
    $('#amPhotos').innerHTML = photos.map(p => `<button><img loading="lazy" src="${amPath('am/' + p.file + '-nho.jpg')}" alt=""><span>${p.name}</span></button>`).join('');
    $$('#amPhotos button').forEach((b, k) => b.onclick = () => amView(photos[k].file, photos[k].name));
  }
  let gallery = null;                              // bộ ảnh đang xem: { list: [[đường dẫn, chú thích]], i }
  function openViewer(src, alt, caption, ref) {   // xem ảnh toàn màn hình (tiện ích, mặt bằng căn)
    gallery = null; $$('#viewer .nav').forEach(b => { b.hidden = true; });
    $('#viewer img').src = src; $('#viewer img').alt = alt;
    $('#viewer p').textContent = caption;
    $('#viewer p').classList.toggle('ref', !!ref);
    $('#viewer').hidden = false;
  }
  function openGallery(list, i) {
    openViewer(list[i][0], list[i][1], '');
    gallery = { list, i }; $$('#viewer .nav').forEach(b => { b.hidden = false; }); galleryStep(0);
  }
  function galleryStep(d) {
    if (!gallery) return;
    const n = gallery.list.length; gallery.i = (gallery.i + d + n) % n;
    const [src, name] = gallery.list[gallery.i], img = $('#viewer img');
    img.src = src; img.alt = name; $('#viewer p').textContent = name + ' · ' + (gallery.i + 1) + '/' + n;
  }
  let swipeX = null, swiped = false;               // vuốt ngang để chuyển ảnh
  $('#viewer').onpointerdown = e => { swipeX = e.clientX; swiped = false; };
  $('#viewer').onpointerup = e => { if (gallery && swipeX !== null && Math.abs(e.clientX - swipeX) > 40) { swiped = true; galleryStep(e.clientX < swipeX ? 1 : -1); } swipeX = null; };
  $('#viewer').onclick = e => {
    if (swiped) { swiped = false; return; }
    const nav = e.target.closest('.nav');
    if (nav) return galleryStep(nav.classList.contains('next') ? 1 : -1);
    $('#viewer').hidden = true;
  };
  function amView(file, name) {
    openViewer(amPath('am/' + file + '.jpg'), name, name + ' · ' + amKind(file), /^tk-/.test(file));
  }
  // show: cuộn tới phần còn lại (danh sách khi bấm ghim, sơ đồ khi bấm danh sách)
  function amPreview(it) {
    const box = $('#amCard'), img = box.querySelector('img');
    img.hidden = !it.photo;
    if (it.photo) { img.src = amPath('am/' + it.photo + '.jpg'); img.alt = it.name; img.onclick = () => amView(it.photo, it.name); }
    box.querySelector('p').innerHTML = it.name + `<small>${it.photo ? amKind(it.photo) + ' · bấm vào ảnh để phóng to' : 'Chưa có ảnh phối cảnh'}</small>`;
    box.classList.toggle('ref', /^tk-/.test(it.photo || ''));
    box.querySelector('button').onclick = () => { box.hidden = true; };
    box.hidden = false;
  }
  function amPick(k, show) {
    amSel.item = k; amPreview(AMEN.levels[amSel.level].items[k]);
    const pins = $$('#amPins button'), rows = $$('#amList button:not(.pic)');
    requestAnimationFrame(() => {                        // thẻ ảnh che đúng ghim đang chọn thì chuyển sang góc bên kia
      const c = $('#amCard'); c.classList.remove('right'); if (c.hidden || isPhone()) return;
      const a = c.getBoundingClientRect(), b = pins[k].getBoundingClientRect();
      if (b.right > a.left - 8 && b.left < a.right + 8 && b.bottom > window.innerHeight - 16 - Math.max(a.height, 360)) c.classList.add('right');
    });
    pins.forEach((b, j) => b.classList.toggle('on', j === k));
    rows.forEach((b, j) => b.classList.toggle('on', j === k));
    if (show === 'list') { if (!isPhone()) rows[k].scrollIntoView({ block: 'nearest' }); return; }
    if (isPhone()) $('#amMap').classList.add('zoom');      // điện thoại: bấm danh sách thì phóng tới đúng chỗ
    const box = $('#amBox'), p = pins[k].getBoundingClientRect(), r = box.getBoundingClientRect();
    box.scrollBy({ left: p.left - r.left - r.width / 2, top: p.top - r.top - r.height / 2 });
    if (isPhone()) box.scrollIntoView({ block: 'nearest' });
  }
  if (AMEN) {
    $('#tabs [data-tab=amen]').hidden = false;
    $('#amLevels').innerHTML = AMEN.levels.map(l => `<button>${l.name}</button>`).join('');
    $$('#amLevels button').forEach((b, i) => b.onclick = () => amLevel(i));
    $('#amBox').onclick = () => $('#amMap').classList.toggle('zoom');
    $('#amNote').textContent = AMEN.note;
  }
  addEventListener('keydown', e => {
    if (!$('#viewer').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return galleryStep(e.key === 'ArrowRight' ? 1 : -1);
    if (e.key !== 'Escape') return;
    if (!$('#viewer').hidden) { $('#viewer').hidden = true; return; }
    if ($('#panoWrap').classList.contains('full')) return panoFull(false);
    $('#amCard').hidden = true;
    if (state.tab === 'plan') pick(null);
    if (state.tab === 'home' && card) openTower(null);
  });
  // ảnh chỉ tải khi khách mở mục Tiện ích
  function amOpen() {
    if (amSel.level < 0) amLevel(0);
  }

  /* ---------- Nhà mẫu: ảnh 360° và ảnh 3D ---------- */
  const mauSel = { type: -1, mode: 'pano', room: 0 };
  let mauWant = -1;                                 // mẫu cần mở khi vào mục (từ bảng thông tin căn hoặc đường dẫn ?mau=)
  const mauSrc = (t, file) => amPath('mau/' + t.id + '/' + file + '.jpg');
  const pano = { gl: null, yaw: 0, pitch: 0, fov: 100, shown: '', seq: 0, ready: false, spin: true, last: 0, queued: false };
  const panoCanvas = $('#pano'), panoPts = new Map(); let panoGap = 0;
  function panoInit() {
    const g = panoCanvas.getContext('webgl', { antialias: false, alpha: false });
    if (!g) return null;
    const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); return s; };
    const p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}'));
    g.attachShader(p, sh(g.FRAGMENT_SHADER, '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 q;uniform vec3 f,r,u;uniform sampler2D map;void main(){vec3 d=normalize(f+r*q.x+u*q.y);gl_FragColor=texture2D(map,vec2(atan(d.x,d.z)/6.2831853+.5,.5-asin(d.y)/3.1415927));}'));
    g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const at = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    pano.u = ['f', 'r', 'u'].map(n => g.getUniformLocation(p, n));
    return g;
  }
  function panoTexture(img) {
    const g = pano.gl, max = g.getParameter(g.MAX_TEXTURE_SIZE);
    let src = img;
    if (img.width > max) { src = document.createElement('canvas'); src.width = max; src.height = max / 2; src.getContext('2d').drawImage(img, 0, 0, max, max / 2); }
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, src);
    pano.ready = true; panoDraw();
  }
  // nửa bề ngang, bề dọc của khung nhìn: góc mở tính theo cạnh dài, điện thoại dọc vẫn nhìn được rộng
  const panoTan = () => { const t = Math.tan(rad(pano.fov) / 2), a = panoCanvas.clientWidth / panoCanvas.clientHeight; return a > 1 ? [t, t / a] : [t * a, t]; };
  function panoFrame(now) {
    pano.queued = false;
    if (state.tab !== 'mau' || mauSel.mode !== 'pano' || !pano.ready) { pano.last = 0; return; }
    if (pano.spin) { if (pano.last) pano.yaw += Math.min(50, now - pano.last) * 0.004; pano.last = now; }   // tự xoay nhẹ tới khi khách chạm vào
    const g = pano.gl, dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(panoCanvas.clientWidth * dpr), h = Math.round(panoCanvas.clientHeight * dpr);
    if (panoCanvas.width !== w || panoCanvas.height !== h) { panoCanvas.width = w; panoCanvas.height = h; }
    g.viewport(0, 0, w, h);
    const [th, tv] = panoTan(), cy = Math.cos(rad(pano.yaw)), sy = Math.sin(rad(pano.yaw)), cp = Math.cos(rad(pano.pitch)), sp = Math.sin(rad(pano.pitch));
    g.uniform3f(pano.u[0], cp * sy, sp, cp * cy);
    g.uniform3f(pano.u[1], cy * th, 0, -sy * th);
    g.uniform3f(pano.u[2], -sp * sy * tv, cp * tv, -sp * cy * tv);
    g.drawArrays(g.TRIANGLES, 0, 3);
    if (pano.spin) panoDraw();
  }
  function panoDraw() { if (!pano.queued) { pano.queued = true; requestAnimationFrame(panoFrame); } }
  function panoRoom(i) {                            // tải bản nhẹ hiện ngay, rồi thay bằng bản nét
    const t = MAU.types[mauSel.type], [file, name, yaw] = t.pano[i], seq = ++pano.seq, note = $('#panoLoad');
    mauSel.room = i; pano.shown = t.id + '/' + file; pano.yaw = yaw; pano.pitch = -12;
    $('#panoName').textContent = name + ' · ' + (i + 1) + '/' + t.pano.length;
    $$('#panoRooms button').forEach((b, k) => b.classList.toggle('on', k === i));
    const rooms = $('#panoRooms'), on = rooms.children[i];
    rooms.scrollLeft = on.offsetLeft - (rooms.clientWidth - on.offsetWidth) / 2;
    note.textContent = 'Đang tải ảnh 360°…'; note.hidden = false;
    let sharp = false;
    const load = (src, done, fail) => { const img = new Image(); img.onload = () => { if (seq === pano.seq) done(img); }; img.onerror = () => { if (seq === pano.seq && fail) fail(); }; img.src = src; };
    load(mauSrc(t, file + '-x'), img => { if (!sharp) panoTexture(img); });
    load(mauSrc(t, file), img => { sharp = true; panoTexture(img); note.hidden = true; }, () => { pano.shown = ''; note.textContent = 'Không tải được ảnh. Kiểm tra mạng rồi bấm lại.'; });
  }
  const panoZoom = k => { pano.fov = Math.min(115, Math.max(40, deg(2 * Math.atan(Math.tan(rad(pano.fov) / 2) * k)))); };
  const panoTouch = () => { pano.spin = false; $('#panoHint').hidden = true; };
  panoCanvas.onpointerdown = e => { panoCanvas.setPointerCapture(e.pointerId); panoPts.set(e.pointerId, [e.clientX, e.clientY]); panoGap = 0; panoTouch(); };
  panoCanvas.onpointerup = panoCanvas.onpointercancel = e => { panoPts.delete(e.pointerId); panoGap = 0; };
  panoCanvas.onpointermove = e => {
    const last = panoPts.get(e.pointerId); if (!last) return;
    panoPts.set(e.pointerId, [e.clientX, e.clientY]);
    if (panoPts.size === 1) {
      const [th, tv] = panoTan();
      pano.yaw -= (e.clientX - last[0]) * deg(2 * th / panoCanvas.clientWidth);
      pano.pitch = Math.min(80, Math.max(-80, pano.pitch + (e.clientY - last[1]) * deg(2 * tv / panoCanvas.clientHeight)));
    } else {
      const [a, b] = [...panoPts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (panoGap && d) panoZoom(panoGap / d);
      panoGap = d;
    }
    panoDraw();
  };
  panoCanvas.addEventListener('wheel', e => { e.preventDefault(); panoTouch(); panoZoom(Math.pow(1.1, Math.sign(e.deltaY))); panoDraw(); }, { passive: false });
  function panoFull(on) { $('#panoWrap').classList.toggle('full', on); $('#panoFull').textContent = on ? '× Thu nhỏ' : '⛶ Toàn màn hình'; panoDraw(); }
  $('#panoFull').onclick = () => panoFull(!$('#panoWrap').classList.contains('full'));
  addEventListener('resize', panoDraw);

  function mauShow() {
    const photo = mauSel.mode === 'photo', t = MAU.types[mauSel.type];
    $$('#mauMode button').forEach(b => b.classList.toggle('on', b.dataset.mode === mauSel.mode));
    $('#panoWrap').hidden = photo; $('#mauPhotos').hidden = !photo;
    if (photo) return panoFull(false);
    pano.gl = pano.gl || panoInit();
    if (!pano.gl) { mauSel.mode = 'photo'; $('#mauMode [data-mode=pano]').hidden = true; return mauShow(); }   // máy không có WebGL: chỉ xem ảnh
    if (pano.shown !== t.id + '/' + t.pano[mauSel.room][0]) panoRoom(mauSel.room); else panoDraw();
  }
  function mauType(i) {
    if (i !== mauSel.type) mauSel.room = 0;
    mauSel.type = i;
    const t = MAU.types[i];
    $$('#mauTypes button').forEach((b, k) => b.classList.toggle('on', k === i));
    $('#panoRooms').innerHTML = t.pano.map(([file, name]) => `<button title="${name}"><img src="${mauSrc(t, file + '-t')}" alt=""><span>${name}</span></button>`).join('');
    $$('#panoRooms button').forEach((b, k) => b.onclick = () => { panoTouch(); panoRoom(k); });
    $$('#panoRooms button').forEach((b, k) => b.classList.toggle('on', k === mauSel.room));
    $('#mauPhotos').innerHTML = t.photo.map(([file, name]) => `<button><img loading="lazy" src="${mauSrc(t, file + '-s')}" alt=""><span>${name}</span></button>`).join('');
    const list = t.photo.map(([file, name]) => [mauSrc(t, file), name]);
    $$('#mauPhotos button').forEach((b, k) => b.onclick = () => openGallery(list, k));
    $('#mauPhotos').scrollTop = 0;
    $('#mauNote').textContent = t.name + ' · ' + t.sub + '. ' + MAU.note;
    mauShow();
  }
  if (MAU) {
    $('#tabs [data-tab=mau]').hidden = false;
    if (matchMedia('(hover: none)').matches) $('#panoHint').textContent = 'Kéo để nhìn quanh · chụm hai ngón để phóng';
    $('#mauTypes').innerHTML = MAU.types.map(t => `<button><b>${t.name}</b><small>${t.sub.replace(' phòng ngủ', 'PN').replace('PN +', 'PN+').replace(' WC', 'WC')}</small></button>`).join('');
    $$('#mauTypes button').forEach((b, i) => b.onclick = () => mauType(i));
    $$('#mauMode button').forEach(b => b.onclick = () => { mauSel.mode = b.dataset.mode; mauShow(); });
  }

  /* ---------- Bảng loại sản phẩm ở mục Tổng thể ---------- */
  {
    const vn = n => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
    const range = a => { const lo = vn(Math.min(...a)), hi = vn(Math.max(...a)); return (lo === hi ? lo : lo + ' – ' + hi) + ' m²'; };
    const counts = P.labels.map(([id]) => towerCount(id));
    const office = counts.reduce((s, c) => s + c.office, 0);
    const rows = Object.keys(COLORS).map(kind => {
      const n = counts.reduce((s, c) => s + (c.types[kind] || 0), 0);
      const areas = Object.values(P.types).filter(t => t[0] === kind).map(t => t[1]);
      return n ? [COLORS[kind], kind === 'Studio' && n === office ? 'Officetel (studio)' : kind, n, range(areas)] : null;
    }).filter(Boolean);
    if (LOW) {
      const lots = LOW.blocks.flatMap(b => b.lots);
      rows.push(['', 'Nhà liền kề', lots.length, 'đất ' + range(lots.map(l => l.land))]);
    }
    const shops = Object.values(FL ? FL.levels : {}).flatMap(l => l.shops || []);
    if (shops.length) rows.push(['', 'Shophouse', shops.length, range(shops.map(s => s[1]))]);
    $('#hTypes').innerHTML = '<caption>Loại căn và diện tích</caption><tbody>'
      + rows.map(([c, name, n, area]) => `<tr><th><i style="background:${c || 'transparent'}"></i>${name}</th><td>${n.toLocaleString('vi-VN')} căn</td><td>${area}</td></tr>`).join('') + '</tbody>';
  }

  /* ---------- Chuyển mục ---------- */
  const trail = [];                            // các mục đã đi qua, để nút Back quay lại: { tab, n: số lớp đang mở lúc rời đi, card }
  let returning = false, depth = 0, undoing = false;
  // xem nắng: xoay cho Bắc ở trên, Đông bên phải như bản đồ; tắt nắng thì trả lại góc nhìn trước đó
  const SUN_VIEW = { dist: 540, pitch: rad(58), yaw: rad(P.xBearing + 180), tz: 25, tx: 0, ty: 0 };
  let beforeSun = null;
  function show(tab) {
    const was = state.tab;
    if (tab !== state.tab && !returning) trail.push({ tab: state.tab, n: layers().length, card });
    if (tab === 'home' && selected !== null) pick(null);     // ra Tổng thể là xem xong căn đó: lần sau vào Mặt bằng thấy mặt bằng, không còn bảng căn cũ
    state.tab = tab; stop(); card = null; level3d = 0; chosen = 0; setHot(null);
    if (focused) { focused = null; cancelAnimationFrame(flying); view.tx = view.ty = 0; view.tz = 25; view.dist = 430; view.pitch = rad(34); }
    markTower();
    $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === (tab === 'sun' ? 'home' : tab)));   // hướng nắng nằm trong Tổng thể
    markChips(view.dist >= FAR ? 'area' : tab === 'sun' ? 'sun' : 'site');
    $('#view3d').hidden = tab === 'plan' || tab === 'amen' || tab === 'mau';
    panoFull(false); $('#viewMau').hidden = tab !== 'mau';
    if (tab === 'mau') { mauType(mauWant >= 0 ? mauWant : Math.max(mauSel.type, 0)); mauWant = -1; }
    $('#viewAmen').hidden = tab !== 'amen';
    $('#viewer').hidden = true; $('#amCard').hidden = true; selectRoute(null);
    if (tab === 'amen') amOpen();
    $('#viewPlan').hidden = tab !== 'plan';
    if (tab === 'sun' && was !== 'sun') {
      beforeSun = view.dist < FAR ? { ...view } : { dist: 430, pitch: rad(34), yaw: rad(-62), tz: 25, tx: 0, ty: 0 };
      flyTo(SUN_VIEW, 'sun');
    } else if (was === 'sun' && tab !== 'sun') {
      cancelAnimationFrame(flying);
      if (tab === 'home') flyTo(beforeSun, 'site'); else Object.assign(view, beforeSun);
    }
    panels(view.dist >= FAR);
    $('#sunPanel').hidden = tab !== 'sun';
    if (tab === 'sun') sunText();
    if (tab === 'plan' && selected !== null) pick(selected);
    redraw();
  }
  $$('#tabs button').forEach(b => b.onclick = () => {
    show(b.dataset.tab);
    trail.length = 0; if (b.dataset.tab !== 'home') trail.push({ tab: 'home', n: 0 });   // bấm thanh mục: Back về Tổng thể rồi mới rời trang
  });
  $$('[data-go]').forEach(b => b.onclick = () => show(b.dataset.go));

  /* ---------- Nút Back của điện thoại và trình duyệt ---------- */
  // Mỗi lớp đang mở (ảnh, thẻ, bảng căn, mục vừa chuyển sang) ứng với một bước lịch sử: Back đóng lớp trên cùng, hết lớp mới rời trang
  function inArea() { return $('#scope button[data-scope=area]').classList.contains('on'); }
  function layers() {                          // lớp đang mở trong mục hiện tại, xếp từ dưới lên trên
    return [
      [state.tab === 'home' && inArea(), () => goScope('site')],
      [state.tab === 'home' && !!card && !inArea(), () => openTower(null)],
      [state.tab === 'plan' && selected !== null && !$('#planWrap').hidden, () => pick(null)],
      [state.tab === 'amen' && !$('#amCard').hidden, () => { $('#amCard').hidden = true; }],
      [$('#panoWrap').classList.contains('full'), () => panoFull(false)],
      [!$('#viewer').hidden, () => { $('#viewer').hidden = true; }],
    ].filter(l => l[0]).map(l => l[1]);
  }
  function goBack() {
    const t = trail.pop();
    returning = true; show(t.tab); returning = false;
    if (t.card && view.dist < FAR) openTower(t.card);       // đang xem tháp nào thì mở lại tháp đó
  }
  function sync() {                            // khớp số bước lịch sử với số lớp đang mở
    if (undoing) return;
    const n = trail.reduce((s, t) => s + 1 + t.n, 0) + layers().length;
    while (depth < n) history.pushState({ back: ++depth }, '');
    if (depth > n) { undoing = true; history.go(n - depth); }        // khách tự đóng bằng nút × thì bỏ bước thừa
  }
  for (const type of ['click', 'pointerup', 'keyup', 'change']) addEventListener(type, () => setTimeout(sync), true);
  let zoomed = 0;
  addEventListener('wheel', () => { clearTimeout(zoomed); zoomed = setTimeout(sync, 300); }, { capture: true, passive: true });
  addEventListener('popstate', e => {
    const d = (e.state && e.state.back) || 0;
    if (undoing) { undoing = false; depth = d; return sync(); }
    if (d > depth) { undoing = true; return history.go(depth - d); }          // nút Tiến: không mở lại
    let closed = 0;
    for (let k = depth - d; k > 0; k--, closed++) {
      const top = layers().pop();
      if (top) top(); else if (trail.length) goBack(); else break;
    }
    depth = d;
    if (!closed && !d) return history.back();   // không còn gì để đóng thì rời trang như bình thường
    sync();
  });

  if (gl) { compile(); build(); loadMaps(); addEventListener('resize', redraw); canvas.addEventListener('webglcontextrestored', () => { compile(); build(); loadMaps(); redraw(); }); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); redraw(); }
  else { $('#view3d .hint').textContent = 'Máy không hỗ trợ 3D. Vui lòng xem mục Mặt bằng.'; show('plan'); }
  const wanted = new URLSearchParams(location.search).get('mau');       // gửi khách đường dẫn thẳng tới nhà mẫu: ?mau=b
  if (wanted !== null && MAU) { mauWant = Math.max(0, MAU.types.findIndex(t => t.id === wanted)); show('mau'); }
  trail.length = 0;                            // mở trang bằng đường dẫn thẳng thì Back rời trang ngay
  window.__app = { pano, mauSel,  state, view, pick, show, selectRoute, openTower, towerCount, pickLot, setKind, amLevel, amPick, towerAt, sunHours, sunAt, units: PLAN.units };   // phục vụ kiểm thử
})();
