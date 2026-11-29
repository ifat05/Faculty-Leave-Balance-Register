# Faculty Leave Balance Register

A web-based Faculty Leave Balance Register application for colleges to manage faculty information, leave balances, applications, approvals (HOD and Principal), absence tracking, reminders, and leave analytics.

> **Project Phase**: **Phase 2: Backend, MongoDB, and Real Authentication Integration**  
> Complete authentication, database models (`User`, `OTPRecord`), HTTP-only cookie sessions, role-based access control, first-login password enforcement, and real Gmail SMTP email OTP password recovery.

---

## 1. Technology Stack

### Frontend
- **Framework & Bundler**: React.js (v19) + Vite
- **Language**: JavaScript (ES6+)
- **Styling**: Tailwind CSS v4 with `@tailwindcss/vite`
- **Routing**: React Router (v7) with `ProtectedRoute`
- **Icons**: Lucide React
- **Session Management**: React Context (`AuthContext`) with native `credentials: 'include'`

### Backend
- **Runtime & Framework**: Node.js & Express.js
- **Language**: JavaScript (CommonJS)
- **Database ODM**: Mongoose
- **Authentication**: JSON Web Tokens (JWT) stored exclusively in secure **HTTP-only cookies**
- **Password & Token Security**: `bcryptjs` (passwords and OTPs), `crypto` (secure tokens, temporary passwords, SHA-256)
- **Email Delivery**: `nodemailer` with Gmail SMTP (App Password)
- **Rate Limiting**: `express-rate-limit`

### Database
- **Engine**: MongoDB Atlas or local MongoDB instance
- **Collections**: `users`, `otprecords` (with TTL index for automated expiry cleanup)

---

## 2. Project Architecture & Directory Structure

```text
faculty-leave-balance-register/
├── .gitignore                      # Excludes node_modules, .env, dist, logs
├── README.md                       # Comprehensive project documentation
│
├── backend/                        # Express API Server
│   ├── .env.example                # Environment variables template
│   ├── package.json                # Dependencies and scripts (dev, start, seed)
│   └── src/
│       ├── config/
│       │   └── db.js               # MongoDB connection logic (graceful error handling)
│       ├── controllers/
│       │   ├── auth.controller.js  # Login, logout, me, changePassword, forgotPassword, verifyOtp, resetPassword
│       │   └── user.controller.js  # Admin user creation with temporary password generation
│       ├── middleware/
│       │   ├── auth.js             # protect (HTTP-only cookie + tokenVersion check), authorize (RBAC)
│       │   ├── errorHandler.js     # Centralized 404 & 500 error handling
│       │   └── rateLimiter.js      # Rate limiting (login, forgot-password, OTP verification)
│       ├── models/
│       │   ├── OTPRecord.js        # OTP records, attempts, cooldown, reset token hash, TTL index
│       │   └── User.js             # User accounts, unique IDs, tokenVersion, roles
│       ├── routes/
│       │   ├── auth.routes.js      # /api/auth/* endpoints
│       │   ├── health.routes.js    # /api/health endpoint
│       │   └── user.routes.js      # /api/users endpoint (Principal-only)
│       ├── scripts/
│       │   └── seed.js             # Idempotent database seed script for demonstration accounts
│       ├── services/
│       │   ├── email.service.js    # Nodemailer Gmail SMTP OTP email dispatch
│       │   └── token.service.js    # JWT generation, cookie setting/clearing, token hashing
│       ├── app.js                  # Express setup, cookie-parser, CORS, route mounts
│       └── server.js               # Server startup & listener
│
└── frontend/                       # Vite + React Client
    ├── index.html                  # HTML template
    ├── package.json                # Frontend dependencies
    ├── vite.config.js              # Vite config with @tailwindcss/vite
    ├── public/                     # Favicons & static assets
    └── src/
        ├── components/
        │   └── ProtectedRoute.jsx  # Route guard (session check, mustChangePassword guard, RBAC)
        ├── context/
        │   └── AuthContext.jsx     # Global authentication provider (checkAuth, login, logout)
        ├── data/
        │   └── demoAccounts.js     # Demo accounts, departments, designations
        ├── layouts/
        │   ├── AuthLayout.jsx      # University administration auth shell
        │   └── DashboardShell.jsx  # Reusable authenticated dashboard layout with user header
        ├── pages/
        │   ├── dashboards/
        │   │   ├── AdminDashboard.jsx      # Administrator landing page (/dashboard/admin)
        │   │   ├── FacultyDashboard.jsx    # Faculty landing page (/dashboard/faculty)
        │   │   ├── HodDashboard.jsx        # HOD landing page (/dashboard/hod)
        │   │   └── PrincipalDashboard.jsx  # Principal landing page (/dashboard/principal)
        │   ├── ChangePassword.jsx  # First-login password change (/change-password)
        │   ├── CreateAccount.jsx   # Admin-only user provisioning (/create-account)
        │   ├── ForgotPassword.jsx  # Real email OTP request (/forgot-password)
        │   ├── Login.jsx           # Portal login (/login)
        │   ├── NotFound.jsx        # Formal 404 page
        │   ├── ResetPassword.jsx   # OTP-verified password reset (/reset-password)
        │   ├── VerifyOtp.jsx       # 6-digit OTP verification with timer (/verify-otp)
        │   └── Welcome.jsx         # Phase 0 foundation status inspector (/foundation-status)
        ├── routes/
        │   └── AppRoutes.jsx       # Client route definitions with ProtectedRoute guards
        ├── services/
        │   └── api.js              # Backend API client with credentials: 'include'
        ├── utils/
        │   └── validation.js       # Form validators, strength meter, crypto password generator
        ├── App.jsx                 # Root component wrapped in AuthProvider & BrowserRouter
        └── index.css               # Tailwind CSS v4 styling & theme tokens
```

