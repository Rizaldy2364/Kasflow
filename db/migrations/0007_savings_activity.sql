CREATE TABLE IF NOT EXISTS savings_activity (
  id serial PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  goal_id integer NOT NULL REFERENCES savings_goals(id) ON DELETE CASCADE,
  kind text NOT NULL,
  amount bigint NOT NULL,
  balance bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT savings_activity_valid CHECK (amount > 0 AND balance >= 0
    AND kind IN ('deposit','release','expense','transfer'))
);
CREATE INDEX IF NOT EXISTS savings_activity_user_idx ON savings_activity(user_id, id);
CREATE INDEX IF NOT EXISTS savings_activity_goal_idx ON savings_activity(goal_id, id);
