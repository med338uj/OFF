// Database access for the account API. PostgreSQL through `pg`.
// The connection string comes from the host's environment (DATABASE_URL, or POSTGRES_URL as set by
// Vercel's Postgres/Neon integration). Nothing secret is written in this repository.
// The local preview server (tools/serve.mjs) plugs in an embedded Postgres through globalThis.__OFFMAPS_DEV_DB__.

import pg from 'pg';

const connectionString = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

export const isConfigured = () => Boolean(globalThis.__OFFMAPS_DEV_DB__ || connectionString());

const pool = () => {
  if (!globalThis.__offmapsPool) {
    // one small pool per function instance: serverless instances are many, each must stay light
    globalThis.__offmapsPool = new pg.Pool({ connectionString: connectionString(), max: 2, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000 });
  }
  return globalThis.__offmapsPool;
};

const run = (text, params = []) => (globalThis.__OFFMAPS_DEV_DB__ ?? pool()).query(text, params);

// Tables are created on first use, so there is no migration step to run by hand.
const schema = [
  `CREATE TABLE IF NOT EXISTS users (
     id BIGSERIAL PRIMARY KEY,
     email TEXT NOT NULL UNIQUE,
     nom TEXT NOT NULL DEFAULT '',
     prenom TEXT NOT NULL DEFAULT '',
     password_hash TEXT,
     google_sub TEXT UNIQUE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  // the profile emoji the member picks in ONMAP ('' until chosen)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT NOT NULL DEFAULT ''`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash TEXT PRIMARY KEY,
     user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     expires_at TIMESTAMPTZ NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS login_attempts (
     key TEXT NOT NULL,
     at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS login_attempts_key_at ON login_attempts (key, at)`,
  `CREATE TABLE IF NOT EXISTS trips (
     id BIGSERIAL PRIMARY KEY,
     user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     label TEXT NOT NULL DEFAULT '',
     depart_at TIMESTAMPTZ NOT NULL,
     arrive_at TIMESTAMPTZ NOT NULL,
     stops JSONB NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  // a journey can be prepared by the crew under the request code, before the traveller links it to an account
  `ALTER TABLE trips ADD COLUMN IF NOT EXISTS code TEXT`,
  `ALTER TABLE trips ALTER COLUMN user_id DROP NOT NULL`,
  `CREATE INDEX IF NOT EXISTS trips_code ON trips (code)`,
  // gift cards sent from /carte-cadeau/: the reference printed on the PDF ticket, and what the limits count
  `CREATE TABLE IF NOT EXISTS gifts (
     reference TEXT PRIMARY KEY,
     sender TEXT NOT NULL,
     sender_email TEXT NOT NULL,
     recipient TEXT NOT NULL,
     recipient_email TEXT NOT NULL,
     recipient_phone TEXT NOT NULL,
     destination TEXT NOT NULL,
     travel_date DATE NOT NULL,
     ip_hash TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS gifts_recent ON gifts (created_at)`,
  // ticket requests from the universe pages: the code is what the traveller pastes in ONMAP
  `CREATE TABLE IF NOT EXISTS bookings (
     code TEXT PRIMARY KEY,
     univers TEXT NOT NULL DEFAULT '',
     adultes INT NOT NULL DEFAULT 1,
     enfants INT NOT NULL DEFAULT 0,
     nom TEXT NOT NULL DEFAULT '',
     telephone TEXT NOT NULL DEFAULT '',
     email TEXT NOT NULL DEFAULT '',
     ville TEXT NOT NULL DEFAULT '',
     dates TEXT NOT NULL DEFAULT '',
     user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
     linked_at TIMESTAMPTZ,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
];

const ready = () => {
  if (!globalThis.__offmapsSchema) {
    globalThis.__offmapsSchema = (async () => { for (const statement of schema) await run(statement); })()
      .catch(error => { globalThis.__offmapsSchema = null; throw error; });
  }
  return globalThis.__offmapsSchema;
};

/** Runs one parameterised statement (values always go through $1, $2… never into the SQL text). */
export const query = async (text, params = []) => {
  await ready();
  return run(text, params);
};
