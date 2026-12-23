// Tiện ích nội khu. "at" là vị trí ghim theo toạ độ trang bản vẽ rộng 2296; "box" là vùng đã cắt làm ảnh sơ đồ.
// Tầng 4: "at" và "box" theo điểm ảnh của am/plan-4.jpg; diện tích theo thiết kế cơ sở.
// Khu ngoài trời tầng 1 và 5: danh sách theo thiết kế cơ sở cảnh quan ONG&ONG 08/2026 (không ghi diện tích).
// Riêng ảnh sơ đồ tầng 1 (am/plan-1.jpg) là mặt bằng phối màu trang 23 của hồ sơ ý tưởng (bản cũ hơn). Nhà trẻ, sinh hoạt cộng đồng, thương mại: thuyết minh thiết kế cơ sở 10/2026.
window.AMENITIES = {
  levels: [
    { name: 'Tầng 1 · Sân vườn', image: 'am/plan-1.jpg', box: [0, 0, 2000, 1233], items: [
      { name: 'Lối vào dự án', photo: 'tk-loivao', note: '', at: [1732, 885] },
      { name: 'Cổng chào, nhà bảo vệ', photo: 'pc-cong', note: '', at: [1688, 1035] },
      { name: 'Đồi cây xanh, bảng tên dự án', photo: 'tk-doicay', note: '', at: [1841, 1153] },
      { name: 'Đồi hoa lối vào', note: '', at: [1303, 937] },
      { name: 'Bãi cỏ trung tâm', photo: 'pc-baico', note: '', at: [1173, 865] },
      { name: 'Khu thể dục ngoài trời', photo: 'tk-theduc', note: '', at: [1042, 878] },
      { name: 'Cầu thang Bồng Bềnh', photo: 'pc-cauthang', note: 'Nối tầng 1 và tầng 4', at: [982, 865] },
      { name: 'Góc đợi giao hàng', note: '', at: [903, 924] },
      { name: 'Khu ngồi thư giãn', photo: 'tk-thugian', note: '', at: [1299, 837] },
      { name: 'Sân chơi cát', photo: 'tk-catsan', note: '', at: [1243, 767] },
      { name: 'Mê cung lá tre', photo: 'pc-mecung', note: '', at: [1105, 767] },
      { name: 'Khu trò chơi dân gian', photo: 'pc-trochoi', note: '', at: [1128, 657] },
      { name: 'Sàn thiền, yoga', photo: 'tk-yoga', note: '', at: [960, 711] },
      { name: 'Sàn đọc sách ngoài trời', photo: 'tk-docsach', note: '', at: [884, 710] },
      { name: 'Góc làm việc ngoài trời', photo: 'tk-lamviec', note: '', at: [884, 647] },
      { name: 'Quảng trường trung tâm', photo: 'pc-quangtruong', note: '', at: [998, 601] },
      { name: 'Bậc ngồi khán đài', photo: 'pc-khandai', note: '', at: [997, 521] },
      { name: 'Đường dốc lên đồi', note: '', at: [900, 601] },
      { name: 'Khu BBQ trên đồi', note: '', at: [900, 472] },
      { name: 'Sân bóng rổ Fraction Ball', photo: 'tk-bongro', note: '', at: [1105, 308] },
      { name: 'Góc ngồi đợi xe', note: '', at: [1551, 937] },
      { name: 'Vườn hoa sắc màu', note: '', at: [467, 924] },
      { name: 'Sân tennis', note: '', at: [388, 865] },
      { name: 'Sân chơi trẻ em ngoài trời', note: '', at: [388, 299] },
      { name: 'Góc thú cưng', note: '', at: [827, 53] },
      { name: 'Vườn rau cộng đồng', note: '', at: [264, 192] },
      { name: 'Sân pickleball', note: '', at: [602, 93] },
      { name: 'Trạm sạc xe điện ngoài trời', note: '', at: [827, 93] },
      { name: 'Điểm hoá vàng', note: '', at: [914, 47] },
      { name: 'Nhà trẻ', note: 'Tầng 1–2, khoảng 2.371,9 m²', at: [529, 233] },
      { name: 'Sinh hoạt cộng đồng', note: 'Tầng 1 và 4, khoảng 1.713,7 m²', at: [529, 839] },
      { name: 'Thương mại dịch vụ', photo: 'khoide', note: '13 căn tại tầng 1', at: [1353, 570] }
    ] },
    { name: 'Tầng 4 · Trong nhà', image: 'am/plan-4.jpg', box: [0, 0, 1400, 1384], items: [
      { name: 'Khu vui chơi trẻ em', note: 'Khoảng 155 m²', at: [262, 160] },
      { name: 'Phòng golf 3D', note: 'Khoảng 55 m²', at: [408, 325] },
      { name: 'Phòng karaoke', note: 'Khoảng 60 m²', at: [488, 418] },
      { name: 'Phòng tiệc', note: 'Khoảng 118 m²', at: [597, 548] },
      { name: 'Bóng bàn, bi-a, bi lắc', note: 'Khoảng 121 m²', at: [759, 728] },
      { name: 'Gym, boxing', note: '2 phòng liền nhau, khoảng 70 m² và 144 m²', at: [1011, 1018] },
      { name: 'Yoga, pilates', note: 'Khoảng 143 m²', at: [1216, 1250] },
      { name: 'Phòng tập nhảy', note: 'Khoảng 29 m²', at: [1045, 1305] },
      { name: 'Xông hơi (sauna), tủ khoá, WC', note: 'Khoảng 133 m²', at: [940, 1180] },
      { name: 'Thiền, ghế massage', note: 'Khoảng 113 m²', at: [404, 563] },
      { name: 'Trà đạo, đọc sách', note: 'Khoảng 112 m²', at: [558, 741] }
    ] },
    { name: 'Tầng 5 · Hồ bơi', image: 'am/plan-5.jpg', box: [0, 0, 1600, 1287], items: [
      { name: 'Hồ bơi suối vô cực', photo: 'pc-hoboi', note: 'Sâu 1,2 m', at: [887, 757] },
      { name: 'Hồ bơi trẻ em và sân chơi nước', photo: 'tk-hotreem', note: '', at: [887, 386] },
      { name: 'Sàn hồ bơi', photo: 'pc-sanhoboi', note: '', at: [591, 576] },
      { name: 'Khu ngồi sục jacuzzi', note: '', at: [591, 684] },
      { name: 'Vườn thiền', photo: 'tk-yoga', note: '', at: [410, 684] },
      { name: 'Vườn yoga', photo: 'tk-yoga', note: '', at: [410, 817] },
      { name: 'Khu vui chơi, thể dục nhiều lứa tuổi', photo: 'pc-vuichoi', note: '', at: [164, 757] },
      { name: 'Khu ngồi thư giãn', photo: 'tk-ghengoi', note: '', at: [85, 684] },
      { name: 'Khu tắm tráng', note: '', at: [591, 376] },
      { name: 'Lối lên phòng thay đồ', note: 'Tủ khoá, nam và nữ', at: [616, 244] },
      { name: 'Cầu đi bộ lá tre', photo: 'pc-caudibo', note: '', at: [887, 468] },
      { name: 'Khu làm việc ngoài trời', note: '', at: [1328, 385] },
      { name: 'Vườn đọc sách', note: '', at: [1557, 355] },
      { name: 'Thang bộ xuống tầng 4', note: '', at: [993, 1203] },
      { name: 'Khu thuỷ liệu', note: '', at: [1495, 221] },
      { name: 'Sân chơi nước', photo: 'pc-caudibo', note: '', at: [1091, 468] },
      { name: 'Khu làm việc chung trong nhà', note: 'Dãy tháp P1', at: [1538, 586] }
    ] }
  ],
  // ảnh lớn am/<file>.jpg, ảnh nhỏ am/<file>-nho.jpg; "level": chỉ hiện ở sơ đồ đó (không ghi thì hiện ở mọi sơ đồ)
  // ảnh pc-*: phối cảnh trong hồ sơ ý tưởng cảnh quan (bản cũ hơn sơ đồ)
  // ảnh tk-*: ảnh tham khảo của công trình khác (cũng lấy từ hồ sơ ý tưởng), web tự gắn nhãn "ảnh tham khảo"
  photos: [
    { file: 'pc-tongthe', name: 'Toàn cảnh sân vườn trung tâm', level: 0 },
    { file: 'pc-cong', name: 'Cổng vào dự án', level: 0 },
    { file: 'pc-khandai', name: 'Quảng trường và bậc ngồi khán đài', level: 0 },
    { file: 'pc-quangtruong', name: 'Quảng trường trung tâm', level: 0 },
    { file: 'pc-baico', name: 'Vườn quanh bãi cỏ trung tâm', level: 0 },
    { file: 'pc-mecung', name: 'Mê cung lá tre', level: 0 },
    { file: 'pc-trochoi', name: 'Khu trò chơi dân gian', level: 0 },
    { file: 'pc-cauthang', name: 'Cầu thang Bồng Bềnh', level: 0 },
    { file: 'pc-hoboi', name: 'Hồ bơi suối vô cực', level: 2 },
    { file: 'pc-vocuc', name: 'Mép tràn vô cực', level: 2 },
    { file: 'pc-sanhoboi', name: 'Sàn hồ bơi', level: 2 },
    { file: 'pc-caudibo', name: 'Cầu đi bộ và sân chơi nước', level: 2 },
    { file: 'pc-vuichoi', name: 'Khu vui chơi, thể dục', level: 2 },
    { file: 'pc-toancanh', name: 'Toàn cảnh sân vườn hai tầng' },
    { file: 'santrong', name: 'Sân vườn trong' },
    { file: 'khoide', name: 'Phố thương mại khối đế' },
    { file: 'tongthe', name: 'Toàn cảnh khu chung cư' },
    { file: 'lienke-goc', name: 'Dãy nhà liền kề' },
    { file: 'lienke-tren', name: 'Nhà liền kề nhìn từ trên' }
  ],
  note: 'Sơ đồ tầng 1 theo phương án ý tưởng cảnh quan, các tầng khác theo hồ sơ thiết kế cơ sở; thiết kế có thể điều chỉnh khi triển khai. Màu sắc, cây xanh và ảnh phối cảnh chỉ mang tính minh hoạ. Ảnh có nhãn “Tham khảo” chụp từ công trình khác, chỉ để gợi ý không gian.'
};
