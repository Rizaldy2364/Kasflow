CREATE TABLE "profile_photos" (
  "user_id" text PRIMARY KEY REFERENCES "user"("id") ON DELETE CASCADE,
  "mime_type" text NOT NULL,
  "data" text NOT NULL,
  "version" text NOT NULL,
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
