CREATE TABLE `assessment_answers` (
	`id` varchar(36) NOT NULL,
	`attempt_id` varchar(36) NOT NULL,
	`question_id` varchar(36) NOT NULL,
	`selected_option` enum('A','B','C','D') NOT NULL,
	`is_correct` boolean NOT NULL,
	CONSTRAINT `assessment_answers_id` PRIMARY KEY(`id`),
	CONSTRAINT `assessment_answers_attempt_question_unique` UNIQUE(`attempt_id`,`question_id`)
);
--> statement-breakpoint
CREATE TABLE `assessment_attempts` (
	`id` varchar(36) NOT NULL,
	`assessment_id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`score` int NOT NULL,
	`correct_count` int NOT NULL,
	`total_questions` int NOT NULL,
	`passed` boolean NOT NULL,
	`submitted_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `assessment_attempts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `assessment_questions` (
	`id` varchar(36) NOT NULL,
	`assessment_id` varchar(36) NOT NULL,
	`order_index` int NOT NULL,
	`question_text` text NOT NULL,
	`option_a` text NOT NULL,
	`option_b` text NOT NULL,
	`option_c` text NOT NULL,
	`option_d` text NOT NULL,
	`correct_option` enum('A','B','C','D') NOT NULL,
	`explanation` text NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `assessment_questions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `assessments` (
	`id` varchar(36) NOT NULL,
	`title` varchar(191) NOT NULL,
	`description` text NOT NULL,
	`category` enum('konsep_stunting','antropometri','gizi_mpasi','edukasi_keluarga') NOT NULL,
	`duration_minutes` int NOT NULL DEFAULT 20,
	`passing_score` int NOT NULL DEFAULT 70,
	`status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`created_by` varchar(36) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `assessments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `assessment_answers` ADD CONSTRAINT `assessment_answers_attempt_id_assessment_attempts_id_fk` FOREIGN KEY (`attempt_id`) REFERENCES `assessment_attempts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assessment_answers` ADD CONSTRAINT `assessment_answers_question_id_assessment_questions_id_fk` FOREIGN KEY (`question_id`) REFERENCES `assessment_questions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assessment_attempts` ADD CONSTRAINT `assessment_attempts_assessment_id_assessments_id_fk` FOREIGN KEY (`assessment_id`) REFERENCES `assessments`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assessment_attempts` ADD CONSTRAINT `assessment_attempts_student_id_users_id_fk` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assessment_questions` ADD CONSTRAINT `assessment_questions_assessment_id_assessments_id_fk` FOREIGN KEY (`assessment_id`) REFERENCES `assessments`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assessments` ADD CONSTRAINT `assessments_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `assessment_answers_question_idx` ON `assessment_answers` (`question_id`);--> statement-breakpoint
CREATE INDEX `assessment_attempts_assessment_submitted_idx` ON `assessment_attempts` (`assessment_id`,`submitted_at`);--> statement-breakpoint
CREATE INDEX `assessment_attempts_student_submitted_idx` ON `assessment_attempts` (`student_id`,`submitted_at`);--> statement-breakpoint
CREATE INDEX `assessment_questions_assessment_order_idx` ON `assessment_questions` (`assessment_id`,`order_index`);--> statement-breakpoint
CREATE INDEX `assessments_status_category_idx` ON `assessments` (`status`,`category`);--> statement-breakpoint
CREATE INDEX `assessments_created_by_idx` ON `assessments` (`created_by`);