CREATE TYPE "public"."decision" AS ENUM('BUY', 'SELL', 'HOLD');--> statement-breakpoint
CREATE TYPE "public"."evaluation_outcome" AS ENUM('TRADE', 'HOLD', 'SKIP');--> statement-breakpoint
CREATE TYPE "public"."fund_transfer_type" AS ENUM('DEPOSIT', 'WITHDRAWAL');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('TRADE', 'SHOCK', 'EVALUATION', 'SYSTEM');--> statement-breakpoint
CREATE TYPE "public"."shock_severity" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');--> statement-breakpoint
CREATE TYPE "public"."strategy_type" AS ENUM('SENTIMENT_LT', 'MOMENTUM', 'VALUE', 'CUSTOM');--> statement-breakpoint
CREATE TYPE "public"."transaction_source" AS ENUM('MANUAL', 'BOT');--> statement-breakpoint
CREATE TYPE "public"."transaction_type" AS ENUM('BUY', 'SELL');--> statement-breakpoint
CREATE TABLE "bot_evaluations" (
	"evaluation_id" serial PRIMARY KEY NOT NULL,
	"bot_id" integer NOT NULL,
	"ticker" text NOT NULL,
	"outcome" "evaluation_outcome" NOT NULL,
	"reasoning_log_id" integer,
	"shock_event_id" integer,
	"evaluated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "funds_transfers" (
	"transfer_id" serial PRIMARY KEY NOT NULL,
	"portfolio_id" integer NOT NULL,
	"type" "fund_transfer_type" NOT NULL,
	"amount_cents" integer NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"notification_id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"type" "notification_type" NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"read" boolean DEFAULT false NOT NULL,
	"related_entity_type" text,
	"related_entity_id" integer,
	"shock_event_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio_snapshots" (
	"snapshot_id" serial PRIMARY KEY NOT NULL,
	"portfolio_id" integer NOT NULL,
	"snapshot_date" date NOT NULL,
	"total_value_cents" integer NOT NULL,
	"cash_balance_cents" integer NOT NULL,
	"invested_value_cents" integer NOT NULL,
	"total_pnl_cents" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "positions" (
	"position_id" serial PRIMARY KEY NOT NULL,
	"portfolio_id" integer NOT NULL,
	"stock_id" integer NOT NULL,
	"quantity" integer NOT NULL,
	"avg_entry_price_cents" integer NOT NULL,
	"total_cost_cents" integer NOT NULL,
	"opened_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reasoning_logs" (
	"log_id" serial PRIMARY KEY NOT NULL,
	"bot_id" integer NOT NULL,
	"ticker" text NOT NULL,
	"decision" "decision" NOT NULL,
	"justification" text NOT NULL,
	"sentiment_score" integer NOT NULL,
	"confidence_score" integer NOT NULL,
	"price_at_decision_cents" integer,
	"market_context" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shock_events" (
	"event_id" serial PRIMARY KEY NOT NULL,
	"ticker" text,
	"severity" "shock_severity" NOT NULL,
	"description" text NOT NULL,
	"detected_at" timestamp DEFAULT now() NOT NULL,
	"resolved_at" timestamp,
	"source" text DEFAULT 'python-ai' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "stocks" RENAME COLUMN "industry" TO "sector";--> statement-breakpoint
ALTER TABLE "bots" ALTER COLUMN "strategy_type" SET DEFAULT 'SENTIMENT_LT'::"public"."strategy_type";--> statement-breakpoint
ALTER TABLE "bots" ALTER COLUMN "strategy_type" SET DATA TYPE "public"."strategy_type" USING "strategy_type"::"public"."strategy_type";--> statement-breakpoint
ALTER TABLE "transactions" ALTER COLUMN "type" SET DATA TYPE "public"."transaction_type" USING "type"::"public"."transaction_type";--> statement-breakpoint
ALTER TABLE "bots" ADD COLUMN "config" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "bots" ADD COLUMN "allocated_capital" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "bots" ADD COLUMN "last_evaluated_at" timestamp;--> statement-breakpoint
ALTER TABLE "stocks" ADD COLUMN "exchange" text;--> statement-breakpoint
ALTER TABLE "stocks" ADD COLUMN "last_synced_at" timestamp;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "reasoning_log_id" integer;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "source" "transaction_source" DEFAULT 'MANUAL' NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "fee_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "realized_pnl_cents" integer;--> statement-breakpoint
ALTER TABLE "bot_evaluations" ADD CONSTRAINT "bot_evaluations_bot_id_bots_bot_id_fk" FOREIGN KEY ("bot_id") REFERENCES "public"."bots"("bot_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bot_evaluations" ADD CONSTRAINT "bot_evaluations_reasoning_log_id_reasoning_logs_log_id_fk" FOREIGN KEY ("reasoning_log_id") REFERENCES "public"."reasoning_logs"("log_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bot_evaluations" ADD CONSTRAINT "bot_evaluations_shock_event_id_shock_events_event_id_fk" FOREIGN KEY ("shock_event_id") REFERENCES "public"."shock_events"("event_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funds_transfers" ADD CONSTRAINT "funds_transfers_portfolio_id_portfolios_portfolio_id_fk" FOREIGN KEY ("portfolio_id") REFERENCES "public"."portfolios"("portfolio_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_shock_event_id_shock_events_event_id_fk" FOREIGN KEY ("shock_event_id") REFERENCES "public"."shock_events"("event_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio_snapshots" ADD CONSTRAINT "portfolio_snapshots_portfolio_id_portfolios_portfolio_id_fk" FOREIGN KEY ("portfolio_id") REFERENCES "public"."portfolios"("portfolio_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "positions" ADD CONSTRAINT "positions_portfolio_id_portfolios_portfolio_id_fk" FOREIGN KEY ("portfolio_id") REFERENCES "public"."portfolios"("portfolio_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "positions" ADD CONSTRAINT "positions_stock_id_stocks_stock_id_fk" FOREIGN KEY ("stock_id") REFERENCES "public"."stocks"("stock_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reasoning_logs" ADD CONSTRAINT "reasoning_logs_bot_id_bots_bot_id_fk" FOREIGN KEY ("bot_id") REFERENCES "public"."bots"("bot_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "idx_position_portfolio_stock" ON "positions" USING btree ("portfolio_id","stock_id");--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_reasoning_log_id_reasoning_logs_log_id_fk" FOREIGN KEY ("reasoning_log_id") REFERENCES "public"."reasoning_logs"("log_id") ON DELETE no action ON UPDATE no action;