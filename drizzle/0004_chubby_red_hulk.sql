CREATE TABLE `discussion_messages` (
	`id` varchar(36) NOT NULL,
	`room_id` varchar(36) NOT NULL,
	`sender_id` varchar(36) NOT NULL,
	`message_type` enum('diskusi','refleksi_kritis','evaluasi_survei') NOT NULL DEFAULT 'diskusi',
	`content` text NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `discussion_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `discussion_rooms` (
	`id` varchar(36) NOT NULL,
	`title` varchar(191) NOT NULL,
	`description` text NOT NULL,
	`topic` enum('analisis_stunting','evaluasi_survei','refleksi_kritis','umum') NOT NULL,
	`created_by` varchar(36) NOT NULL,
	`is_locked` boolean NOT NULL DEFAULT false,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `discussion_rooms_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `discussion_messages` ADD CONSTRAINT `discussion_messages_room_id_discussion_rooms_id_fk` FOREIGN KEY (`room_id`) REFERENCES `discussion_rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `discussion_messages` ADD CONSTRAINT `discussion_messages_sender_id_users_id_fk` FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `discussion_rooms` ADD CONSTRAINT `discussion_rooms_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `discussion_messages_room_created_idx` ON `discussion_messages` (`room_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `discussion_messages_sender_idx` ON `discussion_messages` (`sender_id`);--> statement-breakpoint
CREATE INDEX `discussion_rooms_topic_idx` ON `discussion_rooms` (`topic`);--> statement-breakpoint
CREATE INDEX `discussion_rooms_created_by_idx` ON `discussion_rooms` (`created_by`);--> statement-breakpoint
CREATE INDEX `discussion_rooms_updated_at_idx` ON `discussion_rooms` (`updated_at`);