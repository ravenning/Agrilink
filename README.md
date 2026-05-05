# 🌿 AgriLink — Land Marketplace Platform

> **Connecting Nigerian Farmers and Landowners through technology.**

A full-stack web application for discovering, leasing, and managing farmland — with GPS tracking, digital contracts, real-time notifications, and an admin dashboard.

---

## 🧱 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, React Router 6, Socket.IO Client, Leaflet Maps |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB + Mongoose |
| **Auth** | JWT (JSON Web Tokens) + bcryptjs |
| **Real-time** | Socket.IO |
| **Maps / GPS** | Leaflet.js + OpenStreetMap + GeoJSON |
| **Validation** | express-validator |

---

## 📁 Project Structure

```
agrilink/
├── src/                        # Backend
│   ├── server.js               # Express + Socket.IO entry point
│   ├── seed.js                 # Database seeder with sample data
│   ├── models/
│   │   ├── User.js             # Farmer / Landowner / Admin
│   │   ├── Land.js             # GPS-enabled land listings
│   │   └── Contract.js         # Full contract lifecycle
│   ├── routes/
│   │   ├── auth.js             # Register, login, profile
│   │   ├── lands.js            # CRUD + nearby GPS search
│   │   ├── contracts.js        # Request, approve, dispute, pay
│   │   ├── gps.js              # GPS pings, GeoJSON, boundaries
│   │   ├── users.js            # Profiles, dashboards, role lists
│   │   └── admin.js            # Stats, user management, disputes
│   ├── middleware/
│   │   ├── auth.js             # JWT protect + authorize
│   │   └── errorHandler.js     # Global error handler
│   └── socket/
│       └── index.js            # Real-time events (GPS, contracts, chat)
├── config/
│   └── db.js                   # MongoDB connection
├── client/                     # Frontend (React)
│   ├── public/index.html
│   └── src/
│       ├── App.jsx             # Router + providers
│       ├── index.css           # Global styles
│       ├── context/
│       │   ├── AuthContext.jsx # JWT auth state
│       │   └── SocketContext.jsx # Real-time socket state
│       ├── services/
│       │   └── api.js          # Axios API layer
│       ├── pages/
│       │   ├── LoginPage.jsx
│       │   ├── RegisterPage.jsx
│       │   ├── DashboardPage.jsx
│       │   ├── LandsPage.jsx
│       │   ├── LandDetailPage.jsx
│       │   ├── ContractsPage.jsx
│       │   ├── ContractDetailPage.jsx
│       │   ├── MapPage.jsx
│       │   ├── AdminPage.jsx
│       │   ├── ProfilePage.jsx
│       │   ├── AddLandPage.jsx  # Landowner land addition form
│       │   └── NotFoundPage.jsx
│       └── components/
│           └── common/
│               └── Layout.jsx  # Sidebar + topbar + notifications
├── .env.example
├── package.json
├── docker-compose.yml
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18+ 
- **MongoDB** (local or [MongoDB Atlas](https://cloud.mongodb.com))
- **npm** or **yarn**

### 1. Clone & Install

```bash
# Clone the project
git clone https://github.com/ravenning/Agrilink.git
cd Agrilink

# Install backend dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/agrilink
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

### 3. Seed the Database

```bash
npm run seed
```

This creates sample users, lands, and contracts. Login credentials:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@agrilink.ng | Admin1234 |
| Landowner | emeka@agrilink.ng | Farmer1234 |
| Farmer | ibrahim@agrilink.ng | Farmer1234 |

### 4. Start the Backend

```bash
npm run dev
# API running at http://localhost:5000
# API docs at http://localhost:5000/api
```

### 5. Start the Frontend

```bash
cd client
npm start
# App running at http://localhost:3000
```

---

## 🐳 Docker (Optional)

```bash
docker-compose up --build
```

This starts MongoDB + backend + frontend together.

---

## 🔌 API Endpoints

### Auth
```
POST   /api/auth/register         Register (farmer or landowner)
POST   /api/auth/login            Login & receive JWT
GET    /api/auth/me               Get current user [auth]
PUT    /api/auth/profile          Update profile [auth]
PUT    /api/auth/change-password  Change password [auth]
```

