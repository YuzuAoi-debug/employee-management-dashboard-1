/**
 * Civic Ledger visual reminder: keep system data precise and quiet, then use
 * persimmon only for the action or exception that deserves attention.
 */

export type EmployeeStatus = "Active" | "On leave" | "Probation" | "Remote";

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
