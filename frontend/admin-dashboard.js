const API_URL = typeof AppConfig !== 'undefined' ? AppConfig.getApiUrl() : (() => {
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        return `http://${window.location.hostname}:3001/api`;
    }
    return 'http://localhost:3001/api';
})();

console.log('API URL:', API_URL);

// ================= AUTH =================
function checkAuth() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (!token || (user.role !== 'admin' && user.role !== 'staff')) {
        window.location.href = 'admin-login.html';
        return;
    }

    document.getElementById('adminName').textContent = user.name || user.username;
}

function logout() {
    localStorage.clear();
    window.location.href = 'admin-login.html';
}

// ================= TAB =================
function showTab(tabName) {
    // Ẩn tất cả tab
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
    });

    // Hiện tab
    document.getElementById(`${tabName}-tab`).classList.remove('hidden');

    // Active sidebar
    document.querySelectorAll('.menu-item').forEach(btn => {
        btn.classList.remove('tab-active');
    });

    const activeBtn = [...document.querySelectorAll('.menu-item')]
        .find(btn => btn.getAttribute('onclick')?.includes(tabName));

    if (activeBtn) activeBtn.classList.add('tab-active');

    // Đổi title header
    const titles = {
        dashboard: 'Dashboard',
        customers: 'Khách hàng',
        bookings: 'Đặt phòng',
        rooms: 'Phòng',
        services: 'Dịch vụ',
        invoices: 'Hóa đơn',
        logs: 'Nhật ký'
    };

    document.querySelector('header h2').textContent = titles[tabName] || 'Dashboard';

    // Load data
    switch (tabName) {
        case 'customers': loadCustomers(); break;
        case 'bookings': loadBookings(); break;
        case 'rooms': loadAdminRooms(); break;
        case 'services': loadAdminServices(); break;
        case 'invoices': loadInvoices(); break;
        case 'logs': loadLogs(); break;
    }
}

// ================= CUSTOMERS =================
async function loadCustomers() {
    const token = localStorage.getItem('token');
    const tbody = document.getElementById('customersTableBody');

    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4">Đang tải...</td></tr>';

    try {
        const res = await fetch(`${API_URL}/customers`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const data = await res.json();
        displayCustomers(data.customers);
    } catch {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-red-500">Lỗi</td></tr>';
    }
}

function displayCustomers(customers) {
    const tbody = document.getElementById('customersTableBody');

    tbody.innerHTML = customers.map(c => `
        <tr>
            <td class="px-4 py-2">${c.id}</td>
            <td class="px-4 py-2">${c.name}</td>
            <td class="px-4 py-2">${c.phone}</td>
            <td class="px-4 py-2">${c.email || ''}</td>
            <td class="px-4 py-2">${c.address || ''}</td>
            <td class="px-4 py-2">
                <button onclick="deleteCustomer(${c.id})" class="text-red-500">Xóa</button>
            </td>
        </tr>
    `).join('');
}

// ================= BOOKINGS =================
async function loadBookings() {
    const token = localStorage.getItem('token');

    const res = await fetch(`${API_URL}/bookings`, {
        headers: { Authorization: `Bearer ${token}` }
    });

    const data = await res.json();
    displayBookings(data.bookings);
}

function displayBookings(bookings) {
    const tbody = document.getElementById('adminBookingsTableBody');

    tbody.innerHTML = bookings.map(b => `
        <tr>
            <td class="px-4 py-2">${b.id}</td>
            <td class="px-4 py-2">${b.customer_name}</td>
            <td class="px-4 py-2">${b.room_number}</td>
            <td class="px-4 py-2">${formatDate(b.check_in)}</td>
            <td class="px-4 py-2">${formatDate(b.check_out)}</td>
            <td class="px-4 py-2">${formatCurrency(b.total_amount)}</td>
        </tr>
    `).join('');
}

// ================= ROOMS =================
async function loadAdminRooms() {
    const token = localStorage.getItem('token');

    const res = await fetch(`${API_URL}/rooms`, {
        headers: { Authorization: `Bearer ${token}` }
    });

    const data = await res.json();
    displayAdminRooms(data.rooms);
}

function displayAdminRooms(rooms) {
    const tbody = document.getElementById('adminRoomsTableBody');

    tbody.innerHTML = rooms.map(r => `
        <tr>
            <td class="px-4 py-2">${r.number}</td>
            <td class="px-4 py-2">${r.name}</td>
            <td class="px-4 py-2">${r.type}</td>
            <td class="px-4 py-2">${formatCurrency(r.price)}</td>
            <td class="px-4 py-2">${r.capacity}</td>
        </tr>
    `).join('');
}

// ================= SERVICES =================
async function loadAdminServices() {
    const token = localStorage.getItem('token');

    const res = await fetch(`${API_URL}/services`, {
        headers: { Authorization: `Bearer ${token}` }
    });

    const data = await res.json();
    displayAdminServices(data.services);
}

function displayAdminServices(services) {
    const grid = document.getElementById('adminServicesGrid');

    grid.innerHTML = services.map(s => `
        <div class="bg-white p-4 rounded-xl shadow">
            <h4 class="font-bold">${s.name}</h4>
            <p>${formatCurrency(s.price)}</p>
        </div>
    `).join('');
}

// ================= INVOICES =================
async function loadInvoices() {
    const token = localStorage.getItem('token');

    const res = await fetch(`${API_URL}/admin/invoices`, {
        headers: { Authorization: `Bearer ${token}` }
    });

    const data = await res.json();
    displayInvoices(data.invoices);
}

function displayInvoices(invoices) {
    const tbody = document.getElementById('invoicesTableBody');

    tbody.innerHTML = invoices.map(i => `
        <tr>
            <td class="px-4 py-2">${i.id}</td>
            <td class="px-4 py-2">${i.customer_name}</td>
            <td class="px-4 py-2">${formatCurrency(i.total_amount)}</td>
        </tr>
    `).join('');
}

// ================= LOGS =================
async function loadLogs() {
    const token = localStorage.getItem('token');

    const res = await fetch(`${API_URL}/admin/logs`, {
        headers: { Authorization: `Bearer ${token}` }
    });

    const data = await res.json();
    displayLogs(data.logs);
}

function displayLogs(logs) {
    const container = document.getElementById('logsList');

    container.innerHTML = logs.map(log => `
        <div class="bg-white p-3 rounded shadow">
            ${log.admin_name} - ${log.action}
        </div>
    `).join('');
}

// ================= DELETE =================
async function deleteCustomer(id) {
    if (!confirm('Xóa khách hàng?')) return;

    const token = localStorage.getItem('token');

    await fetch(`${API_URL}/admin/customers/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
    });

    loadCustomers();
}

// ================= UTIL =================
function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('vi-VN');
}

// ================= INIT =================
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    showTab('dashboard');
});