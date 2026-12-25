CREATE TABLE `accounts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`icon` text NOT NULL,
	`color` text NOT NULL,
	`opening_minor` integer DEFAULT 0 NOT NULL,
	`opening_date` text NOT NULL,
	`in_budget` integer DEFAULT true NOT NULL,
	`archived` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `assets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`weight_mg` integer,
	`karat` integer,
	`fineness` integer,
	`purpose` text DEFAULT 'investment' NOT NULL,
	`coin_id` text,
	`symbol` text,
	`quantity` text,
	`other_type` text,
	`zakatable` integer DEFAULT true NOT NULL,
	`purchase_minor` integer,
	`purchase_date` text NOT NULL,
	`disposed_date` text,
	`disposed_minor` integer,
	`note` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT "asset_metal_weight" CHECK("assets"."kind" not in ('gold','silver') or "assets"."weight_mg" > 0),
	CONSTRAINT "asset_gold_karat" CHECK("assets"."kind" <> 'gold' or "assets"."karat" in (24,22,21,18,14)),
	CONSTRAINT "asset_silver_fineness" CHECK("assets"."kind" <> 'silver' or "assets"."fineness" between 1 and 10000),
	CONSTRAINT "asset_crypto_coin" CHECK("assets"."kind" <> 'crypto' or ("assets"."coin_id" is not null and "assets"."quantity" is not null))
);
--> statement-breakpoint
CREATE TABLE `budget_alerts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`category_id` integer NOT NULL,
	`period_id` integer NOT NULL,
	`threshold` integer NOT NULL,
	`sent_at` integer NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`period_id`) REFERENCES `budget_periods`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `alert_once` ON `budget_alerts` (`category_id`,`period_id`,`threshold`);--> statement-breakpoint
CREATE TABLE `budget_periods` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `budget_periods_start_date_unique` ON `budget_periods` (`start_date`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`built_in` text,
	`icon` text NOT NULL,
	`color` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`archived` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `debt_payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`debt_id` integer NOT NULL,
	`amount_minor` integer NOT NULL,
	`date` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`transaction_id` integer,
	FOREIGN KEY (`debt_id`) REFERENCES `debts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "debt_payment_positive" CHECK("debt_payments"."amount_minor" > 0)
);
--> statement-breakpoint
CREATE INDEX `debt_payment_debt` ON `debt_payments` (`debt_id`);--> statement-breakpoint
CREATE TABLE `debts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`direction` text NOT NULL,
	`person` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`date` text NOT NULL,
	`due_date` text,
	`recoverable` integer DEFAULT true NOT NULL,
	`remind` integer DEFAULT true NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT "debt_positive" CHECK("debts"."amount_minor" > 0)
);
--> statement-breakpoint
CREATE TABLE `envelope_moves` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`period_id` integer NOT NULL,
	`from_category_id` integer,
	`to_category_id` integer,
	`amount_minor` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`period_id`) REFERENCES `budget_periods`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`from_category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`to_category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "move_positive" CHECK("envelope_moves"."amount_minor" > 0),
	CONSTRAINT "move_sides" CHECK("envelope_moves"."from_category_id" is not "envelope_moves"."to_category_id")
);
--> statement-breakpoint
CREATE INDEX `move_period` ON `envelope_moves` (`period_id`);--> statement-breakpoint
CREATE TABLE `envelope_settings` (
	`category_id` integer NOT NULL,
	`effective_from` text NOT NULL,
	`limit_minor` integer,
	`rollover` integer DEFAULT false NOT NULL,
	PRIMARY KEY(`category_id`, `effective_from`),
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `hawl_cycles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`started_on` text NOT NULL,
	`start_source` text NOT NULL,
	`year_type` text NOT NULL,
	`due_on` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `jar_entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`jar_id` integer NOT NULL,
	`account_id` integer NOT NULL,
	`type` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`date` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`transaction_id` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`jar_id`) REFERENCES `jars`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "jar_entry_positive" CHECK("jar_entries"."amount_minor" > 0)
);
--> statement-breakpoint
CREATE INDEX `jar_entry_jar` ON `jar_entries` (`jar_id`,`date`);--> statement-breakpoint
CREATE TABLE `jars` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`icon` text NOT NULL,
	`color` text NOT NULL,
	`target_minor` integer NOT NULL,
	`deadline` text,
	`reminder_day` integer,
	`archived` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT "jar_target_positive" CHECK("jars"."target_minor" > 0)
);
--> statement-breakpoint
CREATE TABLE `price_quotes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`asset_key` text NOT NULL,
	`price` text NOT NULL,
	`karat` integer,
	`source` text NOT NULL,
	`quoted_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `quote_lookup` ON `price_quotes` (`kind`,`asset_key`,`quoted_at`);--> statement-breakpoint
