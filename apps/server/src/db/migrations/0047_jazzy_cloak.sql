ALTER TABLE `user_cosmetics` ADD `ui_theme_mode` text DEFAULT 'dark' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `ui_color_theme` text DEFAULT 'default' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `sync_theme_to_profile` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `app_icon_style` text DEFAULT 'default' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `appearance_prefs` text DEFAULT '{}' NOT NULL;