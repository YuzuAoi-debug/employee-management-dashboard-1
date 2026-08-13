CREATE TABLE `payrollApproverRoleAssignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountOpenId` varchar(160) NOT NULL,
	`displayName` varchar(160) NOT NULL,
	`payrollRole` enum('payroll_ops','people_finance','finance_controller') NOT NULL,
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payrollApproverRoleAssignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `payrollApproverRoleAssignments_accountOpenId_unique` UNIQUE(`accountOpenId`)
);
--> statement-breakpoint
CREATE INDEX `payrollApproverRole_idx` ON `payrollApproverRoleAssignments` (`payrollRole`,`active`);