CREATE TABLE `recurring_rules` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text DEFAULT 'standard' NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`account_id` integer NOT NULL,
	`category_id` integer,
	`frequency` text NOT NULL,
	`every` integer DEFAULT 1 NOT NULL,
	`anchor_date` text NOT NULL,
	`next_date` text,
	`end_date` text,
	`auto_post` integer DEFAULT true NOT NULL,
	`remind_days` integer,
	`active` integer DEFAULT true NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "rule_positive" CHECK("recurring_rules"."amount_minor" > 0),
	CONSTRAINT "rule_every" CHECK("recurring_rules"."every" between 1 and 99)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`currency` text DEFAULT 'MAD' NOT NULL,
	`month_start_day` integer DEFAULT 1 NOT NULL,
	`language` text DEFAULT 'en' NOT NULL,
	`theme` text DEFAULT 'system' NOT NULL,
	`alert_thresholds` text DEFAULT '90,100' NOT NULL,
	`alerts_enabled` integer DEFAULT true NOT NULL,
	`fingerprint_lock` integer DEFAULT false NOT NULL,
	`pin_lock` integer DEFAULT false NOT NULL,
	`auto_lock_seconds` integer DEFAULT 30 NOT NULL,
	`haptics_enabled` integer DEFAULT true NOT NULL,
	`onboarded` integer DEFAULT false NOT NULL,
	`last_account_id` integer,
	`hijri_offset` integer DEFAULT 0 NOT NULL,
	`zakat_nisab` text DEFAULT 'gold' NOT NULL,
	`zakat_year` text DEFAULT 'lunar' NOT NULL,
	`zakat_jewelry` integer DEFAULT false NOT NULL,
	`zakat_debts` integer DEFAULT true NOT NULL,
	`zakat_jars` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`date` text NOT NULL,
	`account_id` integer NOT NULL,
	`to_account_id` integer,
	`category_id` integer,
	`jar_id` integer,
	`asset_id` integer,
	`debt_id` integer,
	`rule_id` integer,
	`occurrence_date` text,
	`note` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`to_account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`jar_id`) REFERENCES `jars`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`debt_id`) REFERENCES `debts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`rule_id`) REFERENCES `recurring_rules`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "transaction_positive" CHECK("transactions"."amount_minor" > 0),
	CONSTRAINT "transaction_transfer" CHECK(("transactions"."type" = 'transfer') = ("transactions"."to_account_id" is not null)),
	CONSTRAINT "transaction_two_accounts" CHECK("transactions"."to_account_id" is null or "transactions"."to_account_id" <> "transactions"."account_id")
);
--> statement-breakpoint
CREATE INDEX `transaction_date` ON `transactions` (`date`);--> statement-breakpoint
CREATE INDEX `transaction_category` ON `transactions` (`category_id`,`date`);--> statement-breakpoint
CREATE INDEX `transaction_account` ON `transactions` (`account_id`,`date`);--> statement-breakpoint
CREATE UNIQUE INDEX `transaction_occurrence` ON `transactions` (`rule_id`,`occurrence_date`);--> statement-breakpoint
CREATE TABLE `zakat_calculations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hawl_id` integer,
	`calculated_on` text NOT NULL,
	`is_estimate` integer NOT NULL,
	`nisab_minor` integer NOT NULL,
	`net_minor` integer NOT NULL,
	`due_minor` integer NOT NULL,
	`snapshot` text NOT NULL,
	`engine_version` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`hawl_id`) REFERENCES `hawl_cycles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `zakat_payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`calculation_id` integer NOT NULL,
	`amount_minor` integer NOT NULL,
	`date` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`transaction_id` integer,
	FOREIGN KEY (`calculation_id`) REFERENCES `zakat_calculations`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "zakat_payment_positive" CHECK("zakat_payments"."amount_minor" > 0)
);
