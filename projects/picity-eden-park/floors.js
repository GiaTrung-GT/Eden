// Mặt bằng tầng 1-5.
// Tầng 1-4: ảnh theo hồ sơ ý tưởng HPA 18/09/2026 (fl/<tầng>.jpg); mã và diện tích shophouse theo thiết kế cơ sở 10/2026.
// Tầng 5: dùng nét tầng điển hình, mã căn theo bản vẽ tầng 5 trong thiết kế cơ sở.
(function () {
  const PINK = '#d9afd3', ORANGE = '#f8b490', YELLOW = '#f8f5ab', LILAC = '#cfcde8', CREAM = '#f3f3da';
  // chú thích phải có đủ mọi màu trên ảnh. Trong một khu đỗ xe: màu đậm là xe máy, màu nhạt là ô tô và lối đi
  const half = (dark, light) => `linear-gradient(135deg,${dark} 50%,${light} 50%)`;
  const zone1 = [half('#ebe8bb', '#f4f4dc'), 'Zone 1: đỗ xe phía tháp P2'];
  const ramp = ['#8c8c8c', 'Dốc xe lên xuống'];
  const core = ['#fff', 'Thang máy, thang bộ, sảnh'];
  const garden = ['radial-gradient(#7ea877 1px,#f4faf2 1.5px) 0 0/4px 4px', 'Sân vườn, cây xanh'];
  const shades = 'Trong khu đỗ xe: màu đậm là chỗ để xe máy, màu nhạt là chỗ để ô tô và lối đi.';

  // [mã, diện tích m², vị trí ghim theo % ảnh]
  const shophouses = [
    ['01.01', 98.49, 59.7, 37.1], ['01.02', 60.57, 68.7, 50.4], ['01.03', 51.61, 70.9, 54.5], ['01.04', 69.38, 73.8, 58.7],
    ['01.05', 51.58, 76.4, 63.2], ['01.06', 69.91, 79.0, 67.2], ['01.07', 98.62, 88.3, 82.6], ['01.08', 68.29, 83.6, 86.6],
    ['01.09', 68.43, 80.4, 82.3], ['01.10', 48.20, 72.4, 68.3], ['01.11', 65.30, 69.4, 64.5], ['01.12', 48.68, 67.2, 60.6],
    ['01.13', 49.40, 64.8, 57.1]
  ];

  // tầng 5: số căn tầng điển hình -> mã căn trên bản vẽ tầng 5 (căn không có trong bảng thì tầng 5 không bố trí căn hộ)
  const two = n => String(n).padStart(2, '0');
  const run = (from, to, shift) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, two(from + i + shift)]));
  const list = (from, codes) => Object.fromEntries(codes.map((c, i) => [from + i, c]));

  window.FLOORPLANS = {
    ratio: 1800 / 1325,
    levels: {
      1: {
        short: 'Shophouse', title: 'Shophouse, sảnh cư dân, chỗ đỗ xe', img: 'fl/1.jpg',
        legend: [[YELLOW, 'Shophouse (ghi trên hình là TMDV)'], [ORANGE, 'Nhà trẻ'], [PINK, 'Sinh hoạt cộng đồng'], [LILAC, 'Kỹ thuật, ban quản lý'], [CREAM, 'Chỗ đỗ ô tô'], ['#e0d7ce', 'Chỗ để xe máy'], ramp, garden, core],
        items: ['Sảnh căn hộ: tháp P1.1, P2, P3', 'Sảnh officetel: tháp P1.2', 'Sảnh và phòng vận động của nhà trẻ'],
        shops: shophouses,
        note: 'Diện tích shophouse trong danh sách theo thiết kế cơ sở (10/2026); số ghi trên hình theo hồ sơ ý tưởng (09/2026), chênh dưới 2 m². Sân vườn và tiện ích ngoài trời xem ở mục Tiện ích.'
      },
      2: {
        short: 'Nhà trẻ', title: 'Nhà trẻ và chỗ đỗ xe', img: 'fl/2.jpg',
        legend: [
          [ORANGE, 'Nhà trẻ'],
          zone1,
          ['#e8b6b9', 'Zone 2: đỗ xe phía tháp P1'],
          ramp,
          ['repeating-linear-gradient(90deg,#999 0 1px,#eee 1px 3px)', 'Kỹ thuật điều hoà (KT ĐH)'],
          core
        ],
        note: shades + ' Diện tích ghi trên hình theo hồ sơ ý tưởng (09/2026), có thể chênh so với thiết kế cơ sở.',
        items: ['Nhà trẻ: phòng học và khu phụ trợ, phía tháp P2 – P3, khoảng 2.081,2 m²', 'Chỗ đỗ xe chia hai khu (Zone 1, Zone 2)']
      },
      3: {
        short: 'Đỗ xe', title: 'Chỗ đỗ xe', img: 'fl/3.jpg',
        legend: [
          zone1,
          [half('#e8b6b9', '#f4e0df'), 'Zone 2: đỗ xe phía tháp P3'],
          ['#c8d6e0', 'Zone 3: đỗ xe phía tháp P1'],
          ramp,
          core
        ],
        note: shades + ' Diện tích ghi trên hình theo hồ sơ ý tưởng (09/2026), có thể chênh so với thiết kế cơ sở.',
        items: ['Toàn tầng dành cho đỗ xe, chia ba khu']
      },
      4: {
        short: 'Sinh hoạt cộng đồng', title: 'Phòng sinh hoạt cộng đồng và chỗ đỗ xe', img: 'fl/4.jpg', note: shades + ' Diện tích ghi trên hình theo hồ sơ ý tưởng (09/2026); diện tích phòng theo thiết kế cơ sở xem ở mục Tiện ích.',
        legend: [
          [PINK, 'Phòng sinh hoạt cộng đồng (tháp P1)'],
          zone1,
          [half('#e8b6b9', '#f4e0df'), 'Zone 2: đỗ xe phía tháp P3'],
          garden,
          ramp,
          core
        ],
        items: ['Khu vui chơi trẻ em', '3D golf', 'Karaoke', 'Phòng tiệc', 'Bóng bàn, bi-a, foosball', 'Gym, boxing', 'Yoga, pilates',
          'Dance', 'Sauna', 'Thiền, massage', 'Trà đạo, đọc sách', 'Sân vườn cạnh tháp P2', 'Phòng kỹ thuật hồ bơi (KT Bể bơi)']
      }
    },
    apartment: {
      5: {
        note: 'Tầng 5 cùng cao độ sân vườn và hồ bơi (xem mục Tiện ích).',
        codes: {
          P3: run(1, 21, 0),
          P2: run(2, 24, -1),
          'P1.1': { 1: '01', 3: '02', ...list(4, ['03', '04', '05', '06', '07', '08', '09', '10', '11', '12A', '12B', '14']) },
          'P1.2': list(6, ['01', '02', '03', '04', '05', '06', '07A', '07B'])
        },
        // chỗ không phải căn hộ: [tháp, các số căn tầng điển hình, tên]
        areas: [['P3', [22, 23], 'Thay đồ hồ bơi'], ['P3', [24], 'Sảnh'], ['P2', [1], 'Sảnh'], ['P1.1', [2], 'Sảnh'],
          ['P1.2', [1, 2, 3, 4, 5], 'Làm việc chung'], ['P1.2', [14, 15], 'Phòng họp']]
      }
    }
  };
})();
