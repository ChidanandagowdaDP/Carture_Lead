# Pipeline — Lead Management CRM (Phase 1)

Phase 1 of the MERN CRM spec: **authentication + RBAC + core lead CRUD**, built as
a real foundation for the rest of the system (dashboards, Socket.IO real-time sync,
reports, attendance, etc. in later phases).

Stack: MongoDB, Express, React (JavaScript, not TypeScript, per request), Node.js.

## What's included

**Backend**
- JWT access tokens (15 min) + rotating refresh tokens stored as hashed, per-device
  sessions (multi-device login, remote logout, "log out all other devices" on
  password change)
- bcrypt password hashing, account lockout after repeated failed logins
- Email verification, forgot/reset password, change password
- Login history + full activity/audit log (every lead & user action)
- Role-based middleware (`master` / `employee`) enforced at the route level
- Lead CRUD scoped by role: employees only ever see/edit their assigned leads
- Bulk assign / bulk update / bulk soft-delete, notes, archive & restore
- Employee management: add, disable/activate, reset password, soft delete
- Security: helmet, CORS w/ credentials, rate limiting, mongo-sanitize, xss-clean,
  centralized error handler, Winston logging

**Frontend**
- React + Vite + Tailwind (JavaScript, React Router, TanStack Query, React Hook Form)
- In-memory access token (never localStorage) with silent refresh + auto-retry on 401
- Login / forgot / reset password pages
- Role-aware dashboard, sidebar, and route guards
- Leads list (search/filter/pagination), lead create form, lead detail with
  status workflow buttons + notes
- Master-only employee management page
- Small design system: "Pipeline" palette (pine/amber), Sora/Inter type

## Setup

### Backend
```bash
cd backend
cp .env.example .env      # fill in Mongo URI, JWT secrets, SMTP creds
npm install
npm run seed              # creates the first Master account from .env
npm run dev                # http://localhost:5000
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev                # http://localhost:5173
```

Log in with the Master email/password from `backend/.env` (`MASTER_EMAIL` /
`MASTER_PASSWORD`), then use **Employees → Add Employee** to create employee
accounts.

## Not in this phase (deliberately deferred)

This spec describes a very large system. Building it well means building it in
working slices rather than everything at once. Not yet implemented:
- Socket.IO real-time sync (online status, live lead updates, notifications)
- Full analytics dashboards & charts, reports (Excel/CSV/PDF export)
- Attendance tracking, calendar module, notification center
- File uploads to Cloudinary/S3, Excel import/export, duplicate merge
- Settings module, configurable status workflow, Swagger docs
- Docker, CI/CD, automated test suite

The auth system, RBAC, and Lead model here are built to support all of the above
without rework — happy to build out any of these next.
