# Vibe — Real-Time Messaging Platform

**A full-stack, production-ready real-time messaging application built with Node.js, Express, PostgreSQL, Prisma, Socket.io, React 19, and Tailwind CSS v4.**

---

## ✨ Key Features

| Feature | Implementation Details |
|---|---|
| **Real-Time Messaging** | Bi-directional WebSocket delivery via Socket.io rooms for both DMs and group channels |
| **JWT Token Rotation** | Short-lived access tokens (15m) + rotating refresh tokens (7d) with automatic Axios retry queue |
| **Channels & Discovery** | Create public/private channels, browse & join public channels, inspect channel members & roles |
| **Direct Messages** | 1-on-1 conversations with live read receipts (`CheckCheck`) and date dividers |
| **Live Presence & Typing** | Multi-tab online/offline tracking (`users:online_list`, `user:online`) and typing indicators |
| **Friends System** | Send, accept, decline, and cancel friend requests with instant Socket.io notifications |
| **Media & Emoji** | Drag-and-drop or paste (`Ctrl+V`) images, lazy-loaded Emoji Picker, full-screen Image Lightbox, Cloudinary + local fallback |
| **Command Palette (`⌘K`)** | Keyboard-driven quick switcher (`Ctrl+K` / `⌘K`) to jump across channels and people |
| **Responsive Obsidian UI** | Custom dark glassmorphism design system with mobile slide-over navigation and right-hand info drawer |
| **Security & Hardening** | Helmet CSP, CORS, bcrypt (12 rounds), `express-validator`, rate limiting, and Prisma parameterized queries |

---

## 🛠 Tech Stack

- **Backend:** Node.js, Express 5, Prisma ORM 6, PostgreSQL, Socket.io 4, JWT, bcryptjs, Multer, Cloudinary, Helmet, Morgan
- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Zustand 5, TanStack Query 5, React Router 7, Framer Motion 12, Lucide React

---

## 📁 Project Structure

```
messaging-app/
├── prisma/
│   └── schema.prisma              # Users, Messages, Channels, ChannelMembers, Friendships, RefreshTokens
├── src/
│   ├── app.js                     # Express config, Helmet CSP, rate limiting, static SPA serving
│   ├── index.js                   # HTTP + Socket.io server entry & graceful shutdown
│   ├── db/
│   │   ├── client.js              # PrismaClient singleton
│   │   └── seed.js                # Demo users, channels, friendships, and conversations
│   ├── middleware/                # authenticate, validate, errorHandler, notFound
│   ├── routes/                    # auth, users, messages, channels, friends, upload
│   ├── sockets/
│   │   ├── index.js               # Socket.io auth, presence, typing, read receipts
│   │   └── io.js                  # Shared Socket.io accessor
│   └── utils/jwt.js               # Access/refresh token generation & rotation
├── tests/
│   └── app.test.js                # Node test runner suite (API, validation, auth, SPA, Socket.io)
├── client/                        # React + Vite + Tailwind v4 frontend
├── Dockerfile                     # Multi-stage production container
├── docker-compose.yml             # App + PostgreSQL 16 local/prod stack
└── Procfile                       # Railway / Render process config
```

---

## 🚀 Getting Started

### Option 1: Docker Compose (fastest)
```bash
docker compose up --build
```
App runs at `http://localhost:5000`.

### Option 2: Local Development
#### 1. Install dependencies
```bash
npm install
cd client && npm install && cd ..
```

#### 2. Configure environment
```bash
cp .env.example .env
# Update DATABASE_URL and JWT secrets in .env
# (Cloudinary keys are optional in dev — uploads automatically fall back to /uploads)
```

#### 3. Setup database & seed demo data
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

#### 4. Run dev servers
```bash
# Terminal 1 — Backend API + Socket.io
npm run dev

# Terminal 2 — Vite React frontend
cd client && npm run dev
```
Open `http://localhost:5173`.

### Demo Credentials (after seeding)
| Email | Password |
|---|---|
| `alex@vibe.app` | `password123` |
| `sarah@vibe.app` | `password123` |
| `mike@vibe.app` | `password123` |

---

## 🧪 Testing & Production Build

```bash
# Build frontend + generate Prisma client
npm run build

# Run API & Socket.io tests
npm test

# Start unified production server (serves API + built React SPA)
NODE_ENV=production npm start
```
