# Recallify

Recallify is a DSA revision tracker with a React/Vite frontend and an Express/MongoDB backend.

## Prerequisites

- Node.js and npm
- MongoDB Atlas or a local replica set (atomic spaced-review writes require transaction support)
- Clerk publishable key for frontend authentication

## Setup

Install dependencies:

```bash
npm install
```

Create a local environment file from the example:

```powershell
Copy-Item .env.example .env.local
```

The backend loads both `.env` and `.env.local`. Values in `.env.local` take priority.

Update these values if needed:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/recallify
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=replace-with-a-long-random-secret
VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
VITE_CLERK_SIGN_IN_FORCE_REDIRECT_URL=/
```

## Run Locally

Start the backend in one terminal:

```bash
npm run backend
```

The API runs at:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

Start the frontend in another terminal:

```bash
npm run frontend
```

The app runs at:

```text
http://localhost:5173
```

The frontend proxies `/api` requests to the backend through `vite.config.js`.

## Useful Commands

```bash
npm run dev
npm run dev:frontend
npm run dev:backend
npm run build
npm run preview
npm run server
```

`npm run dev` and `npm run frontend` both start the Vite frontend.
`npm run backend`, `npm run dev:backend`, and `npm run server` all start the Express API.

## Production Build

Build the frontend:

```bash
npm run build
```

Run the backend in production mode:

```bash
npm start
```

In production mode, the backend serves the built frontend from `dist`.

## Spaced review verification

Run `npm run test:fsrs` and `npm run build`. Review grading requires MongoDB transactions. Before production, verify signed-in queue isolation, solved-problem backfill, Again returning after 10 minutes, duplicate review retries, and persisted upcoming dates against a test replica set.
