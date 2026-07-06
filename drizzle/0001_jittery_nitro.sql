ALTER TABLE `tracks` ADD `tags` text;--> statement-breakpoint
ALTER TABLE `tracks` ADD `is_downloaded` integer DEFAULT false;--> statement-breakpoint
ALTER TABLE `tracks` ADD `local_path` text;