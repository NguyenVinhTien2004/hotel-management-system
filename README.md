# Hotel Management System

A comprehensive, full-featured hotel management system built with Node.js, Express, and MySQL. This system provides separate interfaces for **Administrators**, **Staff**, and **Customers** with role-based access control.

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Database Setup](#database-setup)
  - [Installation](#installation)
  - [Configuration](#configuration)
  - [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Screenshots](#screenshots)
- [Role-Based Access](#role-based-access)
- [Security Features](#security-features)
- [Contributing](#contributing)
- [License](#license)

---

## ✨ Features

### 👤 Customer Portal
- **User Registration & Authentication** - Secure sign-up/login with JWT
- **Room Booking** - Search, view details, and book rooms with date selection
- **Booking Management** - View, modify, and cancel reservations
- **Service Browsing** - Explore hotel services (laundry, spa, transport, etc.)
- **Service Ratings** - Rate individual services after stay
- **Feedback System** - Submit room and service reviews
- **Invoice Viewing** - Access booking invoices and payment history
- **Profile Management** - Update personal information

### 👑 Admin Dashboard
- **Dashboard Analytics** - Real-time stats: revenue, occupancy, bookings
- **Room Management** - CRUD operations for rooms, upload images
- **Booking Management** - View, confirm, check-in/out, cancel bookings
- **Customer Management** - View and manage customer accounts
- **Service Management** - Add, edit, delete hotel services
- **Staff Management** - Create and manage employee accounts
- **Invoice Generation** - Create and manage billing invoices
- **Revenue Reports** - Monthly revenue analytics and charts
- **Room Calendar** - Visual calendar showing room occupancy
- **Activity Logging** - Track all admin actions

### 👨‍💼 Staff Interface
- **Staff Dashboard** - Overview of daily operations
- **Booking Processing** - Handle check-ins, check-outs, confirmations
- **Room Status** - Monitor and update room availability
- **Customer View** - Access customer information
- **Service Oversight** - View available services
- **Calendar View** - Room booking calendar

### 🔧 Technical Features
- **JWT Authentication** - Secure token-based auth with 30-day expiry
- **Role-Based Authorization** - Admin, Staff, Customer roles
- **Image Upload System** - Organized by room type with Multer
- **Conflict Detection** - Prevent double-bookings
- **Pagination** - Efficient data loading for large datasets
- **Responsive Design** - Works on desktop and mobile
- **CORS Enabled** - Secure cross-origin requests
- **Input Validation** - Server-side validation for all inputs
- **Error Handling** - Comprehensive error responses

---

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MySQL2** - Database driver
- **bcryptjs** - Password hashing
- **jsonwebtoken** - JWT authentication
- **Multer** - File upload handling
- **CORS** - Cross-origin resource sharing
- **dotenv** - Environment configuration

### Frontend
- **HTML5** - Markup
- **CSS3** - Custom styling with responsive design
- **Vanilla JavaScript** - No frameworks, pure JS
- **Fetch API** - HTTP requests
- **PWA Support** - Service worker for offline capability

### Database
- **MySQL 8+** - Primary database
- **SQLite3** (dev only) - Lightweight alternative

### Development Tools
- **Nodemon** - Auto-restart during development
- **ESLint** (recommended) - Code linting

---

## 📁 Project Structure

```
hotel-management-system-main/
│
├── backend/                    # Server-side code
│   ├── routes/                # API route handlers
│   │   └── auth.js           # Authentication endpoints
│   ├── middleware/            # Custom middleware
│   ├── database-mysql-only.js # MySQL connection & init
│   ├── server.js             # Main Express server (1200+ lines)
│   ├── package.json          # Backend dependencies
│   └── node_modules/         # Backend dependencies
│
├── frontend/                  # Client-side files
│   ├── *.html                # Page templates (30+ pages)
│   ├── css/                  # Stylesheets
│   │   ├── layout.css
│   │   ├── admin-layout.css
│   │   ├── staff-layout.css
│   │   ├── mobile-styles.css
│   │   └── animations.css
│   ├── js/                   # JavaScript modules
│   │   ├── config.js         # API configuration
│   │   ├── auth.js           # Authentication logic
│   │   ├── animations.js     # UI animations
│   │   ├── toast.js          # Toast notifications
│   │   └── pwa-install.js    # PWA installer
│   ├── images/               # Static assets
│   │   ├── placeholder.jpg
│   │   └── placeholder.html
│   ├── manifest.json         # PWA manifest
│   ├── sw.js                 # Service worker
│   └── favicon.ico
│
├── .env                      # Environment configuration (ignored)
├── .gitignore               # Git ignore rules
├── package.json             # Root package (meta)
├── CÁCH_CHẠY.md            # Vietnamese run guide
├── README.md               # This file
└── hotel_database.sql      # Database schema dump

```

---

## 🚀 Getting Started

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** >= 14.0.0 ([Download](https://nodejs.org))
- **MySQL** >= 8.0 ([Download](https://dev.mysql.com/downloads/installer/))
- **Git** (optional, for version control)

### Database Setup

1. **Install and start MySQL** service on your machine
2. **Create a new database:**
   ```sql
   CREATE DATABASE quanlykhachsan;
   ```
3. **Update `.env` file** with your MySQL credentials:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password_here
   DB_NAME=quanlykhachsan
   DB_PORT=3306
   NODE_ENV=development
   PORT=3001
   JWT_SECRET=your-super-secret-jwt-key-change-this
   ```

   > **Note:** The system will automatically create all required tables on first run.

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/NguyenVinhTien2004/hotel-management-system.git
   cd hotel-management-system
   ```

2. **Install root dependencies:**
   ```bash
   npm install
   ```

3. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   cd ..
   ```

### Configuration

The application uses environment variables via `.env`. Key variables:

| Variable   | Description                  | Default          |
|------------|------------------------------|------------------|
| `PORT`     | Server port                 | `3001`           |
| `DB_HOST`  | MySQL host                  | `localhost`      |
| `DB_USER`  | MySQL username              | `root`           |
| `DB_PASS`  | MySQL password              | (from .env)      |
| `DB_NAME`  | Database name               | `quanlykhachsan` |
| `JWT_SECRET` | JWT signing secret        | `hotel-secret-key-change-in-production` |

### Running the Application

**Development mode** (recommended - auto-reload):
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

On successful start, you'll see:
```
✅ MySQL connection successful
✅ MySQL tables initialized
🚀 Server running on port 3001
```

Visit: **http://localhost:3001**

---

## 📚 API Documentation

### Authentication Endpoints

| Method | Endpoint               | Description        | Auth Required |
|--------|------------------------|--------------------|---------------|
| POST   | `/api/auth/admin-login` | Admin login        | No            |
| POST   | `/api/auth/login`      | Customer login     | No            |
| POST   | `/api/auth/register`   | Register account   | No            |
| POST   | `/api/auth/refresh`    | Refresh token      | Yes           |

### Room Endpoints

| Method | Endpoint               | Description        | Auth Required |
|--------|------------------------|--------------------|---------------|
| GET    | `/api/rooms`           | List all rooms     | No            |
| GET    | `/api/rooms/:id`       | Get room details   | No            |
| POST   | `/api/rooms`           | Create room        | Admin         |
| PUT    | `/api/rooms/:id`       | Update room        | Admin         |
| DELETE | `/api/rooms/:id`       | Delete room        | Admin         |
| PUT    | `/api/rooms/:id/status`| Update status      | Admin/Staff   |

### Booking Endpoints

| Method | Endpoint                     | Description          | Auth Required |
|--------|------------------------------|----------------------|---------------|
| GET    | `/api/bookings`              | List bookings        | User          |
| POST   | `/api/bookings`              | Create booking       | Customer      |
| PUT    | `/api/bookings/:id/status`   | Update status        | User/Admin    |
| GET    | `/api/bookings/:id/services` | Get booked services  | User          |

### Service Endpoints

| Method | Endpoint         | Description        | Auth Required |
|--------|------------------|--------------------|---------------|
| GET    | `/api/services`  | List services      | No            |
| POST   | `/api/services`  | Add service        | Admin         |
| PUT    | `/api/services/:id` | Update service | Admin         |
| DELETE | `/api/services/:id` | Delete service | Admin         |

### Admin Endpoints

| Method | Endpoint                       | Description        | Auth Required |
|--------|--------------------------------|--------------------|---------------|
| GET    | `/api/admin/stats`             | Revenue stats      | Admin         |
| GET    | `/api/admin/feedback`          | All feedback       | Admin         |
| GET    | `/api/admin/invoices`          | All invoices       | Admin         |
| POST   | `/api/admin/invoices`          | Create invoice     | Admin         |
| DELETE | `/api/admin/invoices/:id`      | Delete invoice     | Admin         |
| GET    | `/api/admin/staff`             | List staff         | Admin         |
| POST   | `/api/admin/staff`             | Create staff       | Admin         |
| PUT    | `/api/admin/staff/:id`         | Update staff       | Admin         |

### Feedback Endpoints

| Method | Endpoint          | Description        | Auth Required |
|--------|-------------------|--------------------|---------------|
| POST   | `/api/feedback`   | Submit feedback    | Customer      |
| GET    | `/api/feedback`   | View feedback      | No            |

---

## 🎯 Role-Based Access

### 👑 Administrator
- Full system access
- Manage all resources (rooms, bookings, customers, services)
- View financial reports and analytics
- Create and manage staff accounts
- Access to all admin dashboards and logs

### 👨‍💼 Staff
- Process bookings (confirm, check-in, check-out)
- Update room statuses
- View customer and booking information
- Access staff dashboard and calendar
- Cannot delete or modify system settings

### 🧑 Customer
- Browse and book available rooms
- Manage personal bookings
- View own invoices and history
- Submit feedback and ratings
- Update profile information

---

## 🔒 Security Features

- **JWT Token Authentication** - Stateless, secure session management
- **Password Hashing** - bcryptjs with salt rounds (10)
- **Role-Based Access Control** - Middleware protects endpoints
- **Input Validation** - All inputs validated server-side
- **SQL Injection Prevention** - Parameterized queries only
- **XSS Protection** - Security headers (X-Frame-Options, X-XSS-Protection)
- **CORS Configuration** - Whitelisted origins
- **File Upload Restrictions** - Image-only with size limits (10MB)

---

## 📸 Screenshots

| Page | Description |
|------|-------------|
| `index.html` | Customer home page with room listings |
| `admin-dashboard.html` | Admin analytics dashboard |
| `staff-dashboard.html` | Staff operations center |
| `bookings.html` | Booking management (customer view) |
| `admin-bookings.html` | Admin booking oversight |
| `rooms.html` | Room management (admin) |
| `profile.html` | Customer profile |
| `admin-reports.html` | Revenue reports |

---

## 🧪 Testing

### Test Accounts

**Admin:**
- Username: `admin` (any)
- Password: `@`

**Customer:**
- Register via `/register.html`

**Staff:**
- Created by admin in admin panel

---

## 📝 Database Schema

Key tables:
- `users` - User accounts (customers, staff, admin)
- `customers` - Extended customer data
- `rooms` - Room inventory
- `bookings` - Reservation records
- `services` - Hotel services
- `invoices` - Billing records
- `invoice_services` - Services on invoices
- `feedback` - Customer reviews
- `service_ratings` - Individual service ratings
- `admin_logs` - Audit trail

See `hotel_database.sql` for full schema.

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/AmazingFeature`)
3. **Commit** your changes (`git commit -m 'Add AmazingFeature'`)
4. **Push** to the branch (`git push origin feature/AmazingFeature`)
5. **Open** a Pull Request

### Code Style
- Use 2-space indentation
- Semicolons required
- camelCase for variables/functions
- PascalCase for classes
- Meaningful variable names

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Nguyễn Vĩnh Tiến**
- GitHub: [@NguyenVinhTien2004](https://github.com/NguyenVinhTien2004)
- Project: Hotel Management System

---

## 🙏 Acknowledgments

- Express.js community for excellent documentation
- MySQL for reliable database solution
- Unsplash for high-quality placeholder images
- All contributors and testers

---

## ⚡ Quick Command Reference

```bash
# Install dependencies
npm install

# Run in development
npm run dev

# Run in production
npm start

# Initialize database (manual)
mysql -u root -p quanlykhachsan < hotel_database.sql

# View logs
tail -f logs/app.log

# Stop server
Ctrl + C
```

---

**⭐ Star this repository if you find it useful!**

*Last updated: May 2026*
