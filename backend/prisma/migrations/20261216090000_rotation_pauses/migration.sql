ALTER TABLE "daily_rotation_config" ADD COLUMN "paused_periods" JSONB NOT NULL DEFAULT '[]';
