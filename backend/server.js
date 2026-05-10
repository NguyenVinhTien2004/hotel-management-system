const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const { pool, testConnection, initDatabase } = require('./database-mysql-only');

// Cấu hình multer lưu ảnh vào đúng thư mục theo loại phòng
const folderMap = {
    'Đơn': 'phong-don',
    'Đôi': 'phong-doi',
    'Gia Đình': 'phong-gia-dinh',
    'VIP': 'phong-vip'
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const type = req.body.type || '';
        const folder = folderMap[type] || 'uploads';
        const uploadDir = path.join(__dirname, `../frontend/images/${folder}`);
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `room_${Date.now()}${ext}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) cb(null, true);
        else cb(new Error('Chỉ chấp nhận file ảnh'));
    }
});

const app = express();

// Function ghi nhật ký hoạt động admin
async function logAdminActivity(adminId, adminName, action, targetType, targetId, reason = '', details = '') {
    try {
        await pool.execute(
            'INSERT INTO admin_logs (admin_id, admin_name, action, target_type, target_id, reason, details) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [adminId, adminName, action, targetType, targetId, reason, details]
        );
    } catch (error) {
        console.error('Lỗi ghi nhật ký:', error);
    }
}
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'hotel-secret-key-change-in-production';

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`📥 ${req.method} ${req.path} - ${new Date().toLocaleTimeString()}`);
    next();
});

// Security headers
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
});

app.use(express.json());

// Serve static files with no-cache headers
app.use(express.static(path.join(__dirname, '../frontend'), {
    setHeaders: (res, filePath) => {
        // BẮT BUỘC KHÔNG CACHE TẤT CẢ FILE
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.setHeader('ETag', 'false');
        res.setHeader('Last-Modified', new Date().toUTCString());
        
        if (filePath.endsWith('.css')) {
            res.setHeader('Content-Type', 'text/css');
        }
        
        if (filePath.endsWith('.js') && !filePath.includes('/api/')) {
            res.setHeader('Content-Type', 'application/javascript');
        }
    }
}));

// Function to get different image for each room by type
function getRoomImage(roomType, roomNumber) {
    const imageOptions = {
        'Đơn': [
            'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=1920&q=95&fit=crop'
        ],
        'Đôi': [
            'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1560347876-aeef00ee58a1?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=1920&q=95&fit=crop'
        ],
        'Gia Đình': [
            'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1556020685-ae41abfc9365?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1571508601891-ca5e7a713859?w=1920&q=95&fit=crop'
        ],
        'VIP': [
            'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1631049552057-403cdb8f0658?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1587985064135-0366536eab42?w=1920&q=95&fit=crop',
            'https://images.unsplash.com/photo-1568495248636-6432b97bd949?w=1920&q=95&fit=crop'
        ]
    };

    const options = imageOptions[roomType] || ['https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1920&q=95&fit=crop'];
    const roomIndex = parseInt(roomNumber.slice(-1)) - 1;
    const index = Math.max(0, roomIndex) % options.length;
    return options[index];
}

// Auth middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Middleware kiểm tra quyền admin
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin' && req.user.role !== 'staff') {
        return res.status(403).json({ message: 'Không có quyền truy cập' });
    }
    next();
};

// Auth routes
app.post('/api/auth/admin-login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '@';
        
        if (password !== ADMIN_PASSWORD) {
            return res.status(401).json({ message: 'Mật khẩu không đúng' });
        }
        
        const token = jwt.sign(
            { id: 1, username: username, role: 'admin' },
            JWT_SECRET,
            { expiresIn: '30d' }
        );

        res.json({
            token,
            user: {
                id: 1,
                username: username,
                name: username,
                email: `${username}@hotel.com`,
                role: 'admin'
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, name, email, password } = req.body;
        
        const [existing] = await pool.execute(
            'SELECT id FROM users WHERE username = ?',
            [username]
        );
        
        if (existing.length > 0) {
            return res.status(400).json({ message: 'Tên đăng nhập đã tồn tại' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        await pool.execute(
            'INSERT INTO users (username, name, email, password, role) VALUES (?, ?, ?, ?, ?)',
            [username, name, email, hashedPassword, 'customer']
        );
        
        res.status(201).json({ message: 'Đăng ký thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const trimmedUsername = username ? username.trim() : '';
        console.log('🔐 Login attempt:', { username: trimmedUsername, password: password ? '***' : 'EMPTY' });
        
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE TRIM(username) = ?',
            [trimmedUsername]
        );
        
        console.log('👤 Found users:', users.length, users.map(u => ({ id: u.id, username: u.username, role: u.role })));
        
        if (users.length === 0) {
            console.log('❌ Username not found:', trimmedUsername);
            return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không đúng' });
        }
        
        const user = users[0];
        const isValidPassword = await bcrypt.compare(password, user.password);
        console.log('🔑 Password valid:', isValidPassword);
        
        if (!isValidPassword) {
            console.log('❌ Wrong password for:', trimmedUsername);
            return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không đúng' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role, name: user.name, email: user.email },
            JWT_SECRET,
            { expiresIn: '30d' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Refresh token
app.post('/api/auth/refresh', authenticateToken, async (req, res) => {
    try {
        const user = req.user;
        const newToken = jwt.sign(
            { id: user.id, username: user.username, role: user.role, name: user.name, email: user.email },
            JWT_SECRET,
            { expiresIn: '30d' }
        );
        res.json({ token: newToken });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Dashboard stats
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
    try {
        const [availableRooms] = await pool.execute("SELECT COUNT(*) as count FROM rooms WHERE status = 'available'");
        const [totalBookings] = await pool.execute('SELECT COUNT(*) as count FROM bookings');
        const [totalServices] = await pool.execute('SELECT COUNT(*) as count FROM services');
        const [totalRevenue] = await pool.execute("SELECT COALESCE(SUM(total_amount),0) as total FROM invoices WHERE status='paid'");
        const [pendingBookings] = await pool.execute("SELECT COUNT(*) as count FROM bookings WHERE status='pending'");
        const [todayRevenue] = await pool.execute("SELECT COALESCE(SUM(total_amount),0) as total FROM invoices WHERE status='paid' AND DATE(created_at)=CURDATE()");
        const [totalRooms] = await pool.execute('SELECT COUNT(*) as count FROM rooms');
        const [occupiedRooms] = await pool.execute("SELECT COUNT(*) as count FROM rooms WHERE status='occupied'");
        
        // My bookings & feedbacks for customer
        let myBookings = 0, myFeedbacks = 0;
        if (req.user.role === 'customer') {
            const user = req.user;
            const [mb] = await pool.execute('SELECT COUNT(*) as count FROM bookings WHERE customer_email=?', [user.email || '']);
            const [mf] = await pool.execute('SELECT COUNT(*) as count FROM feedback WHERE customer_name=?', [user.name || '']);
            myBookings = mb[0].count;
            myFeedbacks = mf[0].count;
        }
        
        res.json({
            availableRooms: availableRooms[0].count,
            totalBookings: totalBookings[0].count,
            totalServices: totalServices[0].count,
            totalRevenue: totalRevenue[0].total,
            pendingBookings: pendingBookings[0].count,
            todayRevenue: todayRevenue[0].total,
            totalRooms: totalRooms[0].count,
            occupiedRooms: occupiedRooms[0].count,
            myBookings,
            myFeedbacks
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Admin stats - doanh thu theo tháng
app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [monthlyRevenue] = await pool.execute(`
            SELECT DATE_FORMAT(created_at,'%Y-%m') as month, SUM(total_amount) as revenue, COUNT(*) as count
            FROM invoices WHERE status='paid'
            GROUP BY DATE_FORMAT(created_at,'%Y-%m')
            ORDER BY month DESC LIMIT 12
        `);
        const [roomTypeStats] = await pool.execute(`
            SELECT room_type, COUNT(*) as count, SUM(total_amount) as revenue
            FROM bookings WHERE status != 'cancelled'
            GROUP BY room_type
        `);
        const [topRooms] = await pool.execute(`
            SELECT room_number, room_name, COUNT(*) as bookings, SUM(total_amount) as revenue
            FROM bookings WHERE status != 'cancelled'
            GROUP BY room_number, room_name
            ORDER BY bookings DESC LIMIT 5
        `);
        const [statusStats] = await pool.execute(`
            SELECT status, COUNT(*) as count FROM bookings GROUP BY status
        `);
        res.json({ monthlyRevenue, roomTypeStats, topRooms, statusStats });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Rooms routes - Public API, không cần token
app.get('/api/rooms', async (req, res) => {
    try {
        const { status, type, check_in, check_out, search } = req.query;
        
        let query = 'SELECT * FROM rooms';
        let params = [];
        const conditions = [];
        
        if (status) { conditions.push('status = ?'); params.push(status); }
        if (type) { conditions.push('type = ?'); params.push(type); }
        if (search) { conditions.push('(name LIKE ? OR number LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
        
        // Kiểm tra phòng trống theo khoảng ngày
        if (check_in && check_out) {
            conditions.push(`id NOT IN (
                SELECT room_id FROM bookings 
                WHERE status NOT IN ('cancelled','checked_out')
                AND check_in < ? AND check_out > ?
            )`);
            params.push(check_out, check_in);
        }
        
        if (conditions.length > 0) query += ' WHERE ' + conditions.join(' AND ');
        
        const [rooms] = await pool.execute(query, params);
        const roomsWithImages = rooms.map(room => ({
            ...room,
            image: room.image || getRoomImage(room.type, room.number)
        }));
        
        res.json({ rooms: roomsWithImages });
    } catch (error) {
        console.error('❌ Rooms API error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Lịch phòng - room calendar
app.get('/api/rooms/calendar', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { month, year } = req.query;
        const m = month || new Date().getMonth() + 1;
        const y = year || new Date().getFullYear();
        const [bookings] = await pool.execute(`
            SELECT b.id, b.room_id, b.room_number, b.room_name, b.customer_name,
                   b.check_in, b.check_out, b.status, b.total_amount
            FROM bookings b
            WHERE MONTH(b.check_in) = ? AND YEAR(b.check_in) = ?
               OR MONTH(b.check_out) = ? AND YEAR(b.check_out) = ?
            ORDER BY b.check_in
        `, [m, y, m, y]);
        const [rooms] = await pool.execute('SELECT id, number, name, type, status FROM rooms ORDER BY number');
        res.json({ bookings, rooms });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.post('/api/rooms', authenticateToken, upload.single('image'), async (req, res) => {
    try {
        const { number, name, type, price, capacity } = req.body;

        const [existing] = await pool.execute('SELECT id FROM rooms WHERE number = ?', [number]);
        if (existing.length > 0) {
            if (req.file) fs.unlinkSync(req.file.path);
            return res.status(400).json({ message: 'Số phòng đã tồn tại' });
        }

        const folder = folderMap[type] || 'uploads';
        const imagePath = req.file ? `/images/${folder}/${req.file.filename}` : null;

        const [result] = await pool.execute(
            'INSERT INTO rooms (number, name, type, price, capacity, status, image) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [number, name || `Phòng ${number}`, type, parseInt(price), parseInt(capacity), 'available', imagePath]
        );

        await logAdminActivity(req.user.id, req.user.username, 'CREATE', 'room', result.insertId, 'Thêm phòng mới', `Thêm phòng ${number} - ${type} - ${price}`);
        res.status(201).json({ message: 'Thêm phòng thành công', roomId: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Sửa thông tin phòng
app.put('/api/rooms/:id', authenticateToken, requireAdmin, upload.single('image'), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, type, price, capacity, description } = req.body;

        let imagePath = undefined;
        if (req.file) {
            const [old] = await pool.execute('SELECT image, type FROM rooms WHERE id=?', [id]);
            if (old[0]?.image && old[0].image.startsWith('/images/')) {
                const oldPath = path.join(__dirname, '../frontend', old[0].image);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            }
            const roomType = type || old[0]?.type || '';
            const folder = folderMap[roomType] || 'uploads';
            imagePath = `/images/${folder}/${req.file.filename}`;
        }

        if (imagePath !== undefined) {
            await pool.execute(
                'UPDATE rooms SET name=?, type=?, price=?, capacity=?, description=?, image=? WHERE id=?',
                [name, type, parseInt(price), parseInt(capacity), description || '', imagePath, id]
            );
        } else {
            await pool.execute(
                'UPDATE rooms SET name=?, type=?, price=?, capacity=?, description=? WHERE id=?',
                [name, type, parseInt(price), parseInt(capacity), description || '', id]
            );
        }

        await logAdminActivity(req.user.id, req.user.username, 'UPDATE', 'room', id, 'Sửa thông tin phòng', `Cập nhật phòng ID ${id}`);
        res.json({ message: 'Cập nhật phòng thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.put('/api/rooms/:id/status', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        const validStatuses = ['available', 'occupied', 'maintenance'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
        }
        
        await pool.execute('UPDATE rooms SET status = ? WHERE id = ?', [status, id]);
        res.json({ message: 'Cập nhật trạng thái phòng thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.delete('/api/rooms/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        // Lấy thông tin phòng trước khi xóa
        const [rooms] = await pool.execute('SELECT * FROM rooms WHERE id = ?', [id]);
        const room = rooms[0];
        
        await pool.execute('DELETE FROM rooms WHERE id = ?', [id]);
        
        // Ghi nhật ký
        if (room) {
            await logAdminActivity(
                req.user.id, 
                req.user.username, 
                'DELETE', 
                'room', 
                id, 
                'Xóa phòng', 
                `Xóa phòng ${room.number} - ${room.type}`
            );
        }
        
        res.json({ message: 'Room deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Bookings routes - Cần token
app.get('/api/bookings', authenticateToken, async (req, res) => {
    try {
        const user = req.user;
        const { status, search, page = 1, limit = 20 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        let query, params = [], countQuery;
        const conditions = [];
        
        // Khách hàng chỉ thấy booking của mình
        if (user.role === 'customer') {
            conditions.push('(customer_email = ? OR customer_name = ?)');
            params.push(user.email || '', user.name || '');
        }
        if (status) { conditions.push('status = ?'); params.push(status); }
        if (search) {
            conditions.push('(customer_name LIKE ? OR room_number LIKE ? OR customer_phone LIKE ?)');
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }
        
        const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
        const limitNum = parseInt(limit);
        const offsetNum = parseInt(offset);
        query = `SELECT * FROM bookings ${whereClause} ORDER BY created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;
        countQuery = `SELECT COUNT(*) as total FROM bookings ${whereClause}`;
        
        const [bookings] = await pool.execute(query, params);
        const [countResult] = await pool.execute(countQuery, params);
        
        res.json({ bookings, total: countResult[0].total, page: parseInt(page), limit: limitNum });
    } catch (error) {
        console.error('❌ GET /api/bookings error:', error.message);
        res.status(500).json({ message: error.message });
    }
});

