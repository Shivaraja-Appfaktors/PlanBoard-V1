-- V5__create_plan_table.sql
-- Business Plan Organization schema: plan_status enum and plans table.
-- No volatile functions in check constraints or partial-index predicates.

CREATE TYPE plan_status AS ENUM ('Active', 'Completed', 'Archived');

CREATE TABLE plans (
  plan_id      UUID        NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID        NOT NULL,
  name         TEXT        NOT NULL CHECK (LENGTH(name) > 0),
  goals        TEXT        NOT NULL DEFAULT '',
  owner_id     UUID        NOT NULL,
  status       plan_status NOT NULL DEFAULT 'Active',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_plans_workspace_id ON plans (workspace_id);
CREATE INDEX idx_plans_owner_id     ON plans (owner_id);
