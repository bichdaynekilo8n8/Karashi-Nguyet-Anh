KARASHI • NGUYỆT ẢNH — MÃ NGUỒN GAME

1. Giải nén ZIP.
2. Mở dist/index.html bằng Chrome hoặc Edge.
3. Nếu muốn chạy qua localhost hoặc trình duyệt hạn chế lưu tiến độ khi mở file trực tiếp:
   Mở PowerShell trong thư mục đã giải nén, chạy:
     py -m http.server 8000 --directory dist
   Sau đó mở http://localhost:8000. Cách này cần có Python.

Game dùng HTML, CSS, JavaScript và SVG, không cần npm hay database.
Tiến độ bản tải về lưu trong trình duyệt và không tự đồng bộ với bản online.

A/D: di chuyển | W hoặc Space: nhảy | J: chém | K: lướt
L: tuyệt kỹ | Esc: tạm dừng. Có nút cảm ứng trên điện thoại.
Nếu đã cài Node.js, chạy node tests.cjs trong thư mục giải nén để kiểm thử.
