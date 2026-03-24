# Job App (React Router + Redux Toolkit + Express)

Implements the required APIs and a minimal UI for:
- Auth (signup/login)
- Role-based access (`admin` vs `candidate`)
- Job CRUD (admin)
- Apply to job (candidate)
- View applications (admin sees all; candidate sees own)

## Backend (Express + SQLite)

```powershell
cd D:\c++\job-app\server
npm run dev
```

Server runs on `http://localhost:4000`.

### APIs
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/jobs`
- `POST /api/jobs` (admin)
- `PUT /api/jobs/:id` (admin)
- `DELETE /api/jobs/:id` (admin)
- `POST /api/jobs/:id/apply` (candidate)
- `GET /api/applications` (admin: all, candidate: own)

## Frontend (Vite + React)

```powershell
cd D:\c++\job-app\client
npm run dev
```

Client runs on `http://localhost:5173`.

The client proxies `/api/*` to the backend via `vite.config.js`.

## Quick demo flow
1. Signup as **Admin** (role selector)
2. Go to **Admin** → create a few jobs
3. Logout
4. Signup as **Candidate**
5. Apply to jobs, then check **Applications**
6. Login again as admin to see all applications
