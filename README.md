# Lịch thủ thuật theo khoa

## Chạy thử trên máy (cần Docker)
    docker compose up
Mở http://localhost:3000. Đổi ADMIN_PASSWORD và JWT_SECRET trong docker-compose.yml trước khi dùng thật.

## Đưa lên mạng để gửi link (Render)
1. Đẩy thư mục này lên một repo GitHub (không đẩy node_modules).
2. Render → New → Blueprint → chọn repo; Render đọc render.yaml và tạo web service cùng PostgreSQL.
3. Nhập ADMIN_PASSWORD khi được hỏi. Xong, Render cấp đường link dạng https://lich-thu-thuat.onrender.com để gửi cho mọi người.

## Tài khoản
- admin / mật khẩu đặt ở ADMIN_PASSWORD (mặc định admin123 nếu không đặt)
- Khoa mẫu: phcn / phcn123, yhct / yhct123. Hãy tạo tài khoản mới trong mục Tài khoản rồi xóa tài khoản mẫu.

## Kiểm thử
    node test/sim.js        # 36 kịch bản mô phỏng bệnh nhân (không cần cơ sở dữ liệu)
Luôn mở trang qua địa chỉ máy chủ (http://localhost:3000 hoặc link Render), không mở trực tiếp file index.html.

## Sao lưu
Mục Sao lưu (admin) tải JSON dữ liệu các khoa; nên bật thêm sao lưu của nhà cung cấp PostgreSQL.