---

## 3. Environment Variables Configuration

Create a file named `.env` in the `backend/` folder:

```bash
# On Windows PowerShell:
Copy-Item backend/.env.example backend/.env
```

Populate `backend/.env` with your values:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Frontend Client URL (for CORS credentials)
CLIENT_URL=http://localhost:5173

# MongoDB Connection String (Atlas or Local MongoDB)
# Replace with your Atlas connection string:
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/faculty_leave_db?retryWrites=true&w=majority

# JWT Authentication
JWT_SECRET=your_jwt_secret_key_minimum_32_characters_long
JWT_EXPIRES_IN=1d

# HTTP-Only Authentication Cookie Name
COOKIE_NAME=flr_token

# Gmail SMTP Configuration for Real Email OTP Delivery
# Requires 2-Step Verification enabled and a 16-character App Password:
EMAIL_USER=your_college_admin_email@gmail.com
EMAIL_PASS=your_gmail_16_character_app_password
```

> [!SECURITY]
> The `.env` file is excluded from Git via `.gitignore` and must **never** be committed to version control.

---

## 4. Gmail App Password Setup Instructions

To enable real OTP delivery for password reset via Gmail SMTP without paid services:

1. Log into your [Google Account](https://myaccount.google.com/).
2. Navigate to **Security** > **How you sign in to Google** > enable **2-Step Verification** (if not already enabled).
3. Search for **App passwords** in the top search bar (or visit [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)).
4. Enter an app name, e.g., `Faculty Leave Register`, and click **Create**.
5. Google will generate a **16-character passcode** (e.g., `abcd efgh ijkl mnop`).
6. Copy this 16-character passcode and paste it into `backend/.env` as `EMAIL_PASS` (without spaces):
   ```env
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=abcdefghijklmnop
   ```
7. Restart the backend. Password reset requests will now deliver actual 6-digit OTPs directly to recipient inboxes.

> [!NOTE]
> If Gmail credentials are not configured, the backend starts normally, logins continue working, and forgot-password requests display a clear configuration advisory rather than crashing.

---

## 5. MongoDB Atlas Setup & Demonstration Seeding

### Connect MongoDB Atlas
1. Log into [MongoDB Atlas](https://cloud.mongodb.com/).
2. Create or select a cluster.
3. In **Network Access**, ensure your IP address is whitelisted (or `0.0.0.0/0` for development).
4. In **Database Access**, create a user and copy the connection string.
5. Set `MONGODB_URI` in `backend/.env`.

### Seed Demonstration Accounts
Run the seed script from the `backend/` directory:
```bash
cd backend
npm run seed
```

This populates MongoDB with three role demonstration accounts plus a first-login test account:

| Role | Name | Institutional Email | Seed Password | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **FACULTY** | Dr. Sarah Jenkins | `faculty@college.edu` | `Password@123` | Regular faculty leave applicant |
| **HOD** | Prof. Michael Chang | `hod.cse@college.edu` | `Password@123` | Head of Department leave reviewer |
| **PRINCIPAL** | Dr. Eleanor Davies | `principal@college.edu` | `Password@123` | Institutional head providing final approvals & user provisioning |
| **FACULTY (New)** | Dr. James Wilson | `newfaculty@college.edu` | `Temp#Password123` | **First-login test account**: forces immediate password change |

