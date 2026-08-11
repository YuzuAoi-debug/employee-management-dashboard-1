CREATE TABLE `employeeAuditEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`auditCode` varchar(40) NOT NULL,
	`requestCode` varchar(40),
	`employeeProfileId` int NOT NULL,
	`type` enum('transfer','promotion') NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL,
	`occurredAt` timestamp NOT NULL DEFAULT (now()),
	`title` varchar(220) NOT NULL,
	`detail` text NOT NULL,
	`actor` varchar(160) NOT NULL,
	`decidedAt` timestamp,
	`decidedBy` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `employeeAuditEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `employeeAuditEvents_auditCode_unique` UNIQUE(`auditCode`)
);
--> statement-breakpoint
CREATE TABLE `employeeProfiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`employeeCode` varchar(32) NOT NULL,
	`name` varchar(160) NOT NULL,
	`initials` varchar(8) NOT NULL,
	`role` varchar(160) NOT NULL,
	`department` varchar(120) NOT NULL,
	`location` varchar(120) NOT NULL,
	`status` enum('active','on_leave','probation','remote') NOT NULL DEFAULT 'active',
	`joinedAt` timestamp NOT NULL DEFAULT (now()),
	`workEmail` varchar(320) NOT NULL,
	`personalEmail` varchar(320) NOT NULL,
	`phone` varchar(64) NOT NULL,
	`homeAddress` text NOT NULL,
	`payGrade` varchar(64) NOT NULL,
	`employmentType` enum('full_time','part_time','contractor') NOT NULL DEFAULT 'full_time',
	`taxpayerIdMasked` varchar(64) NOT NULL,
	`emergencyContactName` varchar(160) NOT NULL,
	`emergencyContactRelationship` varchar(80) NOT NULL,
	`emergencyContactPhone` varchar(64) NOT NULL,
	`costCenter` varchar(64) NOT NULL,
	`probationEnd` varchar(64) NOT NULL,
	`lastReview` varchar(64) NOT NULL,
	`manager` varchar(160) NOT NULL,
	`workMode` enum('on_site','hybrid','remote') NOT NULL DEFAULT 'hybrid',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `employeeProfiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `employeeProfiles_employeeCode_unique` UNIQUE(`employeeCode`)
);
--> statement-breakpoint
CREATE TABLE `employeeWorkflowRequests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requestCode` varchar(40) NOT NULL,
	`employeeProfileId` int NOT NULL,
	`type` enum('transfer','promotion') NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`requestedAt` timestamp NOT NULL DEFAULT (now()),
	`requestedBy` varchar(160) NOT NULL,
	`effectiveDate` timestamp NOT NULL,
	`summary` varchar(320) NOT NULL,
	`reason` text,
	`rationale` text,
	`targetDepartment` varchar(120),
	`targetLocation` varchar(120),
	`targetWorkMode` enum('on_site','hybrid','remote'),
	`targetRole` varchar(160),
	`targetPayGrade` varchar(64),
	`decidedAt` timestamp,
	`decidedBy` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `employeeWorkflowRequests_id` PRIMARY KEY(`id`),
	CONSTRAINT `employeeWorkflowRequests_requestCode_unique` UNIQUE(`requestCode`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
ALTER TABLE `employeeAuditEvents` ADD CONSTRAINT `employeeAuditEvents_employeeProfileId_employeeProfiles_id_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `employeeWorkflowRequests` ADD CONSTRAINT `employeeWorkflowRequests_employeeProfileId_employeeProfiles_id_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `employeeAuditEvents_employee_idx` ON `employeeAuditEvents` (`employeeProfileId`);--> statement-breakpoint
CREATE INDEX `employeeAuditEvents_request_idx` ON `employeeAuditEvents` (`requestCode`);--> statement-breakpoint
CREATE INDEX `employeeProfiles_department_idx` ON `employeeProfiles` (`department`);--> statement-breakpoint
CREATE INDEX `employeeProfiles_status_idx` ON `employeeProfiles` (`status`);--> statement-breakpoint
CREATE INDEX `employeeWorkflowRequests_employee_idx` ON `employeeWorkflowRequests` (`employeeProfileId`);--> statement-breakpoint
CREATE INDEX `employeeWorkflowRequests_status_idx` ON `employeeWorkflowRequests` (`status`);