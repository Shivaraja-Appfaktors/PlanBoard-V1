-- V4__create_users_and_sessions_tables.sql
-- Workspace Access and Shell: users and sessions tables and user_role enum.

CREATE TYPE user_role AS ENUM ('WORKSPACE_ADMIN', 'TEAM_MEMBER');

CREATE TABLE users (
    user_id       UUID        NOT NULL DEFAULT gen_random_uuid(),
    email         TEXT        NOT NULL,
    password_hash TEXT        NOT NULL,
    display_name  TEXT        NOT NULL,
    workspace_id  UUID        NOT NULL,
    role          user_role   NOT NULL,
    active        BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT users_pkey          PRIMARY KEY (user_id),
    CONSTRAINT users_email_unique  UNIQUE (email)
);

CREATE INDEX users_email_idx ON users (email);

CREATE TABLE sessions (
    session_id   UUID        NOT NULL DEFAULT gen_random_uuid(),
    user_id      UUID        NOT NULL,
    jti          TEXT        NOT NULL,
    workspace_id UUID        NOT NULL,
    expires_at   TIMESTAMPTZ NOT NULL,
    revoked_at   TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT sessions_pkey       PRIMARY KEY (session_id),
    CONSTRAINT sessions_jti_unique UNIQUE (jti),
    CONSTRAINT sessions_user_fk    FOREIGN KEY (user_id)
                                   REFERENCES users (user_id) ON DELETE CASCADE
);

CREATE INDEX sessions_jti_idx     ON sessions (jti);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);
