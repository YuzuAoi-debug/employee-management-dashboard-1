CREATE TABLE `attendanceDailyRecords` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recordCode` varchar(48) NOT NULL,
	`employeeProfileId` int NOT NULL,
	`attendanceDate` varchar(10) NOT NULL,
	`status` enum('present','remote','late','on_leave','absent') NOT NULL,
	`workMode` enum('on_site','hybrid','remote') NOT NULL DEFAULT 'hybrid',
	`checkIn` varchar(12),
	`checkOut` varchar(12),
	`workDuration` varchar(24),
	`note` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `attendanceDailyRecords_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendanceDailyRecords_recordCode_unique` UNIQUE(`recordCode`)
);
--> statement-breakpoint
CREATE TABLE `attendanceEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventCode` varchar(48) NOT NULL,
	`employeeProfileId` int NOT NULL,
	`attendanceDate` varchar(10) NOT NULL,
	`eventType` enum('clock_in','break_start','break_end','clock_out') NOT NULL,
	`occurredAt` timestamp NOT NULL,
	`detail` varchar(240) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attendanceEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendanceEvents_eventCode_unique` UNIQUE(`eventCode`)
);
--> statement-breakpoint
CREATE TABLE `attendanceLeaveRequests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requestCode` varchar(48) NOT NULL,
	`employeeProfileId` int NOT NULL,
	`leaveType` varchar(80) NOT NULL,
	`startDate` timestamp NOT NULL,
	`endDate` timestamp NOT NULL,
	`schedule` varchar(160) NOT NULL,
	`remainingDays` int NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`reason` text,
	`requestedAt` timestamp NOT NULL DEFAULT (now()),
	`decidedAt` timestamp,
	`decidedBy` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `attendanceLeaveRequests_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendanceLeaveRequests_requestCode_unique` UNIQUE(`requestCode`)
);
--> statement-breakpoint
CREATE TABLE `attendanceProtocolReviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`reviewCode` varchar(48) NOT NULL,
	`protocolId` int NOT NULL,
	`reviewedBy` varchar(160) NOT NULL,
	`reviewedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attendanceProtocolReviews_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendanceProtocolReviews_reviewCode_unique` UNIQUE(`reviewCode`)
);
--> statement-breakpoint
CREATE TABLE `attendanceShiftAssignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assignmentCode` varchar(48) NOT NULL,
	`employeeProfileId` int NOT NULL,
	`shiftTemplateId` int NOT NULL,
	`shiftDate` varchar(10) NOT NULL,
	`state` enum('scheduled','on_leave','open') NOT NULL DEFAULT 'scheduled',
	`note` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `attendanceShiftAssignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendanceShiftAssignments_assignmentCode_unique` UNIQUE(`assignmentCode`)
);
--> statement-breakpoint
CREATE TABLE `attendanceShiftProtocols` (
	`id` int AUTO_INCREMENT NOT NULL,
	`protocolCode` varchar(48) NOT NULL,
	`name` varchar(180) NOT NULL,
	`audience` varchar(160) NOT NULL,
	`cadence` varchar(120) NOT NULL,
	`owner` varchar(160) NOT NULL,
	`gracePeriod` varchar(80) NOT NULL,
	`escalation` varchar(240) NOT NULL,
	`description` text NOT NULL,
	`checklistJson` text NOT NULL,
	`status` enum('active','draft') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `attendanceShiftProtocols_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendanceShiftProtocols_protocolCode_unique` UNIQUE(`protocolCode`)
);
--> statement-breakpoint
CREATE TABLE `attendanceShiftTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`templateCode` varchar(48) NOT NULL,
	`name` varchar(160) NOT NULL,
	`shortCode` varchar(24) NOT NULL,
	`timeRange` varchar(48) NOT NULL,
	`location` varchar(120) NOT NULL,
	`minimumStaff` int NOT NULL,
	`tone` enum('ink','mint','butter','coral') NOT NULL DEFAULT 'ink',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `attendanceShiftTemplates_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendanceShiftTemplates_templateCode_unique` UNIQUE(`templateCode`)
);
--> statement-breakpoint
ALTER TABLE `attendanceDailyRecords` ADD CONSTRAINT `attendanceDailyRecords_employeeProfileId_employeeProfiles_id_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendanceEvents` ADD CONSTRAINT `attendanceEvents_employeeProfileId_employeeProfiles_id_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendanceLeaveRequests` ADD CONSTRAINT `attendanceLeaveRequests_employeeProfileId_employeeProfiles_id_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendanceProtocolReviews` ADD CONSTRAINT `attProtocolReviews_protocol_fk` FOREIGN KEY (`protocolId`) REFERENCES `attendanceShiftProtocols`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendanceShiftAssignments` ADD CONSTRAINT `attShiftAssignments_employee_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendanceShiftAssignments` ADD CONSTRAINT `attShiftAssignments_template_fk` FOREIGN KEY (`shiftTemplateId`) REFERENCES `attendanceShiftTemplates`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `attendanceRecords_employee_idx` ON `attendanceDailyRecords` (`employeeProfileId`);--> statement-breakpoint
CREATE INDEX `attendanceRecords_date_idx` ON `attendanceDailyRecords` (`attendanceDate`);--> statement-breakpoint
CREATE INDEX `attendanceEvents_employee_idx` ON `attendanceEvents` (`employeeProfileId`);--> statement-breakpoint
CREATE INDEX `attendanceEvents_date_idx` ON `attendanceEvents` (`attendanceDate`);--> statement-breakpoint
CREATE INDEX `attendanceLeave_employee_idx` ON `attendanceLeaveRequests` (`employeeProfileId`);--> statement-breakpoint
CREATE INDEX `attendanceLeave_status_idx` ON `attendanceLeaveRequests` (`status`);--> statement-breakpoint
CREATE INDEX `attendanceProtocolReviews_protocol_idx` ON `attendanceProtocolReviews` (`protocolId`);--> statement-breakpoint
CREATE INDEX `attendanceShiftAssignments_employee_idx` ON `attendanceShiftAssignments` (`employeeProfileId`);--> statement-breakpoint
CREATE INDEX `attendanceShiftAssignments_date_idx` ON `attendanceShiftAssignments` (`shiftDate`);--> statement-breakpoint
CREATE INDEX `attendanceProtocols_status_idx` ON `attendanceShiftProtocols` (`status`);--> statement-breakpoint
CREATE INDEX `attendanceShiftTemplates_code_idx` ON `attendanceShiftTemplates` (`shortCode`);
