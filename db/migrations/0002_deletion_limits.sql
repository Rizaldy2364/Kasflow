CREATE TABLE "deletion_limits" (
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "scope" text NOT NULL,
  "started_at" timestamptz NOT NULL DEFAULT now(),
  "attempts" integer NOT NULL DEFAULT 1,
  PRIMARY KEY ("user_id", "scope")
);
