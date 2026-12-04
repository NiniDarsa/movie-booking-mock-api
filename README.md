# Kino XII Mock API

A lightweight API for the existing Movie Booking frontend. It intentionally has **no external database**. Movie/session catalog data is seeded in code; users, holds, and bookings live in memory while the server process is running.

## Requirements
- Node.js 20+

## Run locally
```bash
npm install
cp .env.example .env
npm run dev
```
API base URL: `http://localhost:4000/api`
Health check: `http://localhost:4000/api/health`

## Frontend connection
Replace the old `https://api.kinoxii.redberryinternship.ge/api` base URL with `http://localhost:4000/api` for local development, or the deployed service URL plus `/api` after hosting.

## Demo behavior / limitations
- No database or external payment provider is used.
- Movie/session catalog is demo data.
- Registration/login works for the lifetime of the running process. Create a new account in the app.
- Seat holds expire after 8 minutes; maximum 3 seats per hold.
- Checkout is simulated. Do not enter real payment card details.
- Users, holds, and bookings reset when the server restarts. This is intended for a portfolio demo, not production ticket sales.
- CORS is permissive for portfolio/demo use. Restrict allowed origins before production use.
