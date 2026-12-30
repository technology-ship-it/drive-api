# Company AI – Data Analysis Website

A local-first web app that will analyse company data from Google Drive with AI.

**Current stage: Phase 1, local frontend + backend connection** ✅

| App | Technology | Runs at |
|---|---|---|
| Frontend (`client/`) | React, Vite, Tailwind CSS, Axios, React Router, Recharts | http://localhost:5173 |
| Backend (`server/`) | Node.js, Express, Mongoose | http://localhost:5000 |

---

## 1. What you need installed (one time)

1. **Node.js 20 or newer** from https://nodejs.org (choose "LTS"). Check it in a terminal:
   ```powershell
   node -v
   npm -v
   ```
2. **VS Code** from https://code.visualstudio.com
3. Optional but helpful VS Code extensions: *ES7+ React snippets*, *Tailwind CSS IntelliSense*, *Prettier*.

---

## 2. Open the project in VS Code

1. Open VS Code → **File → Open Folder…** → choose the `company-ai` folder.
2. Open a terminal: **Terminal → New Terminal** (or press <kbd>Ctrl</kbd> + <kbd>`</kbd>).
   The terminal opens inside `company-ai`.

### How folders and files are created in VS Code (for reference)

The project is already created, but this is how you make new ones later:

- **New folder:** in the Explorer panel (left), right-click a folder → **New Folder…** → type the name → Enter.
- **New file:** right-click a folder → **New File…** → type the name with its extension (e.g. `api.js`) → Enter.
- Or from the terminal:
  ```powershell
  New-Item -ItemType Directory -Force server/src/routes
  New-Item -ItemType File server/src/routes/myRoutes.js
  ```

---

## 3. Project structure

```
company-ai/
├── .gitignore                 ← keeps node_modules and .env files out of GitHub
├── README.md
├── client/                    ← React frontend
│   ├── .env                   ← VITE_API_URL (public settings only)
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js         ← Vite + React + Tailwind setup, port 5173
│   ├── public/favicon.svg
│   └── src/
│       ├── main.jsx           ← starts React, adds Router + status provider
│       ├── App.jsx            ← list of pages (routes)
│       ├── index.css          ← Tailwind import
│       ├── components/        ← Sidebar, Header, cards, chart…
│       ├── pages/             ← Dashboard, ComingSoon, NotFound
│       ├── layouts/           ← DashboardLayout (sidebar + header frame)
│       ├── services/
│       │   ├── api.js         ← Axios instance (base URL, timeout, errors)
│       │   └── systemService.js ← getHealth(), getTestConnection(), getDashboardSummary()
│       ├── hooks/useBackendStatus.js ← checks the backend every 15 s
│       ├── context/BackendStatusContext.jsx ← shares status with all components
│       └── utils/format.js
└── server/                    ← Express backend
    ├── .env                   ← PORT, NODE_ENV, CLIENT_URL, MONGO_URI (private)
    ├── .env.example
    ├── package.json
    ├── server.js              ← starts Express
    └── src/
        ├── config/            ← env.js, cors.js, db.js
        ├── routes/            ← healthRoutes, testRoutes, dashboardRoutes, index
        ├── controllers/       ← functions that send the JSON replies
        ├── middleware/        ← notFound.js, errorHandler.js
        ├── models/            ← Mongoose models (Phase 2+)
        ├── services/          ← business logic (Phase 4+)
        └── utils/             ← ApiError.js, asyncHandler.js
```

**How a request travels:**
`Dashboard` → `systemService.getHealth()` → `api.js` (Axios, base URL `http://localhost:5000`) → Express `server.js` → `routes/healthRoutes.js` → `controllers/healthController.js` → JSON back to React.

---

## 4. Environment variables

Environment variables are settings kept **outside** the code.

### Backend – `server/.env` (PRIVATE)
```
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=your_mongodb_connection_string
```
| Variable | Meaning |
|---|---|
| `PORT` | Port the backend listens on |
| `NODE_ENV` | `development` shows error details; `production` hides them |
| `CLIENT_URL` | The only website allowed to call the API (CORS) |
| `MONGO_URI` | MongoDB Atlas connection string; added in Phase 2. While it is the placeholder, the server skips the database |

Secrets (database passwords, Google keys, Gemini key) **always go here**, never in the frontend.

### Frontend – `client/.env` (PUBLIC)
```
VITE_API_URL=http://localhost:5000
```
- Only variables starting with `VITE_` reach React (`import.meta.env.VITE_API_URL`).
- Everything in this file ends up in the browser, where anyone can read it. **Never put passwords or private keys here.**
- After changing any `.env` file, **stop and restart** that app (Ctrl + C, then `npm run dev`).

### GitHub safety
The root `.gitignore` excludes `.env` files and `node_modules/`. The `.env.example` files *are* committed so others know which variables are needed.

---

## 5. Run both applications (two terminals)

You need **two terminals at the same time**, one per app.

### Terminal 1: backend
Open a terminal (**Terminal → New Terminal**) and run these one by one:
```powershell
cd server
```
```powershell
npm install
```
```powershell
npm run dev
```
You should see:
```
🚀 Company AI Backend running on http://localhost:5000
```
Leave this terminal running.

### Terminal 2: frontend
Click the **+** icon in the terminal panel (or **Terminal → New Terminal**) to open a second terminal, then:
```powershell
cd client
```
```powershell
npm install
```
```powershell
npm run dev
```
You should see:
```
VITE vX.X.X  ready
➜  Local:   http://localhost:5173/
```
Hold **Ctrl** and click the link, or open http://localhost:5173 in your browser.

> `npm install` is only needed the first time, or after packages change.
> To stop an app: click its terminal and press **Ctrl + C**.

---

## 6. Test that everything is connected

1. **Backend alone:** open these in your browser:
   - http://localhost:5000/health →
     `{"success":true,"message":"Company AI Backend is running", ...}`
   - http://localhost:5000/api/test →
     `{"success":true,"message":"Frontend and Backend Connected Successfully"}`
2. **Frontend + backend:** open http://localhost:5173. The dashboard shows
   **Backend Status: Connected** with a green badge and the message *"Frontend and Backend Connected Successfully"*.
3. **Error test:** stop the backend (Ctrl + C in Terminal 1). Within 15 seconds (or click **Check again**) the dashboard turns red: *"Cannot reach the backend at http://localhost:5000. Is the server running?"* Start it again with `npm run dev` and click **Check again**; it turns green.
4. Every request the frontend makes is printed in Terminal 1, e.g. `➡️  GET /health`.

### API endpoints (Phase 1)
| Method | URL | Purpose |
|---|---|---|
| GET | `/health` | Server health check |
| GET | `/api/test` | Connection test |
| GET | `/api/dashboard/summary` | Placeholder dashboard numbers |

---

## 7. Fixing common errors

| Problem | Cause | Fix |
|---|---|---|
| `'npm' is not recognized` | Node.js not installed or VS Code opened before install | Install Node.js LTS, then close and reopen VS Code |
| `npm.ps1 cannot be loaded because running scripts is disabled` | PowerShell security policy | Run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, answer **Y** |
| `Port 5000 is already in use` | Another program uses port 5000 | Close it, or find it with `netstat -ano \| findstr :5000` and end it with `taskkill /PID <number> /F`. Or set `PORT=5001` in `server/.env` **and** `VITE_API_URL=http://localhost:5001` in `client/.env` |
| `Port 5173 is already in use` | Another Vite app is running | Stop the other app (Ctrl + C in its terminal) |
| Dashboard says *Disconnected* | Backend not running | Start Terminal 1 (`cd server`, `npm run dev`) |
| Browser console: *blocked by CORS policy* | Frontend URL doesn't match `CLIENT_URL` | Make sure you open `http://localhost:5173` and `server/.env` has `CLIENT_URL=http://localhost:5173`; restart the backend |
| `Cannot find module 'express'` (or another package) | Packages not installed | Run `npm install` inside that folder (`server` or `client`) |
| `.env` change has no effect | Apps read `.env` only at start-up | Stop with Ctrl + C and run `npm run dev` again |
| `cd server` says path not found | Terminal is in the wrong folder | Run `cd` to see where you are; go back to `company-ai` with `cd ..` |
| Styles look plain (no Tailwind) | Vite started before packages finished installing | Stop and rerun `npm install`, then `npm run dev` in `client` |

> `npm audit` reports 2 moderate warnings inside **nodemon**. nodemon is only a development tool that restarts the server when you save a file; it is not part of the website, so this is safe to ignore for now.

---

## 8. Roadmap

Move to the next phase **only after the current one works**.

| Phase | Goal | Main work |
|---|---|---|
| **1** ✅ | Local frontend + backend | This README |
| 2 | MongoDB Atlas | Create free cluster, put connection string in `MONGO_URI`, first Mongoose model |
| 3 | Registration & login | User model, bcrypt password hashing, JWT tokens, login/register pages, protected routes |
| 4 | Google Drive integration | Google Cloud project, OAuth 2.0 consent, Drive API read-only access |
| 5 | Select company folders | Folder picker UI, save chosen folders per user |
| 6 | Read files | Excel (`xlsx`), Google Sheets API, PDF (`pdf-parse`), Word (`mammoth`) |
| 7 | Store extracted data | Mongoose models for files, sheets, extracted text and numbers |
| 8 | Gemini AI | Backend-only Gemini API key, summaries and insights per file |
| 9 | Analysis dashboard | Real numbers and Recharts charts from MongoDB |
| 10 | Live Drive sync | Drive change notifications (webhooks) + Socket.IO live updates |
| 11 | AI chat assistant | Ask questions about company data |
| 12 | Reports & exports | PDF / Excel export of reports |
| 13 | Testing & security | Tests, input validation, rate limiting, Helmet, secret review |
| 14 | Deploy frontend | Vercel |
| 15 | Deploy backend | Render |

---

## 9. Google Drive connection (Phase 4)

The code is in place. You only need to create Google credentials and paste them into `server/.env`.

### A. Create credentials in Google Cloud (one time)
1. Go to https://console.cloud.google.com, create (or pick) a project.
2. **APIs & Services → Library** → search **Google Drive API** → **Enable**.
3. **APIs & Services → OAuth consent screen**: choose **External**, fill app name + your email, save. Under **Test users** (or **Audience**), add the Google account you will sign in with.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorised JavaScript origins: `http://localhost:5173`
   - Authorised redirect URIs: `http://localhost:5000/api/drive/callback` (must match exactly)
5. Copy the **Client ID** and **Client secret**.

### B. Paste them into `server/.env`
```
GOOGLE_CLIENT_ID=paste_client_id_here
GOOGLE_CLIENT_SECRET=paste_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:5000/api/drive/callback
SESSION_SECRET=(already generated - leave it)
```
No quotation marks. Then restart the backend (Ctrl + C, `npm run dev`).

### C. Test
1. Open http://localhost:5173 → **Google Drive** in the sidebar.
2. Click **Connect Google Drive** → choose your account → **Continue/Allow**.
3. You return to the website with "Google Drive connected successfully!" and your files list. Click folders to open them.

### Drive API endpoints
| Method | URL | Purpose |
|---|---|---|
| GET | `/api/drive/auth` | Starts Google sign-in |
| GET | `/api/drive/callback` | Google returns here |
| GET | `/api/drive/status` | Connected? + account name |
| GET | `/api/drive/files?folderId=` | Lists files (optionally inside a folder) |
| POST | `/api/drive/disconnect` | Disconnects and revokes access |

### Drive errors
| Message | Fix |
|---|---|
| *Google credentials are missing* | Fill `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in `server/.env`, restart backend |
| Google page: **redirect_uri_mismatch** | Redirect URI in Google Cloud must be exactly `http://localhost:5000/api/drive/callback` |
| Google page: **access blocked / app not verified** | Add your account as a **Test user** on the OAuth consent screen |
| Google page: **Google Drive API has not been used / disabled** | Enable Google Drive API in the Library |
| Connected, but after restarting the backend it says *Not connected* | Normal for now: logins are kept in server memory. Click Connect again (permanent storage comes with MongoDB) |
# drive-api