*(Note: Legacy `admin@college.edu` is also seeded with role `PRINCIPAL` to ensure backwards compatibility with previous evaluation sessions).*

---

## 6. Running the Application

### Start Backend API Server
```bash
cd backend
npm run dev     # Starts nodemon on http://localhost:5000
```

### Start Frontend Client
In a separate terminal:
```bash
cd frontend
npm run dev     # Starts Vite dev server on http://localhost:5173
```

---

## 7. API Endpoints Reference

### Health Check
- `GET /api/health`: Health status and dynamic MongoDB connectivity check.

### Authentication (`/api/auth/*`)
- `POST /api/auth/login`: Authenticates user, verifies bcrypt hash, checks `isActive`, generates JWT, sets HTTP-only cookie.
- `POST /api/auth/logout`: Clears HTTP-only cookie.
- `GET /api/auth/me`: Retrieves current authenticated user profile using cookie session (enforces `tokenVersion` check).
- `POST /api/auth/change-password`: Validates current password, validates new password strength, updates password hash, increments `tokenVersion`, and clears `mustChangePassword`.
- `POST /api/auth/forgot-password`: Rate-limited; enforces 60-second cooldown; generates 6-digit random OTP, hashes it, saves record (5-min expiry), sends email via Gmail SMTP without leaking email existence.
- `POST /api/auth/verify-otp`: Rate-limited; verifies OTP against stored hash; enforces 5-min expiry and max 5 attempts; marks OTP used; issues short-lived single-use `resetToken`.
- `POST /api/auth/reset-password`: Validates `resetToken` hash, updates password, increments `tokenVersion` (invalidates older sessions), invalidates all outstanding OTPs for the user.

### Account Provisioning (`/api/users`)
- `POST /api/users`: **Principal-only**; creates new user account, validates fields, ensures unique employee ID and email, generates secure temporary password, hashes it, sets `mustChangePassword: true`, and returns the temporary password once to the principal.

---

## 8. Role-Based Access Control Summary

| Route | Minimum Required Role | Behavior for Unauthorized Users |
| :--- | :--- | :--- |
| `/login` | Public | Authenticated users can browse or sign in |
| `/create-account` | `PRINCIPAL` only | Redirects non-principals to their designated dashboard |
| `/change-password` | Authenticated | Mandatory for users with `mustChangePassword: true` |
| `/dashboard/faculty` | `FACULTY` | Redirects other roles to their specific dashboard |
| `/dashboard/admin` | Redirect | Automatically redirects to `/dashboard/principal` |
| `/dashboard/hod` | `HOD` | Redirects non-HODs |
| `/dashboard/principal` | `PRINCIPAL` | Redirects non-principals |
