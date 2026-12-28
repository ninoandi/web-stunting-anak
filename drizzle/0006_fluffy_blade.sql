CREATE TABLE `family_empowerment_plans` (
	`id` varchar(36) NOT NULL,
	`child_id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`guardian_name` varchar(191) NOT NULL,
	`checklist_asi_mpasi` boolean NOT NULL DEFAULT false,
	`checklist_imunisasi` boolean NOT NULL DEFAULT false,
	`checklist_sanitasi_air` boolean NOT NULL DEFAULT false,
	`checklist_phbs` boolean NOT NULL DEFAULT false,
	`checklist_posyandu` boolean NOT NULL DEFAULT false,
	`action_plan` text NOT NULL,
	`family_commitment` text NOT NULL,
	`follow_up_date` date,
	`status` enum('direncanakan','berjalan','selesai') NOT NULL DEFAULT 'direncanakan',
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `family_empowerment_plans_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `family_guides` (
	`id` varchar(36) NOT NULL,
	`title` varchar(191) NOT NULL,
	`category` enum('gizi_mpasi','seribu_hpk','sanitasi_phbs','pola_asuh_posyandu') NOT NULL,
	`target_audience` varchar(120) NOT NULL,
	`summary` text NOT NULL,
	`action_steps` text NOT NULL,
	`created_by` varchar(36) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `family_guides_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `family_empowerment_plans` ADD CONSTRAINT `family_empowerment_plans_child_id_children_id_fk` FOREIGN KEY (`child_id`) REFERENCES `children`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `family_empowerment_plans` ADD CONSTRAINT `family_empowerment_plans_student_id_users_id_fk` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `family_guides` ADD CONSTRAINT `family_guides_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `family_plans_student_updated_idx` ON `family_empowerment_plans` (`student_id`,`updated_at`);--> statement-breakpoint
CREATE INDEX `family_plans_child_idx` ON `family_empowerment_plans` (`child_id`);--> statement-breakpoint
CREATE INDEX `family_plans_status_idx` ON `family_empowerment_plans` (`status`);--> statement-breakpoint
CREATE INDEX `family_guides_category_idx` ON `family_guides` (`category`);--> statement-breakpoint
CREATE INDEX `family_guides_created_by_idx` ON `family_guides` (`created_by`);