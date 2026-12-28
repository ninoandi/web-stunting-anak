ALTER TABLE `children` ADD `owner_student_id` varchar(36);--> statement-breakpoint
ALTER TABLE `children` ADD CONSTRAINT `children_owner_student_id_users_id_fk` FOREIGN KEY (`owner_student_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `children_owner_student_idx` ON `children` (`owner_student_id`);