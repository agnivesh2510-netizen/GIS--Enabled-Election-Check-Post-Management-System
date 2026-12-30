-- Runs once when the Postgres container is first created.
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
ALTER DATABASE election_checkpost SET timezone TO 'Asia/Kolkata';
