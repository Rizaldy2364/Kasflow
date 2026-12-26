-- Run once, in one transaction. Only newly added columns are populated.
ALTER TABLE settings ADD COLUMN opening_allocation jsonb NOT NULL
  DEFAULT '{"pctNeeds":50,"pctFun":30,"pctSaving":20}';
ALTER TABLE incomes ADD COLUMN allocation jsonb NOT NULL
  DEFAULT '{"pctNeeds":50,"pctFun":30,"pctSaving":20}';
ALTER TABLE balance_adjustments ADD COLUMN allocation jsonb NOT NULL
  DEFAULT '{"pctNeeds":50,"pctFun":30,"pctSaving":20}';

UPDATE settings SET opening_allocation = jsonb_build_object(
  'pctNeeds', pct_needs, 'pctFun', pct_fun, 'pctSaving', pct_saving)
WHERE pct_needs >= 0 AND pct_fun >= 0 AND pct_saving >= 0
  AND pct_needs + pct_fun + pct_saving = 100;
UPDATE incomes i SET allocation = s.opening_allocation
FROM settings s WHERE i.user_id = s.user_id;
UPDATE balance_adjustments a SET allocation = s.opening_allocation
FROM settings s WHERE a.user_id = s.user_id;

CREATE TABLE fund_transfers (
  id serial PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  from_type text NOT NULL,
  to_type text NOT NULL,
  amount bigint NOT NULL,
  transferred_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fund_transfers_valid CHECK (amount > 0 AND from_type <> to_type
    AND from_type IN ('needs','fun','savings') AND to_type IN ('needs','fun','savings'))
);
CREATE INDEX fund_transfers_user_date_idx ON fund_transfers (user_id, transferred_on);
