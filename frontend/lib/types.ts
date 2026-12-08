export type Role = "mentor" | "student";

export type Profile = {
  id: string;
  full_name: string | null;
  role: Role;
};

export type SessionInfo = {
  id: string;
  mentor_id: string;
  student_id: string | null;
  title: string;
  status: "scheduled" | "active" | "ended";
  language: string;
  code?: string;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
};

export type SessionState = {
  code: string;
  language: string;
  status: string;
};

export type Peer = {
  userId: string;
  name: string;
  role: string;
};

export type ChatMessage = {
  id: string;
  session_id: string;
  sender_id: string | null;
  sender_name: string | null;
  content: string;
  is_system: boolean;
  created_at: string;
};