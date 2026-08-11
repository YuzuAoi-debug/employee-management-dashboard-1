# Workbook Mapping — IM Dashboard Layouts

The supplied workbook is a single sheet containing repeated layout blocks for the Employee Management System. The blocks describe the primary navigation, employee lifecycle screens, attendance and shift workflows, payroll structures, claims, performance, and an employee-facing portal.

## Primary navigation

The repeated sidebar labels in the workbook map to: Dashboard/Home, Employee Status Management, Attendance Log/Management, Payroll Management, Expenses/Claims, Employee Performance Management, Recruitment Module, Messages, and Settings.

## Employee lifecycle views

The employee block includes Dashboard, Employee List, and Employee Management. The employee onboarding block adds a search-driven list with Name, Employee ID, Department, and an Open Profile action. The employee separation block includes Add Employee, Remove Employee, Transfer Employee, Employee Promotion, and Manage Employee Information. The separation/grievance block includes Subject Employee, Grievance Type, Raised By, Priority, Investigator, Status, and Notes.

## Attendance and shift views

The workbook defines Employee Checking with Daily Log, Attendance Log, Shift Management, Shift Roster, and Leave Management. The attendance log table contains Name, Employee ID, Log Type, Timestamp, Work Duration, and Add/Remove Pay. Shift workflows include Calendar, Assign Shift, Remove Shift, Relocation Assignment, weekday roster columns from Monday through Friday, a Leave Applications Dashboard, and Create Leave Policy Template.

## Payroll views

The payroll block defines Salary Structure, Salary Structure Assignment, Salary Slip, Payroll Entry, Income Tax Slab, and Employee Tax Exemption Declaration. Its fields include Total Earnings, Deductions, Final Salary, Employee ID, From Date, Base Pay Amount, Currency, Pay Period, Department/Company, Posting Date, Total Attendance, Attendance Summary, Itemized Earnings, Itemized Deductions, Net Payable Amount, Fiscal Year, Taxable Income Ranges, Applicable Tax Rates, Exemption Limits, Exemption Categories, and Declared Amount.

## Claims and advance requests

The Expenses/Claims block has Dashboard, Claims, and Advance Requests subtabs. Claims Requests Lists include Claim Type, Claimant (EID), Reimbursement Value, Attached Receipt/Evidence, Status, and Transaction Number. Advance Requests Lists include Purpose, Priority, Claimant (EID), Advance Amount, Account Number, and Status.

## Employee portal

The Employee Portal contains Dashboard/Home, Profile, Messages, Claims, and Settings. The profile summary fields are Name, EID, Position, and Status.

## Frontend interpretation

The first delivery exposes the workbook’s highest-value operational surface as a responsive Dashboard route with the persistent navigation and a modular Employee Directory workspace. The remaining workbook modules are represented in the navigation and in contextual widgets so they can be extended route-by-route without reworking the shell.
