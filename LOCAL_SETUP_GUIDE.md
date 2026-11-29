# Faculty Leave Balance Register – Local Setup & Troubleshooting Guide

This guide is designed for running and testing the complete **Faculty Leave Balance Register** web application manually in **Visual Studio Code** without external AI coding assistants.

---

## 1. Project Startup Requirements

### 1.1 Folder to Open in VS Code
1. Open Visual Studio Code.
2. Select **File > Open Folder...** (or press `Ctrl + K, Ctrl + O`).
3. Select the root project folder:
   ```text
   Faculty Leave Balance Register
   ```
4. Verify the File Explorer panel shows two main folders: `backend/` and `frontend/`.

### 1.2 Required Software & Versions
- **Operating System**: Windows 10/11, macOS, or Linux.
- **Node.js**: **v18.0.0 or higher** (Recommended: **v22 LTS**; verified with `v22.20.0`).
- **npm**: **v9.0.0 or higher** (verified with `10.9.3`).
- **Web Browser**: Google Chrome, Mozilla Firefox, Microsoft Edge, or Brave.
- **MongoDB**: **No local MongoDB installation is needed**. The application connects to **MongoDB Atlas** (cloud database) via the connection string in `backend/.env`.

### 1.3 Recommended VS Code Extensions (Optional)
- **Tailwind CSS IntelliSense** (by Tailwind Labs)
- **ESLint** (by Microsoft)
- **Prettier - Code formatter** (by Prettier)

### 1.4 How to Check Node.js and npm
Open a terminal in VS Code (`Ctrl + ~`) and run:
```powershell
node -v
npm -v
```
If version numbers appear (e.g. `v22.20.0` and `10.9.3`), your environment is ready.

---

## 2. Backend Startup

### 2.1 Backend Details
- **Directory**: `backend/`
- **Entry File**: `backend/src/server.js`
- **Default Port**: `5000` (`http://localhost:5000`)
- **Health Endpoint**: `http://localhost:5000/api/health`

### 2.2 First-Time Dependency Installation
In your VS Code terminal, navigate to the `backend` folder and install dependencies:
```powershell
cd backend
npm install
```

### 2.3 Starting the Backend
Run the development server with automatic file reloading:
```powershell
npm run dev
```
*(Under the hood, this runs `nodemon --use-system-ca src/server.js`.)*

### 2.4 How to Confirm the Backend is Running
When started successfully, the terminal will display:
```text
=================================================
🚀 Faculty Leave Balance Register API
📡 Server running on http://localhost:5000
🩺 Health check:   http://localhost:5000/api/health
🌍 Environment:    development
✉️  Email Service:  Gmail SMTP (Configured)
=================================================

✅ [MongoDB Connected] Host: ...
```

### 2.5 Verifying Database & API Health
Open your web browser and navigate to:
```text
http://localhost:5000/api/health
```
You should see a JSON response confirming database connectivity:
```json
{
  "success": true,
  "message": "Faculty Leave Balance Register API is running",
  "database": {
    "status": "connected"
  },
  "emailService": {
    "configured": true
  }
}
```

---

## 3. Frontend Startup

### 3.1 Frontend Details
- **Directory**: `frontend/`
- **Tech Stack**: React 19, Vite, Tailwind CSS v4, Lucide Icons
- **Default Port**: `5173`
- **Browser URL**: `http://localhost:5173`

### 3.2 First-Time Dependency Installation
Open a second terminal in VS Code, navigate to `frontend`, and run:
```powershell
cd frontend
npm install
```

### 3.3 Starting the Frontend
Run the Vite development server:
```powershell
npm run dev
```

### 3.4 How to Confirm the Frontend is Running
The terminal will display:
```text
  VITE v8.3.8  ready in 250 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```
Open **`http://localhost:5173`** in your browser. You will see the Welcome / Portal Login screen.

### 3.5 How Frontend Connects to Backend
In `frontend/src/services/api.js`, all requests target:
```javascript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
```
Requests include `credentials: 'include'` so HTTP-only session cookies (`flr_token`) are automatically passed back and forth between browser and backend.

---

## 4. Gmail OTP Email Configuration

The system uses **real Gmail SMTP** via Nodemailer to send single-use 6-digit OTP verification codes for the Forgot Password flow.

