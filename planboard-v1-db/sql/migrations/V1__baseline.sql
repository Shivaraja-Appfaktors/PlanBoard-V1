-- V1__baseline.sql — Idempotent bootstrap baseline for planboard-v1-db.
--
-- This migration establishes the Flyway tracking schema and proves the
-- database is reachable. No feature tables are created here; per-feature
-- schema (plans, tasks, milestones, comments, users, sessions, etc.) is
-- introduced in V2 and later migrations once the relevant backend tasks
-- deliver the domain model.
--
-- PostgreSQL 13+ provides gen_random_uuid() without an extension; no
-- CREATE EXTENSION statement is needed unless a capability explicitly
-- requires one.
--
-- Convention: no volatile functions (now(), current_timestamp) in partial-
-- index predicates, check constraints, or generated columns.

-- Verify the target PostgreSQL version meets the minimum requirement.
DO $$
BEGIN
  IF current_setting('server_version_num')::integer < 130000 THEN
    RAISE EXCEPTION
      'planboard-v1-db requires PostgreSQL 13 or later; found %',
      current_setting('server_version');
  END IF;
END;
$$;