### Lands
```
GET    /api/lands                 Browse lands (filters: status, soilType, state, price)
GET    /api/lands/nearby          GPS-based nearby search ?lat=&lng=&radius=
GET    /api/lands/my              My listings [landowner]
GET    /api/lands/:id             Land detail + nearby
POST   /api/lands                 Create listing [landowner]
PUT    /api/lands/:id             Update [owner]
DELETE /api/lands/:id             Delete [owner]
```

### Contracts
```
GET    /api/contracts             My contracts [auth]
GET    /api/contracts/:id         Contract detail [auth]
POST   /api/contracts             Request land [farmer]
PUT    /api/contracts/:id/approve Approve [landowner]
PUT    /api/contracts/:id/reject  Reject [landowner]
PUT    /api/contracts/:id/complete Complete [auth]
POST   /api/contracts/:id/dispute File dispute [auth]
PUT    /api/contracts/:id/resolve-dispute Resolve [admin]
POST   /api/contracts/:id/payment Record payment [farmer]
```

### GPS
```
POST   /api/gps/ping              Send GPS coordinates [auth]
GET    /api/gps/live              Live GPS pings [auth]
GET    /api/gps/lands             All land GeoJSON for map
GET    /api/gps/boundary/:landId  Land boundary polygon
PUT    /api/gps/boundary/:landId  Save boundary [owner]
```

### Admin
```
GET    /api/admin/stats           Platform statistics
GET    /api/admin/users           All users
PUT    /api/admin/users/:id/suspend  Suspend/reactivate
PUT    /api/admin/lands/:id/verify   Verify listing
GET    /api/admin/disputes        All disputes
GET    /api/admin/activity        Activity log
```

---

## ⚡ Socket.IO Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `gps_update` | `{ landId, latitude, longitude, accuracy }` | Send GPS ping |
| `send_message` | `{ recipientId, contractId, message }` | In-app message |
| `watch_land` | `{ landId }` | Subscribe to land updates |
| `join_contract` | `{ contractId }` | Join contract room |

### Server → Client
| Event | Description |
|-------|-------------|
| `new_contract_request` | New request on your land |
| `contract_approved` | Your request was approved |
| `contract_rejected` | Your request was rejected |
| `gps_received` | GPS ping received (admin) |
| `dispute_filed` | New dispute filed (admin) |
| `new_message` | Incoming message |

---

## 🗺️ Key Features

### Land Discovery
- Browse GPS-verified farmland across all Nigerian states
- Filter by soil type, price range, size, water access
- Geospatial "nearby" search using MongoDB `$near`

### Land Management (NEW)
- Landowners can add newly acquired land through comprehensive form
- GPS coordinates integration for precise location mapping
- Detailed land characteristics (soil type, terrain, water access)
- Dynamic feature tagging system
- Pricing configuration with negotiable options

### Contract System
Full lifecycle: **Requested → Approved → Active → Completed** (or Rejected / Disputed)

### GPS & Maps
- Interactive Leaflet map with OpenStreetMap tiles
- Click "Ping My Location" for real GPS coordinates
- Live GPS tracking (pings every 10s via Socket.IO)
- GeoJSON export for all land locations
- Polygon boundary storage per land

### Real-time (Socket.IO)
- Contract notifications pushed instantly
- Live GPS pings visible on admin dashboard
- In-app messaging between farmer and landowner
- Account suspension notification

### Admin Panel
- Full platform stats with charts
- Manage all users (verify, suspend)
- Dispute resolution workflow
- Activity log

---

## 🔒 Security

- Passwords hashed with bcryptjs (12 rounds)
- JWT with configurable expiry
- Role-based route protection (farmer / landowner / admin)
- Input validation on all endpoints via express-validator
- Inactive user login blocked at middleware level

---

## 🔧 Production Checklist

- [ ] Set strong `JWT_SECRET` in production `.env`
- [ ] Use MongoDB Atlas or secured MongoDB instance
- [ ] Add rate limiting (`express-rate-limit`)
- [ ] Add file upload to Cloudinary/S3 (replace local `multer`)
- [ ] Add email notifications (Nodemailer / SendGrid)
- [ ] Add HTTPS / SSL termination (Nginx)
- [ ] Enable Redis for GPS store and session caching
- [ ] Add payment gateway (Paystack / Flutterwave) for contract payments

---

## 📄 License

MIT License — Free to use, modify, and distribute.

---

*Built with ❤️ for Nigerian Agriculture*
