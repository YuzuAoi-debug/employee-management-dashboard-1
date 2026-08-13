CREATE TABLE `payrollRunApprovals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`approvalCode` varchar(48) NOT NULL,
	`payrollRunId` int NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`requestedBy` varchar(160) NOT NULL,
	`requestedAt` timestamp NOT NULL DEFAULT (now()),
	`decidedBy` varchar(160),
	`decidedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payrollRunApprovals_id` PRIMARY KEY(`id`),
	CONSTRAINT `payrollRunApprovals_approvalCode_unique` UNIQUE(`approvalCode`)
);
--> statement-breakpoint
CREATE TABLE `payrollRuns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`runCode` varchar(48) NOT NULL,
	`payPeriod` varchar(80) NOT NULL,
	`department` varchar(160) NOT NULL,
	`postingDate` timestamp NOT NULL,
	`attendanceRate` int NOT NULL,
	`employeeCount` int NOT NULL,
	`totalEarnings` int NOT NULL DEFAULT 0,
	`totalDeductions` int NOT NULL DEFAULT 0,
	`status` enum('draft','ready','posted') NOT NULL DEFAULT 'draft',
	`createdBy` varchar(160) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payrollRuns_id` PRIMARY KEY(`id`),
	CONSTRAINT `payrollRuns_runCode_unique` UNIQUE(`runCode`)
);
--> statement-breakpoint
CREATE TABLE `payrollSalaryAssignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assignmentCode` varchar(48) NOT NULL,
	`employeeProfileId` int NOT NULL,
	`salaryStructureId` int NOT NULL,
	`effectiveDate` timestamp NOT NULL,
	`currency` varchar(8) NOT NULL DEFAULT 'USD',
	`status` enum('active','superseded') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payrollSalaryAssignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `payrollSalaryAssignments_assignmentCode_unique` UNIQUE(`assignmentCode`)
);
--> statement-breakpoint
CREATE TABLE `payrollSalarySlips` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slipCode` varchar(48) NOT NULL,
	`payrollRunId` int NOT NULL,
	`employeeProfileId` int NOT NULL,
	`basePay` int NOT NULL,
	`allowances` int NOT NULL DEFAULT 0,
	`deductions` int NOT NULL DEFAULT 0,
	`netPay` int NOT NULL,
	`attendanceDays` int NOT NULL DEFAULT 0,
	`issuedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `payrollSalarySlips_id` PRIMARY KEY(`id`),
	CONSTRAINT `payrollSalarySlips_slipCode_unique` UNIQUE(`slipCode`)
);
--> statement-breakpoint
CREATE TABLE `payrollSalaryStructures` (
	`id` int AUTO_INCREMENT NOT NULL,
	`structureCode` varchar(48) NOT NULL,
	`name` varchar(180) NOT NULL,
	`grade` varchar(80) NOT NULL,
	`basePay` int NOT NULL,
	`housingAllowance` int NOT NULL DEFAULT 0,
	`transportAllowance` int NOT NULL DEFAULT 0,
	`employerCost` int NOT NULL,
	`status` enum('active','draft') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payrollSalaryStructures_id` PRIMARY KEY(`id`),
	CONSTRAINT `payrollSalaryStructures_structureCode_unique` UNIQUE(`structureCode`)
);
--> statement-breakpoint
CREATE TABLE `payrollTaxDeclarations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`declarationCode` varchar(48) NOT NULL,
	`employeeProfileId` int NOT NULL,
	`fiscalYear` varchar(32) NOT NULL,
	`category` varchar(160) NOT NULL,
	`amount` int NOT NULL,
	`status` enum('submitted','verified','needs_evidence') NOT NULL DEFAULT 'submitted',
	`reviewedBy` varchar(160),
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payrollTaxDeclarations_id` PRIMARY KEY(`id`),
	CONSTRAINT `payrollTaxDeclarations_declarationCode_unique` UNIQUE(`declarationCode`)
);
--> statement-breakpoint
CREATE TABLE `payrollTaxSlabs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slabCode` varchar(48) NOT NULL,
	`fiscalYear` varchar(32) NOT NULL,
	`incomeRange` varchar(120) NOT NULL,
	`rate` int NOT NULL,
	`exemptionLimit` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `payrollTaxSlabs_id` PRIMARY KEY(`id`),
	CONSTRAINT `payrollTaxSlabs_slabCode_unique` UNIQUE(`slabCode`)
);
--> statement-breakpoint
ALTER TABLE `payrollRunApprovals` ADD CONSTRAINT `payrollRunApprovals_payrollRunId_payrollRuns_id_fk` FOREIGN KEY (`payrollRunId`) REFERENCES `payrollRuns`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payrollSalaryAssignments` ADD CONSTRAINT `payroll_assign_employee_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payrollSalaryAssignments` ADD CONSTRAINT `payroll_assign_structure_fk` FOREIGN KEY (`salaryStructureId`) REFERENCES `payrollSalaryStructures`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payrollSalarySlips` ADD CONSTRAINT `payroll_slip_run_fk` FOREIGN KEY (`payrollRunId`) REFERENCES `payrollRuns`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payrollSalarySlips` ADD CONSTRAINT `payroll_slip_employee_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payrollTaxDeclarations` ADD CONSTRAINT `payroll_decl_employee_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `payrollApprovals_run_idx` ON `payrollRunApprovals` (`payrollRunId`);--> statement-breakpoint
CREATE INDEX `payrollApprovals_status_idx` ON `payrollRunApprovals` (`status`);--> statement-breakpoint
CREATE INDEX `payrollRuns_status_idx` ON `payrollRuns` (`status`);--> statement-breakpoint
CREATE INDEX `payrollRuns_posting_idx` ON `payrollRuns` (`postingDate`);--> statement-breakpoint
CREATE INDEX `payrollAssignments_employee_idx` ON `payrollSalaryAssignments` (`employeeProfileId`);--> statement-breakpoint
CREATE INDEX `payrollAssignments_status_idx` ON `payrollSalaryAssignments` (`status`);--> statement-breakpoint
CREATE INDEX `payrollSlips_run_idx` ON `payrollSalarySlips` (`payrollRunId`);--> statement-breakpoint
CREATE INDEX `payrollSlips_employee_idx` ON `payrollSalarySlips` (`employeeProfileId`);--> statement-breakpoint
CREATE INDEX `payrollStructures_status_idx` ON `payrollSalaryStructures` (`status`);--> statement-breakpoint
CREATE INDEX `payrollDeclarations_employee_idx` ON `payrollTaxDeclarations` (`employeeProfileId`);--> statement-breakpoint
CREATE INDEX `payrollDeclarations_status_idx` ON `payrollTaxDeclarations` (`status`);--> statement-breakpoint
CREATE INDEX `payrollTaxSlabs_year_idx` ON `payrollTaxSlabs` (`fiscalYear`);
