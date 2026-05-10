// ===== AUTH.JS - Kiểm tra quyền truy cập, tách biệt 3 giao diện =====

const Auth = {

    getUser() {
        return JSON.parse(localStorage.getItem('user') || '{}');
    },

    getToken() {
        return localStorage.getItem('token') || '';
    },

    isLoggedIn() {
        return !!this.getToken();
    },

    getRole() {
        return this.getUser().role || '';
    },

    // Tự động refresh token nếu sắp hết hạn
    async autoRefreshToken() {
        const token = this.getToken();
        if (!token) return;
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            const expTime = payload.exp * 1000;
            const now = Date.now();
            const daysLeft = (expTime - now) / (1000 * 60 * 60 * 24);
            // Nếu còn dưới 7 ngày thì refresh
            if (daysLeft < 7) {
                const res = await fetch('/api/auth/refresh', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    localStorage.setItem('token', data.token);
                }
            }
        } catch(e) {}
    },

    // Nếu chưa đăng nhập → index.html
    // Nếu đăng nhập nhưng là admin/staff → KHÔNG redirect, chỉ báo lỗi
    requireCustomer() {
        this.autoRefreshToken();
        if (!this.isLoggedIn()) {
            window.location.href = 'index.html';
            return false;
        }
        const role = this.getRole();
        if (role === 'admin' || role === 'staff') {
            // Admin/staff vào trang khách hàng → đẩy về trang của họ
            document.body.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f0f4f8;font-family:Inter,sans-serif;">
                    <div style="text-align:center;background:#fff;padding:40px;border-radius:20px;box-shadow:0 4px 24px rgba(0,0,0,.1);">
                        <div style="font-size:48px;margin-bottom:16px;">🚫</div>
                        <h2 style="color:#1a1a2e;margin-bottom:8px;">Không có quyền truy cập</h2>
                        <p style="color:#8a94a6;margin-bottom:24px;">Trang này chỉ dành cho khách hàng.</p>
                        <a href="${role === 'admin' ? 'admin-dashboard.html' : 'staff-dashboard.html'}" 
                           style="background:linear-gradient(135deg,#fa8c16,#d46b08);color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;">
                            Về trang ${role === 'admin' ? 'Admin' : 'Nhân viên'}
                        </a>
                    </div>
                </div>`;
            return false;
        }
        return true;
    },

    // Trang admin: chỉ cho role = admin
    requireAdmin() {
        this.autoRefreshToken();
        if (!this.isLoggedIn()) {
            window.location.href = 'admin-login.html';
            return false;
        }
        const role = this.getRole();
        if (role === 'customer') {
            document.body.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f0f4f8;font-family:Inter,sans-serif;">
                    <div style="text-align:center;background:#fff;padding:40px;border-radius:20px;box-shadow:0 4px 24px rgba(0,0,0,.1);">
                        <div style="font-size:48px;margin-bottom:16px;">🚫</div>
                        <h2 style="color:#1a1a2e;margin-bottom:8px;">Không có quyền truy cập</h2>
                        <p style="color:#8a94a6;margin-bottom:24px;">Trang này chỉ dành cho Admin.</p>
                        <a href="dashboard.html" style="background:linear-gradient(135deg,#52c41a,#389e0d);color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;">
                            Về trang Khách hàng
                        </a>
                    </div>
                </div>`;
            return false;
        }
        if (role === 'staff') {
            window.location.href = 'staff-dashboard.html';
            return false;
        }
        return true;
    },

    // Trang nhân viên: chỉ cho role = staff (admin cũng được vào xem)
    requireStaff() {
        this.autoRefreshToken();
        if (!this.isLoggedIn()) {
            window.location.href = 'staff-login.html';
            return false;
        }
        const role = this.getRole();
        if (role === 'customer') {
            document.body.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f0f4f8;font-family:Inter,sans-serif;">
                    <div style="text-align:center;background:#fff;padding:40px;border-radius:20px;box-shadow:0 4px 24px rgba(0,0,0,.1);">
                        <div style="font-size:48px;margin-bottom:16px;">🚫</div>
                        <h2 style="color:#1a1a2e;margin-bottom:8px;">Không có quyền truy cập</h2>
                        <p style="color:#8a94a6;margin-bottom:24px;">Trang này chỉ dành cho Nhân viên.</p>
                        <a href="dashboard.html" style="background:linear-gradient(135deg,#52c41a,#389e0d);color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;">
                            Về trang Khách hàng
                        </a>
                    </div>
                </div>`;
            return false;
        }
        return true;
    },

    logoutCustomer() {
        localStorage.clear();
        window.location.href = 'index.html';
    },

    logoutAdmin() {
        localStorage.clear();
        window.location.href = 'admin-login.html';
    },

    logoutStaff() {
        localStorage.clear();
        window.location.href = 'staff-login.html';
    }
};
