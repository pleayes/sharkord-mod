ALTER TABLE `user_cosmetics` ADD `avatar_pos_x` integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `avatar_pos_y` integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `avatar_zoom` integer DEFAULT 100 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `nameplate_pos_x` integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `nameplate_pos_y` integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `presence_status` text DEFAULT 'online' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `custom_status_text` text;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `custom_status_emoji` text;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `profile_gradient_start` text;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `profile_gradient_end` text;--> statement-breakpoint
ALTER TABLE `user_cosmetics` ADD `profile_border_glow` text;