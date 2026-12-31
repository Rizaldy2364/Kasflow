CREATE TABLE IF NOT EXISTS savings_goals (
  id serial PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name text NOT NULL,
  icon text NOT NULL,
  target bigint NOT NULL,
  amount bigint NOT NULL DEFAULT 0,
  CONSTRAINT savings_goals_valid CHECK (target > 0 AND amount BETWEEN 0 AND target)
);
CREATE INDEX IF NOT EXISTS savings_goals_user_idx ON savings_goals(user_id);
