CREATE TABLE `ai_conversations` (
	`id` varchar(36) NOT NULL,
	`screening_id` varchar(36) NOT NULL,
	`owner_id` varchar(36) NOT NULL,
	`owner_role` enum('mahasiswa','dosen') NOT NULL,
	`title` varchar(191) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `ai_conversations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ai_messages` (
	`id` varchar(36) NOT NULL,
	`conversation_id` varchar(36) NOT NULL,
	`role` enum('user','assistant') NOT NULL,
	`content` text NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `ai_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `children` (
	`id` varchar(36) NOT NULL,
	`child_code` varchar(64) NOT NULL,
	`name` varchar(191),
	`birth_date` date NOT NULL,
	`gender` enum('male','female') NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `children_id` PRIMARY KEY(`id`),
	CONSTRAINT `children_child_code_unique` UNIQUE(`child_code`)
);
--> statement-breakpoint
CREATE TABLE `case_studies` (
	`id` varchar(36) NOT NULL,
	`title` varchar(191) NOT NULL,
	`slug` varchar(191) NOT NULL,
	`description` text NOT NULL,
	`category` varchar(100) NOT NULL,
	`difficulty` enum('Pemula','Menengah','Lanjutan') NOT NULL,
	`author_id` varchar(36) NOT NULL,
	`published_at` date NOT NULL,
	`estimated_duration` int NOT NULL,
	`background` text NOT NULL,
	`case_description` text NOT NULL,
	`supporting_data` json NOT NULL,
	`risk_factors` json NOT NULL,
	`analysis_questions` json NOT NULL,
	`discussion` text NOT NULL,
	`recommendations` json NOT NULL,
	`reference_list` json NOT NULL,
	`status` enum('draft','published','archived') NOT NULL DEFAULT 'published',
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `case_studies_id` PRIMARY KEY(`id`),
	CONSTRAINT `case_studies_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `learning_materials` (
	`id` varchar(36) NOT NULL,
	`title` varchar(191) NOT NULL,
	`description` text NOT NULL,
	`full_description` text NOT NULL,
	`category` varchar(100) NOT NULL,
	`author_id` varchar(36) NOT NULL,
	`published_at` date NOT NULL,
	`reading_duration` int NOT NULL,
	`summary` json NOT NULL,
	`document_type` enum('PDF','Artikel') NOT NULL,
	`file_name` varchar(255),
	`file_size` varchar(32),
	`file_url` text,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `learning_materials_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `student_case_analyses` (
	`id` varchar(36) NOT NULL,
	`case_study_id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`answers` json NOT NULL,
	`reflection` text NOT NULL,
	`status` enum('saved') NOT NULL DEFAULT 'saved',
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `student_case_analyses_id` PRIMARY KEY(`id`),
	CONSTRAINT `student_case_analysis_student_unique` UNIQUE(`case_study_id`,`student_id`)
);
--> statement-breakpoint
CREATE TABLE `screening_reviews` (
	`id` varchar(36) NOT NULL,
	`screening_id` varchar(36) NOT NULL,
	`lecturer_id` varchar(36) NOT NULL,
	`feedback` text NOT NULL,
	`risk_factor_feedback` text NOT NULL,
	`recommendation` text NOT NULL,
	`follow_up_questions` text NOT NULL,
	`status` enum('pending','reviewed','revision_requested') NOT NULL DEFAULT 'pending',
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `screening_reviews_id` PRIMARY KEY(`id`),
	CONSTRAINT `screening_review_reviewer_unique` UNIQUE(`screening_id`,`lecturer_id`)
);
--> statement-breakpoint
CREATE TABLE `screening_records` (
	`id` varchar(36) NOT NULL,
	`child_id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`examination_date` date NOT NULL,
	`weight` decimal(5,2) NOT NULL,
	`height` decimal(5,2) NOT NULL,
	`measurement_method` enum('lying','standing') NOT NULL,
	`breastfeeding_history` text NOT NULL,
	`dietary_pattern` text NOT NULL,
	`disease_history` text NOT NULL,
	`sanitation_condition` text NOT NULL,
	`socioeconomic_condition` text NOT NULL,
	`observation_notes` text NOT NULL,
	`review_status` enum('pending','reviewed','revision_requested') NOT NULL DEFAULT 'pending',
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `screening_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lecturer_student_assignments` (
	`id` varchar(36) NOT NULL,
	`lecturer_id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `lecturer_student_assignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `lecturer_student_assignment_unique` UNIQUE(`lecturer_id`,`student_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`name` varchar(191) NOT NULL,
	`email` varchar(254) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`role` enum('admin','dosen','mahasiswa') NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `ai_conversations` ADD CONSTRAINT `ai_conversations_screening_id_screening_records_id_fk` FOREIGN KEY (`screening_id`) REFERENCES `screening_records`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ai_conversations` ADD CONSTRAINT `ai_conversations_owner_id_users_id_fk` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ai_messages` ADD CONSTRAINT `ai_messages_conversation_id_ai_conversations_id_fk` FOREIGN KEY (`conversation_id`) REFERENCES `ai_conversations`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `case_studies` ADD CONSTRAINT `case_studies_author_id_users_id_fk` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `learning_materials` ADD CONSTRAINT `learning_materials_author_id_users_id_fk` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `student_case_analyses` ADD CONSTRAINT `student_case_analyses_case_study_id_case_studies_id_fk` FOREIGN KEY (`case_study_id`) REFERENCES `case_studies`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `student_case_analyses` ADD CONSTRAINT `student_case_analyses_student_id_users_id_fk` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `screening_reviews` ADD CONSTRAINT `screening_reviews_screening_id_screening_records_id_fk` FOREIGN KEY (`screening_id`) REFERENCES `screening_records`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `screening_reviews` ADD CONSTRAINT `screening_reviews_lecturer_id_users_id_fk` FOREIGN KEY (`lecturer_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `screening_records` ADD CONSTRAINT `screening_records_child_id_children_id_fk` FOREIGN KEY (`child_id`) REFERENCES `children`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `screening_records` ADD CONSTRAINT `screening_records_student_id_users_id_fk` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lecturer_student_assignments` ADD CONSTRAINT `lecturer_student_assignments_lecturer_id_users_id_fk` FOREIGN KEY (`lecturer_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lecturer_student_assignments` ADD CONSTRAINT `lecturer_student_assignments_student_id_users_id_fk` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `ai_conversations_screening_updated_idx` ON `ai_conversations` (`screening_id`,`updated_at`);--> statement-breakpoint
CREATE INDEX `ai_conversations_owner_idx` ON `ai_conversations` (`owner_id`);--> statement-breakpoint
CREATE INDEX `ai_messages_conversation_created_idx` ON `ai_messages` (`conversation_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `children_birth_date_idx` ON `children` (`birth_date`);--> statement-breakpoint
CREATE INDEX `case_studies_category_idx` ON `case_studies` (`category`);--> statement-breakpoint
CREATE INDEX `case_studies_author_idx` ON `case_studies` (`author_id`);--> statement-breakpoint
CREATE INDEX `case_studies_status_idx` ON `case_studies` (`status`);--> statement-breakpoint
CREATE INDEX `learning_materials_category_idx` ON `learning_materials` (`category`);--> statement-breakpoint
CREATE INDEX `learning_materials_author_idx` ON `learning_materials` (`author_id`);--> statement-breakpoint
CREATE INDEX `student_case_analysis_student_idx` ON `student_case_analyses` (`student_id`);--> statement-breakpoint
CREATE INDEX `screening_reviews_lecturer_idx` ON `screening_reviews` (`lecturer_id`);--> statement-breakpoint
CREATE INDEX `screening_records_child_date_idx` ON `screening_records` (`child_id`,`examination_date`);--> statement-breakpoint
CREATE INDEX `screening_records_student_date_idx` ON `screening_records` (`student_id`,`examination_date`);--> statement-breakpoint
CREATE INDEX `screening_records_review_status_idx` ON `screening_records` (`review_status`);--> statement-breakpoint
CREATE INDEX `lecturer_student_assignment_student_idx` ON `lecturer_student_assignments` (`student_id`);--> statement-breakpoint
CREATE INDEX `users_role_idx` ON `users` (`role`);