# 2.0 · Bản thử nghiệm 14/12/2026

Nền gốc b3feedd, ba màn Canvas 2D có mã đọc được. Giữ nguyên các màn, nhân vật, kết thúc và khóa lưu 1.0. Nội dung phụ là thử thách gameplay. Không có dữ liệu ARC bổ sung trong repo. Chưa push hoặc triển khai production.

## Đã kiểm tra

- Build ngoại tuyến, 9 tổ hợp màn và độ khó cũ, 12 thử thách ở Dễ, sát thương theo khung, đệm đòn, né và phản đòn, tiêu hao, giới hạn sân, phục hồi bản lưu hỏng, chuyển dữ liệu cũ, checkpoint giữa trận và chống trả thưởng hai lần trong cùng lượt.
- Mô phỏng DOM/Canvas kiểm tra menu, phím, đổi hồ sơ, thay kích thước, mất focus, dừng, tiếp tục, thua và luyện tập. Kiểm tra giao thức với phản hồi giả lập riêng trong test cho đăng nhập, xung đột, làm mới phiên, lỗi mạng và đăng xuất.
- Node 24, 500 trận × 300 bước. Trung vị ba lần sau làm nóng là 76 ms ở bản gốc, 189 ms ở bản mở rộng trước tối ưu, 122 ms sau tối ưu. Đã giảm cấp phát mảng, giới hạn hiệu ứng và bỏ cập nhật bộ đếm bằng 0. Bản mới còn tốn CPU hơn bản gốc. Số đo loại trừ vẽ, âm thanh, DOM và mạng.

## Cần xác minh hoặc tiếp tục

- Chưa chạy trình duyệt hiển thị thật, đo FPS, kiểm tra bố cục, tay cầm, cảm ứng, âm thanh, chơi dài hoặc cân bằng Ác mộng. Trình duyệt cục bộ thiếu binary, trình duyệt từ xa không tới localhost. Kiểm tra ưu tiên màn hình nhỏ, chuyển nền và khôi phục.
- Chưa chạy SQL, Auth, RLS và đồng bộ liên thiết bị trên Supabase. Cần dự án thử với 2 tài khoản. Kiểm tra hợp đồng HTTP không thay thế thử nghiệm tích hợp. Chiến đấu và kinh tế vẫn tính ở client, chưa có xác minh phần thưởng phía server.
- Giữ sân ngang và phong cách SVG/Canvas. Hiệu ứng, âm thanh tổng hợp và tạo hình mới chỉ là một phần định hướng đồ họa. Chưa có đầy đủ chuyển động chết, thế giới liên thông, sự kiện ngẫu nhiên, tuyến ARC mở rộng, nhiều boss độc lập, AI tìm đường địa hình, bộ trang bị có độ hiếm, kéo thả, pooling toàn bộ hoặc chế độ nhiều người. Mini map dạng thanh vị trí trên màn hình lớn. Phím tắt chính đổi được, chuột và tay cầm theo sơ đồ cố định.
