/**
 * Civic Ledger visual reminder: keep system data precise and quiet, then use
 * persimmon only for the action or exception that deserves attention.
 */

export type EmployeeStatus = "Active" | "On leave" | "Probation" | "Remote";
export type WorkflowStatus = EmployeeStatus | "Pending" | "Approved" | "Rejected";
export type RequestStatus = "Pending" | "Approved" | "Rejected";

export type EmployeeAuditEvent = {
  id: string;
  requestId?: string;
  type: "transfer" | "promotion";
  status: RequestStatus;
  date: string;
  title: string;
  detail: string;
  actor: string;
  decidedAt?: string;
  decidedBy?: string;
};

export type WorkflowRequest = {
  id: string;
  type: "transfer" | "promotion";
  employeeId: string;
  employeeName: string;
  status: RequestStatus;
  requestedAt: string;
  requestedBy: string;
  effectiveDate: string;
  summary: string;
  reason?: string;
  rationale?: string;
  department?: string;
  location?: string;
  workMode?: Employee["workMode"];
  role?: string;
  payGrade?: string;
  decidedAt?: string;
  decidedBy?: string;
};

export type Employee = {
  id: string;
  name: string;
  initials: string;
  role: string;
  department: string;
  location: string;
  status: EmployeeStatus;
  joined: string;
  email: string;
  personalEmail: string;
  phone: string;
  homeAddress: string;
  payGrade: string;
  employmentType: "Full-time" | "Part-time" | "Contractor";
  taxpayerIdMasked: string;
  emergencyContactName: string;
  emergencyContactRelationship: string;
  emergencyContactPhone: string;
  costCenter: string;
  probationEnd: string;
  lastReview: string;
  manager: string;
  workMode: "On-site" | "Hybrid" | "Remote";
  auditTrail?: EmployeeAuditEvent[];
};

export const navigationSections = [
  { label: "Dashboard", icon: "dashboard" },
  { label: "Employee Status Management", icon: "people" },
  { label: "Attendance Log/Management", icon: "clock" },
  { label: "Payroll Management", icon: "wallet" },
  { label: "Expenses / Claims", icon: "receipt" },
  { label: "Employee Performance", icon: "chart" },
  { label: "Recruitment Module", icon: "briefcase" },
  { label: "Messages", icon: "message" },
  { label: "Settings", icon: "settings" },
] as const;

