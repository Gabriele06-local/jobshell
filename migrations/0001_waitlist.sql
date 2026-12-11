-- Waitlist for the Jobshell platform validation (Cloudflare D1, binding "DB").
-- Emails are unique and are never returned by any public endpoint.
CREATE TABLE IF NOT EXISTS waitlist (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  role       TEXT NOT NULL,
  city       TEXT NOT NULL DEFAULT '',
  interests  TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