app.post('/api/bookings', authenticateToken, async (req, res) => {
    try {
        const { customer_name, customer_phone, customer_email, room_id, check_in, check_out, guest_count, payment_method, selected_services } = req.body;
        
        const [rooms] = await pool.execute('SELECT * FROM rooms WHERE id = ?', [room_id]);
        if (rooms.length === 0) {
            return res.status(404).json({ message: 'Phòng không tồn tại' });
        }
        
        const room = rooms[0];
        
        // Kiểm tra conflict booking theo khoảng ngày
        const [conflictBookings] = await pool.execute(`
            SELECT id FROM bookings 
            WHERE room_id = ? AND status NOT IN ('cancelled','checked_out')
            AND check_in < ? AND check_out > ?
        `, [room_id, check_out, check_in]);
        
        if (conflictBookings.length > 0) {
            return res.status(400).json({ message: 'Phòng đã được đặt trong khoảng thời gian này' });
        }
        
        const checkInDate = new Date(check_in);
        const checkOutDate = new Date(check_out);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (checkInDate < today) {
            return res.status(400).json({ message: 'Ngày nhận phòng không thể là quá khứ' });
        }
        
        if (checkOutDate <= checkInDate) {
            return res.status(400).json({ message: 'Ngày trả phòng phải sau ngày nhận phòng' });
        }
        
        const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
        const roomAmount = room.price * nights;
        
        // Calculate services amount
        let servicesAmount = 0;
        if (selected_services && selected_services.length > 0) {
            servicesAmount = selected_services.reduce((sum, service) => sum + service.price, 0);
        }
        
        const totalAmount = roomAmount + servicesAmount;

        const [result] = await pool.execute(
            'INSERT INTO bookings (customer_name, customer_phone, customer_email, room_id, room_number, room_name, room_type, check_in, check_out, guest_count, total_amount, payment_method, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [customer_name, customer_phone, customer_email, room_id, room.number, room.name, room.type, check_in, check_out, guest_count, totalAmount, payment_method || 'cash', 'pending']
        );
        
        // Save selected services using existing invoice_services table
        if (selected_services && selected_services.length > 0) {
            // Create invoice for this booking with services
            const [invoiceResult] = await pool.execute(
                'INSERT INTO invoices (booking_id, customer_name, room_charges, service_charges, total_amount, status) VALUES (?, ?, ?, ?, ?, ?)',
                [result.insertId, customer_name, roomAmount, servicesAmount, totalAmount, 'pending']
            );
            
            // Add services to invoice_services
            for (const service of selected_services) {
                await pool.execute(
                    'INSERT INTO invoice_services (invoice_id, service_id, service_name, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)',
                    [invoiceResult.insertId, service.id, service.name, 1, service.price, service.price]
                );
            }
        }
        
        // Update room status
        await pool.execute('UPDATE rooms SET status = ? WHERE id = ?', ['occupied', room_id]);
        
        // Add customer if not exists
        const [existingCustomer] = await pool.execute('SELECT id FROM customers WHERE phone = ?', [customer_phone]);
        if (existingCustomer.length === 0) {
            await pool.execute(
                'INSERT INTO customers (name, phone, email, address, id_number) VALUES (?, ?, ?, ?, ?)',
                [customer_name, customer_phone, customer_email, '', '']
            );
        }

        // Tạo thông báo cho admin
        await createNotification(
            'new_booking',
            'Đặt phòng mới',
            `Khách hàng ${customer_name} đã đặt phòng ${room.number} - ${room.name}`,
            result.insertId,
            false
        );
        
        res.status(201).json({ message: 'Đặt phòng thành công! Vui lòng chờ xác nhận từ nhân viên.', bookingId: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.put('/api/bookings/:id/status', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const user = req.user;

        const [bookings] = await pool.execute('SELECT * FROM bookings WHERE id = ?', [id]);
        if (bookings.length === 0) {
            return res.status(404).json({ message: 'Booking not found' });
        }
        
        const booking = bookings[0];

        if (user.role !== 'admin' && user.role !== 'staff') {
            if (status !== 'cancelled' || 
                (booking.customer_name !== user.name && booking.customer_email !== user.email)) {
                return res.status(403).json({ message: 'Không có quyền thực hiện' });
            }
        }

        await pool.execute('UPDATE bookings SET status = ? WHERE id = ?', [status, id]);

        if (status === 'cancelled' || status === 'checked_out') {
            await pool.execute('UPDATE rooms SET status = ? WHERE id = ?', ['available', booking.room_id]);
        }

        // Tự động tạo hóa đơn khi trả phòng
        if (status === 'checked_out') {
            try {
                await pool.execute(
                    'INSERT INTO invoices (booking_id, customer_name, room_charges, service_charges, total_amount, status) VALUES (?, ?, ?, ?, ?, ?)',
                    [booking.id, booking.customer_name, booking.total_amount, 0, booking.total_amount, 'paid']
                );
                console.log(`Đã tạo hóa đơn cho booking #${booking.id}`);
            } catch (invoiceError) {
                console.error('Lỗi tạo hóa đơn:', invoiceError);
            }
        }

        // Ghi nhật ký hoạt động admin
        if (user.role === 'admin' || user.role === 'staff') {
            const statusText = {
                'confirmed': 'xác nhận',
                'checked_in': 'nhận phòng', 
                'checked_out': 'trả phòng',
                'cancelled': 'hủy'
            };
            
            await logAdminActivity(
                user.id,
                user.username,
                'UPDATE',
                'booking',
                id,
                `Cập nhật trạng thái đặt phòng`,
                `${statusText[status] || status} đặt phòng #${id} - Khách: ${booking.customer_name} - Phòng: ${booking.room_number}`
            );
        }

        // Tạo thông báo cho khách hàng khi admin cập nhật trạng thái
        if (user.role === 'admin' || user.role === 'staff') {
            const statusMessages = {
                'confirmed': `Đặt phòng #${id} của bạn đã được xác nhận`,
                'checked_in': `Bạn đã nhận phòng ${booking.room_number} thành công`,
                'checked_out': `Bạn đã trả phòng ${booking.room_number} thành công`,
                'cancelled': `Đặt phòng #${id} của bạn đã bị hủy`
            };
            
            if (statusMessages[status]) {
                await createNotification(
                    'booking_update',
                    'Cập nhật đặt phòng',
                    statusMessages[status],
                    id,
                    true
                );
            }
        }
        
        res.json({ message: 'Cập nhật trạng thái thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Customers routes
app.get('/api/customers', authenticateToken, async (req, res) => {
    try {
        const { search, page = 1, limit = 20 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        let query = `SELECT u.id, u.name, u.email, u.created_at,
            COALESCE(c.phone,'') as phone, COALESCE(c.address,'') as address, COALESCE(c.id_number,'') as id_number
            FROM users u LEFT JOIN customers c ON u.email = c.email
            WHERE u.role = 'customer'`;
        let params = [];
        if (search) {
            query += ' AND (u.name LIKE ? OR u.email LIKE ? OR c.phone LIKE ?)';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }
        const countQuery = `SELECT COUNT(*) as total FROM users u WHERE u.role = 'customer'${search ? ' AND (u.name LIKE ? OR u.email LIKE ?)' : ''}`;
        const countParams = search ? [`%${search}%`, `%${search}%`] : [];
        query += ` ORDER BY u.created_at DESC LIMIT ${parseInt(limit)} OFFSET ${offset}`;
        const [customers] = await pool.execute(query, params);
        const [countResult] = await pool.execute(countQuery, countParams);
        res.json({ customers, total: countResult[0].total });
    } catch (error) {
        console.error('❌ GET /api/customers error:', error.message);
        res.status(500).json({ message: error.message });
    }
});

app.post('/api/customers', authenticateToken, async (req, res) => {
    try {
        const { name, phone, email, address, id_number } = req.body;
        
        const [result] = await pool.execute(
            'INSERT INTO customers (name, phone, email, address, id_number) VALUES (?, ?, ?, ?, ?)',
            [name, phone, email, address, id_number]
        );
        
        res.status(201).json({ message: 'Customer created successfully', customerId: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.put('/api/customers/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, phone, email, address, id_number } = req.body;
        await pool.execute(
            'UPDATE customers SET name=?, phone=?, email=?, address=?, id_number=? WHERE id=?',
            [name, phone, email || '', address || '', id_number || '', id]
        );
        res.json({ message: 'Cập nhật khách hàng thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.delete('/api/admin/customers/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await pool.execute('DELETE FROM customers WHERE id = ?', [id]);
        res.json({ message: 'Xóa tài khoản khách hàng thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Services routes - Public API, không cần token
app.get('/api/services', async (req, res) => {
    try {
        console.log('🛎️ Loading services...');
        const [services] = await pool.execute('SELECT * FROM services ORDER BY created_at DESC');
        console.log('✅ Found', services.length, 'services');
        
        // Nếu không có dịch vụ, thêm một số dịch vụ mẫu
        if (services.length === 0) {
            console.log('🔄 Adding sample services...');
            const sampleServices = [
                ['Giặt ủi', 50000, 'laundry', 'Dịch vụ giặt ủi chuyên nghiệp'],
                ['Massage', 200000, 'spa', 'Dịch vụ massage thư giãn'],
                ['Xe đưa đón sân bay', 300000, 'transport', 'Đưa đón từ/đến sân bay'],
                ['Phục vụ phòng', 100000, 'other', 'Dịch vụ dọn dẹp phòng']
            ];
            
            for (const service of sampleServices) {
                await pool.execute(
                    'INSERT INTO services (name, price, category, description) VALUES (?, ?, ?, ?)',
                    service
                );
            }
            
            // Load lại sau khi thêm
            const [newServices] = await pool.execute('SELECT * FROM services ORDER BY created_at DESC');
            console.log('✅ Added', newServices.length, 'sample services');
            res.json({ services: newServices });
        } else {
            res.json({ services });
        }
    } catch (error) {
        console.error('❌ Services error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

app.post('/api/services', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { name, price, category, description } = req.body;
        
        const [result] = await pool.execute(
            'INSERT INTO services (name, price, category, description) VALUES (?, ?, ?, ?)',
            [name, parseInt(price), category, description]
        );
        
        res.status(201).json({ message: 'Thêm dịch vụ thành công', serviceId: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.put('/api/services/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, price, category, description } = req.body;
        
        await pool.execute(
            'UPDATE services SET name = ?, price = ?, category = ?, description = ? WHERE id = ?',
            [name, parseInt(price), category, description, id]
        );
        
        res.json({ message: 'Cập nhật dịch vụ thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.delete('/api/services/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await pool.execute('DELETE FROM services WHERE id = ?', [id]);
        res.json({ message: 'Xóa dịch vụ thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Feedback routes
app.post('/api/feedback', async (req, res) => {
    try {
        console.log('⭐ Feedback request:', req.body);
        const { booking_id, room_rating, service_rating, comment } = req.body;
        
        const [bookings] = await pool.execute('SELECT * FROM bookings WHERE id = ?', [booking_id]);
        if (bookings.length === 0) {
            return res.status(404).json({ message: 'Đặt phòng không tồn tại' });
        }
        
        const booking = bookings[0];
        
        const result = await pool.execute(
            'INSERT INTO feedback (booking_id, customer_name, room_number, room_name, room_rating, service_rating, comment, check_in, check_out) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [booking_id, booking.customer_name, booking.room_number, booking.room_name, room_rating, service_rating, comment || '', booking.check_in, booking.check_out]
        );
        
        console.log('✅ Feedback saved with ID:', result[0].insertId);
        res.status(201).json({ message: 'Cảm ơn bạn đã đánh giá!' });
    } catch (error) {
        console.error('❌ Feedback error:', error);
        res.status(500).json({ message: 'Server error: ' + error.message });
    }
});

// Get feedback - moved before static files
app.get('/api/feedback', async (req, res) => {
    try {
        console.log('📋 Loading feedback...');
        const [feedback] = await pool.execute('SELECT * FROM feedback ORDER BY created_at DESC LIMIT 20');
        console.log('✅ Found', feedback.length, 'feedback records');
        res.json({ feedback });
    } catch (error) {
        console.error('❌ Feedback load error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get booked services for a booking
app.get('/api/bookings/:id/services', async (req, res) => {
    try {
        const { id } = req.params;
        
        // Sử dụng bảng invoice_services có sẵn
        const [services] = await pool.execute(`
            SELECT 
                ins.service_id,
                ins.service_name,
                ins.price as service_price,
                s.category
            FROM invoice_services ins
            LEFT JOIN invoices i ON ins.invoice_id = i.id
            LEFT JOIN services s ON ins.service_id = s.id
            WHERE i.booking_id = ?
        `, [id]);
        
        res.json({ services });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Service ratings routes
app.post('/api/service-ratings', async (req, res) => {
    try {
        const { service_id, booking_id, rating, comment } = req.body;
        
        // Validate rating
        if (rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'Đánh giá phải từ 1 đến 5 sao' });
        }
        
        // Check if booking exists
        const [bookings] = await pool.execute('SELECT * FROM bookings WHERE id = ?', [booking_id]);
        if (bookings.length === 0) {
            return res.status(404).json({ message: 'Đặt phòng không tồn tại' });
        }
        
        // Check if service exists
        const [services] = await pool.execute('SELECT * FROM services WHERE id = ?', [service_id]);
        if (services.length === 0) {
            return res.status(404).json({ message: 'Dịch vụ không tồn tại' });
        }
        
        const booking = bookings[0];
        const service = services[0];
        
        // Create service_ratings table if not exists
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS service_ratings (
                id INT AUTO_INCREMENT PRIMARY KEY,
                service_id INT NOT NULL,
                service_name VARCHAR(100) NOT NULL,
                booking_id INT NOT NULL,
                customer_name VARCHAR(100) NOT NULL,
                rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
                comment TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (service_id) REFERENCES services(id),
                FOREIGN KEY (booking_id) REFERENCES bookings(id)
            )
        `);
        
        // Insert service rating
        const [result] = await pool.execute(
            'INSERT INTO service_ratings (service_id, service_name, booking_id, customer_name, rating, comment) VALUES (?, ?, ?, ?, ?, ?)',
            [service_id, service.name, booking_id, booking.customer_name, rating, comment || '']
        );
        
        console.log('✅ Service rating saved with ID:', result.insertId);
        res.status(201).json({ message: 'Cảm ơn bạn đã đánh giá dịch vụ!' });
    } catch (error) {
        console.error('❌ Service rating error:', error);
        res.status(500).json({ message: 'Server error: ' + error.message });
    }
});

// Get service ratings
app.get('/api/service-ratings', async (req, res) => {
    try {
        const { service_id } = req.query;
        
        let query = 'SELECT sr.*, s.name as service_name FROM service_ratings sr LEFT JOIN services s ON sr.service_id = s.id';
        let params = [];
        
        if (service_id) {
            query += ' WHERE sr.service_id = ?';
            params.push(service_id);
        }
        
        query += ' ORDER BY sr.created_at DESC';
        
        const [ratings] = await pool.execute(query, params);
        
        // Calculate average rating if service_id is provided
        let averageRating = null;
        if (service_id && ratings.length > 0) {
            const sum = ratings.reduce((acc, rating) => acc + rating.rating, 0);
            averageRating = (sum / ratings.length).toFixed(1);
        }
        
        res.json({ 
            ratings,
            averageRating,
            totalRatings: ratings.length
        });
    } catch (error) {
        console.error('❌ Service ratings load error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get service statistics
app.get('/api/services/:id/stats', async (req, res) => {
    try {
        const { id } = req.params;
        
        // Get service info
        const [services] = await pool.execute('SELECT * FROM services WHERE id = ?', [id]);
        if (services.length === 0) {
            return res.status(404).json({ message: 'Dịch vụ không tồn tại' });
        }
        
        // Get ratings
        const [ratings] = await pool.execute(
            'SELECT rating FROM service_ratings WHERE service_id = ?',
            [id]
        );
        
        let stats = {
            service: services[0],
            totalRatings: ratings.length,
            averageRating: 0,
            ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        };
        
        if (ratings.length > 0) {
            const sum = ratings.reduce((acc, r) => acc + r.rating, 0);
            stats.averageRating = (sum / ratings.length).toFixed(1);
            
            // Count rating distribution
            ratings.forEach(r => {
                stats.ratingDistribution[r.rating]++;
            });
        }
        
        res.json(stats);
    } catch (error) {
        console.error('❌ Service stats error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

app.get('/api/admin/feedback', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [feedback] = await pool.execute('SELECT * FROM feedback ORDER BY created_at DESC');
        res.json({ feedback });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Invoices routes
app.get('/api/admin/invoices', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [invoices] = await pool.execute('SELECT * FROM invoices ORDER BY created_at DESC');
        res.json({ invoices });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.post('/api/admin/invoices', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { booking_id, customer_name, room_charges, services } = req.body;
        
        console.log('Tạo hóa đơn với dữ liệu:', { booking_id, customer_name, room_charges, services });
        
        // Validation
        if (!booking_id || !customer_name || !room_charges) {
            return res.status(400).json({ message: 'Thiếu thông tin bắt buộc' });
        }
        
        // Kiểm tra booking có tồn tại không
        const [bookings] = await pool.execute('SELECT * FROM bookings WHERE id = ?', [booking_id]);
        if (bookings.length === 0) {
            return res.status(404).json({ message: `Không tìm thấy đặt phòng với ID ${booking_id}` });
        }
        
        // Kiểm tra hóa đơn đã tồn tại chưa
        const [existingInvoice] = await pool.execute('SELECT id FROM invoices WHERE booking_id = ?', [booking_id]);
        if (existingInvoice.length > 0) {
            return res.status(400).json({ message: 'Hóa đơn cho đặt phòng này đã tồn tại' });
        }
        
        let service_charges = 0;
        if (services && services.length > 0) {
            service_charges = services.reduce((sum, s) => sum + (s.total || 0), 0);
        }
        
        const total_amount = parseFloat(room_charges) + service_charges;
        
        const [result] = await pool.execute(
            'INSERT INTO invoices (booking_id, customer_name, room_charges, service_charges, total_amount, status) VALUES (?, ?, ?, ?, ?, ?)',
            [booking_id, customer_name, parseFloat(room_charges), service_charges, total_amount, 'pending']
        );
        
        if (services && services.length > 0) {
            for (const service of services) {
                await pool.execute(
                    'INSERT INTO invoice_services (invoice_id, service_id, service_name, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)',
                    [result.insertId, service.service_id || null, service.service_name, service.quantity || 1, service.price || 0, service.total || 0]
                );
            }
        }
        
        res.status(201).json({ message: 'Tạo hóa đơn thành công', invoiceId: result.insertId });
    } catch (error) {
        console.error('Lỗi tạo hóa đơn:', error);
        res.status(500).json({ message: 'Lỗi server: ' + error.message });
    }
});

app.delete('/api/admin/invoices/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await pool.execute('DELETE FROM invoice_services WHERE invoice_id = ?', [id]);
        await pool.execute('DELETE FROM invoices WHERE id = ?', [id]);
        res.json({ message: 'Xóa hóa đơn thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Staff management routes
app.get('/api/admin/staff', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [staff] = await pool.execute(
            "SELECT id, username, name, email, role, created_at FROM users WHERE role IN ('admin','staff') ORDER BY created_at DESC"
        );
        res.json({ staff });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.post('/api/admin/staff', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { username, name, email, password, role = 'staff' } = req.body;
        const trimmedUsername = username ? username.trim() : '';
        if (!trimmedUsername || !name || !password) return res.status(400).json({ message: 'Thiếu thông tin bắt buộc' });
        const [existing] = await pool.execute('SELECT id FROM users WHERE TRIM(username) = ?', [trimmedUsername]);
        if (existing.length > 0) return res.status(400).json({ message: 'Tên đăng nhập đã tồn tại' });
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await pool.execute(
            'INSERT INTO users (username, name, email, password, role) VALUES (?, ?, ?, ?, ?)',
            [trimmedUsername, name, email || '', hashedPassword, role]
        );
        await logAdminActivity(req.user.id, req.user.username, 'CREATE', 'staff', result.insertId, 'Tạo tài khoản nhân viên', `Tạo ${role}: ${username}`);
        res.status(201).json({ message: 'Tạo tài khoản nhân viên thành công', staffId: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.put('/api/admin/staff/:id/reset-password', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { password } = req.body;
        if (!password) return res.status(400).json({ message: 'Thiếu mật khẩu' });
        const hashedPassword = await bcrypt.hash(password, 10);
        await pool.execute('UPDATE users SET password=? WHERE id=?', [hashedPassword, id]);
        res.json({ message: 'Đặt lại mật khẩu thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.put('/api/admin/staff/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, role, password } = req.body;
        if (password && password.trim() !== '') {
            const hashedPassword = await bcrypt.hash(password, 10);
            await pool.execute('UPDATE users SET name=?, email=?, role=?, password=? WHERE id=?', [name, email, role, hashedPassword, id]);
        } else {
            await pool.execute('UPDATE users SET name=?, email=?, role=? WHERE id=?', [name, email, role, id]);
        }
        await logAdminActivity(req.user.id, req.user.username, 'UPDATE', 'staff', id, 'Cập nhật nhân viên', `Cập nhật user ID ${id}`);
        res.json({ message: 'Cập nhật thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.delete('/api/admin/staff/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        if (parseInt(id) === req.user.id) return res.status(400).json({ message: 'Không thể xóa tài khoản của chính mình' });
        await pool.execute('DELETE FROM users WHERE id=? AND role != ?', [id, 'customer']);
        await logAdminActivity(req.user.id, req.user.username, 'DELETE', 'staff', id, 'Xóa nhân viên', `Xóa user ID ${id}`);
        res.json({ message: 'Xóa tài khoản thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Invoices - cập nhật trạng thái
app.put('/api/admin/invoices/:id/status', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        await pool.execute('UPDATE invoices SET status=? WHERE id=?', [status, id]);
        res.json({ message: 'Cập nhật trạng thái hóa đơn thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Profile routes
app.put('/api/profile/update', authenticateToken, async (req, res) => {
    try {
        const { name, email } = req.body;
        
        await pool.execute(
            'UPDATE users SET name = ?, email = ? WHERE id = ?',
            [name, email, req.user.id]
        );
        
        res.json({ message: 'Cập nhật thông tin thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.put('/api/profile/change-password', authenticateToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        const [users] = await pool.execute('SELECT password FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        const isValidPassword = await bcrypt.compare(currentPassword, users[0].password);
        if (!isValidPassword) {
            return res.status(401).json({ message: 'Mật khẩu hiện tại không đúng' });
        }
        
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await pool.execute('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.user.id]);
        
        res.json({ message: 'Đổi mật khẩu thành công' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Function tạo thông báo
async function createNotification(type, title, message, targetId = null, forCustomers = false) {
    try {
        await pool.execute(
            'INSERT INTO notifications (type, title, message, booking_id, feedback_id, service_id, for_customers, read_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [type, title, message, 
             type === 'new_booking' ? targetId : null,
             type === 'new_feedback' ? targetId : null, 
             type === 'new_service' ? targetId : null,
             forCustomers, false]
        );
    } catch (error) {
        console.error('Lỗi tạo thông báo:', error);
    }
}

// Notifications routes
app.get('/api/admin/notifications', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [notifications] = await pool.execute(
            'SELECT * FROM notifications WHERE for_customers = FALSE ORDER BY created_at DESC LIMIT 50'
        );
        res.json({ notifications });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.put('/api/admin/notifications/:id/read', authenticateToken, requireAdmin, async (req, res) => {
    try {
        await pool.execute('UPDATE notifications SET read_status = TRUE WHERE id = ?', [req.params.id]);
        res.json({ message: 'Đánh dấu đã đọc' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.get('/api/notifications', async (req, res) => {
    try {
        // Return empty notifications for now
        const notifications = [];
        res.json({ notifications });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.get('/api/admin/logs', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [logs] = await pool.execute(
            'SELECT * FROM admin_logs ORDER BY created_at DESC LIMIT 100'
        );
        res.json({ logs });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(`❌ Error: ${err.message} - Path: ${req.path}`);
    res.status(500).json({ message: 'Server error' });
});

// Handle Chrome DevTools requests silently
app.get('/.well-known/*', (req, res) => {
    res.status(404).end();
});

// Fix malformed URLs with colon instead of slash
app.use('/api/bookings/:id/status:*', (req, res) => {
    console.log(`🔧 Fixed malformed URL: ${req.originalUrl}`);
    res.status(400).json({ message: 'Malformed URL - use /status/ instead of /status:' });
});

// Redirect root to login page
app.get('/', (req, res) => {
    res.redirect('/index.html');
});

// 404 handler
app.use((req, res) => {
    if (req.path.includes('.well-known')) {
        res.status(404).end();
        return;
    }
    console.log(`⚠️ 404 Not Found: ${req.path}`);
    if (req.path.startsWith('/api/')) {
        res.status(404).json({ message: 'API endpoint not found' });
    } else {
        res.status(404).send('Page not found');
    }
});

// Start server
async function startServer() {
    try {
        console.log('🔄 Đang kết nối MySQL...');
        await testConnection();
        
        console.log('🔄 Đang khởi tạo database...');
        await initDatabase();
        
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`🚀 Server đang chạy trên port ${PORT}`);
            console.log('✅ Sử dụng MySQL database');
            console.log('📁 Database: quanlykhachsan');
            console.log('🌐 Frontend: http://localhost:3001');
            console.log('🔍 Console logging enabled - Kiểm tra lỗi tại đây!');
        });
    } catch (error) {
        console.error('❌ Lỗi khởi động server:', error);
        console.log('💡 Kiểm tra lại:');
        console.log('   - MySQL đã chạy chưa?');
        console.log('   - Thông tin kết nối trong database.js đúng chưa?');
        console.log('   - Database quanlykhachsan đã tồn tại chưa?');
        process.exit(1);
    }
}

startServer();

module.exports = app;