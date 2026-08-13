CREATE TABLE `payrollCloseAuditEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventCode` varchar(48) NOT NULL,
	`payrollRunId` int NOT NULL,
	`eventType` enum('run_created','approval_requested','approval_approved','approval_rejected','run_posted','salary_slips_issued') NOT NULL,
	`tierLevel` int,
	`title` varchar(180) NOT NULL,
	`detail` varchar(320) NOT NULL,
	`actorName` varchar(160) NOT NULL,
	`actorRole` varchar(64) NOT NULL,
	`occurredAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `payrollCloseAuditEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `payrollCloseAuditEvents_eventCode_unique` UNIQUE(`eventCode`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','admin','payroll_ops','people_finance','finance_controller') NOT NULL DEFAULT 'user';--> statement-breakpoint
ALTER TABLE `payrollRunApprovals` ADD `tierLevel` int DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `payrollRunApprovals` ADD `requiredRole` enum('people_finance','finance_controller') DEFAULT 'people_finance' NOT NULL;--> statement-breakpoint
ALTER TABLE `payrollCloseAuditEvents` ADD CONSTRAINT `payrollCloseAuditEvents_payrollRunId_payrollRuns_id_fk` FOREIGN KEY (`payrollRunId`) REFERENCES `payrollRuns`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `payrollCloseAudit_run_idx` ON `payrollCloseAuditEvents` (`payrollRunId`);--> statement-breakpoint
CREATE INDEX `payrollCloseAudit_occurred_idx` ON `payrollCloseAuditEvents` (`occurredAt`);--> statement-breakpoint
CREATE INDEX `payrollApprovals_tier_idx` ON `payrollRunApprovals` (`payrollRunId`,`tierLevel`);