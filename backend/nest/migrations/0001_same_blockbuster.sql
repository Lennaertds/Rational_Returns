ALTER TABLE "bots" ALTER COLUMN "is_active" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "bots" ALTER COLUMN "is_active" SET DATA TYPE boolean USING is_active::boolean;--> statement-breakpoint
ALTER TABLE "bots" ALTER COLUMN "is_active" SET DEFAULT true;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "avatar_url" text;