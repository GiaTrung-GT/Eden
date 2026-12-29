// Vị trí và kết nối. Đường: thuyết minh thiết kế cơ sở + bản đồ OpenStreetMap. Metro: báo chí, xem nguồn từng tuyến.
// Tiến độ metro thay đổi thường xuyên: kiểm lại trước mỗi đợt công bố và sửa "checked".
window.LOCATION = {
  checked: '23/12/2026',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=10.964351,106.733673',
  gate: [10.964829, 106.734923],          // cổng dự án trên đường An Phú 16: điểm bắt đầu các đường đi
  // trường, bệnh viện, chợ: [tên, vĩ độ, kinh độ, loại biểu tượng], toạ độ lấy từ OpenStreetMap (29/12/2026)
  // thêm hoặc sửa xong chạy  node tools/duong_di.js  để tính lại đường đi (ways.js)
  near: [
    ['Trường học', [
      ['THPT Lý Thái Tổ', 10.963216, 106.729012, 'school'],
      ['THCS Nguyễn Văn Trỗi', 10.956977, 106.739058, 'school'],
      ['Tiểu học An Phú', 10.955905, 106.739083, 'school'],
      ['Đại học Kinh tế – Kỹ thuật Bình Dương', 10.956697, 106.711633, 'uni'],
      ['Cao đẳng nghề Việt Nam – Singapore', 10.948349, 106.708522, 'uni']
    ]],
    ['Bệnh viện', [
      ['Bệnh viện Đa khoa Vạn Phúc 2', 10.979314, 106.739857, 'hospital'],
      ['Bệnh viện Đa khoa An Phú', 10.947515, 106.737167, 'hospital']
    ]],
    ['Chợ, mua sắm', [
      ['Chợ Phú Phong', 10.971624, 106.742113, 'market'],
      ['AEON Mall Bình Dương Canary', 10.932342, 106.711704, 'mall'],
      ['MM Mega Market Bình Dương', 10.963052, 106.687246, 'super']
    ]]
  ],
  // quãng đường bộ và thời gian theo OSRM (không tính kẹt xe), làm tròn
  trips: [
    ['Trung tâm TP.HCM (chợ Bến Thành)', '25 km', '30 phút'],
    ['Sân bay Tân Sơn Nhất', '24 km', '25 phút'],
    ['Thủ Dầu Một', '12,5 km', '15 phút'],
    ['Ga metro số 1 Suối Tiên', '19 km', '25 phút']
  ],
  roads: [
    { name: 'Đường An Phú 16', osm: [363255420, 613270404], text: 'Giáp phía Bắc và Đông, là mặt tiền và lối vào chính. Quy hoạch là đường KV AP01, lộ giới 17 m.' },
    { name: 'Đại lộ 52 m (quy hoạch)', line: [[-1063, 321], [1296, 393]], text: 'Theo quy hoạch chạy cạnh dự án, hiện chưa hình thành. Đoạn kéo dài trên bản đồ chỉ mang tính minh hoạ.' },
    { name: 'Từ Văn Phước → ĐT 743A', osm: ['Từ Văn Phước', 'Đường tỉnh 743A'], text: 'Khoảng 900 m về phía Đông. ĐT 743A đi hướng Đông Nam gặp Mỹ Phước – Tân Vạn, hướng Tây Bắc gặp Thủ Khoa Huân.' },
    { name: 'Lê Thị Trung', osm: ['Đường Lê Thị Trung', 'Lê Thị Trung'], text: 'Khoảng 600 m về phía Tây Nam, nối đường Thuận An Hòa.' },
    { name: 'Mỹ Phước – Tân Vạn', osm: ['Mỹ Phước - Tân Vạn', 'Đường Mỹ Phước - Tân Vạn'], text: 'Khoảng 1,2 km về phía Tây Nam. Đi Tân Vạn (hướng Đông Nam) hoặc Mỹ Phước, Bàu Bàng (hướng Tây Bắc).' },
    { name: 'Đại lộ Bình Dương (QL 13)', osm: ['Đại lộ Bình Dương', 'Cầu vượt Quốc lộ 13'], text: 'Cách khoảng 3,4 km về phía Tây Nam. Đi trung tâm TP.HCM (hướng Nam) hoặc Thủ Dầu Một (hướng Tây Bắc).' }
  ],
  metro: [
    {
      osm: 'Suối Tiên - Thành phố mới Bình Dương', color: '#d63a6a', label: 'Metro số 1 nối dài (dự kiến)', labelAt: 2600,
      title: 'Metro số 1 nối dài: TP mới Bình Dương – Suối Tiên',
      points: [
        'Dài khoảng 30,7 km, 19 ga trên cao; qua phường An Phú dọc đường Mỹ Phước – Tân Vạn.',
        'Ga S10 dự kiến cách dự án khoảng 1,1 km (đường chim bay).',
        'Phường An Phú đã công bố kế hoạch thu hồi đất (11/2026).',
        'Dự kiến hoàn thành năm 2030. Mốc khởi công từng công bố là 12/2026; ngày 16/12/2026, lãnh đạo TP.HCM nêu mục tiêu khởi công 5 tuyến metro trong năm 2027.'
      ],
      sources: [
        ['CafeLand, 04/11/2026', 'https://cafeland.vn/tin-tuc/huong-tuyen-vi-tri-19-ga-metro-thanh-pho-moi-binh-duong-suoi-tien-di-qua-loat-khu-do-thi-va-dat-quy-hoach-tod-156499.html'],
        ['SGGP, 24/11/2026', 'https://www.sggp.org.vn/phuong-an-phu-cong-bo-ke-hoach-thu-hoi-dat-lam-tuyen-metro-so-1-post883359.html'],
        ['Dân trí, 16/12/2026', 'https://dantri.com.vn/thoi-su/chu-tich-le-quoc-phong-tphcm-quyet-tam-khoi-cong-5-tuyen-metro-nam-2027-20261216171726303.htm']
      ]
    },
    {
      osm: 'Thủ Dầu Một - Tao Đàn', color: '#7b4fc9', label: 'Metro Thủ Dầu Một (dự kiến)', labelAt: 5200, labelSouth: true,
      title: 'Metro Thủ Dầu Một – TP.HCM',
      points: [
        'Dài khoảng 33,2 km, 24 ga, từ Thủ Dầu Một đến ga Tao Đàn; đi theo đại lộ Bình Dương.',
        'Cách dự án khoảng 3,4 km về phía Tây Nam (đường chim bay).',
        'Đã được chấp thuận phương án tuyến (10/2026); dự kiến hoàn thành năm 2030.'
      ],
      sources: [
        ['Tuổi Trẻ, 05/10/2026', 'https://tuoitre.vn/tphcm-duyet-huong-tuyen-metro-so-2-tp-thu-dau-mot-tphcm-dai-33km-100261005162448354.htm'],
        ['Tạp chí Kinh tế - Tài chính, 30/11/2026', 'https://tapchikinhtetaichinh.vn/tp-ho-chi-minh-du-kien-khoi-cong-5-tuyen-metro-trong-thang-12-2026-174042.html']
      ]
    }
  ],
  note: 'Khoảng cách là ước tính. Hướng tuyến metro trên bản đồ theo OpenStreetMap, gần đúng; tuyến, ga và tiến độ có thể thay đổi.'
};
