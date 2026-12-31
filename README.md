# MIDNIGHT

A cinematic New Year countdown and celebration application with a PostgreSQL-backed personal quote allocation system and a protected admin dashboard.

## Project structure

- `frontend/` - React, TypeScript, Vite
- `backend/` - Express, TypeScript, PostgreSQL

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL
- Tailscale Funnel only when exposing the app publicly

## Installation

From the project root:

```bash
cd frontend
npm install

cd ../backend
npm install
```

Create local environment files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Configure `backend/.env` with a valid `DATABASE_URL`, `ADMIN_TOKEN`, `FRONTEND_ORIGIN`, and `PORT`.

## Database setup

```bash
cd backend
npm run migrate
npm run seed
```

The migration creates the event, quote, allocation, visit, log, and admin account tables. Seeding creates the `New Year 2027` event and 900 encouraging quotes.

## Start locally

Start the backend in one terminal:

```bash
cd backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev -- --host 0.0.0.0
```

- Countdown: `http://localhost:5173`
- Admin dashboard: `http://localhost:5173/admin`
- Backend health: `http://localhost:4000/api/health`

For the fastest full-page loading and a production-style local test, start the optimized frontend instead:

```bash
cd frontend
npm run build
npm run preview -- --host 0.0.0.0
```

The production preview listens on `http://localhost:4173`.

## Mobile experience

- Phones and screens up to 720px wide display the normal responsive portrait layout.
- A small non-blocking note recommends enabling auto-rotate and turning the phone sideways for a better experience.
- A first-visit session popup offers a 5-second MIDNIGHT countdown demo.
- Choosing `Watch demo` runs the countdown to zero and shows the celebration preview.

## Admin login

The initial username and password are:

- Username: `Admin`
- Password: `pass123`

The administrator must choose a new password after the first login. The new password is stored as a salted `scrypt` hash in PostgreSQL.

## Tailscale Funnel

The current machine has been configured with Funnel on the public HTTPS address:

`https://kali.tailb4ec64.ts.net/`

Use the production preview server for the fastest public frontend:

```bash
cd frontend
npm run build
npm run preview -- --host 0.0.0.0
```

In another terminal:

```bash
sudo tailscale funnel --bg 4173
```

Check and stop Funnel with:

```bash
tailscale funnel status
sudo tailscale funnel --https=443 off
```

To expose a development server instead:

```bash
cd frontend
npm run dev -- --host 0.0.0.0
sudo tailscale funnel --bg 5173
```

## Deployment

### Render backend

- Build command: `cd backend && npm install && npm run build`
- Start command: `cd backend && npm start`
- Set `DATABASE_URL`, `ADMIN_TOKEN`, `FRONTEND_ORIGIN`, `NODE_ENV=production`, and `PORT=10000`.
- Run `npm run migrate` and `npm run seed` once during setup.

### Render PostgreSQL

Use the managed database's external or internal connection string as `DATABASE_URL`.

### Vercel frontend

- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_API_BASE_URL` to the Render backend URL.

An [`vercel.json`](frontend/vercel.json) is included to route the `/admin` path to the
single-page app entry point.

### Render blueprint

A [`render.yaml`](render.yaml) blueprint is included to create the managed PostgreSQL
database and backend web service. In the Render dashboard, choose **Blueprint** and
select this repository. Set `FRONTEND_ORIGIN` to the Vercel frontend URL (or a comma-
separated list of approved origins). Deploying the blueprint runs migrations and
seeding before the backend starts.

## External assets required

The supplied celebration MP4 is included at `frontend/public/videos/fireworks.mp4` and `frontend/public/videos/fireworks-mobile.mp4`.
