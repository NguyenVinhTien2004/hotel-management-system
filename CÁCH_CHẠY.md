# HƯỚNG DẪN CHẠY HỆ THỐNG QUẢN LÝ KHÁCH SẠN

## YÊU CẦU CÀI ĐẶT TRƯỚC

- **Node.js** phiên bản 14 trở lên → https://nodejs.org
- **MySQL** phiên bản 8 trở lên → https://dev.mysql.com/downloads/installer/

---
   
## BƯỚC 1 — CÀI ĐẶT MySQL

1. Cài MySQL và nhớ mật khẩu root khi cài
2. Mở **MySQL Workbench** hoặc **MySQL Command Line**
3. Tạo database:
```sql
CREATE DATABASE quanlykhachsan;
```
4. Kiểm tra thông tin kết nối trong file `.env` ở thư mục gốc:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=123456789@
DB_NAME=quanlykhachsan
DB_PORT=3306
```
> Nếu mật khẩu MySQL của bạn khác, hãy sửa `DB_PASSWORD` cho đúng.

---

## BƯỚC 2 — CÀI ĐẶT THƯ VIỆN

Mở **Command Prompt** hoặc **Terminal**, chạy lệnh sau trong thư mục gốc:

```bash
npm install
```

---

## BƯỚC 3 — CHẠY SERVER

### Chế độ thường
```bash
npm start
```

### Chế độ phát triển (tự động restart khi sửa file — KHUYÊN DÙNG)
```bash
npm run dev
```

Nếu thành công sẽ thấy:
```
✅ MySQL connection successful
✅ MySQL tables initialized
🚀 Server đang chạy trên port 3001
```

---

## BƯỚC 4 — MỞ TRÌNH DUYỆT

Truy cập: **http://localhost:3001**

---

## TÀI KHOẢN ĐĂNG NHẬP

### 👑 Admin
- Trang đăng nhập: http://localhost:3001/admin-login.html
- Username: `admin` (hoặc bất kỳ tên nào)
- Password: `@`

### 👤 Nhân viên (Staff)
- Trang đăng nhập: http://localhost:3001/staff-login.html
- Tài khoản nhân viên do Admin tạo tại trang **Quản lý nhân viên**

### 🧑 Khách hàng
- Trang đăng nhập: http://localhost:3001/index.html
- Đăng ký tài khoản mới: http://localhost:3001/register.html

---

## CÁC TRANG — KHÁCH HÀNG

| Trang | Đường dẫn |
|-------|-----------|
| Đăng nhập | http://localhost:3001/index.html |
| Đăng ký | http://localhost:3001/register.html |
| Dashboard | http://localhost:3001/dashboard.html |
| Danh sách phòng | http://localhost:3001/room-list.html |
| Chi tiết phòng | http://localhost:3001/room-detail.html |
| Đặt phòng | http://localhost:3001/bookings.html |
| Lịch sử đặt phòng | http://localhost:3001/booking-history.html |
| Dịch vụ khách sạn | http://localhost:3001/customer-services.html |
| Đánh giá | http://localhost:3001/feedback.html |
| Tài khoản | http://localhost:3001/profile.html |

---

## CÁC TRANG — ADMIN

| Trang | Đường dẫn |
|-------|-----------|
| Đăng nhập Admin | http://localhost:3001/admin-login.html |
| Dashboard Admin | http://localhost:3001/admin-dashboard.html |
| Quản lý đặt phòng | http://localhost:3001/bookings.html |
| Quản lý phòng | http://localhost:3001/rooms.html |
| Quản lý khách hàng | http://localhost:3001/customers.html |
| Quản lý dịch vụ | http://localhost:3001/admin-services.html |
| Quản lý hóa đơn | http://localhost:3001/invoices.html |
| Báo cáo doanh thu | http://localhost:3001/admin-reports.html |
| Lịch phòng | http://localhost:3001/admin-calendar.html |
| Quản lý nhân viên | http://localhost:3001/admin-staff.html |

---

## CÁC TRANG — NHÂN VIÊN

| Trang | Đường dẫn |
|-------|-----------|
| Đăng nhập Nhân viên | http://localhost:3001/staff-login.html |
| Dashboard Nhân viên | http://localhost:3001/staff-dashboard.html |
| Xử lý đặt phòng | http://localhost:3001/staff-bookings.html |
| Trạng thái phòng | http://localhost:3001/staff-rooms.html |
| Xem khách hàng | http://localhost:3001/staff-customers.html |
| Xem dịch vụ | http://localhost:3001/staff-services.html |
| Lịch phòng | http://localhost:3001/staff-calendar.html |

---

## PHÂN QUYỀN

| Chức năng | Admin | Nhân viên | Khách hàng |
|-----------|-------|-----------|------------|
| Xem/xử lý đặt phòng | ✅ | ✅ | ✅ (của mình) |
| Quản lý phòng (thêm/sửa/xóa) | ✅ | ❌ | ❌ |
| Cập nhật trạng thái phòng | ✅ | ✅ | ❌ |
| Quản lý dịch vụ (thêm/sửa/xóa) | ✅ | ❌ | ❌ |
| Quản lý hóa đơn | ✅ | ❌ | ❌ |
| Báo cáo doanh thu | ✅ | ❌ | ❌ |
| Quản lý nhân viên | ✅ | ❌ | ❌ |
| Xem lịch phòng | ✅ | ✅ | ❌ |
| Xem danh sách khách hàng | ✅ | ✅ | ❌ |

---

## LỖI THƯỜNG GẶP

**Lỗi kết nối MySQL:**
- Kiểm tra MySQL đã chạy chưa (mở Services → MySQL80 → Start)
- Kiểm tra lại mật khẩu trong file `.env`

**Lỗi `npm install` thất bại:**
- Chạy lại với quyền Administrator
- Hoặc xóa thư mục `node_modules` rồi chạy lại `npm install`

**Port 3001 bị chiếm:**
- Đổi port trong file `.env` bằng cách thêm dòng: `PORT=3002`
- Sau đó sửa `API_BASE_URL` trong `frontend/js/config.js` thành `http://localhost:3002`

**Giao diện không cập nhật sau khi sửa:**
- Dùng `npm run dev` thay vì `npm start`
- Nhấn **Ctrl + F5** để xóa cache trình duyệt