export const employees: Employee[] = [
  {
    id: "EMP-1024",
    name: "Amara Okafor",
    initials: "AO",
    role: "Product Designer",
    department: "Design",
    location: "Lagos",
    status: "Active",
    joined: "Feb 12, 2023",
    email: "amara.okafor@northstar.co",
    personalEmail: "amara.okafor@gmail.com",
    phone: "+234 803 555 0142",
    homeAddress: "14 Adeola Odeku Street, Victoria Island, Lagos",
    payGrade: "P4 · IC",
    employmentType: "Full-time",
    taxpayerIdMasked: "•••• •••• 4821",
    emergencyContactName: "Nneka Okafor",
    emergencyContactRelationship: "Sister",
    emergencyContactPhone: "+234 805 555 0197",
    costCenter: "DSN-04",
    probationEnd: "Completed",
    lastReview: "Mar 18, 2026",
    manager: "Maya Chen",
    workMode: "Hybrid",
    auditTrail: [
      { id: "AUD-1024-01", requestId: "WR-118", type: "promotion", status: "Approved", date: "Jun 11, 2026", title: "Promotion approved", detail: "Product Designer → Senior Product Designer · P5 · IC", actor: "Maya Chen", decidedAt: "Jun 11, 2026 · 09:20", decidedBy: "Maya Chen" },
      { id: "AUD-1024-02", type: "transfer", status: "Approved", date: "Feb 12, 2023", title: "Joined Design · Lagos", detail: "Initial employee placement recorded.", actor: "People Ops" },
    ],
  },
  {
    id: "EMP-1019",
    name: "Julian Laurent",
    initials: "JL",
    role: "Senior Engineer",
    department: "Engineering",
    location: "Paris",
    status: "Remote",
    joined: "Aug 28, 2022",
    email: "julian.laurent@northstar.co",
    personalEmail: "julian.laurent@gmail.com",
    phone: "+33 6 12 45 78 21",
    homeAddress: "28 Rue du Faubourg, 75010 Paris, France",
    payGrade: "P6 · IC",
    employmentType: "Full-time",
    taxpayerIdMasked: "•••• •••• 9034",
    emergencyContactName: "Camille Laurent",
    emergencyContactRelationship: "Partner",
    emergencyContactPhone: "+33 6 44 20 11 08",
    costCenter: "ENG-02",
    probationEnd: "Completed",
    lastReview: "Feb 11, 2026",
    manager: "Priya Raman",
    workMode: "Remote",
    auditTrail: [
      { id: "AUD-1019-01", requestId: "WR-117", type: "promotion", status: "Rejected", date: "Jun 07, 2026", title: "Promotion request declined", detail: "Senior Engineer → Staff Engineer · P7 · IC", actor: "Priya Raman", decidedAt: "Jun 07, 2026 · 11:05", decidedBy: "Maya Chen" },
    ],
  },
  {
    id: "EMP-1042",
    name: "Maya Chen",
    initials: "MC",
    role: "VP, People & Culture",
    department: "People",
    location: "Singapore",
    status: "Active",
    joined: "May 06, 2021",
    email: "maya.chen@northstar.co",
    personalEmail: "maya.chen@gmail.com",
    phone: "+65 8123 9042",
    homeAddress: "78 River Valley Road, Singapore 248375",
    payGrade: "E2 · Executive",
    employmentType: "Full-time",
    taxpayerIdMasked: "•••• •••• 1176",
    emergencyContactName: "Daniel Chen",
    emergencyContactRelationship: "Brother",
    emergencyContactPhone: "+65 8771 2288",
    costCenter: "PPL-01",
    probationEnd: "Completed",
    lastReview: "Jan 27, 2026",
    manager: "Elliot Harper",
    workMode: "Hybrid",
  },
  {
    id: "EMP-1068",
    name: "Theo Martins",
    initials: "TM",
    role: "Account Executive",
    department: "Revenue",
    location: "Lisbon",
    status: "Probation",
    joined: "Jan 08, 2026",
    email: "theo.martins@northstar.co",
    personalEmail: "theo.martins@gmail.com",
    phone: "+351 912 441 208",
    homeAddress: "22 Rua da Boavista, 1200-067 Lisbon, Portugal",
    payGrade: "P3 · IC",
    employmentType: "Full-time",
    taxpayerIdMasked: "•••• •••• 6540",
    emergencyContactName: "Ines Martins",
    emergencyContactRelationship: "Mother",
    emergencyContactPhone: "+351 917 332 087",
    costCenter: "REV-06",
    probationEnd: "Jul 08, 2026",
    lastReview: "Pending first review",
    manager: "Noah Williams",
    workMode: "On-site",
  },
  {
    id: "EMP-1033",
    name: "Sofia Alvarez",
    initials: "SA",
    role: "Customer Success Lead",
    department: "Customer Success",
    location: "Mexico City",
    status: "On leave",
    joined: "Nov 19, 2023",
    email: "sofia.alvarez@northstar.co",
    personalEmail: "sofia.alvarez@gmail.com",
    phone: "+52 55 5550 1824",
    homeAddress: "18 Calle Colima, Roma Norte, CDMX 06700",
    payGrade: "P5 · IC",
    employmentType: "Full-time",
    taxpayerIdMasked: "•••• •••• 7388",
    emergencyContactName: "Mateo Alvarez",
    emergencyContactRelationship: "Partner",
    emergencyContactPhone: "+52 55 5550 4401",
    costCenter: "CSX-03",
    probationEnd: "Completed",
    lastReview: "Apr 02, 2026",
    manager: "Noah Williams",
    workMode: "Hybrid",
    auditTrail: [
      { id: "AUD-1033-01", requestId: "WR-120", type: "transfer", status: "Pending", date: "Jun 17, 2026", title: "Transfer request submitted", detail: "Customer Success → People · Mexico City", actor: "Noah Williams" },
    ],
  },
  {
    id: "EMP-1007",
    name: "Elliot Harper",
    initials: "EH",
    role: "Chief Operating Officer",
    department: "Operations",
    location: "London",
    status: "Active",
    joined: "Mar 14, 2020",
    email: "elliot.harper@northstar.co",
    personalEmail: "elliot.harper@gmail.com",
    phone: "+44 7700 900 412",
    homeAddress: "9 Wapping High Street, London E1W 1NR, UK",
    payGrade: "E1 · Executive",
    employmentType: "Full-time",
    taxpayerIdMasked: "•••• •••• 2905",
    emergencyContactName: "Harper Family Office",
    emergencyContactRelationship: "Office contact",
    emergencyContactPhone: "+44 20 7946 0321",
    costCenter: "OPS-01",
    probationEnd: "Completed",
    lastReview: "Dec 12, 2025",
    manager: "Board",
    workMode: "Hybrid",
  },
];

export const initialWorkflowRequests: WorkflowRequest[] = [
  { id: "WR-120", type: "transfer", employeeId: "EMP-1033", employeeName: "Sofia Alvarez", status: "Pending", requestedAt: "Jun 17, 2026 · 10:12", requestedBy: "Noah Williams", effectiveDate: "2026-06-24", department: "People", location: "Mexico City", workMode: "Hybrid", reason: "Rebalance employee relations and customer advocacy coverage.", summary: "Customer Success → People · Mexico City" },
  { id: "WR-118", type: "promotion", employeeId: "EMP-1024", employeeName: "Amara Okafor", status: "Approved", requestedAt: "Jun 09, 2026 · 15:40", requestedBy: "Maya Chen", effectiveDate: "2026-07-01", role: "Senior Product Designer", payGrade: "P5 · IC", rationale: "Expanded design systems ownership and cross-functional scope.", summary: "Product Designer → Senior Product Designer · P5 · IC", decidedAt: "Jun 11, 2026 · 09:20", decidedBy: "Maya Chen" },
  { id: "WR-117", type: "promotion", employeeId: "EMP-1019", employeeName: "Julian Laurent", status: "Rejected", requestedAt: "Jun 05, 2026 · 12:18", requestedBy: "Priya Raman", effectiveDate: "2026-07-01", role: "Staff Engineer", payGrade: "P7 · IC", rationale: "Role scope is not yet aligned to the Staff Engineer ladder.", summary: "Senior Engineer → Staff Engineer · P7 · IC", decidedAt: "Jun 07, 2026 · 11:05", decidedBy: "Maya Chen" },
];