### 4.1 Required Environment Variables
In `backend/.env`, the following variables control email delivery:
- `EMAIL_USER`: Your active Google / Gmail account address (e.g. `yourname@gmail.com`).
- `EMAIL_PASS`: A dedicated **16-character Google App Password** (e.g. `abcd efgh ijkl mnop`).

> [!IMPORTANT]
> Never use your regular Gmail account login password. Google blocks standard password authentication for SMTP. You MUST use a Google App Password.

### 4.2 Exact Location of the `.env` File
```text
Faculty Leave Balance Register/
└── backend/
    ├── .env          <-- MUST BE IN THIS EXACT DIRECTORY
    └── .env.example
```
*(There is NO `.env` file needed in the root folder or in `frontend/` for default local execution.)*

### 4.3 How to Generate a Gmail App Password
If you ever need a new App Password:
1. Go to your **Google Account**: [https://myaccount.google.com/](https://myaccount.google.com/).
2. Navigate to the **Security** tab on the left menu.
3. Ensure **2-Step Verification** is turned **ON**.
4. In the search box at the top, type **"App passwords"** and click on it.
5. Enter an App Name (e.g., `Faculty Leave Portal`) and click **Create**.
6. A 16-character code will appear (e.g., `xxxx yyyy zzzz wwww`).
7. Copy this code into `backend/.env` as `EMAIL_PASS=xxxxyyyyzzzzwwww` (spaces can be omitted or included).

### 4.4 Confirming Email Service Status
When the backend starts, look for this line in the console:
```text
✉️  Email Service:  Gmail SMTP (Configured)
```
If it says `(Not Configured)`, check that both `EMAIL_USER` and `EMAIL_PASS` exist in `backend/.env`.

### 4.5 Testing Forgot Password and OTP Delivery
1. Open `http://localhost:5173/forgot-password` in your browser.
2. Enter the registered email address of an active account (e.g., `faculty@college.edu` or a faculty account created with your real Gmail address).
3. Click **Send Verification Code**.
4. The page will redirect to `/verify-otp`.
5. Check your email inbox.
   > **Note**: If you do not see the email in your Primary inbox, check the **Spam / Junk** folder.
6. Enter the 6-digit verification code, set a new password, and verify that login succeeds with the new password.

---

## 5. Environment Files Reference

### 5.1 Required File: `backend/.env`
Create `backend/.env` (or copy from `backend/.env.example`) with the following structure:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Frontend Client URL (for CORS and Cookie Origin)
CLIENT_URL=http://localhost:5173

# MongoDB Connection String (Atlas Cluster)
MONGODB_URI=your_mongodb_atlas_connection_string_here

# JWT Authentication
JWT_SECRET=your_secure_random_secret_at_least_32_characters_long
JWT_EXPIRES_IN=1d

# HTTP-Only Authentication Cookie Name
COOKIE_NAME=flr_token

# Gmail SMTP Configuration for Real Email OTP Delivery
EMAIL_USER=your_gmail_address_here
EMAIL_PASS=your_16_character_gmail_app_password_here
```

### 5.2 What to Do if `.env` is Missing on Another Laptop
If you clone or move the project to a new computer:
1. Open the project in VS Code.
2. In the `backend` folder, duplicate `.env.example` and rename the copy to `.env`.
3. Paste your MongoDB Atlas URI into `MONGODB_URI`.
4. Enter any random 32+ character string into `JWT_SECRET`.
5. Enter your Gmail address and 16-character App Password into `EMAIL_USER` and `EMAIL_PASS`.
6. Save the file.

---

## 6. Complete VS Code Terminal Arrangement

For the smoothest development workflow, run **three separate terminal tabs** inside VS Code:

### How to Open Split / Multiple Terminals in VS Code
- Press `Ctrl + ~` to open the Terminal panel.
- Click the **`+`** icon on the top right of the terminal panel to add new terminal tabs.
- Rename each tab (right click tab > **Rename...**) so you can identify them easily:

```text
┌─────────────────────────┬─────────────────────────┬─────────────────────────┐
│  Terminal 1: [Backend]  │  Terminal 2: [Frontend] │  Terminal 3: [Commands] │
└─────────────────────────┴─────────────────────────┴─────────────────────────┘
```

### Step-by-Step Terminal Commands

#### Terminal 1: Backend Server (Port 5000)
```powershell
cd "c:\Users\Ifatnaaz\OneDrive\Desktop\Faculty Leave Balance Register\backend"
npm run dev
```
*Leave this terminal running continuously.*

#### Terminal 2: Frontend App (Port 5173)
```powershell
cd "c:\Users\Ifatnaaz\OneDrive\Desktop\Faculty Leave Balance Register\frontend"
npm run dev
```
*Leave this terminal running continuously.*

#### Terminal 3: Database Seeding & Diagnostics
```powershell
cd "c:\Users\Ifatnaaz\OneDrive\Desktop\Faculty Leave Balance Register\backend"
```
*Use this terminal to run seed scripts, tests, or status checks whenever needed.*

---

## 7. Application Testing Checklist

Use this checklist to verify every feature manually in your browser:

### 1. Initial Verification
- [ ] Backend terminal shows `🚀 Faculty Leave Balance Register API` and `✅ [MongoDB Connected]`.
- [ ] Browser at `http://localhost:5000/api/health` returns `{"status":"connected"}`.
- [ ] Browser at `http://localhost:5173` loads the Portal landing page.

### 2. Role-Based Login Verification
Log in with each of the seeded demo accounts:

| Role | Email | Password | Expected Dashboard |
| :--- | :--- | :--- | :--- |
| **Faculty** | `faculty@college.edu` | `Password@123` | Faculty Dashboard (`/dashboard/faculty`) |
| **HOD** | `hod.cse@college.edu` | `Password@123` | HOD Dashboard (`/dashboard/hod`) |
| **Principal** | `principal@college.edu` | `Password@123` | Principal Dashboard (`/dashboard/principal`) |

*(Note: Legacy `admin@college.edu` credentials now also log in as **Principal**).*

### 3. Session Persistence & Logout
- [ ] Log in as Faculty.
- [ ] Press `F5` / Refresh the browser page. Confirm you remain logged in on the dashboard.
- [ ] Click the user avatar menu and select **Sign Out**. Confirm you are redirected to `/login` and accessing `/dashboard/faculty` directly redirects back to login.

### 4. Principal Creates Faculty Account
- [ ] Log in as `principal@college.edu` (or `admin@college.edu`).
- [ ] Click **Register Faculty Account** on the Principal Dashboard or navigate to `/create-account`.
- [ ] Enter a new faculty member's name, employee ID, email, department, and designation.
- [ ] Click **Create Faculty Account**.
- [ ] Confirm a popup modal appears showing the **Generated Temporary Password** and account summary.

### 5. Mandatory First-Login Password Change
- [ ] Log in as `newfaculty@college.edu` with temporary password `Temp#Password123` (or the new account created above).
- [ ] Confirm the application automatically redirects to the **Change Temporary Password** screen (`/change-password`).
- [ ] Enter the temporary password, choose a new secure password (e.g. `MyNewPassword#2026`), confirm, and submit.
- [ ] Confirm you are redirected to the Faculty Dashboard.
- [ ] Log out, and confirm you can now log in using the new password.

### 6. Forgot Password, OTP Delivery & Password Reset
- [ ] Navigate to `http://localhost:5173/forgot-password`.
- [ ] Enter an email registered in the system (e.g. `faculty@college.edu` or an active account created with your Gmail).
- [ ] Click **Send Verification Code**.
- [ ] Check your Gmail Inbox and Spam folder for the 6-digit code.
- [ ] Enter the 6 digits on `/verify-otp`.
- [ ] Enter and confirm a new password on `/reset-password`.
- [ ] Confirm you can now log in with the new password.

### 7. Resetting Demo Accounts to Pristine State
If at any point passwords are changed or test accounts clutter the database, reset all 5 demonstration accounts to their original state by running in Terminal 3:
```powershell
npm run seed
```

---

## 8. Common Problems & How to Resolve Them

### 8.1 Port 5000 Already in Use
**Symptom**: `Error: listen EADDRINUSE: address already in use :::5000`  
**Cause**: A previous background Node process is still holding port 5000.  
**Solution (PowerShell)**:
```powershell
Stop-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess -Force
```
After freeing the port, rerun `npm run dev`.

### 8.2 Port 5173 Already in Use
**Symptom**: Vite starts on `http://localhost:5174` instead of `5173`.  
**Cause**: A previous Vite process is running on 5173.  
**Solution (PowerShell)**:
```powershell
Stop-Process -Id (Get-NetTCPConnection -LocalPort 5173).OwningProcess -Force
```
Then restart the frontend in Terminal 2 with `npm run dev`.

### 8.3 MongoDB Atlas Connection Errors
**Symptom**: `❌ [MongoDB Connection Error] Could not connect to any servers in your MongoDB Atlas cluster.`  
**Cause**: Your public IP address has changed or is not whitelisted on MongoDB Atlas.  
**Solution**:
1. Log in to [MongoDB Atlas](https://cloud.mongodb.com/).
2. In the left navigation, click **Network Access** under Security.
3. Click **Add IP Address**.
4. Click **Add Current IP Address** (or select **Allow Access from Anywhere** `0.0.0.0/0` for development portability).
5. Click **Confirm**. Wait 1 minute and restart the backend.

### 8.4 Missing Environment Variables
**Symptom**: Server warns `MONGODB_URI is not configured in .env` or `EMAIL_USER or EMAIL_PASS is missing`.  
**Cause**: `backend/.env` is missing or named incorrectly.  
**Solution**:
1. Ensure the file is named exactly `.env` (not `.env.txt` or `env`).
2. Ensure it resides directly inside `backend/` (`backend/.env`).
3. Verify variable names match `backend/.env.example` exactly.

### 8.5 Gmail SMTP Errors (`535-5.7.8 Username and Password not accepted`)
**Symptom**: Forgot Password returns `Failed to deliver verification email: 535-5.7.8 ...`  
**Cause**: Incorrect Gmail address or invalid Google App Password.  
**Solution**:
1. Verify 2-Step Verification is enabled on your Google Account.
2. Generate a fresh 16-character App Password (see Section 4.3).
3. Paste the 16 characters directly into `EMAIL_PASS` in `backend/.env`.
4. Restart the backend terminal.

### 8.6 Frontend Cannot Connect to Backend
**Symptom**: Login displays `Unable to connect to the backend server. Please verify the server is running.`  
**Cause**: Backend server on port 5000 is not running.  
**Solution**:
1. Check Terminal 1. Ensure `npm run dev` is active in `backend/`.
2. Test `http://localhost:5000/api/health` in your browser.

### 8.7 `npm install` Errors
**Symptom**: Node module resolution or permission failure.  
**Solution**:
1. Delete `node_modules` and package lock:
   ```powershell
   Remove-Item -Recurse -Force node_modules, package-lock.json
   ```
2. Clear npm cache:
   ```powershell
   npm cache clean --force
   ```
3. Reinstall:
   ```powershell
   npm install
   ```

---

## 9. Important Portability Warning (Running on Another Laptop)

If you clone this project from GitHub onto a new laptop:

### What Is on GitHub
- Full source code for both frontend and backend.
- Configuration templates (`backend/.env.example`).
- Database seed script (`backend/src/scripts/seed.js`).

### What Is NOT on GitHub (and must be set up manually)
1. **`node_modules/` folders**: Never committed. You **must** run `npm install` in both `backend/` and `frontend/`.
2. **`backend/.env` file**: Excluded by `.gitignore` for security. You **must** create `backend/.env` and supply:
   - Your MongoDB Atlas connection string (`MONGODB_URI`).
   - A random `JWT_SECRET`.
   - Your Gmail address (`EMAIL_USER`) and App Password (`EMAIL_PASS`).
3. **MongoDB Atlas Network Access**: You **must** ensure your new laptop's IP address is whitelisted in MongoDB Atlas (Network Access > Add IP).
4. **Seed Demonstration Accounts**: Once `.env` is created, run `npm run seed` in `backend/` to populate the 5 demo accounts.

---

## 10. Demonstration Accounts Reference Table

Whenever you need to test the application, these 5 accounts are available:

| Role | Full Name | Department | Email | Password | Special Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FACULTY** | Dr. Sarah Jenkins | CSE | `faculty@college.edu` | `Password@123` | Active, Standard Faculty |
| **ADMIN** | Robert Vance | Admin Office | `admin@college.edu` | `Password@123` | Active, System Administrator |
| **HOD** | Prof. Michael Chang | CSE | `hod.cse@college.edu` | `Password@123` | Active, Head of Department |
| **PRINCIPAL** | Dr. Eleanor Davies | Executive Admin | `principal@college.edu` | `Password@123` | Active, Institutional Head |
| **FACULTY** | Dr. James Wilson | ECE | `newfaculty@college.edu` | `Temp#Password123` | Forces Password Change on 1st login |

To refresh all 5 accounts to their pristine state at any time:
```powershell
cd backend
npm run seed
```
