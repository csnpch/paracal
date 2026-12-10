ALTER TABLE "cronjob_config" ADD COLUMN "webhook_url_updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE "cronjob_config" SET "webhook_url_updated_at" = "updated_at";
