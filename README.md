# Faculty Leave Balance Register

A web-based Faculty Leave Balance Register application for colleges to manage faculty information, leave balances, applications, approvals (HOD and Principal), absence tracking, reminders, and leave analytics.

> **Project Phase**: **Phase 0: Project Initialization and Foundation**  
> This repository contains the foundational scaffolding, tooling, database connection utilities, and health checks. Core application features (authentication, dashboards, leave records) will be implemented in subsequent phases.

---

## 1. Technology Stack

### Frontend
- **Framework / Bundler**: [React.js](https://react.dev/) (v19) with [Vite](https://vitejs.dev/)
- **Language**: JavaScript (ES6+)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) with `@tailwindcss/vite`
- **Routing**: [React Router](https://reactrouter.com/) (v7)
- **Icons**: [Lucide React](https://lucide.dev/)

### Backend
- **Runtime & Framework**: [Node.js](https://nodejs.org/) & [Express.js](https://expressjs.com/)
- **Language**: JavaScript (CommonJS)
- **Database ODM**: [Mongoose](https://mongoosejs.com/)
- **Utilities**: `dotenv` (environment variables), `cors` (Cross-Origin Resource Sharing)
- **Development Tool**: `nodemon` (auto-reloading in development)

### Database
- **Database Engine**: [MongoDB Atlas](https://www.mongodb.com/atlas) (Cloud) or local MongoDB instance

---

## 2. Project Structure

```text
faculty-leave-balance-register/
├── .gitignore                      # Top-level git ignore (secrets, builds, node_modules)
├── README.md                       # Comprehensive project documentation
│
├── backend/                        # Express API Server
│   ├── .env.example                # Example environment variables template
│   ├── package.json                # Backend dependencies and scripts
│   └── src/
│       ├── config/
│       │   └── db.js               # MongoDB connection logic (graceful error handling)
│       ├── controllers/            # Request handlers (Phase 1+)
│       ├── middleware/
│       │   └── errorHandler.js     # Centralized 404 & error handling
│       ├── models/                 # Mongoose data models (Phase 1+)
│       ├── routes/
│       │   └── health.routes.js    # Health check route (/api/health)
│       ├── services/               # Business logic services (Phase 1+)
│       ├── utils/                  # Helper utilities (Phase 1+)
│       ├── app.js                  # Express application setup & middleware
│       └── server.js               # Server entry point & listener
│
└── frontend/                       # Vite + React Client
    ├── index.html                  # HTML template
    ├── package.json                # Frontend dependencies and scripts
    ├── vite.config.js              # Vite configuration with @tailwindcss/vite
    ├── public/                     # Static assets (favicons, icons)
    └── src/
        ├── assets/                 # Images and SVGs
        ├── components/             # Reusable UI components (Phase 1+)
        ├── data/                   # Lookup data and constants (Phase 1+)
        ├── hooks/                  # Custom React hooks (Phase 1+)
        ├── layouts/                # Layout containers (Phase 1+)
        ├── pages/
        │   └── Welcome.jsx         # Temporary Phase 0 verification page
        ├── routes/
        │   └── AppRoutes.jsx       # Client-side route declarations
        ├── services/
        │   └── api.js              # API client and health check caller
        ├── utils/                  # Formatting & date utilities (Phase 1+)
        ├── App.jsx                 # Root component with BrowserRouter
        ├── index.css               # Global Tailwind CSS v4 styling
        └── main.jsx                # React DOM render entry point
```

---

## 3. Installation Instructions

### Prerequisites
- **Node.js**: v18.0.0 or higher (v22+ recommended)
- **npm**: v9.0.0 or higher
- **Git**

### Step 1: Clone or Navigate to the Workspace
```bash
cd "Faculty Leave Balance Register"
```

### Step 2: Install Backend Dependencies
```bash
cd backend
npm install
```

### Step 3: Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

---

## 4. Environment Variables Configuration

The backend requires an `.env` file to configure port and database settings.

### How to set up `.env`
1. Navigate to the `backend` folder.
2. Duplicate `.env.example` and rename it to `.env`:
   ```bash
   cp .env.example .env     # On Linux / macOS
   copy .env.example .env   # On Windows Command Prompt
   Copy-Item .env.example .env # On Windows PowerShell
   ```
3. Edit `backend/.env` with your values:
   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string_here
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   ```

> [!SECURITY]
> The `.env` file is excluded in `.gitignore` and must **never** be committed to version control.

---

## 5. MongoDB Atlas Configuration

If you do not have MongoDB credentials yet, the backend will **still start and operate normally** with a logged advisory, allowing `/api/health` testing.

When ready to connect to MongoDB Atlas:
1. Log into your [MongoDB Atlas Console](https://cloud.mongodb.com/).
2. Create or select a cluster (e.g. Shared free tier M0).
3. Under **Security > Database Access**, add a database user with read and write permissions (note down the username and password).
4. Under **Security > Network Access**, add your current IP address (or `0.0.0.0/0` for development access).
5. Under **Deployment > Database**, click **Connect** > **Drivers** (Node.js).
6. Copy the connection string (format: `mongodb+srv://<username>:<password>@cluster0.mongodb.net/faculty_leave_db?retryWrites=true&w=majority`).
7. Paste this string into `backend/.env` as `MONGODB_URI`:
   ```env
   MONGODB_URI=mongodb+srv://admin:YourSecurePassword@cluster0.mongodb.net/faculty_leave_db?retryWrites=true&w=majority
   ```
8. Restart the backend server. The console will display:
   ```text
   ✅ [MongoDB Connected] Host: cluster0-shard-00-00.mongodb.net
   ```

---

## 6. Running the Application

### Start Backend Server
From the project root:
```bash
cd backend
npm run dev     # Starts with nodemon (auto-reloads on file changes)
# or:
npm start       # Starts with standard node
```
The backend will run at: `http://localhost:5000`

### Start Frontend Client
In a separate terminal, from the project root:
```bash
cd frontend
npm run dev
```
The frontend will run at: `http://localhost:5173`

---

## 7. API Health-Check Endpoint

- **Endpoint**: `GET /api/health`
- **Full URL**: `http://localhost:5000/api/health`
- **Method**: `GET`
- **Behavior**: Accessible at all times, whether MongoDB is connected or disconnected.

### Example Response (Database not configured):
```json
{
  "success": true,
  "message": "Faculty Leave Balance Register API is running",
  "database": {
    "status": "not configured"
  },
  "timestamp": "2026-11-20T17:03:38.936Z"
}
```

### Example Response (Database connected):
```json
{
  "success": true,
  "message": "Faculty Leave Balance Register API is running",
  "database": {
    "status": "connected"
  },
  "timestamp": "2026-11-20T17:05:12.110Z"
}
```

---

## 8. Verification & Testing Summary

| Component | Status | Notes |
| :--- | :--- | :--- |
| **Backend Express Server** | Verified | Express app with JSON parser and CORS configured |
| **API Health Check** | Verified | Tested `GET /api/health` returning HTTP 200 JSON |
| **MongoDB Handler** | Verified | Gracefully handles missing URI / disconnects |
| **Frontend Vite + React** | Verified | React 19 + Vite initialized |
| **Tailwind CSS v4** | Verified | Configured with `@tailwindcss/vite` and compiled in build |
| **React Router** | Verified | Configured with `BrowserRouter` and routes |
| **Lucide Icons** | Verified | Rendered on temporary Welcome page |
| **Secrets Exclusion** | Verified | `.gitignore` verified with `git status` |