export type AttendanceEntry = {
  id: string;
  name: string;
  employeeId: string;
  logType: "Clock in" | "Clock out" | "Break";
  timestamp: string;
  workDuration: string;
  payAdjustment: string;
};

export type LeaveApplication = {
  id: string;
  name: string;
  employeeId: string;
  remaining: number;
  leaveType: string;
  status: "Pending" | "Approved" | "Rejected";
  schedule: string;
};

export const attendanceEntries: AttendanceEntry[] = [
  { id: "LOG-8821", name: "Amara Okafor", employeeId: "EMP-1024", logType: "Clock in", timestamp: "08:42 / 18 Jun", workDuration: "07h 18m", payAdjustment: "None" },
  { id: "LOG-8819", name: "Julian Laurent", employeeId: "EMP-1019", logType: "Clock in", timestamp: "08:58 / 18 Jun", workDuration: "07h 02m", payAdjustment: "None" },
  { id: "LOG-8817", name: "Maya Chen", employeeId: "EMP-1042", logType: "Clock in", timestamp: "08:16 / 18 Jun", workDuration: "07h 44m", payAdjustment: "None" },
  { id: "LOG-8812", name: "Theo Martins", employeeId: "EMP-1068", logType: "Break", timestamp: "12:14 / 18 Jun", workDuration: "03h 21m", payAdjustment: "+0.5h" },
  { id: "LOG-8804", name: "Sofia Alvarez", employeeId: "EMP-1033", logType: "Clock out", timestamp: "17:40 / 17 Jun", workDuration: "08h 06m", payAdjustment: "None" },
  { id: "LOG-8799", name: "Elliot Harper", employeeId: "EMP-1007", logType: "Clock in", timestamp: "07:52 / 18 Jun", workDuration: "08h 08m", payAdjustment: "None" },
];

export const leaveApplications: LeaveApplication[] = [
  { id: "LV-023", name: "Sofia Alvarez", employeeId: "EMP-1033", remaining: 11, leaveType: "Annual leave", status: "Pending", schedule: "24–28 Jun" },
  { id: "LV-021", name: "Theo Martins", employeeId: "EMP-1068", remaining: 4, leaveType: "Personal day", status: "Pending", schedule: "21 Jun" },
  { id: "LV-019", name: "Amara Okafor", employeeId: "EMP-1024", remaining: 16, leaveType: "Annual leave", status: "Approved", schedule: "01–04 Jul" },
  { id: "LV-017", name: "Julian Laurent", employeeId: "EMP-1019", remaining: 8, leaveType: "Sick leave", status: "Rejected", schedule: "14 Jun" },
];

export const workforceMetrics = [
  { label: "Total employees", value: "248", delta: "+12.4%", note: "vs. last month", tone: "coral" },
  { label: "Present today", value: "218", delta: "87.9%", note: "attendance rate", tone: "mint" },
  { label: "On leave", value: "14", delta: "−3", note: "from last week", tone: "butter" },
  { label: "Open positions", value: "08", delta: "+2", note: "in recruitment", tone: "blue" },
] as const;

export const attendanceSeries = [62, 68, 64, 74, 71, 78, 82, 79, 86, 84, 88, 91];

export const departmentMix = [
  { label: "Engineering", value: 34, color: "#162536" },
  { label: "Revenue", value: 22, color: "#6E87A0" },
  { label: "Operations", value: 18, color: "#F06449" },
  { label: "People + G&A", value: 14, color: "#D9E8D5" },
  { label: "Design + CX", value: 12, color: "#E8D7A8" },
];

export const activityFeed = [
  { name: "Sofia Alvarez", action: "submitted a leave request", time: "12 min ago", initials: "SA", color: "#E8D7A8" },
  { name: "Theo Martins", action: "completed onboarding checklist", time: "42 min ago", initials: "TM", color: "#D9E8D5" },
  { name: "Julian Laurent", action: "updated work location to Remote", time: "2 hr ago", initials: "JL", color: "#C9D8EA" },
];

export const upcomingItems = [
  { date: "18", month: "Jun", label: "Payroll approval", meta: "Finance · 09:30" },
  { date: "20", month: "Jun", label: "Performance cycle closes", meta: "People · All day" },
  { date: "24", month: "Jun", label: "Leave policy review", meta: "People Ops · 14:00" },
];
