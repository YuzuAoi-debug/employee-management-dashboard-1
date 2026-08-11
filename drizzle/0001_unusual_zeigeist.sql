ALTER TABLE `employeeWorkflowRequests` DROP FOREIGN KEY `employeeWorkflowRequests_employeeProfileId_employeeProfiles_id_fk`;
--> statement-breakpoint
ALTER TABLE `employeeWorkflowRequests` ADD CONSTRAINT `workflow_employee_profile_fk` FOREIGN KEY (`employeeProfileId`) REFERENCES `employeeProfiles`(`id`) ON DELETE cascade ON UPDATE no action;