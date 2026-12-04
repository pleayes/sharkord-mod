CREATE TABLE `user_cosmetics` (
	`user_id` integer PRIMARY KEY NOT NULL,
	`avatar_decoration` text,
	`profile_effect` text,
	`nameplate` text,
	`badges` text DEFAULT '[]' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
