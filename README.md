# MentorSpace - 1-on-1 Mentorship Platform

A web platform where a **mentor** and a **student** meet in a private session with:

- Real-time **video call** (WebRTC)
- Session **chat** (saved in the database)
- A **shared code editor** (Monaco + Socket.IO, last-write-wins sync)
- **Authentication** with mentor and student roles (Supabase Auth + JWT)

Live demo: `https://YOUR-APP.vercel.app`
Demo video: `PASTE-YOUR-VIDEO-LINK`

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | Next.js (App Router, TypeScript), Tailwind CSS, Monaco Editor |
| Backend | Node.js, Express, Socket.IO |
| Video | WebRTC (Socket.IO is used for signalling) |
| Database and auth | Supabase (PostgreSQL + Auth) |
| Hosting | Vercel (frontend), Render (backend) |

## How it works

1. A mentor signs up, creates a session and copies the invite link.
2. A student signs up, opens the link and automatically joins (1-on-1 only).
3. Both people get a shared editor, chat and a video call in the same room.

See `docs/ARCHITECTURE.md` for the ER diagram and the system diagram.

## Run locally

1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor.
2. Backend:
   ```
   cd backend
   copy .env.example .env      (then fill in your Supabase values)
   npm install
   npm run dev
   ```
3. Frontend:
   ```
   cd frontend
   npm install
   npm run dev
   ```
   Create `frontend/.env.local` with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_BACKEND_URL=http://localhost:4000`.
4. Open http://localhost:3000

## Environment variables

Backend (`backend/.env`): `PORT`, `CLIENT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
Frontend (`frontend/.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_BACKEND_URL`

## Design decisions

- **Last-write-wins** for the editor. It is simple and enough for exactly two people. CRDT or OT would be needed for more users.
- **Throttled updates** (100 ms) so typing does not flood the socket.
- **Sockets are authenticated** with the Supabase JWT. A user can only join sessions they belong to.
- **Active sessions live in memory** and the code is saved to the database a moment after the last change.
- **Automatic cleanup** closes sessions that are empty for 15 minutes or older than 2 hours.

## Known limits

- Only 2 people per session.
- Uses public STUN servers only. Some strict networks need a TURN server.
- The backend keeps live rooms in memory, so it runs as a single instance.