/**
 * Civic Ledger visual reminder: keep system data precise and quiet, then use
 * persimmon only for the action or exception that deserves attention.
 */

export type EmployeeStatus = "Active" | "On leave" | "Probation" | "Remote";
export type WorkflowStatus = EmployeeStatus | "Pending" | "Approved" | "Rejected";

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
  manager: string;
  workMode: "On-site" | "Hybrid" | "Remote";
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
    manager: "Maya Chen",
    workMode: "Hybrid",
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
    manager: "Priya Raman",
    workMode: "Remote",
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
    manager: "Noah Williams",
    workMode: "Hybrid",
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
    manager: "Board",
    workMode: "Hybrid",
  },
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
