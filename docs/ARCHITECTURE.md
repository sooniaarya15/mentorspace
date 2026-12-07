# Architecture

## ER diagram

```mermaid
erDiagram
  PROFILES ||--o{ SESSIONS : "mentor creates"
  PROFILES ||--o{ SESSIONS : "student joins"
  SESSIONS ||--o{ MESSAGES : contains
  PROFILES ||--o{ MESSAGES : sends

  PROFILES {
    uuid id PK
    text full_name
    text role
  }
  SESSIONS {
    uuid id PK
    uuid mentor_id FK
    uuid student_id FK
    text title
    text status
    text language
    text code
    timestamptz started_at
    timestamptz ended_at
  }
  MESSAGES {
    uuid id PK
    uuid session_id FK
    uuid sender_id FK
    text content
    boolean is_system
    timestamptz created_at
  }
```

## System architecture

```mermaid
flowchart LR
  M[Mentor browser - Next.js] -->|REST + JWT| API[Express API]
  S[Student browser - Next.js] -->|REST + JWT| API
  M <-->|Socket.IO: code, chat, signalling| IO[Socket.IO server]
  S <-->|Socket.IO: code, chat, signalling| IO
  M <-.->|WebRTC video and audio, peer to peer| S
  API --> DB[(Supabase Postgres)]
  IO --> DB
  M -->|login| AUTH[Supabase Auth]
  S -->|login| AUTH
  API -->|verify JWT| AUTH
```

## Rules of the MVP

- Exactly 2 people per session: 1 mentor and 1 student.
- Code sync uses last-write-wins (no OT or CRDT).
- Video is peer to peer (WebRTC). Socket.IO is only used to exchange the connection details.