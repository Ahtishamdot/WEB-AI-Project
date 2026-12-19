# University Technology Festival (P08)

A MERN web application (MongoDB, Express, React, Node.js) for managing the University Technology Festival: festival calendar and clock, events, registrations, and role-based dashboards for administrators, organizers, judges and participants.

**Live site:** https://web-ai-project-2lry.vercel.app

## Tech Stack

- **Client:** React + Vite
- **Server:** Node.js + Express
- **Database:** MongoDB Atlas (Mongoose)
- **Auth:** JWT
- **Hosting:** Vercel (static client plus the Express app as a serverless function in `api/`)

## Stakeholder Accounts (Demo / Test Only)

These accounts are created by the seed script (`npm run seed`). Use them to sign in at `/sign-in`.

|     Role    |       Name      |           Email             |           Password            |
|-------------|-----------------|-----------------------------|-------------------------------|
| Admin       | Administrator   | admin@festival.example      | `replace-with-admin-password` |
| Organizer 1 | Ayesha Khan     | organizer1@festival.example | `replace-with-org1-password`  |
| Organizer 2 | Bilal Ahmed     | organizer2@festival.example | `replace-with-org2-password`  |
| Judge       | Dr. Sana Tariq  | judge@festival.example      | `replace-with-judge-password` |
| Participant | none pre-seeded | create one at `/register`   | chosen at registration        |

> These are demo credentials for evaluation only. Do not reuse them anywhere else.

## Roles

- **Admin:** configures the festival dates and clock, manages users and events.
- **Organizer:** creates and manages their own events and reviews registration claims.
- **Judge:** judge account for the festival.
- **Participant:** browses events, creates or joins teams, and registers for events.

## Running Locally

**1. Install dependencies**

```bash
npm install
npm --prefix server install
npm --prefix client install
```

**2. Configure environment**

Copy `.env.example` to `server/.env` and fill in your own values:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/utf_p08?retryWrites=true&w=majority
JWT_SECRET=<long random string>
JWT_EXPIRES_IN=7d
SEED_ADMIN_EMAIL=...
SEED_ADMIN_PASSWORD=...
SEED_ORG1_EMAIL=...   SEED_ORG1_PASSWORD=...
SEED_ORG2_EMAIL=...   SEED_ORG2_PASSWORD=...
SEED_JUDGE_EMAIL=...  SEED_JUDGE_PASSWORD=...
```

**3. Seed the database**

```bash
npm run seed
```

This clears and recreates users, events and the festival configuration, using the `SEED_*` values from your `.env`.

**4. Run**

```bash
npm run dev        # server + client with hot reload (client on http://localhost:5173)
npm run build      # build the client
npm start          # serve the app (default http://localhost:5000)
npm test           # run server tests
```

Use `npm run preview` to run locally with an in-memory database (no Atlas needed). It seeds the accounts from your `.env` automatically.

## Deployment (Vercel)

- Root Directory: `./`
- Settings come from `vercel.json` (install, build, output `client/dist`, rewrites to `api/index.mjs`)
- Environment variables to set in Vercel: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`
- In MongoDB Atlas, allow Vercel through **Network Access** (`0.0.0.0/0`)

## Project Structure

```
api/            Vercel serverless entry (wraps the Express app)
client/         React + Vite frontend
server/         Express app, models, routes, services, tests
vercel.json     Vercel build and routing config
```
