-- V3__create_plan_share_and_comment_tables.sql
-- Team Collaboration schema: plan_shares and comments tables.
-- Unique constraint on (plan_id, team_member_id) enforces one share per member per plan.
-- No volatile functions in check constraints or partial-index predicates.

CREATE TYPE comment_target_type AS ENUM ('PLAN', 'TASK');

CREATE TABLE plan_shares (
  plan_share_id  UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  plan_id        UUID NOT NULL,
  team_member_id UUID NOT NULL,
  responsibility TEXT NOT NULL DEFAULT '',
  CONSTRAINT uq_plan_shares_plan_member UNIQUE (plan_id, team_member_id)
);

CREATE INDEX idx_plan_shares_plan_id        ON plan_shares (plan_id);
CREATE INDEX idx_plan_shares_team_member_id ON plan_shares (team_member_id);

CREATE TABLE comments (
  comment_id  UUID               NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  target_type comment_target_type NOT NULL,
  target_id   UUID               NOT NULL,
  plan_id     UUID               NOT NULL,
  author_id   UUID               NOT NULL,
  body        TEXT               NOT NULL CHECK (LENGTH(body) > 0),
  created_at  TIMESTAMPTZ        NOT NULL DEFAULT now()
);

CREATE INDEX idx_comments_target  ON comments (target_type, target_id);
CREATE INDEX idx_comments_plan_id ON comments (plan_id);
