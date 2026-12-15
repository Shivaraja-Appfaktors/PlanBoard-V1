-- V2__create_task_and_milestone_tables.sql
-- Task and Milestone Tracking schema: task_status and milestone_status enums,
-- tasks and milestones tables with foreign keys and enum constraints.
-- No volatile functions (NOW()/CURRENT_TIMESTAMP) in check constraints or partial-index predicates.

CREATE TYPE task_status AS ENUM ('TO_DO', 'IN_PROGRESS', 'DONE');
CREATE TYPE milestone_status AS ENUM ('OPEN', 'COMPLETED');

CREATE TABLE milestones (
  milestone_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL,
  plan_id      UUID NOT NULL,
  name         TEXT NOT NULL CHECK (LENGTH(name) > 0),
  description  TEXT NOT NULL DEFAULT '',
  target_date  DATE NOT NULL,
  status       milestone_status NOT NULL DEFAULT 'OPEN',
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_milestones_workspace_id ON milestones (workspace_id);
CREATE INDEX idx_milestones_plan_id      ON milestones (plan_id);

CREATE TABLE tasks (
  task_id      UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL,
  plan_id      UUID NOT NULL,
  title        TEXT NOT NULL CHECK (LENGTH(title) > 0),
  description  TEXT NOT NULL DEFAULT '',
  assignee_id  UUID,
  due_date     DATE,
  status       task_status NOT NULL DEFAULT 'TO_DO',
  milestone_id UUID REFERENCES milestones (milestone_id) ON DELETE SET NULL
);

CREATE INDEX idx_tasks_workspace_id  ON tasks (workspace_id);
CREATE INDEX idx_tasks_plan_id       ON tasks (plan_id);
CREATE INDEX idx_tasks_milestone_id  ON tasks (milestone_id);
