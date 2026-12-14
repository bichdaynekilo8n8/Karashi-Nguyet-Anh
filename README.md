# Karashi – Nguyệt Ảnh 2.0

Sản xuất bởi **Jiko Vortex**
© 2026 Jiko Vortex. All rights reserved.

## Chơi ngay

Giải nén trọn gói rồi mở `dist/index.html` bằng Chrome hoặc Edge. Bản khách hoạt động ngoại tuyến. Để giữ cùng địa chỉ lưu và dùng Cloud Save, nên chạy máy chủ từ thư mục đã giải nén bằng PowerShell.

```powershell
py -m http.server 8000 --directory dist
```

Mở http://localhost:8000. Giữ nguyên địa chỉ, cổng và hồ sơ trình duyệt khi quay lại. Chơi qua file và localhost có thể dùng hai vùng lưu khác nhau.

**Hành trình** cho phép chọn độ khó và dịch chuyển đến màn đã mở. Chọn **Thử thách & nhiệm vụ** để luyện tập, khám phá, đấu trường, sinh tồn, vào hầm, Boss Rush, New Game+ hoặc nhận nhiệm vụ D–S. Các trận phụ dùng thiết lập gameplay riêng, không bổ sung ARC chính thức. New Game+ là chuỗi năm đợt giữ nguyên nhân vật.

| Thao tác | Mặc định |
|---|---|
| Di chuyển, nhảy, chạy | A/D, W, Shift hoặc các phím mũi tên tương ứng |
| Liên kích, đòn nặng | Chuột trái hoặc J, H |
| Đỡ, phản đòn | Chuột phải hoặc S sát thời điểm bị đánh, sau đó đánh lại |
| Lướt, chuyển mục tiêu | Space, Tab |
| Nguyệt quang, Hỏa ấn, Tĩnh tâm, Lôi chấn | Q/E/R/F |
| Nguyệt Trảm khi đủ nội lực | T hoặc L |
| Dùng nhanh, túi đồ, tu luyện, chọn màn | 1–4, I, K, M |
| Tạm dừng | Esc hoặc P |

Đổi phím trong Cài đặt. Cảm ứng hỗ trợ di chuyển, đánh, đỡ, lướt, nhảy và kỹ năng. Tay cầm chuẩn dùng cần trái, A/B/X/Y và nút vai. Mở Nhân vật khi đã kết thúc trận để mua, rèn, nâng cấp hoặc nhận thưởng. Thể lực màu xanh lá, chakra màu tím.

## Lưu tiến trình

Hồ sơ có ba ô. Ô 1 nhập tiến trình từ `karashi.luna.1` trên cùng origin và giữ nguyên khóa cũ. Bản mới ghi theo ô mỗi 10 giây trong trận, khi chuyển đợt, tạm dừng, rời trang hoặc kết thúc. Mỗi ô có một bản sao gần nhất. Nếu bản chính hỏng và bản sao hợp lệ, game đọc bản sao. Chế độ riêng tư hoặc chặn lưu trữ có thể làm mất tiến trình. Đổi máy cần đồng bộ trước.

## Supabase tùy chọn

1. Dùng dự án Supabase mới. Chạy `supabase/migrations/001_luna.sql` một lần trong SQL Editor. Bật đăng nhập email và mật khẩu. Đặt Site URL đúng địa chỉ game, ví dụ http://localhost:8000/ khi thử cục bộ. Luồng xác nhận và khôi phục sử dụng URL fragment mặc định của implicit flow.
2. Dùng Node.js 22 trở lên. Sao chép `.env.example` thành `.env`. Điền SUPABASE_URL dạng https://PROJECT.supabase.co và SUPABASE_PUBLISHABLE_KEY dạng sb_publishable_… Chỉ dùng khóa công khai. Chạy `node build.cjs` để tạo dist/config.js. Không cần npm install.
3. Chạy máy chủ như trên. Vào Hồ sơ → Tài khoản & đồng bộ. Đăng ký, xác nhận email nếu được yêu cầu rồi đăng nhập. Lần đầu chọn Lưu lên đám mây. Khi đổi máy, chọn đúng ô và tải từ đám mây. Muốn giữ đồng thời hai bản, dùng ô khác cho hồ sơ mới trước khi có xung đột.
4. Sau lần tải hoặc lưu cloud thành công, game tự gửi các bản lưu tiếp theo trong phiên hiện tại. Khi tải lại trang, chuyển ô hoặc gặp lỗi, liên kết lại bằng cách tải hoặc so sánh trước khi ghi. Thao tác tải thay thế tiến trình trên máy sau xác nhận. Có thể dùng So sánh với đám mây để chọn bản máy. Đăng xuất không xóa bản lưu cục bộ trên máy dùng chung.
5. Kiểm thử trên dự án tạm có hai tài khoản mới và ô 3 trống bằng `supabase/tests/slots.sql`. Script dùng giao dịch rồi rollback. Kiểm tra email khôi phục, mất mạng và xung đột giữa hai trình duyệt trước khi phát hành.
6. Khi triển khai, đặt đúng Site URL HTTPS rồi xuất bản riêng nội dung dist sau bước build. Không xuất bản .env. Nếu không cấu hình, build tạo bản khách.

RPC save_game dùng auth.uid(), số phiên bản và một giao dịch để lưu snapshot cùng dữ liệu quan hệ. Người chơi không thể ghi trực tiếp vào các bảng qua role authenticated theo migration. Chỉ dùng cho chơi đơn. XP, bạc, vật phẩm do game phía máy khách tính. Ràng buộc miền giá trị không xác thực nguồn gốc phần thưởng. Bảng xếp hạng chưa nhận điểm từ client.

## Kiểm tra

```sh
node build.cjs
node tests.cjs
node test-extra.cjs
node test-ui.cjs
node test-cloud.cjs
node benchmark.cjs
```

Mã nguồn HTML/CSS/JS trong dist có thể sửa trực tiếp. world.js quản lý nội dung, engine.js mô phỏng vật lý và chiến đấu, art.js vẽ Canvas, audio.js tạo nhạc, input.js ánh xạ nút, storage.js và cloud.js xử lý lưu, app.js nối các màn hình và vòng lặp. Xem UPGRADE_STATUS.md để biết phạm vi đã thử.
