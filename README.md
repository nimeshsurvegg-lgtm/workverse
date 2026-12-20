# WORKVERSE — Unified Reverse Recruitment & DeskShare Marketplace

WORKVERSE is a full-stack marketplace combining **Reverse Recruitment** (companies discover talent and send direct interview invitations) with **DeskShare** (companies and coworking providers list unused desks and meeting rooms for professionals to book).

## Tech Stack
- **Frontend:** React.js, TypeScript, Tailwind CSS, shadcn/ui-style components, Lucide React, Framer Motion, Leaflet + OpenStreetMap
- **Backend:** Node.js, Express.js, TypeScript, Zod, JWT, bcryptjs, Multer
- **Database & ORM:** PostgreSQL + Prisma

## Project Structure
```text
WORKVERSE/
├── frontend/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── layouts/
│       ├── modules/
│       │   ├── recruitment/
│       │   └── deskshare/
│       ├── pages/
│       ├── services/
│       └── types/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       ├── utils/
│       └── validators/
├── .env.example
└── .gitignore
```

## Prerequisites
- Node.js 20+ and npm
- PostgreSQL 14+ running locally or in the cloud

## Setup & Installation

### 1. Configure Environment Variables
Copy `.env.example` values into `backend/.env` and `frontend/.env`:

**`backend/.env`**
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/workverse?schema=public"
JWT_SECRET="replace-with-a-strong-64-char-random-secret"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:5173"
```

**`frontend/.env`**
```env
VITE_API_URL="http://localhost:5000/api"
```

### 2. Backend Setup & Database Migration
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```
The API runs on `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The web app runs on `http://localhost:5173`.

## Deploy Prototype on Vercel (Multi-Service + PostgreSQL)

This repository includes a root `vercel.json` configured for both `frontend` (Vite) and `backend` (Express) under one domain (`/api/*` and `/uploads/*` route to `backend`; everything else routes to `frontend`).

1. **Create a hosted PostgreSQL database** (free tier works):
   - **Neon** (recommended via Vercel Storage Marketplace) or **Supabase**.
   - Copy its `DATABASE_URL` connection string.
2. **Import this repo into Vercel** and add environment variables in **Project Settings → Environment Variables**:
   - `DATABASE_URL` — your hosted Postgres connection string
   - `JWT_SECRET` — any strong random string (e.g. 64 chars)
   - `CORS_ORIGIN` — optional (comma-separated allowed origins; same-origin works automatically)
3. **Push schema & seed demo data** (once, from your terminal using the hosted `DATABASE_URL`):
   ```bash
   cd backend
   $env:DATABASE_URL="postgresql://..."   # PowerShell
   npx prisma db push
   npm run prisma:seed
   ```
4. **Verify deployment:** Visit `https://<your-project>.vercel.app/api/health` — it should return `"database": "connected"`.

> **Demo Accounts (password: `Password123!`):**
> `alex@workverse.io` (Candidate, Mumbai), `priya.demo@workverse.io` (Candidate, Pune), `host@kintsugilab.io` (Provider, Mumbai), `host@workbenchpune.io` (Provider, Pune), `recruiter@banyantech.io` (Company, Mumbai), `admin@workverse.io` (Admin).

## Demo Accounts (after running `npm run prisma:seed`)
All demo accounts use password: `Password123!`

| Role | Email |
|---|---|
| Candidate (US) | `alex@workverse.io` |
| Candidate (India - Mumbai) | `arjun.demo@workverse.io` |
| Company / Recruiter | `recruiter@novalabs.io` |
| Coworking Provider | `host@atelierhub.io` |
| Admin | `admin@workverse.io` |

All demo payments use `provider: "DEMO_CARD"` with `status: "DEMO"` (no real payment gateway is connected).
