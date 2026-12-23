// Chi tiết dựng khối trên mô hình 3D: bậc khán đài, lối bậc lên đồi BBQ, mặt đứng khối đế sau quảng trường.
// Bậc, sàn BBQ, cọ, ô che hiện cả trên mô hình SketchUp (file đó không có). Mục có simple: true chỉ dùng cho
// khối đơn giản, vì mô hình SketchUp đã có mặt đứng thật.
// Theo phối cảnh trong hồ sơ ý tưởng cảnh quan; kích thước ước lượng từ mặt bằng, chỉ để minh hoạ.
(function () {
  const out = [], C = [-153.1, 235.2];                       // tâm quảng trường
  const at = (r, deg) => [C[0] + r * Math.cos(deg * Math.PI / 180), C[1] + r * Math.sin(deg * Math.PI / 180)];
  const arc = (r, a0, a1, k = 10) => Array.from({ length: k + 1 }, (_, i) => at(r, a0 + (a1 - a0) * i / k));
  const band = (r0, r1, a0, a1) => arc(r0, a0, a1).concat(arc(r1, a0, a1).reverse());
  const slab = (p, z1, wall, top, z0 = 0, simple = false) => out.push({ type: 'slab', p, z0, z1, wall, top, simple });

  // năm bậc ngồi cong, mỗi bậc có ghế đá và dải cỏ; chừa lối bậc ở giữa (góc 116–126 độ)
  const R = 10.8, STEP = 1.2, RISE = 0.45;
  for (let i = 0; i < 5; i++) {
    const r = R + i * STEP, z = RISE * (i + 1);
    for (const [a0, a1] of [[76, 116], [126, 162]]) {
      slab(band(r, r + 0.55, a0, a1), z, '#d6d2c8', '#e8e5dd');
      slab(band(r + 0.55, r + STEP, a0, a1), z - 0.06, '#b9b4a8', '#7fae58');
    }
  }
  for (let i = 0; i < 10; i++) slab(band(R + i * STEP / 2, R + (i + 1) * STEP / 2, 116, 126), RISE * (i + 1) / 2, '#cfcabe', i % 2 ? '#f1eee6' : '#ddd9cf');

  // sàn BBQ trên đỉnh đồi
  const top = R + 5 * STEP, H = 5 * RISE;
  slab([[-171.9, 255.8], [-158, 256.2]].concat(arc(top, 100, 150), [[-171.9, 243.6]]), H, '#c9c2b2', '#c08b5c');
  for (const [x, y, w, d] of [[-166, 254.2, 4.2, 1.5], [-169.6, 249.4, 1.5, 3.4], [-161.6, 254.2, 2.6, 1.5]])
    slab([[x - w / 2, y - d / 2], [x + w / 2, y - d / 2], [x + w / 2, y + d / 2], [x - w / 2, y + d / 2]], H + 0.8, '#7a5436', '#d9c49a', H);
  for (const [x, y] of [[-169.2, 253.2], [-163.6, 253], [-168.4, 246.4]]) out.push({ type: 'umbrella', x, y, z: H });

  // cọ quanh khán đài
  for (const [r, a, z] of [[18, 80, 0], [17.8, 93, H], [17.6, 148, H], [17.6, 166, 0], [13.6, 70, 0], [13.6, 169, 0]]) {
    const [x, y] = at(r, a); out.push({ type: 'palm', x, y, z, h: 6.5 });
  }

  // mặt đứng khối đế sau khán đài: bồn cây mỗi tầng
  const Y = 257.6, X0 = -173.2, X1 = -149.2;
  for (const z of [4.6, 8.9, 13.2]) {
    slab([[X0, Y - 0.9], [X1, Y - 0.9], [X1, Y], [X0, Y]], z + 0.55, '#f7f5ef', '#6f9c48', z - 0.1, true);
    for (let x = X0 + 1; x < X1 - 1; x += 2.6)
      slab([[x, Y - 1.05], [x + 1.5, Y - 1.05], [x + 1.5, Y - 0.6], [x, Y - 0.6]], z + 1.05, '#5d8c3e', '#7fae58', z + 0.5, true);
  }

  window.PROJECT.buildings.decor = out;
})();
